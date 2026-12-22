import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {createNavigation} from '../src/navigation.js'

function setup(inside=true){
  const win=Object.assign(new EventTarget(),{
    innerWidth:1440,innerHeight:900,matchMedia:()=>({matches:false})
  })
  const doc=Object.assign(new EventTarget(),{
    defaultView:win,getElementById:id=>({hidden:id==='more'})
  })
  const canvas=Object.assign(new EventTarget(),{ownerDocument:doc})
  const dispatch=(target,type,fields={})=>target.dispatchEvent(Object.assign(new Event(type),fields))
  const lock=value=>{
    doc.pointerLockElement=value
    dispatch(doc,'pointerlockchange')
  }
  canvas.requestPointerLock=()=>lock(canvas)
  doc.exitPointerLock=()=>lock(null)
  const camera=new PerspectiveCamera()
  camera.position.set(0,5,11)
  const controls={target:new Vector3(),minPolarAngle:.045,maxPolarAngle:1.52}
  const loft={enabled:inside,yaw:0,pitch:0,
    look(x,y){this.yaw+=x;this.pitch+=y},stop(){controls.autoRotate=false}}
  const nav=createNavigation(canvas,camera,controls,loft)
  return {canvas,doc,win,nav,camera,controls,loft,dispatch,
    move:(clientX,clientY,fields={})=>dispatch(canvas,'pointermove',{
      pointerType:'mouse',clientX,clientY,...fields
    }),
    key:(code,type='keydown')=>dispatch(win,type,{code}),
    step:(fps=60)=>{for(let i=0;i<fps;i++)nav.update(1/fps)}
  }
}

test('hover look turns immediately, integrates at different frame rates and stops',()=>{
  for(const fps of [24,60,120]){
    const {loft,move,nav,step}=setup()
    move(300,400)
    move(380,360)
    nav.update(1/fps)
    assert.ok(loft.yaw<0&&loft.pitch>0)
    step(fps)
    assert.ok(Math.abs(loft.yaw+.2)<1e-7&&Math.abs(loft.pitch-.1)<1e-7)
    const final=loft.yaw
    step(fps)
    assert.equal(loft.yaw,final)
  }
})

test('normal drags, touch, toolbar entry and Alt do not apply a second rotation',()=>{
  const {canvas,move,step,loft,key,dispatch}=setup()
  move(600,400)
  for(const options of [{buttons:1},{buttons:2},{pointerType:'touch'},{altKey:true}]){
    move(750,470,options)
    move(600,400)
    step()
  }
  move(1250,200)
  move(1300,95)
  move(1250,200)
  dispatch(canvas,'pointerleave')
  move(1040,240)
  key('KeyL')
  move(1110,260)
  move(1180,360)
  step()
  assert.equal(loft.yaw,0)
  key('KeyL')
  move(1160,340)
  move(1140,320)
  step()
  assert.ok(loft.yaw>0)
})

test('opt-in infinite look uses locked movement only and Escape releases the mouse',()=>{
  const {key,doc,canvas,move,loft,dispatch,step}=setup()
  key('KeyF')
  assert.equal(doc.pointerLockElement,canvas)
  move(560,390)
  move(780,430)
  dispatch(doc,'mousemove',{movementX:100,movementY:0})
  step()
  assert.ok(Math.abs(loft.yaw+.25)<1e-7)
  key('Escape')
  assert.equal(doc.pointerLockElement,null)
  const final=loft.yaw
  dispatch(doc,'mousemove',{movementX:100,movementY:20})
  step()
  assert.equal(loft.yaw,final)
})

test('orbit preserves distance, bounds pitch, and camera-relative keys pan the target',()=>{
  const {camera,controls,win,move,dispatch,key,step}=setup(false)
  const d=camera.position.length()
  move(320,490)
  move(432,200)
  step()
  assert.ok(camera.position.x<0)
  assert.ok(Math.abs(camera.position.y/d-Math.cos(controls.maxPolarAngle))<1e-7)
  const eye=camera.position.clone()
  key('KeyW')
  key('KeyE')
  step()
  assert.ok(controls.target.x>0&&controls.target.y>0&&controls.target.z<0)
  assert.ok(camera.position.clone().sub(controls.target).distanceTo(eye)<1e-7)
  const target=controls.target.clone()
  dispatch(win,'blur')
  step()
  assert.ok(controls.target.equals(target))
})

test('automatic orbit and view changes discard queued angular input',()=>{
  const {controls,loft,move,step,nav}=setup()
  controls.autoRotate=true
  move(300,400)
  move(460,400)
  step()
  controls.autoRotate=false
  step()
  assert.equal(loft.yaw,0)
  move(300,400)
  move(400,400)
  nav.reset()
  step()
  assert.equal(loft.yaw,0)
})
