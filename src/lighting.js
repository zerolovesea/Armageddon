import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {asset} from './asset.js'
import {preview,streaming} from './stream.js'
import * as architecture from './architecture.js'
import {rng} from './utils.js'

const directions=[
  // solar vector, sun RGB, direct illumination, sky RGB, ambient, fog, grade, night factor
  [[.79,.18,-.64],0xffba7c,2.9,0xbdd7ff,1.04,0xb0a29c,[1,.94,.91],.27,'sunrise'],
  [[.81,.69,-.3],0xffe3bf,4.17,0xd1e7ff,1.42,0xadbdc9,[.98,1,1.03],0,'clear'],
  [[.13,1,-.24],0xfff4df,5.4,0xc7e3ff,1.65,0xabc0ce,[1,1,.98],0,'noon'],
  [[-.69,.51,.54],0xffcd96,4.7,0xfff1de,1.3,0xcfbda5,[1.07,1,.95],0,'afternoon'],
  [[-.52,.145,-.92],0xff914d,3.4,0xabbce0,.84,0xbe897c,[1.06,.92,.87],.62,'sunset'],
  [[.5,.57,-.83],0xabc9ff,.56,0x91acdd,.46,0x25354c,[.84,.95,1.07],1,'night']
]
const skyNames={
  clear:['../maps/sky',.72,.27],
  sunrise:['qwantani_sunrise_puresky',.79,.21],
  noon:['qwantani_noon_puresky',6.7,.74],
  afternoon:['qwantani_afternoon_puresky',4.6,1.03],
  sunset:['qwantani_sunset_puresky',.75,.22],
  night:['qwantani_night_puresky',.092,.048],
  cloud:['kloofendal_overcast_puresky',.84,.28],
  storm:['approaching_storm',1.31,.54],
}
const col=x=>new T.Color(x)
const skies={},pending=new Map()
let smallSky
async function readSky(key,small){
  const [file]=skyNames[key]
  const url=key==='clear'?'/maps/sky.hdr':'/sky/'+file+'.hdr'
  const loader=new HDRLoader()
  const t=await loader.loadAsync(small||asset(url))
  if(key==='night'){
    // Balance the warm horizon of the HDR capture for the blue city haze.
    const {data}=t.image
    const {fromHalfFloat:read,toHalfFloat:write}=T.DataUtils
    for(let i=0;i<data.length;i+=4){
      const y=.24*read(data[i])+.64*read(data[i+1])+.12*read(data[i+2])
      data[i]=write(.43*y)
      data[i+1]=write(.77*y)
      data[i+2]=write(1.46*y)
    }
  }
  if(key==='storm'){
    // The overcast panorama includes a low rural treeline. Extend its upper
    // cloud band below the original horizon before filtering reflections.
    const {data,width,height}=t.image
    const row=width*4, horizon=Math.floor(height*.429)
    for(let y=horizon+1;y<height;y++){
      const source=Math.round(horizon-(y-horizon)*.43)
      data.copyWithin(y*row,source*row,(source+1)*row)
    }
  }
  t.mapping=T.EquirectangularReflectionMapping
  return t
}

export function loadSky(key){
  if(skies[key])return Promise.resolve(skies[key])
  if(!pending.has(key)){
    pending.set(key,readSky(key).then(texture=>skies[key]=texture)
      .finally(()=>pending.delete(key)))
  }
  return pending.get(key)
}

export async function initialSky(){
  if(!streaming)return Promise.all(Object.keys(skyNames).map(loadSky))
  const small=(await preview('street'))['/maps/sky.hdr']
  if(small){
    try{
      smallSky=await readSky('clear',small)
      return
    }catch{/* Fall back to the full map. */}
  }
  await loadSky('clear')
}

export function horizon(scene){
  // Distant haze should meet the skyline even when the HDRI is brighter
  // than the street exposure. The buildings already have exponential fog.
  const strength={value:1}
  const dome=new T.Mesh(new T.SphereGeometry(475,44,24),new T.ShaderMaterial({
    uniforms:{tint:{value:scene.fog.color},strength},
    transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:`varying float height;
      void main(){
        height=normalize(position).y;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
    fragmentShader:`uniform vec3 tint;uniform float strength;varying float height;
      void main(){gl_FragColor=vec4(tint,strength*(1.-smoothstep(.07,.37,height)));}`
  }))
  dome.renderOrder=-900
  dome.frustumCulled=false
  scene.add(dome)
  return state=>{strength.value=state.storm||state.density>.022?.96:state.dark===1?.83:.42}
}
export function climate(s,hour,weather){
  const w=weather==='auto'?({flood:'rain',snow:'blizzard',tornado:'storm'}[s.id]||'clear'):weather
  const daylight=hour<0
  const [dir,direct,power,fill,ambient,mist,grade,dark,sky]=daylight?
    [s.dir,s.sun,s.power,s.hemi,s.fill,s.fog,s.grade,({zombie:.46,impact:.74,tornado:.16})[s.id]||0,'clear']:directions[hour]
  const night=dark===1,rain=({rain:.32,downpour:.95,storm:1})[w]||0
  const snow=w==='blizzard', windy=w==='dust'||w==='storm'||snow
  const storm=rain>.8
  const dense=({rain:.27,downpour:.84,storm:.92,fog:.97,cloud:.68,blizzard:.83,dust:.74})[w]||0
  const amount=(weather==='auto'&&daylight)?0:dense
  const name=amount>.77&&storm?'storm':amount>.35?'cloud':sky
  const [,baseSky,baseEnv]=skyNames[name]
  const original=weather==='auto'&&daylight
  const fog=daylight?col(s.fog):col(mist).lerp(col(s.fog),night?.012:.23)
  const weatherTint=col(({fog:0xc4cbce,storm:0x677583,downpour:0x86959d,dust:0xd59358,blizzard:0xc2d3dc})[w]||0xb0bfc2)
  if(!original)fog.lerp(weatherTint.multiplyScalar(night?.065:1),dense*.84)
  const density=original?s.density:Math.max(s.density*(w==='clear'?.7:.94),({fog:.036,rain:.013,storm:.022,downpour:.019,dust:.027,blizzard:.025,cloud:.01})[w]||.006)
  const cast=col(direct).lerp(w==='dust'?col(0xffb674):col(0xd0e0fc),amount)
  return {dir,sun:cast,power:power*(1-amount*.91),hemi:col(fill).lerp(weatherTint,amount*.27),fill:ambient*(1-amount*.19),fog,density,dark,
    grade:daylight?s.grade:grade.map((v,i)=>v*(.64+s.grade[i]*.36)),skyKey:name,sky:skies[name]||skies.clear||smallSky,skyReady:!!skies[name],
    skyPower:original?s.sky:baseSky*(night&&name!==sky?.081:1)*(w==='storm'?.58:1),
    env:original?s.ambient:baseEnv*(night&&name!==sky?.1:1),rain,w,snow,windy,storm}
}

// Capture the real surrounding facades without the traffic itself. A separate
// PMREM is reused until a change in the light, weather or disaster invalidates it.
export function cityReflections(renderer,scene,fleet){
  const target=new T.WebGLCubeRenderTarget(384,{type:T.HalfFloatType,generateMipmaps:false})
  const cube=new T.CubeCamera(.65,210,target)
  cube.position.set(.27,2.47,3.72)
  const generator=new T.PMREMGenerator(renderer)
  const materials=new Set(),omitted=[]
  let filtered
  const find=(m)=>{if(m.isMeshStandardMaterial)materials.add(m)}
  fleet.traverse(o=>{if(o.material)Array.isArray(o.material)?o.material.forEach(find):find(o.material)})
  scene.traverse(o=>{
    if(o.material?.userData?.cityGlass)find(o.material)
    if(o.isWater||o.isSprite||o.material?.isShaderMaterial||o===fleet)omitted.push(o)
  })
  return ()=>{
    const restore=omitted.filter(o=>o.visible)
    restore.forEach(o=>o.visible=false)
    const needs=renderer.shadowMap.needsUpdate
    cube.update(renderer,scene)
    renderer.shadowMap.needsUpdate=needs
    restore.forEach(o=>o.visible=true)
    filtered=generator.fromCubemap(target.texture,filtered)
    for(const m of materials){
      if(m.envMap===filtered.texture)continue
      m.envMap=filtered.texture
      m.needsUpdate=true
    }
  }
}
function softSpot(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [u,a] of [[0,1],[.07,.77],[.17,.31],[.45,.077],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
export function practicals(scene,street,fleet){
  const bulb=new T.SpriteMaterial({depthWrite:false,map:softSpot(),color:0xffc177,transparent:true,blending:T.AdditiveBlending})
  const bulbs=[bulb,bulb.clone(),bulb.clone(),bulb.clone()]
  const circuit=(x,z)=>x>0?(z>0?0:1):(z>0?3:2)
  const lamps=new T.Group()
  const lightPoints=[...(street.userData.lamps||[])].sort((a,b)=>Math.abs(a[0])+Math.abs(a[2])-Math.abs(b[0])-Math.abs(b[2]))
  for(const [x,y,z] of lightPoints){
    const halo=new T.Sprite(bulbs[circuit(x,z)])
    halo.position.set(x,y-.075,z);halo.scale.setScalar(4.8)
    lamps.add(halo)
  }
  scene.add(lamps)
  const lights=[]
  for(const [x,y,z] of [...lightPoints.slice(0,3),[-11.4,3.6,-14.9],[9.25,4,8.41]]){
    const l=new T.PointLight(x===9.25?0xff4726:0xffad5f,0,19)
    l.position.set(x,y-.25,z)
    l.userData.circuit=circuit(x,z)
    l.userData.peak=y>5?238:46
    scene.add(l);lights.push(l)
  }
  let previous=-1
  return (dark,power=1,pole=0)=>{
    if(previous!==dark)fleet.userData.darkness?.(dark)
    previous=dark
    architecture.setWindowLight(dark,power,pole)
    lamps.visible=dark>.02
    bulbs.forEach((b,i)=>b.opacity=1.6*dark*(i===pole?power:1))
    lights.forEach(l=>l.intensity=l.userData.peak*dark*(l.userData.circuit===pole?power:1))
  }
}

export function lightning(scene){
  const group=new T.Group(),r=rng(170)
  const m=new T.MeshBasicMaterial({color:new T.Color(5,7,11),fog:false})
  const path=(x,y,z,span,count,radius)=>{
    const pts=[]
    for(let i=0;i<=count;i++){
      pts.push(new T.Vector3(x+r(-1,1),y-i*span/count,z+r(-1,1)))
      x+=r(-2.2,2.4)
      if(count>20&&r()<.23)path(x,y-i*span/count,z,17,11,radius*.23)
    }
    const line=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),count*2,radius,4,false),m)
    group.add(line)
  }
  path(2,75,-44,73,48,.048)
  scene.add(group)
  const cloudLight=new T.Color(),flashTint=new T.Color(.14,.19,.28)
  return (time,state,sun,hemi,front)=>{
    const {flash,cover}=front
    if(front.strike){
      group.position.set(front.strikeX,0,front.strikeZ+44)
      group.scale.x=Math.random()<.5?-1:1
    }
    group.visible=flash>.36
    sun.intensity=state.power*cover+flash*2.24
    hemi.intensity=state.fill*(.55+.45*cover)+flash*1.51
    scene.backgroundIntensity=state.skyPower*(.46+.54*cover+flash*2.4)
    scene.fog.color.copy(state.fog).multiplyScalar(.52+.48*cover).add(cloudLight.copy(flashTint).multiplyScalar(flash))
  }
}
