import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// The city and the moving water on the glass stay live while a resting
// camera can reuse the furniture's linear HDR image and its depth buffer.
export function indoorRenderer(city,loft,camera,sharp){
  const street=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
  const room=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)})
  const panes=new T.Scene(),glass=[]
  loft.scene.updateMatrixWorld(true)
  loft.scene.traverse(o=>{if(o.material===loft.pane)glass.push(o)})
  for(const o of glass)panes.attach(o)
  const blit=new FullScreenQuad(new T.ShaderMaterial({
    uniforms:{room:{value:room.texture},depth:{value:room.depthTexture}},
    depthFunc:T.AlwaysDepth,
    vertexShader:'varying vec2 pixel;void main(){pixel=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 pixel;
      uniform sampler2D room,depth;
      void main(){
        gl_FragDepth=texture2D(depth,pixel).x;
        gl_FragColor=texture2D(room,pixel);
      }`
  }))
  const pose=new T.Matrix4(),projection=new T.Matrix4(),clip=new T.Matrix4()
  const frustum=new T.Frustum(),corner=new T.Vector3()
  const windows=glass.map(g=>{
    g.geometry.computeBoundingBox()
    return {g,box:g.geometry.boundingBox.clone().applyMatrix4(g.matrixWorld)}
  })
  function windowBounds(w,h){
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    let xmin=1,xmax=-1,ymin=1,ymax=-1
    for(const {g,box} of windows){
      if(!frustum.intersectsBox(box))continue
      for(let i=0;i<4;i++){
        corner.set(i%2-.5,(i>>1)-.5,0).applyMatrix4(g.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        if(corner.z>=-camera.near){
          street.scissor.set(0,0,w,h)
          return true
        }
        corner.applyMatrix4(camera.projectionMatrix)
        xmin=Math.min(xmin,corner.x);xmax=Math.max(xmax,corner.x)
        ymin=Math.min(ymin,corner.y);ymax=Math.max(ymax,corner.y)
      }
    }
    if(xmax<=xmin||ymax<=ymin)return false
    const mist=loft.pane.uniforms.wet.value>.01||loft.pane.uniforms.hasWater.value
    const margin=mist?.18:.01
    const x=Math.max(0,Math.floor(w*(.5+.5*xmin-margin)))
    const y=Math.max(0,Math.floor(h*(.5+.5*ymin-margin)))
    const right=Math.min(w,Math.ceil(w*(.5+.5*xmax+margin)))
    const top=Math.min(h,Math.ceil(h*(.5+.5*ymax+margin)))
    street.scissor.set(x,y,right-x,top-y)
    return true
  }
  let cover=-1,burst=-1,changing=false,pending=false,revision
  return (renderer,target)=>{
    const {width:w,height:h}=target
    const scale=sharp()?1:.94
    const sw=Math.round(w*scale),sh=Math.round(h*scale)
    camera.updateMatrixWorld()
    street.setSize(sw,sh)
    street.scissorTest=true
    const visible=windowBounds(sw,sh)
    if(visible){
      renderer.setRenderTarget(street)
      renderer.clear()
      if(pending)renderer.shadowMap.needsUpdate=true
      renderer.render(city,camera)
      pending=false
    }else pending||=renderer.shadowMap.needsUpdate
    if(loft.shadows)renderer.shadowMap.needsUpdate=true
    loft.prepare(renderer,target,loft.shadows,camera,loft.wind,street.texture,visible)
    const moved=!pose.equals(camera.matrixWorld)||!projection.equals(camera.projectionMatrix)
    const redraw=moved||revision!==loft.revision||loft.shadows||loft.moving||changing||room.width!==w||room.height!==h||
      Math.abs(cover-loft.cover)>.023||Math.abs(burst-loft.burst)>.008
    if(redraw){
      room.setSize(w,h)
      renderer.setRenderTarget(room)
      renderer.clear()
      renderer.render(loft.scene,camera)
      pose.copy(camera.matrixWorld)
      projection.copy(camera.projectionMatrix)
      cover=loft.cover;burst=loft.burst
      revision=loft.revision
      changing=loft.moving
      loft.shadows=false
    }
    renderer.setRenderTarget(target)
    renderer.clear()
    blit.render(renderer)
    if(visible)renderer.render(panes,camera)
  }
}
