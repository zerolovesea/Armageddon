import * as T from 'three'
import {rng} from './utils.js'
import {vehicleObstacles} from './vehicles.js'

// These are representative large drops. Place them in the open, excluding
// the vehicle footprints once, before uploading the sites to the GPU.
const capacity=12288
function catchment(){
  const r=rng(507617),data=new Float32Array(capacity*4)
  const cars=vehicleObstacles.map(({x,z,w,l,yaw})=>({
    x,z,w:w*.5+.174,l:l*.5+.174,c:Math.cos(yaw),s:Math.sin(yaw)
  }))
  for(let i=0;i<capacity;){
    const x=r(-33,33),z=r(-33,33)
    if(Math.min(Math.abs(x),Math.abs(z))>11.43)continue
    if(cars.some(o=>{
      const a=x-o.x,b=z-o.z
      return Math.abs(o.c*a-o.s*b)<o.w&&Math.abs(o.s*a+o.c*b)<o.l
    }))continue
    data[i*4]=x;data[i*4+1]=z
    data[i*4+2]=r();data[i*4+3]=r()
    i++
  }
  return new T.InstancedBufferAttribute(data,4)
}

// Match the displaced 1.25 m triangles of flood.js. Sampling the analytic
// wave directly here can put an entire ripple above or below the water.
const vertex=`
  attribute vec4 site;
  uniform float seconds,water,gust,nightPower,viewport;
  uniform vec3 skylight;
  varying vec3 lightRGB;
  varying float strength;
  #ifndef SPRAY
    varying vec2 offset;
    varying vec2 ring;
    varying vec2 viewXZ;
  #endif

  float wave(vec2 p){
    return .036*sin(dot(p,vec2(.83,-1.2))+seconds*1.8)
          +.026*cos(dot(p,vec2(.23,1.75))-seconds*2.4)
          +.017*cos(dot(p,vec2(3.25,-1.82))-seconds*2.09);
  }
  float surface(vec2 p){
    if(water==0.)return min(abs(p.x),abs(p.y))>8.5?.185:.008;
    vec2 a=floor(p*.8)*1.25;
    float s=dot(p-a,vec2(1.))>1.25?-1.25:1.25;
    if(s<0.)a+=1.25;
    vec2 b=(p-a)/s;
    return water+.0025+wave(a)*(1.-b.x-b.y)+wave(a+vec2(s,0.))*b.x+wave(a+vec2(0.,s))*b.y;
  }

  void main(){
    gl_Position=vec4(2.,2.,2.,1.);
    if(cameraPosition.y<water)return;
    float period=.47+.39*site.z;
    float tick=seconds/period+site.w;
    float age=fract(tick)*period;
    vec3 h=fract(vec3(site.zw,site.z+site.w)*391.73+floor(tick)*vec3(.113,.337,.541));
    h+=dot(h,h.zxy+13.47);
    h=fract(h.xxy*h.yzz);
    vec2 center=site.xy+(h.xy-.5)*.234;
    vec2 eye=cameraPosition.xz-center;
    float dist=length(vec3(eye,cameraPosition.y-water));
    if(dist>32.)return;
    vec2 lamp=abs(center)-vec2(8.7,9.1);
    lightRGB=skylight+vec3(.64,.29,.103)*nightPower/(1.+.065*dot(lamp,lamp));
    strength=(.43+.57*h.z)*(1.-smoothstep(9.,32.,dist));
    #ifdef SPRAY
      // Small beads leave the crown with different launch vectors and
      // follow ballistic arcs, pushed downwind by the same gust as the rain.
      float seed=fract(h.x+position.x*.38);
      float speed=(.49+.62*seed)*(.8+.26*h.z);
      float lift=age*(speed-4.905*age);
      if(lift<=0.||dist>23.)return;
      float a=h.y*6.283185+position.x*2.39;
      vec2 drift=vec2(cos(a),sin(a))*(.19+.34*seed)*age;
      drift.x+=gust*age*age*1.78;
      vec3 p=vec3(center.x+drift.x,surface(center)+lift,center.y+drift.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      float pixels=viewport*projectionMatrix[1][1]*(.004+.004*seed)/max(.1,gl_Position.w);
      gl_PointSize=clamp(pixels,1.62,13.);
      strength*=min(1.,pixels/gl_PointSize)*smoothstep(0.,.009,lift)*(1.-smoothstep(13.,23.,dist));
    #else
      float life=(.32+.14*h.z)*(water>0.?1.:.58);
      if(age>=life)return;
      float radius=.007+age*(.282+.164*h.x);
      offset=position.xy*(radius+.042);
      vec2 p=center+vec2(offset.x,-offset.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p.x,surface(p),p.y,1.);
      viewXZ=eye*vec2(1.,-1.)/max(.001,length(eye));
      strength*=pow(1.-age/life,1.35)*(water>0.?1.:.41);
      ring=vec2(radius,site.z*51.);
    #endif
  }`

const ripple=`
  varying vec2 offset,ring,viewXZ;
  varying vec3 lightRGB;
  varying float strength;
  void main(){
    float d=length(offset);
    float aa=.004+fwidth(d)*.59;
    vec2 dir=offset/max(d,.0001);
    float slope=dot(dir,viewXZ);
    float wrinkle=sin(dot(dir,vec2(6.,-8.))+ring.y);
    float delta=d-ring.x+.0026*wrinkle;
    // Contrasting crest and trough. Band-limit narrow highlights as
    // perspective compresses the rings at near-grazing viewing angles.
    float crest=1.-smoothstep(.08,1.41,abs(delta)/aa);
    float trough=1.-smoothstep(.1,1.25,abs(delta+.009)/aa);
    float inner=1.-smoothstep(.03,1.24,abs(delta+.026)/aa);
    float shine=.61+.29*slope+.1*wrinkle;
    float alpha=(crest+.44*inner+.5*trough)*(.004/aa)*strength;
    vec3 reflection=lightRGB*(.034+shine*(crest+.6*inner));
    gl_FragColor=vec4(reflection,alpha*.54);
  }`
const spray=`
  varying vec3 lightRGB;
  varying float strength;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float bead=1.-smoothstep(.04,1.,dot(p,p));
    gl_FragColor=vec4(lightRGB*2.3,bead*strength*.73);
  }`

export function createRainImpacts(scene){
  const sites=catchment(),size=new T.Vector2()
  const u={seconds:{value:0},water:{value:0},gust:{value:0},nightPower:{value:0},
    skylight:{value:new T.Color()},viewport:{value:1}}
  const group=new T.Group()
  group.name='Rain contacts'
  group.visible=false
  scene.add(group)
  function layer(beads){
    const geo=new T.InstancedBufferGeometry()
    if(beads)geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,2,0,0],3))
    else geo.copy(new T.PlaneGeometry(2,2))
    geo.setAttribute('site',sites)
    const mat=new T.ShaderMaterial({
      defines:beads?{SPRAY:1}:{},uniforms:u,
      vertexShader:vertex,fragmentShader:beads?spray:ripple,
      transparent:true,depthWrite:false
    })
    const mesh=beads?new T.Points(geo,mat):new T.Mesh(geo,mat)
    mesh.frustumCulled=false
    mesh.renderOrder=beads?-1:-2
    if(beads)mesh.onBeforeRender=renderer=>{u.viewport.value=renderer.getDrawingBufferSize(size).y}
    group.add(mesh)
    return geo
  }
  const rings=layer(false),drops=layer(true)
  return (t,id,state,level,front,camera)=>{
    const water=id==='flood'?level:0
    group.visible=state.rain>0&&id!=='snow'&&id!=='drought'&&camera.position.y-water<32
    if(!group.visible)return
    u.seconds.value=t;u.water.value=water;u.gust.value=front.gust
    u.skylight.value.copy(state.hemi).multiplyScalar((1.-.916*state.dark)*front.cover+front.flash)
    u.nightPower.value=state.dark*front.power
    rings.instanceCount=Math.floor(capacity*Math.min(1,state.rain*front.shower))
    drops.instanceCount=Math.floor(rings.instanceCount*.52)
  }
}
