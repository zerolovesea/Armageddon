import * as T from 'three'
import { rng } from './utils.js'

// Four independent, seamlessly tiling fields, shared by every plume.
// Cubic reconstruction here keeps each turbulence lookup down to one GPU sample.
function bakeTurbulence() {
  const r = rng(721)
  const size = 48, period = 8, stride = size / period
  const grid = Uint8Array.from({ length: period ** 3 * 4 }, () => r(0, 256))
  const data = new Uint8Array(size ** 3 * 4)
  const curve = x => x * x * (3 - x * 2)
  const weight = Array.from({ length: size }, (_, i) => curve(i % stride / stride))
  let k = 0
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / stride | 0, v = y / stride | 0, w = z / stride | 0
    for (let channel = 0; channel < 4; channel++) {
      let value = 0
      for (let i = 0; i < 8; i++) {
        const a = (u + (i & 1)) % period, b = (v + (i >> 1 & 1)) % period
        const c = (w + (i >> 2)) % period
        value += grid[4 * (a + period * (b + period * c)) + channel] *
          (i & 1 ? weight[x] : 1 - weight[x]) * (i & 2 ? weight[y] : 1 - weight[y]) *
          (i & 4 ? weight[z] : 1 - weight[z])
      }
      data[k++] = value
    }
  }
  const tex = new T.Data3DTexture(data, size, size, size)
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

const common = /* glsl */ `
uniform float seconds, phase, radius, height, gust;
uniform highp sampler3D turbulence;
vec4 noise4(vec3 p){return texture(turbulence,p*.125)*2.-1.;}
`
const volumeVertex = /* glsl */ `
varying vec3 world;
void main() {
  world = (modelMatrix * vec4(position, 1.)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
}
`
// Ray march only the small region emitting light. Hot gas is optically
// thick at the root, with translucent, wind-sheared tongues above it.
const volumeFragment = common + /* glsl */ `
uniform vec3 origin;
varying vec3 world;
vec3 emission(float t) {
  vec3 c=vec3(.55,.017,.001)*smoothstep(.06,.24,t);
  c=mix(c,vec3(2.7,.215,.014),smoothstep(.2,.51,t));
  c=mix(c,vec3(5.3,1.04,.047),smoothstep(.46,.82,t));
  c=mix(c,vec3(8.1,3.34,.5),smoothstep(.73,1.08,t));
  return mix(c,vec3(10.,6.5,2.),smoothstep(1.,1.32,t));
}
void main() {
  vec3 r=world-origin;
  vec3 d=normalize(world-cameraPosition);
  vec3 bound=vec3(radius*1.58,height*1.32,radius*1.58);
  vec3 endT=max((bound-r)/(d+1e-6),(bound*vec3(-1.,0.,-1.)-r)/(d+1e-6));
  float len=min(endT.x,min(endT.y,endT.z));
  if(len<=.0001)discard;
  float dt=len/23.;
  float age=seconds+phase;
  vec3 color=vec3(0.);
  float opacity=0.,maxHeat=0.,coverage=0.;
  vec3 scale=vec3(radius,height,radius);
  float stagger=.46+.08*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
  for(int j=0;j<23;j++){
    vec3 p=(r+d*(float(j)+stagger)*dt)/scale;
    float h=p.y;
    p.xz-=vec2(.075+.74*gust,.081)*h*h;
    float radial=length(p.xz);
    if(radial>1.48)continue;
    float rise=3.26*log(1.+h*2.7)-age*2.79;
    vec3 q=vec3(p.x*3.1+phase,rise,p.z*3.1);
    vec4 warp=noise4(q*.4+vec3(.1*age,-.17*age,.17*age));
    p.xz-=warp.rg*(.08+.43*h);
    q+=warp.gbr*(.77+.29*h);
    vec4 n=noise4(q);
    vec4 fine=noise4(q*2.11+vec3(1.73,-age*.32,4.4));
    float ridges=.33-abs(fine.g);
    float swirl=noise4(q*vec3(4.5,3.12,4.5)+2.44).b;
    float field=.75-length(p.xz)-h*.97+n.r*(.52+.44*h)+ridges*.43+swirl*.161;
    float edge=smoothstep(0.,.132,h)*(1.-smoothstep(1.,1.31,h))*(1.-smoothstep(1.17,1.48,radial));
    if(field<-.07)continue;
    float hot=smoothstep(-.04,.57,field);
    float heat=(1.-smoothstep(-.11,1.04,h+n.b*.14+fine.a*.12))
        *(.41+.58*hot)*(.57+.43*smoothstep(.015,.18,h));
    heat+=.18*hot*hot*(1.-smoothstep(.24,.65,h));
    float density=smoothstep(-.07,.14,field)*edge*(.86+.4*n.g);
    float absorb=1.-exp(-density*dt*4.2/radius);
    float w=(1.-opacity)*absorb;
    maxHeat=max(maxHeat,heat*edge*smoothstep(0.,.25,field));
    color+=emission(heat)*w;
    opacity+=w;
    coverage+=smoothstep(.15,.56,heat)*w;
    if(opacity>.991)break;
  }
  float fade=1.-smoothstep(58.,168.,distance(world,cameraPosition));
  color=mix(color,emission(maxHeat)*opacity,.24);
  gl_FragColor=vec4(color*.84,coverage*.88)*fade;
}
`

// A continuous column of tumbling, growing billows. The lower side stays
// warm only while a parcel is close enough to be lit by the fire.
const smokeVertex = common + /* glsl */ `
attribute vec4 variation;
varying vec2 coord;
varying vec4 plume;
void main(){
  float age=fract(variation.x+seconds*(.103+variation.w*.036));
  float a=variation.y*6.28;
  float lift=age*(1.29-.29*age);
  float t=seconds*.62+phase;
  float bias=lift*lift;
  vec2 drift=vec2(1.7+7.8*gust,1.48)*bias+vec2(sin(3.1*lift+t),cos(4.3*lift+t*.76))*(.17+lift*.65);
  vec2 scatter=vec2(cos(a),sin(a))*(.37+age*1.02);
  vec3 center=vec3((scatter.x+drift.x)*radius,height*(.29+lift*4.18),(scatter.y+drift.y)*radius);
  float diameter=radius*(2.02+age*4.7)*(.84+.37*variation.z);
  float spin=a+age*(variation.w-.5)*3.2;
  coord=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*(uv*2.-1.);
  vec4 viewPos=modelViewMatrix*vec4(center,1.);
  float fade=smoothstep(.25,diameter*.85,-viewPos.z)*(1.-smoothstep(55.,145.,-viewPos.z));
  viewPos.xy+=position.xy*diameter;
  float altitude=(center.y+position.y*diameter)/height;
  plume=vec4(age,variation.z*9.+age*.85,altitude,fade);
  gl_Position=projectionMatrix*viewPos;
}
`
const smokeFragment = common + /* glsl */ `
varying vec2 coord;
varying vec4 plume;
void main(){
  float r=length(coord);
  if(r>.98)discard;
  vec3 p=vec3(coord*2.5,plume.y+phase);
  vec4 n=noise4(p);
  vec4 m=noise4(p*2.16+n.zwx*.77);
  vec4 f=noise4(p*4.73+m.gab*.71);
  float d=.61-r+.34*n.y+.19*m.w+.12*f.r;
  float opacity=smoothstep(-.26,.51,d)*(1.-smoothstep(.68,.98,r));
  float u=plume.x;
  opacity*=smoothstep(0.,.054,u)*(1.-smoothstep(.42,1.,u))*plume.w;
  opacity*=smoothstep(.05,.48,plume.z);
  float shade=clamp(.74+n.x*.4+m.r*.24+f.g*.15,.25,1.47);
  vec3 soot=mix(vec3(.014,.012,.011),vec3(.126,.125,.134),u)*shade;
  float firelight=exp(-max(.0,plume.z-.22)*3.1)*(1.25+n.z*.8+m.g*.36);
  vec3 hot=vec3(1.41,.245,.036)*firelight*shade;
  gl_FragColor=vec4(soot+hot,1.)*(opacity*.71);
}
`

const particleVertex = /* glsl */ `
uniform float seconds, phase, radius, height, gust;
attribute vec4 variation;
varying vec2 coord;
varying vec3 ember;
void main(){
  float t=seconds+phase;
  float a=variation.y*6.283;
  float k=variation.w;
  vec3 center;
  float u;
  vec2 size;
  float slope;
  #ifdef SHOWER
    u=fract(variation.x+t*(.125+.23*k));
    float h=1.-u*(.54+u*.46);
    float lane=variation.z>.5?1.:0.;
    center=vec3(5.*sin(a)-12.*h,52.*h,54.*cos(a));
    center.xz=mix(center.xz,center.zx,lane);
    center.z+=7.*h;
    float core=step(.93,k);
    size=vec2(.017+.085*core,.109+.9*core)*(.78+k);
    slope=-.29;
    ember=vec3(7.1,1.42,.17)*(1.-smoothstep(.92,1.,u))*(.6+core*.67);
  #else
    u=fract(variation.x+t*(.21+.22*k));
    float speed=.83+variation.z*.51;
    vec2 spread=vec2(cos(a),sin(a))*(.63+u*1.34);
    float wobble=u*5.65+a;
    spread+=vec2(cos(wobble),sin(wobble*1.4))*(.11+u*.35);
    center=vec3((spread.x-u*u*1.37)*radius,height*(.1+u*speed*2.24),spread.y*radius);
    size=vec2(.012+.015*variation.y,.031+.087*variation.z)*radius;
    slope=.3*sin(wobble)-.15;
    ember=mix(vec3(8.,2.25,.32),vec3(2.8,.09,.004),u)*smoothstep(.03,.22,u)*(1.-smoothstep(.48,1.,u));
  #endif
  coord=uv*2.-1.;
  vec4 viewPos=modelViewMatrix*vec4(center,1.);
  size.x=max(size.x,-viewPos.z*.00094);
  viewPos.xy+=position.xy*size+vec2(position.y*size.y*slope,0.);
  gl_Position=projectionMatrix*viewPos;
}
`
const particleFragment = /* glsl */ `
varying vec2 coord;
varying vec3 ember;
void main(){
  float mask=1.-smoothstep(.12,1.,length(coord));
  gl_FragColor=vec4(ember*mask,0.);
}
`

// Reflected warmth on the soot-stained brick around burning windows.
const wallVertex = /* glsl */ `
varying vec2 coord;
void main(){
  coord=uv*2.-1.;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
const wallFragment = common + /* glsl */ `
varying vec2 coord;
void main(){
  vec4 a=noise4(vec3(coord*5.,phase));
  vec4 b=noise4(vec3(coord*vec2(8.,6.)-vec2(0.,seconds*1.3),phase));
  vec2 p=coord+vec2(0.,.12);
  float r=length(p);
  float glow=pow(max(0.,1.-r),3.)*(1.+.32*a.g+.27*b.r);
  float scorch=1.-smoothstep(.0,.74,length(coord-vec2(.0,.22))+.13*a.r+.068*b.b);
  vec2 inner=abs(p)-vec2(.2,.29);
  float lit=1.-smoothstep(-.06,.025,max(inner.x,inner.y));
  vec3 ember=vec3(1.52,.18,.011)*lit*max(.25,1.+b.g);
  gl_FragColor=vec4(ember+glow*vec3(1.05,.131,.008),scorch*.73);
}
`

function particles(count, seed) {
  const random = rng(seed)
  const g = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry()
  g.setIndex(quad.index)
  g.setAttribute('position', quad.attributes.position)
  g.setAttribute('uv', quad.attributes.uv)
  const variation = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) variation.set([(i + random()) / count, random(), random(), random()], i * 4)
  g.setAttribute('variation', new T.InstancedBufferAttribute(variation, 4))
  g.instanceCount = count
  return g
}

export function createFire() {
  const group = new T.Group()
  group.name = 'Fires'
  const clock = { value: 0 }
  const turbulence = { value: bakeTurbulence() }, wind={value:.2}
  const volume = new T.BoxGeometry(3.16, 1.32, 3.16).translate(0, .66, 0)
  const fires = []
  const shader = (uniforms, vertexShader, fragmentShader, defines = {}) => new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, defines, depthWrite: false,
    transparent: true, premultipliedAlpha: true
  })

  // Minimum mode, source position, footprint radius and flame height.
  // The first three sites are shared between modes so their lights can stay put.
  const sources = [
    [1, -1.38, 1.42, 8.49, 1.03, 3.17],
    [1, 5.73, .75, -16.55, .94, 3.44],
    [1, -9.68, .83, 5.25, .84, 2.43],
    [2, 2.94, .79, 15.15, .79, 2.36],
    [2, 12.46, .84, -2.72, 1.22, 3.12],
    [3, -11.82, 8.54, -15.75, 1.04, 3.99],
    [3, -18.79, 8.57, -11.84, 1.24, 4.95],
    [3, -16.07, 8.57, -11.88, 1.03, 4.32],
    [3, 11.81, 5.05, -20.32, 1.39, 4.22],
    [3, 11.78, 5.07, -23.68, 1.31, 3.86],
    [3, 11.87, 8.99, -23.68, 1.14, 4.53],
    [3, -11.84, 12.89, 16.51, 1.25, 4.11],
  ]

  for (const [id, [threshold, x, y, z, radius, height]] of sources.entries()) {
    const site = new T.Group()
    site.position.set(x, y, z)
    const phase = id * 9.393
    const uniforms = {
      seconds: clock, gust:wind, phase: { value: phase }, turbulence,
      origin: { value: site.position }, radius: { value: radius }, height: { value: height }
    }
    const flames = new T.Mesh(volume, shader(uniforms, volumeVertex, volumeFragment))
    flames.scale.set(radius, height, radius)
    const plume = new T.Mesh(particles(26, 179 + id), shader(uniforms, smokeVertex, smokeFragment))
    const sparks = new T.Mesh(particles(58, 798 + id), shader(uniforms, particleVertex, particleFragment))
    plume.frustumCulled = sparks.frustumCulled = false
    plume.renderOrder = 2
    flames.renderOrder = 3
    sparks.renderOrder = 4
    site.add(flames, plume, sparks)
    if (threshold === 3) {
      const wall = new T.Mesh(new T.PlaneGeometry(6.5, 8.5), shader(uniforms, wallVertex, wallFragment))
      if (Math.abs(x) < 12) {
        wall.position.set(11.963 * Math.sign(x) - x, 1.79, 0)
        wall.rotation.y = -Math.sign(x) * Math.PI * .5
      } else wall.position.set(0, 1.79, -11.963 - z)
      wall.renderOrder = 1
      site.add(wall)
    }
    let light
    if (id < 3) {
      light = new T.PointLight(0xff8231, 0, 11.5, 2)
      light.position.copy(site.position)
      light.position.y += height * .39
      group.add(light)
    }
    group.add(site)
    fires.push({ site, threshold, phase, light, radius })
  }
  const rain = new T.Mesh(particles(432, 1826), shader({
    seconds: clock, gust:wind, phase: { value: 2 }, radius: { value: 1 }, height: { value: 1 }
  }, particleVertex, particleFragment, { SHOWER: 1 }))
  rain.frustumCulled = false
  rain.renderOrder = 4
  group.add(rain)

  group.userData.mode = 'zombie'
  const levels = { zombie: 1, heat: 2, impact: 3 }
  group.userData.update = (time,gust=.2) => {
    wind.value=gust
    clock.value = time
    const level = levels[group.userData.mode] || 0
    rain.visible = level === 3
    for (const fire of fires) {
      const { site, threshold, phase, light, radius } = fire
      if (threshold === 3 && !fire.host && group.parent && level === 3) {
        fire.host = group.parent.children.find(child => child.userData.bounds?.containsPoint(site.position))
      }
      site.visible = threshold <= level && fire.host?.visible !== false
      if (!light) continue
      const t = time + phase
      const breathe = 1 + .12 * Math.sin(t * 5.8) + .05 * Math.sin(t * 12.3) + .044 * Math.sin(t * 2.6)
      light.intensity = site.visible ? 112 * radius * radius * breathe : 0
    }
  }
  group.userData.update(0)
  return group
}
