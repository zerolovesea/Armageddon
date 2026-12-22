import * as T from 'three'

// A single instanced draw. Near, middle and far drops are interleaved so that
// turning down the draw count preserves perspective and the size distribution.
const limit=32768

export function precipitation(scene,random){
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const seeds=new Uint16Array(limit*4)
  for(let i=0;i<seeds.length;i++)seeds[i]=random()*65536
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4,true))

  const lamps=scene.children.filter(o=>o.isPointLight&&o.userData.peak).slice(0,5)
  const lightData=Array.from({length:5},()=>new T.Vector4(0,0,0,0))
  const nightSky=new T.Color(.34,.393,.46)
  const u={
    time:{value:0},travel:{value:0},wind:{value:0},snow:{value:0},wet:{value:0},
    floorY:{value:0},pixelScale:{value:0},flux:{value:0},
    radiance:{value:new T.Color()},lamps:{value:lightData},opacity:{value:1}
  }
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float travel,time,snow,wind,wet,floorY,pixelScale,flux,opacity;
      uniform vec3 radiance;
      uniform vec4 lamps[5];
      varying vec2 trail;
      varying vec4 scatter;

      void main(){
        // Three periodic world-space volumes follow the observer. Only the
        // wrapping boundaries follow the camera, not the drops themselves.
        float s=seed.w;
        int lane=gl_InstanceID & 15;
        float span=snow>.5?54.:(lane==0?11.5:(lane<8?22.5:49.));
        float drift=fract(seed.z*178.39+seed.y*43.27);
        float sparkle=fract(seed.x*921.43+seed.z*83.19);
        float carry=mix(.40+.23*drift+.13*(1.-s),1.,snow);
        float fall=mix(5.2+3.85*s+.54*drift,2.9+1.45*s,snow);
        float lateral=.24+1.52*fract(seed.y*93.12);
        vec3 advect=vec3(travel*carry,-time*fall,time*lateral);
        vec3 velocity=vec3((1.26+13.15*wind)*carry,-fall,lateral);
        if(snow>.5){
          float phase=time*1.6+seed.z*64.;
          advect.x+=.86*cos(phase);
          velocity.x-=1.376*sin(phase);
        }
        vec3 rel=mod(seed.xyz*span+advect-cameraPosition,span)-span*.5;
        vec3 p=cameraPosition+rel;
        vec3 eye=mat3(viewMatrix)*rel;
        float depth=-eye.z;
        float radius=length(rel);
        float shutter=mix(.013+.009*drift+.003*wet,.011,snow);
        vec3 halfTravel=abs(velocity)*shutter*.5;
        // Reject the entire swept segment at both faces of the corner glass.
        bool indoors=all(lessThan(abs(p-vec3(-14.98,18.19,15.1)),vec3(3.01,1.42,3.13)+halfTravel));
        vec2 screen=abs(eye.xy)*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        if(indoors||p.y<floorY||radius>span*.5||depth<.55||max(screen.x,screen.y)>depth+1.1){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float fade=smoothstep(.63,2.85,depth)*(1.-smoothstep(.38,.5,radius/span));
        // Let each new cohort fade in at a squall boundary, rather than
        // suddenly filling the sky with thousands of bright streaks.
        fade*=smoothstep(0.,.085,1.-float(gl_InstanceID)/flux);
        vec3 v=mat3(viewMatrix)*velocity;
        vec2 projected=v.xy+eye.xy*(v.z/depth);
        float speed=length(projected);
        vec2 along=speed>.001?projected/speed:vec2(0.,-1.);
        // Keep the projected quad counterclockwise even for downward motion.
        vec2 across=vec2(along.y,-along.x);
        float pixel=depth*pixelScale;
        float width,exposure;
        vec3 light=radiance;
        if(snow>.5){
          width=.023+.064*s;
          exposure=(.24+.62*s)*opacity;
        }else{
          // Broaden a sub-pixel line by the true pixel footprint, conserving
          // its integrated opacity. The nearest streaks are out of focus.
          float core=.0043+.0076*s;
          float blur=.042*(1.-smoothstep(.84,5.3,depth));
          width=core+blur+1.97*pixel;
          exposure=(.18+.21*s)*core/width;
          exposure*=.74+.38*sparkle+.47*smoothstep(.93,1.,sparkle);
          float sheet=sin(dot(p.xz,vec2(.49,.22))-.32*travel+sin(p.z*.34+.42*time));
          exposure*=1.+.36*sheet;
          // Sample the street's actual luminaires at the drop centre. Their
          // power already includes time of day and local circuit failures.
          float pool=0.;
          for(int j=0;j<5;j++){
            vec3 delta=lamps[j].xyz-p;
            float d2=dot(delta,delta);
            float reach=max(0.,1.-d2*.005);
            pool+=lamps[j].w*reach*reach/(1.+d2*.145);
          }
          light+=vec3(1.,.56,.23)*pool;
        }
        // Expose a short segment in three dimensions. Interpolated depth
        // clips the streak correctly at cars, balconies and lamp poles.
        float endTime=min(shutter*.5,(p.y-floorY)/fall);
        eye+=v*mix(-shutter*.5,endTime,uv.y);
        eye.xy+=width*(position.x*across+position.y*along);
        gl_Position=projectionMatrix*vec4(eye,1.);
        trail=position.xy*2.;
        scatter=vec4(light,fade*exposure);
      }`,
    fragmentShader:`
      uniform float snow;
      varying vec2 trail;
      varying vec4 scatter;
      void main(){
        vec2 q=abs(trail);
        float profile;
        if(snow>.5){
          profile=1.-smoothstep(.025,1.,dot(q,q));
        }else{
          // Soft shutter endpoints and a bright, thin centre. The shape is
          // asymmetric so a streak reads as falling water, not a bright dot.
          float taper=1.-smoothstep(.48,1.,q.y);
          float lobe=max(0.,1.-q.x*q.x);
          profile=taper*lobe*lobe*lobe*(.92+.18*trail.y);
        }
        gl_FragColor=vec4(scatter.rgb,scatter.a*profile);
      }`
  })
  const drops=new T.Mesh(geometry,material)
  drops.name='Precipitation'
  drops.frustumCulled=false
  drops.renderOrder=7
  const viewport=new T.Vector4()
  drops.onBeforeRender=(renderer,_,camera)=>{
    // Do not imprint transient streaks on the flood's cached reflection.
    geometry.instanceCount=camera.position.y<u.floorY.value?0:Math.ceil(u.flux.value)
    const height=renderer.getCurrentViewport(viewport).w
    u.pixelScale.value=2/(height*camera.projectionMatrix.elements[5])
    for(let i=0;i<lamps.length;i++){
      const l=lamps[i]
      lightData[i].copy(l.position).w=l.intensity*.011
    }
  }
  scene.add(drops)
  return (t,id,state,level,front)=>{
    const {rain,dark,snow,w}=state,dust=w==='dust'
    drops.visible=snow||rain>0||dust
    if(!drops.visible)return
    const {gust,travel,shower,flash}=front
    u.floorY.value=id==='flood'?level:0
    u.time.value=t
    u.travel.value=travel
    u.snow.value=+(snow||dust)
    u.wet.value=rain
    u.wind.value=gust
    u.flux.value=Math.min(limit,(snow?24900:dust?8400:31500*rain)*shower)
    if(snow||dust){
      u.radiance.value.setRGB(1.12,1.25,1.4)
      u.opacity.value=(1.07-dark*.66+flash*.64)*(dust?.18:1)
    }else{
      // The sky is much brighter than the surfaces behind a glint, even
      // after sunset when the street is lit mainly by the surrounding city.
      u.radiance.value.copy(state.hemi).lerp(nightSky,dark).multiplyScalar((1.46-.59*dark)*front.cover+flash*2.82)
    }
  }
}
