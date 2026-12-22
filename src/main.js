import {indoorRenderer} from './indoorRender.js'
import {createNavigation} from './navigation.js'
import {createRainImpacts} from './rainImpacts.js'
import {createFront,shortCircuit} from './front.js'
import {createGusts} from './gusts.js'
import {initialSky,loadSky,climate,practicals,cityReflections,lightning,horizon} from './lighting.js'
import {streaming,preview,surfacesReady,refine,onDetail} from './stream.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { BloomEffect,EffectComposer,EffectPass,RenderPass,ToneMappingEffect,ToneMappingMode,SMAAEffect,Effect } from 'postprocessing'
import { N8AOPostPass } from 'n8ao'
import {createVehicles} from './vehicles.js'
import {createStreet} from './street.js'
import {terrain,weatherMaterials} from './ground.js'
import {city} from './architecture.js'
import {flood} from './flood.js'
import {weather} from './weather.js'
import {createFire} from './fire.js'
import {createBridge} from './bridge.js'
import {mount} from './ui.js'
import {scenarios} from './scenarios.js'

const $=id=>document.getElementById(id)
const canvas=$('world')
const context=canvas.getContext('webgl2',{antialias:false,powerPreference:'high-performance'})
if(!context||!context.getExtension('EXT_color_buffer_float')){
  $('loading').textContent='请使用支持 WebGL 2 和浮点渲染的浏览器，并开启硬件加速。'
  throw new Error('WebGL 2 with floating-point render targets is required')
}
const renderer=new T.WebGLRenderer({canvas,context})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene()
scene.fog=new T.FogExp2(0xc9e0e0,.012)
const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.17,700)
const controls=new OrbitControls(camera,canvas)
controls.enableDamping=true
controls.dampingFactor=.09
controls.minDistance=2.5
controls.maxDistance=108
controls.minPolarAngle=.045
controls.maxPolarAngle=Math.PI/2-.024
controls.autoRotateSpeed=.58
controls.zoomSpeed=1.08
controls.rotateSpeed=.68
controls.screenSpacePanning=true
function home(){
  controls.target.set(-.21,1.49,.12)
  camera.position.set(3.95,6.25,27.77)
  controls.update()
}
home()
const sun=new T.DirectionalLight(0xffdfbd,3.7),hemi=new T.HemisphereLight(0xceddf0,0x948679,1.32)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:2,far:245})
sun.shadow.mapSize.set(4096,4096)
sun.shadow.normalBias=.037
sun.shadow.bias=-.00018
scene.add(sun,hemi)
const lightFlash=lightning(scene)
const skyHaze=horizon(scene)
const loft={enabled:false}
let navigation
const cull=city(scene)
const ground=terrain(scene)
const front=createFront()
const bend=createGusts(scene)
const arc=shortCircuit(scene)
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let horde,hordeTask,loftTask,loftReady=false,started=false
const fleet=createVehicles(),street=createStreet()
scene.add(street,fleet,createBridge())
const lightStreet=practicals(scene,street,fleet)
const atmosphere=weather(scene)
const fire=createFire()
scene.add(fire)
const water=flood(scene,sun)
const contacts=createRainImpacts(scene)
const dress=weatherMaterials(scene)
let captureSky,reflect=true

const grade=new T.Uniform(new T.Vector3(1,1,1)), heat=new T.Uniform(0)
const film=new Effect('Print',`
  uniform vec3 grade;
  uniform float heat;
  void mainUv(inout vec2 uv){
    uv.x += heat*0.00071*sin(uv.y*278.+time*3.+sin(uv.x*20.))*
      cos(uv.y*70.-time+uv.x*21.)*smoothstep(.2,.6,uv.y);
  }
  void mainImage(const in vec4 color,const in vec2 uv, out vec4 outputColor){
    vec2 c=uv-.5;
    vec3 light=color.rgb*grade;
    float g=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
    light=pow(max(light,vec3(.0001)),vec3(1.075))*1.12;
    light*=1.07-.88*dot(c,c);
    outputColor=vec4(light+(g-.5)*.006,1.);
  }`,{uniforms:new Map([['grade',grade],['heat',heat]])})
const composer=new EffectComposer(renderer,{frameBufferType:T.HalfFloatType})
const outdoors=new RenderPass(scene,camera)
composer.addPass(outdoors)
const indoors=new RenderPass(new T.Scene(),camera)
indoors.enabled=false
composer.addPass(indoors)
const ao=new N8AOPostPass(scene,camera,innerWidth,innerHeight)
Object.assign(ao.configuration,{gammaCorrection:false,aoRadius:1.55,distanceFalloff:.8,intensity:3.72,halfRes:true,aoSamples:10,denoiseSamples:5,denoiseIterations:1,transparencyAware:false})
composer.addPass(ao)
const bloom=new BloomEffect({intensity:.24,luminanceThreshold:.91,luminanceSmoothing:.48,mipmapBlur:true,radius:.73})
composer.addPass(new EffectPass(camera,bloom,film,new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})))
composer.addPass(new EffectPass(camera,new SMAAEffect()))
let quality=1, ev=0, dirty=true
let screenshot,restoreScale=false
// High-DPI displays can spend most of the frame shading sub-pixels. Step
// down only on sustained misses. The detail preset and exports stay fixed.
const mobile=matchMedia('(pointer: coarse)').matches
const levels=mobile?[650000,910000,1280000]:[1040000,1590000,2360000]
let tier=2,slowFrames=0,fastFrames=0,ignoreFrames=35
function adapt(dt){
  if(paused||screenshot||quality!==1||dt<=0)return
  if(ignoreFrames>0){ignoreFrames--;return}
  slowFrames=Math.max(0,slowFrames+(dt>.026?1:-.74))
  fastFrames=dt<.020?fastFrames+1:Math.max(0,fastFrames-30)
  if(tier>0&&slowFrames>=47){
    tier--
  }else if(tier<2&&fastFrames>560){
    tier++
  }else return
  resize()
}
function resize(){
  ignoreFrames=24
  slowFrames=fastFrames=0
  dirty=true
  camera.aspect=innerWidth/innerHeight
  camera.fov=indoors.enabled?loft.fov():camera.aspect<.95?63:48
  camera.updateProjectionMatrix()
  const pixels=innerHeight*innerWidth
  const sharp=quality>1||!!screenshot
  const cap=sharp?(mobile?3100000:7500000):quality<1?(mobile?590000:940000):levels[tier]
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt(3600000/pixels))
  const dpr=Math.min((screenshot?Math.max(1,quality):quality)*ratio,2.4,Math.sqrt(cap/pixels))
  if(renderer.getPixelRatio()===dpr&&canvas.width===Math.floor(innerWidth*dpr)&&canvas.height===Math.floor(innerHeight*dpr))return
  renderer.setPixelRatio(dpr)
  renderer.setSize(innerWidth,innerHeight,false)
  composer.setSize(innerWidth,innerHeight,false)
}
window.addEventListener('resize',resize)
resize()
let active=0, height=1.02, paused=false, time=0, hour=-1, skyMode="auto", state
function loadHorde(){
  if(!hordeTask)hordeTask=import('./horde.js').then(async({createHorde})=>{
    const group=createHorde()
    await group.userData.ready
    horde=group
    horde.visible=scenarios[active].id==='zombie'
    scene.add(horde)
    if(horde.visible)renderer.shadowMap.needsUpdate=dirty=true
  }).catch(error=>{hordeTask=null;throw error})
  return hordeTask
}

function loadLoft(){
  if(!loftTask){
    preview('apartment')
    preview('shadows')
    loftTask=import('./loft.js').then(async({createLoft})=>{
      if(!loft.scene)createLoft(camera,canvas,loft)
      await loft.ready
      indoors.scene=loft.scene
      indoors.render=indoorRenderer(scene,loft,camera,()=>quality>1||!!screenshot)
      loftReady=true
    }).catch(error=>{loftTask=null;throw error})
  }
  return loftTask
}

function refineView(){
  refine(scenarios[active].id,indoors.enabled)
  if(state.skyReady)return
  const key=state.skyKey
  loadSky(key).then(sky=>{
    // The viewer may have switched weather again during the request.
    if(state.skyKey!==key||state.skyReady)return
    state.skyReady=true
    scene.environment=scene.background=state.sky=sky
    if(indoors.enabled)loft.light(state)
    reflect=dirty=true
  }).catch(error=>console.warn('Keeping current sky',error))
}

function setScene(index){
  active=index
  dirty=true
  const s=scenarios[index]
  state=climate(s,hour,skyMode)
  sun.position.set(...state.dir).normalize().multiplyScalar(110)
  sun.intensity=state.power
  sun.color.copy(state.sun)
  hemi.color.copy(state.hemi)
  hemi.intensity=state.fill
  scene.environment=scene.background=state.sky
  scene.backgroundRotation.y=scene.environmentRotation.y=Math.atan2(state.dir[2],state.dir[0])-.62
  scene.environmentIntensity=state.env
  scene.backgroundIntensity=state.skyPower
  scene.fog.color.copy(state.fog)
  scene.fog.density=state.density
  skyHaze(state)
  lightStreet(state.dark)
  grade.value.set(...state.grade).lerp(new T.Vector3(1,1,1),indoors.enabled?.87:.02).multiplyScalar(2**ev)
  heat.value=s.id==='heat'&&!indoors.enabled?1:0
  reflect=true
  if(indoors.enabled)loft.light(state)
  if(horde)horde.visible=s.id==='zombie'
  else if(s.id==='zombie')loadHorde().catch(error=>console.warn('Crowd unavailable',error))
  if(started)refineView()
  fire.userData.mode=s.id
  fleet.userData.flooded(s.id==='flood',height)
  ground(s.id)
  dress(s.id,height,state)
  water.set(s.id,height,state)
  renderer.shadowMap.needsUpdate=true
}
let last=performance.now(),rumble,lastShadow=0
const clampDelta=new T.Vector3()
const minTarget=new T.Vector3(-38,.1,-38),maxTarget=new T.Vector3(38,35,38)
let restoreView=null
function room(on){
  if(on===indoors.enabled)return
  navigation?.reset()
  outdoors.enabled=!on
  indoors.enabled=on
  controls.enabled=!on
  loft.enabled=on
  if(on){
    restoreView=[camera.position.clone(),controls.target.clone()]
    loft.light(state)
    loft.enter()
  }else if(restoreView){
    camera.position.copy(restoreView[0])
    controls.target.copy(restoreView[1])
    controls.update()
  }
  refineView()
  ao.configuration.aoRadius=on?.43:1.55
  ao.configuration.intensity=on?2.67:3.72
  camera.near=on?.048:.17
  resize()
  grade.value.set(...state.grade).lerp(new T.Vector3(1,1,1),on?.87:.02).multiplyScalar(2**ev)
  heat.value=scenarios[active].id==='heat'&&!on?1:0
}
function chooseCamera(n){
  navigation?.reset()
  if(indoors.enabled)room(false)
  controls.maxPolarAngle=Math.PI/2-.024
  controls.enableDamping=false
  controls.update()
  if(n===0)home()
  if(n===1){
    controls.target.set(.74,2.35,3.58)
    camera.position.set(2.35,Math.max(2.53,height+.87),19.95)
  }
  if(n===2){
    controls.target.set(0,.53,.12)
    camera.position.set(17,49,26)
  }
  controls.update()
  controls.enableDamping=true
}
function initUI(){
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  const seatHit=e=>{
    pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    ray.setFromCamera(pointer,camera)
    return ray.intersectObject(loft.sofa,true).length>0
  }
  const stop=mount({
    seatHit,connectThunder:fn=>{rumble=fn},scene:setScene,active:()=>active,camera:chooseCamera,
    prepareRoom:()=>loftReady?null:loadLoft(),room,look:n=>loft.view(n),project:()=>loft.project(),clock:t=>{hour=t;setScene(active)},weather:w=>{skyMode=w;setScene(active)},
    pause:on=>{paused=on},
    rotate:on=>{controls.autoRotate=on},
    exposure:value=>{dirty=true;ev=value;grade.value.set(...state.grade).lerp(new T.Vector3(1,1,1),indoors.enabled?.87:.02).multiplyScalar(2**ev)},
    water:value=>{height=value;setScene(active)},
    quality:n=>{quality=[.74,1,1.5][n];ao.enabled=n!==0;resize()},
    capture:name=>{screenshot=name}
  })
  loft.change=()=>{dirty=true}
  loft.stop=stop
  navigation=createNavigation(canvas,camera,controls,loft)
  loft.resetLook=navigation.reset
  controls.addEventListener('start',stop)
  controls.addEventListener('change',()=>{dirty=true})
  // Select actual solid geometry, bypassing precipitation and transparent smoke.
  const focusables=[]
  scene.traverse(obj=>{
    if(obj.isMesh&&(obj.material?.isMeshStandardMaterial||obj.isWater))focusables.push(obj)
  })
  canvas.addEventListener('dblclick',e=>{
    if($('hud').hidden||indoors.enabled)return
    pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
    ray.setFromCamera(pointer,camera)
    const isVisible=obj=>obj.visible&&(!obj.parent||isVisible(obj.parent))
    const hit=ray.intersectObjects(focusables.filter(isVisible),false)[0]
    if(!hit||hit.distance<controls.minDistance||hit.point.y>35||Math.max(Math.abs(hit.point.x),Math.abs(hit.point.z))>38)return
    stop()
    controls.target.copy(hit.point)
    controls.update()
  })
}
function saveImage(title){
  canvas.toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a')
    a.download='Armageddon-'+title+'.png'
    a.href=URL.createObjectURL(blob)
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
}
function tick(now){
  requestAnimationFrame(tick)
  if(document.hidden)return
  const dt=Math.min(.075,(now-last)*.001)
  last=now
  adapt(dt)
  if(!paused)time+=dt
  navigation.update(dt)
  if(indoors.enabled){
    loft.update(dt,controls.autoRotate,paused)
  }else{
    const dist=controls.getDistance()
    // A wide orbit must clear the outer city blocks. Near the junction the camera
    // is free to descend to the water or street, even at a low viewing angle.
    controls.maxPolarAngle=Math.PI/2-.024-1.08*T.MathUtils.smoothstep(dist,40,96)
    controls.update(dt)
    clampDelta.copy(controls.target)
    controls.target.clamp(minTarget,maxTarget)
    camera.position.add(clampDelta.subVectors(controls.target,clampDelta))
    camera.position.y=Math.max(camera.position.y,active===0?height+.42:.6)
    camera.lookAt(controls.target)
  }
  if(paused&&!dirty&&!screenshot)return
  dirty=false
  const distance=indoors.enabled?25:controls.getDistance()
  scene.fog.density=state.density*T.MathUtils.lerp(1,.35,T.MathUtils.smoothstep(distance,31,96))
  cull(camera,indoors.enabled?camera.position:controls.target)
  if(horde?.visible){
    horde.userData.update(time)
    if(time-lastShadow>.24){renderer.shadowMap.needsUpdate=true;lastShadow=time}
  }
  const id=scenarios[active].id
  const frontNow=front(time,state,id,reduceMotion.matches)
  if(frontNow.thunder)rumble()
  scene.fog.density*=1+(frontNow.shower-.86)*(state.windy?.54:.19)
  contacts(time,id,state,height,frontNow,camera)
  const impact=atmosphere(time,id,state,camera,height,frontNow)
  bend(time,frontNow.gust,state,id,height)
  arc(frontNow,reduceMotion.matches)
  lightStreet(state.dark,frontNow.power,frontNow.pole)
  lightFlash(time,state,sun,hemi,frontNow)
  if(indoors.enabled){
    const pulse=reduceMotion.matches?0:impact
    loft.illuminate(frontNow,pulse)
    loft.cover=frontNow.cover
    loft.burst=frontNow.flash+pulse
  }
  fire.userData.update(time,frontNow.gust)
  water.update(time,frontNow.gust,frontNow.power,frontNow.flash)
  if(reflect){captureSky();reflect=false}
  if(restoreScale||screenshot){
    restoreScale=false
    resize()
  }
  composer.render(paused?0:dt)
  if(screenshot){saveImage(screenshot);screenshot=null;restoreScale=dirty=true}
}
async function init(){
  await Promise.all([initialSky(),surfacesReady('street'),
    ...(streaming?[]:[loadHorde(),loadLoft()])])
  captureSky=cityReflections(renderer,scene,fleet)
  setScene(0)
  initUI()
  tick(performance.now())
  document.body.classList.add('ready')
  if(streaming){
    // Keep the reflection probes in sync without recapturing six faces for
    // every JPEG as it arrives.
    let streetTimer,roomTimer
    onDetail(view=>{
      dirty=true
      if(view!=='street'){
        clearTimeout(roomTimer)
        roomTimer=setTimeout(()=>{loft.shadows=dirty=true},240)
      }else{
        clearTimeout(streetTimer)
        streetTimer=setTimeout(()=>{reflect=dirty=true},420)
      }
    })
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      started=true
      refineView()
    }))
  }
  if(import.meta.env.DEV)window.preview={setScene,camera,controls,renderer,scene,ao,home,loft,room,chooseCamera}
}
init().catch(e=>{console.error(e);$('loading').textContent='场景加载失败，请刷新重试'})
