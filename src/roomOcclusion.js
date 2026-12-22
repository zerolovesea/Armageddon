import * as T from 'three'
import {surface,surfacesReady} from './stream.js'
import {planes} from '../scripts/bake/planes.js'

// Only annotated receiver materials read the bake. Using position keeps each
// board's UVs available for its finish and avoids coplanar shadow geometry.
export async function applyOcclusion(root,strength,probe){
  const materials=new Set()
  const center=root.getWorldPosition(new T.Vector3())
  root.traverse(obj=>{
    const m=obj.material
    if(m?.userData?.aoPlane)materials.add(m)
  })
  for(const m of materials){
    const name=m.userData.aoPlane
    const {origin,u,v}=planes[name]
    const [texture,sky]=[name,name+'-sky'].map(id=>{
      const texture=surface('/bake/'+id+'.jpg','shadows')
      texture.flipY=false
      texture.anisotropy=8
      return texture
    })
    const timber=['floor','coffee','desk'].includes(name)
    const axis=arr=>new T.Vector3(...arr).divideScalar(new T.Vector3(...arr).lengthSq())
    const base=m.onBeforeCompile,key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'-room-visibility-'+timber
    m.onBeforeCompile=function(shader,renderer){
      base.call(this,shader,renderer)
      Object.assign(shader.uniforms,{
        skyVisibility:{value:sky},roomVisibility:{value:texture},roomStrength:{value:strength},
        roomOrigin:{value:center.clone().add(new T.Vector3(...origin))},
        roomU:{value:axis(u)},roomV:{value:axis(v)}
      })
      if(timber)Object.assign(shader.uniforms,probe)
      const lit=T.ShaderChunk.lights_fragment_begin.replace(
        'rectAreaLight = rectAreaLights[ i ];',
        'rectAreaLight = rectAreaLights[ i ]; rectAreaLight.color *= UNROLLED_LOOP_INDEX < 2 ? windowExposure : 1.;')
      shader.fragmentShader=`
        uniform sampler2D roomVisibility,skyVisibility;
        ${timber?'uniform samplerCube roomProbe; uniform vec3 roomEye;':''}
        uniform float roomStrength;
        uniform vec3 roomOrigin,roomU,roomV;
      `+shader.fragmentShader.replace('#include <lights_fragment_begin>',`
        vec3 roomP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz-roomOrigin;
        vec2 roomUV=vec2(dot(roomP,roomU),dot(roomP,roomV));
        float windowExposure=.066+.934*texture2D(skyVisibility,roomUV).r;
        ${lit}
      `).replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        float occlusion=clamp(roomStrength*(1.-texture2D(roomVisibility,roomUV).r),0.,.96);
        reflectedLight.indirectDiffuse*=1.-occlusion;
        reflectedLight.directDiffuse*=1.-occlusion*.78;
        reflectedLight.indirectSpecular*=1.-occlusion*.82;
        reflectedLight.directSpecular*=1.-occlusion*.52;
      `)
      if(timber)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Trace the reflected ray from this point on the board to the room
        // envelope, then filter the real room capture by the finish roughness.
        vec3 surface=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 V=normalize(cameraPosition-surface);
        vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
        vec3 local=surface-roomEye;
        vec3 dir=reflect(-V,N);
        vec3 bounds=sign(dir)*vec3(2.98,1.39,3.10)+vec3(0.,-.26,.31);
        vec3 leave=(bounds-local)/(dir+vec3(.00001));
        float path=max(.01,min(leave.x,min(leave.y,leave.z)));
        vec3 projected=local+path*dir;
        float rough=clamp(roughnessFactor,.3,.86);
        vec3 reflection=textureLod(roomProbe,projected,1.2+rough*6.8).rgb;
        float f=.046+.57*pow(1.-max(0.,dot(N,V)),5.);
        float seal=(1.-.91*rough)*(.14+.86*max(0.,N.y));
        outgoingLight=mix(outgoingLight,reflection,f*seal*(1.-occlusion)*1.31);
        #include <opaque_fragment>
      `)
    }
    m.needsUpdate=true
  }
  await surfacesReady('shadows')
}
