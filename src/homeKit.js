import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {asset} from './asset.js'
import {mat,pbr,tex,rng} from './utils.js'

const rand=rng(9824)
const shapes=new Map(),swatches=new Map()
const shape=(name,make)=>{if(!shapes.has(name))shapes.set(name,make());return shapes.get(name)}
export function material(c,roughness=.55,metalness=.06){
  if(c.isMaterial)return c
  const key=[c,roughness,metalness].join()
  if(!swatches.has(key))swatches.set(key,mat({color:c,roughness,metalness}))
  return swatches.get(key)
}
import {oak,walnut,timberBox} from './timber.js'
export {oak,walnut}
export function topWood(plane){
  const m=walnut.clone()
  m.onBeforeCompile=walnut.onBeforeCompile
  m.userData={aoPlane:plane,timber:true}
  return m
}
export const plaster=mat({color:0xe9d9c3,roughness:.9,normalMap:tex('white_plaster_rough_02-normal'),normalScale:new T.Vector2(.09,.09),roughnessMap:tex('white_plaster_rough_02-rough')})
export const black=material(0x2e2c2b,.31,.67), brass=material(0xb98c5d,.27,.8),plastic=material(0x28282a,.49,.04)
export function group(parent,x=0,y=0,z=0,angle=0){
  const obj=new T.Group()
  obj.position.set(x,y,z);obj.rotation.y=angle;parent.add(obj)
  return obj
}
export function make(parent,geo,m,x,y,z){
  const obj=new T.Mesh(geo,material(m))
  obj.position.set(x,y,z)
  obj.castShadow=!obj.material.transparent&&!obj.material.isMeshBasicMaterial
  obj.receiveShadow=true
  parent.add(obj)
  return obj
}
export function box(parent,m,x,y,z,w,h,d,b=0){
  if(m===oak||m===walnut||m.userData?.timber)return make(parent,timberBox(w,h,d,b),m,x,y,z)
  const geom=b?shape([w,h,d,b].join(),()=>new RoundedBoxGeometry(w,h,d,2,b)):shape('cube',()=>new T.BoxGeometry())
  const obj=make(parent,geom,m,x,y,z)
  if(!b)obj.scale.set(w,h,d)
  return obj
}
export function drum(p,m,x,y,z,rad,h,top=rad,open=false,n=40){
  return make(p,shape(['drum',rad,h,top,open,n].join(),()=>new T.CylinderGeometry(top,rad,h,n,1,open)),m,x,y,z)
}
export function bar(p,m,a,b,r){
  const A=new T.Vector3(...a),B=new T.Vector3(...b)
  const obj=drum(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,A.distanceTo(B),r,false,12)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())
  return obj
}
export function face(p,m,x,y,z,w,h){
  const q=make(p,shape('face',()=>new T.PlaneGeometry()),m,x,y,z)
  q.scale.set(w,h,1)
  return q
}
export function led(color,intensity){
  return new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity)})
}
export function light(p,x,y,z,power,reach=4.6,tint=0xffb66a){
  const l=new T.PointLight(tint,power,reach,2)
  l.position.set(x,y,z);p.add(l);return l
}
export function photo(p,n,x,y,z,w,h){
  box(p,walnut,x,y,z,w,h,.05,.006)
  box(p,0xe7dcc2,x,y,z+.027,w-.036,h-.036,.008)
  face(p,mat({map:tex('landscape'+n,true),roughness:.61}),x,y,z+.032,w-.174,h-.174)
}
export function monitor(p,n,x,y,z,w,h,trim=.012){
  box(p,black,x,y,z,w+trim*2,h+trim*2,.023,.006)
  const surface=mat({emissiveMap:tex('landscape'+n,true),emissive:0xf6f8ff,emissiveIntensity:.87,color:0x0e1011,roughness:.18,metalness:.09})
  const q=face(p,surface,x,y,z+.0118,w,h)
  box(p,led(0xabe6ff,1.3),x+w*.41,y-h/2-trim*.51,z+.012,.004,.0017,.001)
  return q
}
// Each cell holds a jacket, a matching spine, an unprinted cloth swatch
// and the exposed paper edges. All volumes share a single draw after batch().
const editions=[
  ['#b49a7d','#272c2c','土と器','Stoneware'],
  ['#263c35','#e6dec4','山の記憶','Mountain Light'],
  ['#c7c0ae','#404131','北の海','Northern Shores'],
  ['#823f2b','#f6dfbf','秋の庭','Autumn Gardens'],
  ['#303137','#d6c9ac','夜の森','Forests at Night'],
  ['#616756','#fff0d3','木の家','Timber Houses']
]
let binding
function jackets(){
  const c=document.createElement('canvas'),grain=rng(914)
  c.width=1920;c.height=1280
  const ctx=c.getContext('2d')
  editions.forEach(([cloth,ink,title,subtitle],i)=>{
    ctx.save()
    ctx.translate(i%3*640,Math.floor(i/3)*640)
    ctx.fillStyle=cloth
    ctx.fillRect(0,0,640,640)
    // The head of the book faces +X, and the spine runs along +Z.
    ctx.save()
    ctx.translate(0,464);ctx.rotate(-Math.PI/2)
    ctx.fillStyle=ink
    ctx.font='54px "Hiragino Mincho ProN", serif'
    ctx.fillText(title,54,107)
    ctx.font='italic 24px Georgia, serif'
    ctx.fillText(subtitle,56,146)
    ctx.fillRect(57,170,92,2)
    ctx.fillStyle=i%2?'#ca7147':'#a84630'
    ctx.beginPath();ctx.arc(312,296,61,0,Math.PI*2);ctx.fill()
    for(let k=0;k<4;k++){
      ctx.fillStyle=k%2?cloth:ink
      ctx.beginPath();ctx.moveTo(52,534)
      for(let q=52;q<=411;q++){
        const ridge=Math.sin(q*.015+k*3+i)*38+Math.sin(q*.043+i)*6+grain(-2,2)
        ctx.lineTo(q,345+k*56+ridge)
      }
      ctx.lineTo(411,545);ctx.fill()
    }
    ctx.fillStyle=ink
    ctx.font='19px Georgia, serif'
    ctx.fillText('ATELIER   /   0'+(i+1),56,595)
    ctx.fillStyle='rgba(0,0,0,.16)'
    ctx.fillRect(15,0,5,640)
    ctx.restore()
    ctx.fillStyle=ink
    ctx.font='32px "Hiragino Mincho ProN", serif'
    ctx.fillText(title,34,533)
    ctx.font='italic 25px Georgia, serif'
    ctx.fillText(subtitle,222,532)
    ctx.fillRect(537,489,2,63)
    ctx.fillText('0'+(i+1),563,531)
    for(let y=576;y<640;y++){
      const shade=Math.round(grain(184,245))
      ctx.fillStyle='rgb('+shade+','+(shade-10)+','+(shade-30)+')'
      ctx.fillRect(0,y,640,1)
    }
    ctx.restore()
  })
  const map=new T.CanvasTexture(c)
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
  return mat({map,roughness:.82,bumpMap:tex('rough_linen-rough'),bumpScale:.00031})
}
function boundPanel(parent,i,y,z,w,h,d,part){
  binding??=jackets()
  const geo=shape('binding'+i+part,()=>{
    const g=new T.BoxGeometry(),uv=g.attributes.uv
    for(let j=0;j<uv.count;j++){
      const side=Math.floor(j/4)
      let u=8+624*uv.getX(j),v=1-uv.getY(j)
      if(part==='paper')v=579+58*v
      else if(part==='cover'&&side===2)v=5+451*v
      else if(part==='spine'&&side===4)v=475+89*v
      else {u=20+170*uv.getX(j);v=23+30*v}
      uv.setXY(j,(640*(i%3)+u)/1920,1-(640*Math.floor(i/3)+v)/1280)
    }
    return g
  })
  make(parent,geo,binding,0,y,z).scale.set(w,h,d)
}
export function bookStack(p,x,y,z,count=4){
  const offset=Math.round(Math.abs(x)*35)%editions.length
  for(let i=0;i<count;i++){
    const h=rand(.021,.044),w=rand(.19,.27),d=rand(.24,.32),m=(offset+i)%editions.length
    const g=group(p,x,y+h/2,z,rand(-.26,.26))
    for(const s of [-1,1])boundPanel(g,m,s*(h/2-.001),0,w,.002,d,s===1?'cover':'back')
    boundPanel(g,m,0,0,w-.008,h-.004,d-.008,'paper')
    boundPanel(g,m,0,d*.5,w,h,.006,'spine')
    y+=h
  }
}
export function models(onPlace){
  const cache={},pending=[],loader=new GLTFLoader()
  let start
  const gate=new Promise(resolve=>{start=resolve})
  function place(parent,name,x,y,z,yaw=0,scale=1){
    const node=group(parent,x,y,z,yaw)
    if(import.meta.env.DEV&&globalThis.__bakeShell)return node
    if(!cache[name])cache[name]=gate.then(()=>loader.loadAsync(asset('/loft/'+name+'.glb'))).then(({scene})=>{
      scene.traverse(obj=>{
        if(!obj.isMesh)return
        obj.castShadow=obj.receiveShadow=true
        const m=obj.material
        if(m.map)m.map.anisotropy=8
        if(m.metalness>.8&&!m.metalnessMap)m.metalness=.04
        if(m.name.includes('leaves'))m.side=T.DoubleSide
      })
      return scene
    })
    pending.push(cache[name].then(obj=>{
      const model=obj.clone()
      if(name==='tea_set_01'){
        // The source collection is laid out like an inventory. Put the
        // cups on their own saucers and keep both lids with their vessels.
        for(const part of [...model.children]){
          if(part.name.includes('plate_large')){part.removeFromParent();continue}
          const pot=part.name.includes('teapot'),sugar=part.name.includes('sugar')
          const left=part.name.endsWith('small_01')||part.name.endsWith('circular_04')
          part.position.x=pot?-.14:sugar?.082:left?-.075:.171
          part.position.z=pot?.143:sugar?.127:left?-.123:-.09
          if(part.name.includes('cup_small'))part.position.y+=.004
          part.rotation.y=pot?-.52:sugar?.37:left?-1.23:1.52
        }
      }
      const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3())
      model.position.sub(new T.Vector3(center.x,bounds.min.y,center.z))
      node.add(model)
      if(typeof scale==='number')node.scale.setScalar(scale)
      else node.scale.set(...scale)
      onPlace()
    }))
    return node
  }
  return {place,pending,start}
}
// Combine static parts in room coordinates while keeping the projector mechanism separate.
export function batch(root){
  const buckets=new Map()
  root.updateMatrixWorld(true)
  const inv=root.matrixWorld.clone().invert()
  root.traverse(o=>{
    if(!o.isMesh||o.userData.dynamic||o.material.transparent||Array.isArray(o.material))return
    const key=o.material.uuid+o.castShadow
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push(o)
  })
  for(const objects of buckets.values()){
    if(objects.length<2)continue
    const geos=objects.map(o=>{
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name)
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
    })
    const geo=mergeGeometries(geos,false)
    if(!geo)continue
    const m=make(root,geo,objects[0].material,0,0,0)
    m.castShadow=objects[0].castShadow
    objects.forEach(o=>o.removeFromParent())
    geos.forEach(g=>g.dispose())
  }
}
