import {wetGlass} from './runoff.js'
import * as T from 'three'

// Sample the exterior target directly. The room-only cube supplies reflections.
export function glazing(scene,origin){
  const cube=new T.WebGLCubeRenderTarget(384,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const probe=new T.CubeCamera(.06,16,cube)
  const eye=new T.Vector3(0,1.65,-.31)
  probe.position.copy(origin).add(eye)
  const drops=wetGlass(origin)
  const uniforms={
    field:{value:null},hasWater:{value:false},
    seconds:{value:0},wet:{value:0},night:{value:0},
    room:{value:cube.texture},center:{value:origin},probeAt:{value:eye},
    street:{value:null},size:{value:new T.Vector2()}
  }
  const pane=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 pos,planeNormal;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        planeNormal=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec3 pos,planeNormal;
      uniform float night;
      uniform bool hasWater;
      uniform sampler2D field;
      uniform sampler2D street;
      uniform samplerCube room;
      uniform vec3 center,probeAt;
      uniform vec2 size;
      void main(){
        vec3 local=pos-center;
        vec2 uv=gl_FragCoord.xy/size;
        vec3 incident=normalize(pos-cameraPosition);
        vec3 reflection=reflect(incident,planeNormal);
        vec3 farWall=sign(reflection)*vec3(2.978,1.388,3.098);
        vec3 distanceToWall=(farWall-local+vec3(0.,1.39,0.))/(reflection+vec3(.00001));
        float path=min(distanceToWall.x,min(distanceToWall.y,distanceToWall.z));
        vec3 sampleDir=local+reflection*path-probeAt;
        vec3 outside=texture2D(street,uv).rgb;
        // At arm's length the city stays in focus. Lean right up against
        // the pane and the focus plane shifts to the curved bead surfaces.
        float closeFocus=1.-smoothstep(.24,.61,dot(cameraPosition-pos,planeNormal));
        if(hasWater&&closeFocus>.002){
          vec2 radius=vec2(size.y/size.x,1.)*.0032*closeFocus;
          vec3 soft=outside;
          for(int i=0;i<10;i++){
            float a=float(i)*2.39996;
            vec2 offset=vec2(cos(a),sin(a))*sqrt(.1*float(i)+.1);
            soft+=texture2D(street,uv+radius*offset).rgb;
          }
          outside=mix(outside,soft/11.,smoothstep(0.,.66,closeFocus));
        }
        vec3 reflected=textureCube(room,sampleDir,1.1).rgb;
        float facing=clamp(dot(-incident,planeNormal),0.,1.);
        float fresnel=pow(1.-facing,4.);
        float F=.026+.052*night+.19*fresnel;
        vec3 color=mix(outside*vec3(.945,.98,.986),reflected,F);
        if(hasWater){
          vec4 water=texture2D(field,uv);
          if(water.a>.003){
            vec3 bead=water.rgb/water.a;
            vec2 slope=bead.rg*2.-1.;
            // A bead is a tiny convex lens. Upper rays see the darker
            // street, lower rays bend up into the bright sky.
            vec3 tangent=abs(planeNormal.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.);
            vec3 N=mat3(viewMatrix)*(slope.x*tangent+vec3(0.,slope.y,0.));
            vec2 bend=(N.xy+N.z*(uv-.5))*.106*vec2(size.y/size.x,1.);
            vec2 lensUV=clamp(uv-bend,.002,.998);
            vec3 lens=texture2D(street,lensUV).rgb;
            vec2 spread=vec2(size.y/size.x,1.)*.008;
            lens=(lens+texture2D(street,lensUV+spread).rgb+
              texture2D(street,lensUV-spread).rgb+texture2D(street,lensUV+spread*vec2(1.,-1.)).rgb+
              texture2D(street,lensUV+spread*vec2(-1.,1.)).rgb)*.2;
            vec3 glow=texture2D(street,clamp(uv-bend*1.48,.002,.998)).rgb;
            float edge=1.-bead.z;
            float rim=smoothstep(.38,.88,edge);
            float sky=smoothstep(.03,.79,-slope.y);
            float sparkle=pow(clamp(dot(slope,vec2(-.37,-1.13)),0.,1.),8.);
            float glint=1.-smoothstep(.0,.195,length(slope-vec2(.28,.63)));
            float halo=smoothstep(.58,.91,length(slope));
            vec3 light=mix(vec3(.55,.68,.79),vec3(.048,.077,.126),night);
            vec3 refracted=mix(lens,glow,.31)*(.91-.54*rim)+reflected*(.035+.13*rim);
            refracted+=light*(.26*sky+.71*sparkle+.38*glint+.044*halo);
            refracted*=1.-.34*halo;
            color=mix(color,refracted,water.a*(.57+.37*facing));
          }
        }
        gl_FragColor=vec4(color,1.);
      }`
  })
  // While writing the cube, remove its binding from all receiving materials.
  const varnish={roomProbe:{value:null},roomEye:{value:probe.position}}
  let refresh=true
  function prepare(renderer,target,relight,camera,wind,street,visible){
    if(refresh||relight){
      pane.visible=false
      const prev=renderer.autoClear
      renderer.autoClear=true
      varnish.roomProbe.value=null
      scene.background=scene.environment
      probe.update(renderer,scene)
      scene.background=null
      varnish.roomProbe.value=cube.texture
      renderer.autoClear=prev
      pane.visible=true
      refresh=false
    }
    const {width,height}=target
    uniforms.street.value=street
    uniforms.size.value.set(width,height)
    const field=visible?drops(renderer,camera,width,height,uniforms.seconds.value,uniforms.wet.value,wind):null
    uniforms.field.value=field
    uniforms.hasWater.value=!!field
  }
  return {pane,prepare,varnish,invalidate(){refresh=true}}
}
