import {Texture} from 'three'
import {asset} from './asset.js'

// Local capture/baking tools and the standalone file need finished materials
// on frame one. Only the web build has a network budget to manage.
export const streaming=import.meta.env?.PROD&&!globalThis.__media
const packs=new Map(),textures=new Map()
let changed=()=>{}
export function onDetail(fn){changed=fn}

export function preview(view){
  if(!streaming)return Promise.resolve({})
  if(!packs.has(view)){
    packs.set(view,fetch(asset('/preview/'+view+'.json')).then(r=>{
      if(!r.ok)throw Error('Preview '+r.status)
      return r.json()
    }).catch(error=>{
      console.warn('Using original textures',error)
      return {}
    }))
  }
  return packs.get(view)
}

async function decode(url,priority){
  const image=new Image()
  image.fetchPriority=priority
  image.src=url
  await image.decode()
  return image
}

function install(texture,image){
  // WebGL immutable storage must be released before changing dimensions.
  if(texture.image)texture.dispose()
  texture.image=image
  texture.needsUpdate=true
}

export function surface(path,view){
  if(textures.has(path))return textures.get(path).texture
  view ??= /^\/(timber\/|maps\/(white_plaster|rough_linen|wool_boucle|landscape))/.test(path)?'apartment':'street'
  const texture=new Texture()
  const item={view,path,texture,full:false}
  textures.set(path,item)
  item.ready=preview(view).then(async pack=>{
    const small=pack[path]
    if(small){
      try{return install(texture,await decode(small,'auto'))}
      catch{/* A bad preview should never hide the original. */}
    }
    install(texture,await decode(asset(path),'high'))
    item.full=true
  })
  return texture
}

export function surfacesReady(view){
  return Promise.all([...textures.values()].filter(item=>item.view===view).map(item=>item.ready))
}

// Promote the visible set in place. Limit concurrent decodes and yield a
// frame between uploads so a burst of cached maps doesn't stall navigation.
let scenario,inside,running=0,furnished=false
export function furnitureReady(){
  furnished=true
  pump()
}
function wanted(item){
  if(item.view==='shadows')return inside&&furnished
  if(item.view==='apartment')return inside
  if(item.path.startsWith('/maps/snow-'))return scenario==='snow'
  if(item.path.startsWith('/maps/sand-'))return scenario==='drought'
  if(item.path.startsWith('/maps/mud-'))return scenario==='drought'||(scenario==='impact'&&item.path.endsWith('albedo.jpg'))
  return true
}
async function upgrade(item){
  running++
  item.loading=true
  try{
    await item.ready
    if(item.full)return
    const image=await decode(asset(item.path),'low')
    await new Promise(requestAnimationFrame)
    install(item.texture,image)
    item.full=true
    changed(item.view)
  }catch(error){
    item.failed=true
    console.warn('Keeping preview for '+item.path,error)
  }finally{
    item.loading=false
    running--
    pump()
  }
}
// Prioritize the surfaces that define the view over small wear maps.
function priority({view,path}){
  if(view==='shadows')return 5
  if(view==='apartment')return path.includes('oak-albedo')?4:3
  if(/^\/maps\/(snow-|sand-|mud-|wave\.)/.test(path))return 2
  if(/^\/(vehicles\/|maps\/(brick|shops|stone)\.)/.test(path))return 1
  return 0
}
function pump(){
  if(!streaming)return
  const queue=[...textures.values()].filter(item=>!item.full&&!item.failed&&!item.loading&&wanted(item))
  queue.sort((a,b)=>priority(b)-priority(a))
  while(running<3&&queue.length)upgrade(queue.shift())
}
export function refine(id,inRoom){
  scenario=id
  inside=inRoom
  for(const item of textures.values())item.failed=false
  pump()
}
