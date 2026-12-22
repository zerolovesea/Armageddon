import {MathUtils, Spherical, Vector3} from 'three'

// Sample mouse deltas without capturing the pointer. OrbitControls and the
// apartment retain their native drag, wheel, pinch and double-click gestures.
export function createNavigation(canvas,camera,controls,loft){
  const doc=canvas.ownerDocument,win=doc.defaultView
  const hud=doc.getElementById('hud'),more=doc.getElementById('more')
  const reduce=win.matchMedia('(prefers-reduced-motion: reduce)')
  const keys=new Set(),offset=new Vector3(),orbit=new Spherical()
  let hover=true,last=-Infinity,x=0,y=0,dx=0,dy=0
  const locked=()=>doc.pointerLockElement===canvas

  function clearLook(){
    last=-Infinity
    dx=dy=0
  }
  function reset(){
    clearLook()
    keys.clear()
  }
  function nearTools(x,y){
    if(hud.hidden)return false
    // Allow crossing the toolbars and their gaps without disturbing the shot.
    const bottom=win.innerHeight-y,right=win.innerWidth-x
    return (bottom<112&&Math.abs(x-win.innerWidth*.5)<270)||
      (right<260&&y<110)||(!more.hidden&&right<695&&y<245)
  }
  canvas.addEventListener('pointermove',e=>{
    if(locked())return
    if(!hover||e.pointerType!=='mouse'||e.buttons||e.altKey||e.metaKey||
       e.ctrlKey||controls.autoRotate||nearTools(e.clientX,e.clientY)){
      clearLook()
      return
    }
    // Re-anchor on entry, after an idle gap or a window-coordinate jump.
    const mx=e.clientX-x,my=e.clientY-y
    if(e.timeStamp-last<220&&Math.max(Math.abs(mx),Math.abs(my))<320){
      dx+=mx
      dy+=my
    }
    last=e.timeStamp
    x=e.clientX
    y=e.clientY
  })
  canvas.addEventListener('pointerdown',e=>{
    clearLook()
    // Pointer capture is prohibited while locked. Suppress only the attempt
    // to start a drag in that mode, leaving wheel and clicks available.
    if(locked())e.stopImmediatePropagation()
  },true)
  for(const type of ['pointerleave','pointercancel','pointerup','wheel'])
    canvas.addEventListener(type,clearLook,{passive:true})
  doc.addEventListener('mousemove',e=>{
    if(!locked()||e.altKey||controls.autoRotate)return
    dx+=e.movementX
    dy+=e.movementY
  })
  doc.addEventListener('pointerlockchange',()=>{
    clearLook()
    if(locked())loft.stop?.()
  })
  win.addEventListener('blur',reset)
  doc.addEventListener('visibilitychange',reset)
  win.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey){clearLook();return}
    if(e.repeat||e.isComposing||e.target.matches?.('input,textarea,[contenteditable]'))return
    if(e.code==='KeyL'){
      hover=!hover
      clearLook()
      if(locked())doc.exitPointerLock()
    }else if(e.code==='KeyF'||e.code==='Escape'){
      clearLook()
      if(locked())doc.exitPointerLock()
      else if(e.code==='KeyF'){
        // Pointer lock is opt-in. Restricted embeds may decline the request.
        canvas.requestPointerLock?.()?.catch(()=>clearLook())
      }
    }else if(!loft.enabled&&/^Key[WASDQE]$/.test(e.code)){
      if(controls.autoRotate)loft.stop?.()
      keys.add(e.code)
    }
  })
  win.addEventListener('keyup',e=>keys.delete(e.code))

  function update(dt){
    if(controls.autoRotate||doc.hidden)return
    if(!dx&&!dy&&!keys.size)return
    // Short frame-rate independent smoothing, with a finite tail. No drift
    // when the pointer rests, even at an edge of the window.
    const blend=reduce.matches||Math.max(Math.abs(dx),Math.abs(dy))<.12
      ?1:1-Math.exp(-dt*46)
    const mx=dx*blend,my=dy*blend
    dx-=mx
    dy-=my
    const rate=2.25/MathUtils.clamp(win.innerHeight,680,1200)
    if(loft.enabled){
      if(mx||my)loft.look(-mx*rate,-my*rate)
      return
    }
    orbit.setFromVector3(offset.subVectors(camera.position,controls.target))
    orbit.theta-=mx*rate
    orbit.phi=MathUtils.clamp(orbit.phi-my*rate,controls.minPolarAngle,controls.maxPolarAngle)
    if(keys.size){
      const right=keys.has('KeyD')-keys.has('KeyA')
      const ahead=keys.has('KeyW')-keys.has('KeyS')
      const up=keys.has('KeyE')-keys.has('KeyQ')
      const c=Math.cos(orbit.theta),s=Math.sin(orbit.theta)
      offset.set(c*right-s*ahead,up,-s*right-c*ahead).normalize()
      controls.target.addScaledVector(offset,dt*MathUtils.clamp(orbit.radius*.42,2,22))
    }
    // The normal controls.update() that follows applies distance and target
    // bounds, turns the camera toward the target and emits its change event.
    camera.position.setFromSpherical(orbit).add(controls.target)
  }
  return {update,reset}
}
