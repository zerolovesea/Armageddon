import * as T from 'three'
import {Water} from 'three/addons/objects/Water.js'
import {tex} from './utils.js'
import {floodDrift} from './floodDrift.js'
import {scatter} from './ground.js'
import {vehicleObstacles} from './vehicles.js'

function contactTexture(){
  const c=document.createElement('canvas');c.width=c.height=1024
  const ctx=c.getContext('2d')
  ctx.scale(8,8);ctx.translate(64,64)
  ctx.fillStyle='black';ctx.fillRect(-64,-64,128,128)
  ctx.lineWidth=.19;ctx.shadowColor='white';ctx.shadowBlur=9;ctx.strokeStyle='white'
  for(const {x,z,w,l,yaw} of vehicleObstacles){
    ctx.save();ctx.translate(x,z);ctx.rotate(-yaw)
    ctx.beginPath();ctx.roundRect(-w*.48,-l*.47,w*.96,l*.94,.35);ctx.stroke();ctx.restore()
  }
  for(const x of [-1,1])for(const z of [-1,1]){
    ctx.strokeRect(x*12,z*12,x*60,z*60)
    ctx.beginPath();ctx.arc(x*9.25,z*9.25,.25,0,Math.PI*2);ctx.stroke()
  }
  const t=new T.CanvasTexture(c)
  t.flipY=false
  return t
}
export function flood(scene,sun){
  const root=new T.Group(), debris=new T.Group()
  root.add(debris);scene.add(root)
  scatter(debris,true)
  const drift=floodDrift(root)
  // Preserve the exact 1.25 m wave grid near the junction. Spread only the
  // outer 12 rows over the distant streets instead of shading 205k triangles.
  const sheet=new T.PlaneGeometry(130,130,104,104)
  const points=sheet.attributes.position
  const stretch=x=>x+Math.sign(x)*135*(Math.max(0,Math.abs(x)-50)/15)**2
  for(let i=0;i<points.count;i++)points.setXY(i,stretch(points.getX(i)),stretch(points.getY(i)))
  const water=new Water(sheet,{
    textureWidth:1024,textureHeight:640,waterNormals:tex('wave'),
    sunDirection:sun.position.clone().normalize(),sunColor:0xffedcd,waterColor:0x2c4949,
    distortionScale:1.94,fog:true
  })
  root.add(water)
  water.rotation.x=-Math.PI/2
  const m=water.material
  m.uniforms.wakeMap={value:drift.wakes}
  m.uniforms.exposureWater={value:1}
  m.uniforms.contactMap={value:contactTexture()}
  m.vertexShader=m.vertexShader.replace('mirrorCoord = modelMatrix * vec4( position, 1.0 );',`
    vec3 p=position;
    p.z+=sin(p.x*.83+p.y*1.2+time*1.8)*.036+cos(p.y*1.75-p.x*.23+time*2.4)*.026
      +cos(p.x*3.25+p.y*1.82-time*2.09)*.017;
    mirrorCoord = modelMatrix * vec4( p, 1.0 );
  `).replace('modelViewMatrix * vec4( position, 1.0 )','modelViewMatrix * vec4( p, 1.0 )')
  m.fragmentShader='uniform sampler2D wakeMap,contactMap; uniform float exposureWater;\n'+m.fragmentShader
    .replace('worldPosition.xz * size','worldPosition.xz * vec2(5.,8.)')
    .replace('vec3( 1.5, 1.0, 1.5 )','vec3( 1.12, 1.0, 1.21 )')
    .replace('float distance = length(worldToEye);', `
       float distance = length(worldToEye);
       vec2 ripple=texture2D(normalSampler,(worldPosition.xz+vec2(.044,-.19)*time)*vec2(.26,.47)).xy-.5;
       surfaceNormal=normalize(surfaceNormal+vec3(ripple.x,0.,ripple.y)*.29);
    `)
    .replace('100.0, 2.0, 0.5','178.0, 1.5, 0.5')
    .replace('float rf0 = 0.3;', 'float rf0 = 0.155;')
    .replace('vec3 outgoingLight = albedo;',`
      vec2 uv = worldPosition.xz;
      float nearBody=texture2D(contactMap,(uv+surfaceNormal.xz*1.65)/128.+.5).r;
      float streaks=texture2D(normalSampler,uv*vec2(.04,.12)-vec2(time*.008,time*.083)).r;
      float froth=texture2D(normalSampler,uv*vec2(.47,.64)-vec2(.01,.11)*time).g;
      float pulse=sin(uv.x*4.+uv.y*4.4+noise.y*6.1+time*1.1)*.047;
      float foam=smoothstep(.55,1.,nearBody*.97+streaks*.43+froth*.32+pulse);
      vec2 wake=texture2D(wakeMap,(uv+surfaceNormal.xz*.33)/64.+.5).rg;
      foam=max(foam,wake.r*(.48+froth));
      float shade=.33+.67*getShadowMask();
      vec3 base=waterColor*(.29+shade*.7+noise.x*.74+froth*.13);
      vec3 reflected=reflectionSample*vec3(.96,1.,1.03)*1.13;
      float peak=max(max(reflected.r,reflected.g),reflected.b);
      reflected/=1.+.39*max(0.,peak-.45);
      vec3 outgoingLight=mix(base,reflected,.18+reflectance*.83)+specularLight*shade
        +pow(max(0.,noise.x+.21),4.)*shade*.5;
      outgoingLight=mix(outgoingLight,vec3(.59,.68,.66)*(.6+streaks*.7),foam*(.49+froth*.68));
      outgoingLight=mix(outgoingLight,reflected*.55+(outgoingLight-reflected*(.18+reflectance*.83))*.21,1.-exposureWater);
      outgoingLight*=1.-wake.g*.75;
    `)
  // A stationary camera can reuse its reflection while the normal field keeps flowing.
  const lastView=new T.Vector3(),lastEye=new T.Vector3(),heading=new T.Vector3()
  let lastZoom=-1,age=0
  let dirty=true,lastLight=-1
  const renderReflection=water.onBeforeRender
  water.onBeforeRender=function(renderer,scene,camera,...rest){
    // The mirror uses world-space projective texture coordinates, so its
    // previous image still lines up between small changes in viewing angle.
    const zoom=camera.projectionMatrix.elements[5]
    heading.setFromMatrixColumn(camera.matrixWorld,2)
    const move=lastEye.distanceToSquared(camera.position)
    const tilt=1-heading.dot(lastView)
    const changed=move>1e-9||tilt>1e-9||Math.abs(lastZoom-zoom)>1e-5
    if(!dirty&&move<.49&&tilt<.0013&&Math.abs(zoom-lastZoom)<.065){
      if(!changed||age<.135)return
    }
    age=0
    // A cached mirror must not leave ghost trails behind passing objects.
    drift.group.visible=false
    renderReflection.call(this,renderer,scene,camera,...rest)
    drift.group.visible=true
    lastEye.copy(camera.position);lastView.copy(heading);lastZoom=zoom;dirty=false
  }
  return {
    set(mode,height,state){
      m.uniforms.exposureWater.value=1-(state?.dark||0)*.93
      root.visible=mode==='flood'
      root.position.y=height
      m.uniforms.sunDirection.value.copy(sun.position).normalize()
      m.uniforms.sunColor.value.copy(sun.color).multiplyScalar(Math.min(1,sun.intensity*.155))
      dirty=true
    },
    update(t,gust=0,power=1,flash=0){
      // Refresh planar illumination as the ruined grid dims or a bolt lands.
      const exposure=Math.round(power*3)+4*Math.round(flash*3)
      if(lastLight!==exposure){dirty=true;lastLight=exposure}
      age+=Math.max(0,t-m.uniforms.time.value)
      if(root.visible)drift.update(t,gust)
      m.uniforms.time.value=t
      debris.position.y=.021*Math.sin(t*2)
      debris.position.z=.38*Math.sin(t*.39)
    }
  }
}
