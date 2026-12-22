import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import * as T from 'three'
import {glazing} from './glazing.js'
import {envelope,furnish} from './interior.js'
import {sofa} from './seating.js'
import {ApartmentBounds} from './collisions.js'
import {applyOcclusion} from './roomOcclusion.js'
import {tex} from './utils.js'
import {streaming,surfacesReady,furnitureReady} from './stream.js'
import {group,box,make,bar,face,monitor,led,light,models,material,drum,bookStack,batch,walnut,oak,black,brass,plastic} from './homeKit.js'

const pi=Math.PI
const location=new T.Vector3(-14.98,16.8,15.10)
function media(p,place){
  const wall=group(p,2.979,0,.219,-pi/2)
  wall.scale.setScalar(.814)
  box(wall,oak,0,1.692,.033,3.88,3.38,.093)
  for(const s of [-1,1])for(let i=0;i<10;i++)
    box(wall,walnut,s*(1.33+i*.059),1.697,.086,.037,3.365,.067,.002)
  place(wall,'modern_wooden_cabinet',0,0,.45,0,1.06)
  const screen=monitor(wall,2,0,1.535,.182,2.19,1.223,.022)
  screen.material.emissiveIntensity=.71
  box(wall,black,0,1.52,.122,1.9,1,.082)
  box(wall,black,0,.79,.498,1.32,.096,.141,.021)
  box(wall,plastic,0,.798,.57,1.26,.064,.005)
  for(const s of [-1,1]){
    const tower=group(wall,s*1.581,0,.487,-s*.074)
    box(tower,black,0,.044,0,.422,.087,.52,.01)
    box(tower,walnut,0,.689,0,.347,1.238,.438,.01)
    box(tower,plastic,0,.69,.223,.324,1.213,.035,.009)
    for(const [y,r] of [[.31,.118],[.605,.118],[.89,.089],[1.121,.052]]){
      const cone=group(tower,0,y,.239)
      cone.rotation.x=pi/2
      drum(cone,black,0,0,0,r+.012,.019)
      drum(cone,material(0x555355,.44,.42),0,.012,0,r,.011,r*.74)
      drum(cone,plastic,0,.018,0,r*.74,.01,r*.31)
      make(cone,new T.SphereGeometry(r*.31,30,16),r<.06?brass:black,0,.018,0).scale.y=.39
      make(cone,new T.TorusGeometry(r+.007,.0025,6,44),brass,0,.011,0).rotation.x=pi/2
    }
    light(wall,s*1.12,1.7,.37,.38,1.17,0xffa763)
  }
  place(wall,'potted_plant_04',1.04,.728,.463,0,1.53)
  bookStack(wall,-.973,.725,.472,3)
  // Motorized projection screen in front of the TV. Kept outside static batches.
  box(wall,0xe4dcca,0,2.97,.685,3.19,.134,.122,.012)
  const motor=group(wall,0,2.914,.685)
  const roll=box(motor,0x151313,0,-1.053,0,2.77,2.106,.011)
  const film=face(motor,new T.MeshBasicMaterial({map:tex('landscape3',true),color:0xfff5ed}),0,-1.325,.0065,2.69,1.51)
  const stop=box(motor,black,0,-2.111,.011,2.82,.024,.027)
  for(const o of [roll,film,stop,screen])o.userData.dynamic=true
  const projector=group(wall,0,2.71,5.65)
  drum(projector,black,0,.451,0,.026,.778)
  box(projector,0xddd7c8,0,0,0,.47,.141,.381,.018)
  for(let i=0;i<24;i++)box(projector,plastic,-.084,.033,.191,.008,.003+i*.002,.005)
  drum(projector,plastic,-.099,0,-.19,.061,.063).rotation.x=pi/2
  const lens=drum(projector,led(0xbbeaff,3),-.099,0,-.224,.049,.006)
  lens.rotation.x=pi/2;lens.userData.dynamic=true
  for(let i=0;i<24;i++)box(projector,black,-.235,.006,-.125+i*.011,.006,.084,.004)
  let progress=0
  return (dt,open)=>{
    const last=progress
    progress=T.MathUtils.clamp(progress+(open?dt:-dt)*.8,0,1)
    motor.visible=progress>.002
    motor.scale.y=Math.max(.001,progress)
    screen.visible=progress<.2
    film.visible=progress>.985
    lens.visible=progress>.85
    return last!==progress
  }
}
function controlsForRoom(api,camera,canvas){
  const axis=new T.Euler(0,0,0,'YXZ')
  const walk=new T.Vector3()
  let yaw=0,pitch=0,zoom=1,projector=false,angle=60
  let seated=false,rise=null
  const aisle=location.clone().add(new T.Vector3(-1.548,1.48,-2.318))
  const keys=new Set(),pointers=new Map()
  function adjust(){
    camera.quaternion.setFromEuler(axis.set(pitch,yaw,0))
    camera.fov=api.fov()
    camera.updateProjectionMatrix()
    camera.position.x=T.MathUtils.clamp(camera.position.x,location.x-api.bounds.limitX,location.x+api.bounds.limitX)
    camera.position.z=T.MathUtils.clamp(camera.position.z,location.z-api.bounds.limitZ,location.z+api.bounds.limitZ)
    camera.position.y=T.MathUtils.clamp(camera.position.y,location.y+.99,location.y+1.89)
    api.change?.()
  }
  api.fov=()=>T.MathUtils.clamp((camera.aspect<.96?angle+14:angle)/zoom,23,89)
  api.look=(horizontal,vertical)=>{
    yaw+=horizontal/zoom
    pitch=T.MathUtils.clamp(pitch+vertical/zoom,-1.43,1.43)
    adjust()
  }
  api.aim=(pos,target,fov=60)=>{
    api.resetLook?.()
    camera.position.copy(location).add(new T.Vector3(...pos))
    camera.lookAt(location.clone().add(new T.Vector3(...target)))
    axis.setFromQuaternion(camera.quaternion,'YXZ')
    yaw=axis.y;pitch=axis.x;zoom=1;angle=fov
    adjust()
  }
  const views=[
    [[-.724,1.353,1.62],[-.215,1.002,-1.80],68],
    [[-2.12,1.164,-2.341],[16.45,-12.84,-20.96],73],
    [[.94,1.64,.992],[.35,1.053,2.754],56],
    [[-1.58,1.17,.36],[3,1.082,-.20],53],
    [[.725,1.194,-2.802],[-2.27,.997,-1.21],60]
  ]
  api.view=n=>{
    seated=n===1
    rise=null
    api.aim(...views[n])
    pointers.clear()
    keys.clear()
  }
  api.enter=()=>{api.view(0);api.startFurniture?.()}
  function move(right,forward,vertical=0){
    // Only the seated pose overlaps a solid. Rise towards the clear aisle
    // before allowing free walking, even when the first step is backwards.
    if(seated&&(right||forward)){
      rise={from:camera.position.clone(),t:0}
      seated=false
    }
    if(rise)return
    walk.set(right*Math.cos(yaw)-forward*Math.sin(yaw),vertical,-right*Math.sin(yaw)-forward*Math.cos(yaw))
    const pos=camera.position
    const step=api.bounds.move(pos.x-location.x,pos.z-location.z,walk.x,walk.z)
    pos.set(step.x+location.x,pos.y+walk.y,step.z+location.z)
    adjust()
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!api.enabled||document.pointerLockElement===canvas)return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button})
    api.stop?.()
  })
  for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>pointers.delete(e.pointerId))
  canvas.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId)
    if(!api.enabled||!prev)return
    const dx=e.clientX-prev.x,dy=e.clientY-prev.y
    if(pointers.size===2){
      const other=[...pointers.entries()].find(([k])=>k!==e.pointerId)[1]
      const delta=Math.hypot(e.clientX-other.x,e.clientY-other.y)-Math.hypot(prev.x-other.x,prev.y-other.y)
      zoom=T.MathUtils.clamp(zoom*Math.exp(delta*.004),.84,2.7)
      move(-dx*.005,dy*.005)
    }else if(prev.b!==0||e.shiftKey){
      move(-dx*.006,0,dy*.004)
    }else{
      yaw+=dx*.0038/zoom;pitch=T.MathUtils.clamp(pitch+dy*.0038/zoom,-1.43,1.43)
    }
    prev.x=e.clientX;prev.y=e.clientY
    adjust()
  })
  canvas.addEventListener('wheel',e=>{
    if(!api.enabled)return
    e.preventDefault()
    zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0012),.84,2.7)
    adjust()
  },{passive:false})
  canvas.addEventListener('contextmenu',e=>{if(api.enabled)e.preventDefault()})
  window.addEventListener('keydown',e=>{
    if(api.enabled&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&/^Key[WASDQE]$/.test(e.code))keys.add(e.code)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>keys.clear())
  api.project=()=>{projector=!projector;return projector}
  api.update=(dt,spin,paused)=>{
    if(keys.size)move((keys.has('KeyD')-keys.has('KeyA'))*dt*1.96,(keys.has('KeyW')-keys.has('KeyS'))*dt*1.96,(keys.has('KeyE')-keys.has('KeyQ'))*dt)
    if(rise){
      rise.t=Math.min(1,rise.t+dt/.38)
      camera.position.lerpVectors(rise.from,aisle,T.MathUtils.smoothstep(rise.t,0,1))
      if(rise.t>=1)rise=null
      adjust()
    }
    if(spin){yaw-=dt*.136;adjust()}
    if(api.roll(dt,projector)){
      api.change?.()
      api.moving=true
    }else if(api.moving){
      api.invalidate()
      api.moving=false
    }
    if(!paused)api.pane.uniforms.seconds.value+=dt
  }
}
export function createLoft(camera,canvas,api={}){
  const scene=new T.Scene(),p=group(scene,...location.toArray())
  const {pane,prepare,invalidate,varnish}=glazing(scene,location)
  const {place,pending,start}=models(()=>{
    // Invalidate the stationary room as each piece arrives.
    api.revision=(api.revision||0)+1
    api.change?.()
  })
  const bounds=new ApartmentBounds(2.98,3.1,.172)
  Object.assign(api,{scene,pane,prepare,invalidate,bounds,enabled:false,shadows:true})
  envelope(p,pane)
  api.sofa=sofa(group(p,-2.267,0,-1.482,pi/2))
  bounds.box(-2.267,-1.482,2.4,1.035,pi/2)


  const bounce=new T.HemisphereLight(0xffedd6,0xcc905c,.86)
  scene.add(bounce)
  const sun=new T.DirectionalLight(0xffe2c6,2.4)
  sun.target.position.copy(location)
  scene.add(sun,sun.target)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-4.74,right:4.74,top:4.74,bottom:-4.74,near:1,far:24})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.00013;sun.shadow.normalBias=.005
  // Emit sky light across the two real openings. Seen at a grazing angle,
  // varnish, brass and leather pick up the shape and width of the glass.
  RectAreaLightUniformsLib.init()
  const windowFill=new T.RectAreaLight(0xe6f5ff,1,5.77,2.58)
  const returnFill=new T.RectAreaLight(0xe6f5ff,1,1.55,2.58)
  windowFill.position.set(0,1.365,-3.174)
  windowFill.rotation.y=pi
  returnFill.position.set(3.06,1.365,-2.237)
  returnFill.rotation.y=pi/2
  p.add(windowFill,returnFill)
  const lantern=furnish(p,place,bounds)
  api.roll=media(p,place)
  bounds.box(2.683,.219,.605,3.145)
  const pool=new T.SpotLight(0xffddb2,3.6,7.1,1.25,.79,2)
  pool.position.set(-.965,1.945,-1.48)
  pool.target.position.set(-1.17,0,-1.39)
  pool.castShadow=true
  pool.shadow.mapSize.set(1536,1536)
  pool.shadow.bias=-.00011;pool.shadow.normalBias=.004
  pool.shadow.radius=4
  p.add(pool,pool.target)
  for(const [x,z] of [[-1.81,1.04],[.29,1.04],[1.48,2.22]]){
    const cone=new T.SpotLight(0xffdba7,2.72,4.5,1.19,.92,2)
    cone.position.set(x,2.713,z)
    cone.target.position.set(x*.96,.1,z)
    p.add(cone,cone.target)
  }
  const accent=new T.SpotLight(0xffd4a4,3.9,3.61,1.15,.96,2)
  accent.position.set(2.11,2.69,-.94)
  accent.target.position.set(2.18,.63,-1.93)
  p.add(accent,accent.target)
  light(p,-2.18,1.65,.18,.68,2.41,0xffb871)
  let direct,windowLux
  const ambientTint=new T.Color(),impactTint=new T.Color(1,.243,.071)
  let baselineRain=0
  api.illuminate=({flash,cover,shower,gust},impact=0)=>{
    api.wind=gust
    sun.intensity=direct*cover
    pane.uniforms.wet.value=Math.min(1,baselineRain*(.71+.29*shower))
    windowFill.intensity=windowLux*cover+flash*3.8+impact*4.6
    windowFill.color.copy(ambientTint).lerp(impactTint,Math.min(1,impact*2.2))
    returnFill.intensity=windowFill.intensity*.69
    returnFill.color.copy(windowFill.color)
  }
  api.light=state=>{
    scene.environment=state.sky
    scene.backgroundIntensity=state.skyPower*.71
    scene.environmentIntensity=Math.min(.205,state.env*.28)
    sun.position.copy(location).add(new T.Vector3(...state.dir).normalize().multiplyScalar(12))
    sun.color.copy(state.sun)
    sun.intensity=direct=state.power*(state.rain||state.snow?.094:.288)
    bounce.intensity=.52-.047*state.dark
    ambientTint.copy(state.hemi)
    windowFill.intensity=windowLux=state.fill*1.81*(1-.83*state.dark)
    lantern.intensity=3.59+.36*state.dark
    pane.uniforms.wet.value=baselineRain=state.rain
    pane.uniforms.night.value=state.dark
    api.shadows=true
  }
  // The envelope, sofa, desk and lighting are usable before the GLBs arrive.
  // Start optional downloads after the low mips and baked shadows have priority.
  const furniture=Promise.allSettled(pending).then(results=>{
    for(const result of results)if(result.status==='rejected'){
      if(!streaming)throw result.reason
      console.warn('Furniture unavailable',result.reason)
    }
    batch(p)
    if(streaming&&results.every(result=>result.status==='fulfilled'))furnitureReady()
    api.shadows=true
    api.change?.()
  })
  if(streaming)batch(p)
  else start()
  api.ready=Promise.all([surfacesReady('apartment'),applyOcclusion(p,1.11,varnish),
    streaming?null:furniture]).then(()=>{
    api.shadows=true
  })
  if(streaming)api.startFurniture=start
  controlsForRoom(api,camera,canvas)
  return api
}
