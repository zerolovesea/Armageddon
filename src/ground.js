import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import {rng,Parts,Sheets,mat,pbr,tex,mesh} from './utils.js'
import {trees} from './street.js'
import {vehicleObstacles} from './vehicles.js'

const random=rng(4025)
const pick = values=> values[Math.floor(random(0,values.length))]
const chips=[0x625b50,0x343532,0x504334,0x93745b,0x372a21,0x968675,0x363230]
const noise = new ImprovedNoise()
const turbulence=(x,z)=>noise.noise(x,z,3.85)
const tau=Math.PI*2
const smooth=T.MathUtils.smoothstep

// Use actual torn and creased pieces, with a printed face and a water-stained reverse.
export function newsprint(random){
  const c=document.createElement('canvas')
  c.width=256;c.height=332
  const ctx=c.getContext('2d')
  ctx.fillStyle='#c8bdaa'
  ctx.fillRect(0,0,256,332)
  ctx.fillStyle='#4d453b'
  ctx.font='bold 31px Times'
  ctx.fillText('THE DAILY',12,33)
  ctx.fillRect(12,39,231,2)
  ctx.fillRect(14,48,146,83)
  ctx.fillStyle='#373737'
  for(let i=0;i<19;i++)ctx.fillRect(14+i*7,130,7,-random(16,74))
  ctx.fillStyle='#5d594f'
  for (let col=0;col<3;col++)for(let y=48;y<325;y+=5){
    if(col<2&&y<141)continue
    ctx.fillRect(14+col*78,y,random(39,70),random(1,3))
  }
  for(let i=0;i<3300;i++){
    ctx.fillStyle=random()<.5?'#835d3637':'#3e383123'
    ctx.fillRect(random(0,255),random(0,332),random(1,3),random(1,6))
  }
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  const piece=new T.PlaneGeometry(1,1,5,5).rotateX(-Math.PI*.5)
  const v=piece.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i)
    v.setXYZ(i,x+random(-.023,.023),.08*x*x+.017*z+random(-.003,.009),z+random(-.023,.023))
  }
  piece.computeVertexNormals()
  return {piece,ink:mat({map:t,side:T.DoubleSide})}
}
export function scatter(group,floating=false) {
  const b=new Parts(mat({map:tex('concrete-albedo',true),roughness:.86}))
  const {piece,ink}=newsprint(random)
  const rocks=Array.from({length:4},()=>{
    const shape=new T.DodecahedronGeometry(.5)
    const p=shape.attributes.position
    for(let j=0;j<p.count;j++){
      const x=p.getX(j), y=p.getY(j), z=p.getZ(j)
      const size=.88+turbulence(3*x,3*z)*.4
      p.setXYZ(j,(x-.4*y)*size,y*size,z*size)
    }
    shape.computeVertexNormals()
    return shape
  })
  const shards=new T.BufferGeometry()
  shards.setAttribute('position',new T.Float32BufferAttribute([0,0,.35,-.47,.029,.24,-.24,.023,-.15,.52,0,-.64],3))
  shards.setIndex([0,3,1,3,2,1])
  shards.computeVertexNormals()
  const glass=mat({color:0xa0afac,metalness:.38,roughness:.17,side:T.DoubleSide})
  for(let i=0;i<(floating?505:1330);i++){
    const z=random(-48,48)
    const x=random()<.46?random(-11.74,11.74):pick([-1,1])*random(6.95,9.88)
    const y=floating?.006:Math.abs(x)>8.5&&Math.abs(z)>8.5?.18:0
    b.orient(0,0,i%2?Math.PI/2:0)
    const v=.032+Math.pow(random(),3)*.25
    const angle=random(0,tau)
    if(i%11===0)b.box(x,y+.018,z,random(.056,.132),.046,random(.34,1.58),pick(chips),random(-.027,.027),angle,random(-.12,.17))
    else if(i%7===0)b.box(x,y+.004,z,.21,.78,.28,pick([0x9d8c78,0xb2a492,0xddd2bd]),0,angle,0,ink,piece)
    else if(!floating)b.box(x,y+v*.06,z,v*1.62,v*.63,v,pick(chips),random(),angle,random(),b.material,pick(rocks))
    else b.box(x,y+.005,z,v*.53,.016,v*.79,pick(chips),random(-.18,.21),angle,random(-.28,.28))
  }
  if(!floating){
    b.orient()
    for(const [x,z] of [[-1,6.9],[.72,9.18],[6.64,14.83],[2.54,14.14],[-5,11.53],[-5.8,-2.45],[7.74,3.16],[-5.74,-2.88]]){
      for(let j=0;j<77;j++){
        const u=random(0,tau),d=random(.02,1.17),s=.014+Math.pow(random(),3)*.13
        b.box(x+Math.cos(u)*d,.005,z+.65*Math.sin(u)*d,s,.49,s,0xbdd1d7,0,random(0,tau),0,glass,shards)
      }
    }
  }
  b.flush(group,!floating)
}

// Blade shape with a pale midrib and torn margins. The pivot is the stem.
export function leafSprig(random){
  const c=document.createElement('canvas')
  c.width=128;c.height=256
  const g=c.getContext('2d')
  const grad=g.createLinearGradient(0,0,128,0)
  grad.addColorStop(0,'#a49b5f');grad.addColorStop(.47,'#feefae')
  grad.addColorStop(.51,'#c4bd79');grad.addColorStop(.99,'#a08750')
  g.fillStyle=grad;g.beginPath();g.moveTo(64,4)
  g.bezierCurveTo(93,65,161,137,64,226)
  g.bezierCurveTo(-19,136,23,77,64,4)
  g.fill();g.save();g.clip()
  for(let i=0;i<1100;i++){
    g.fillStyle=['#57350159','#7d572844','#e6c08933'][Math.floor(random(0,3))]
    g.fillRect(random(0,128),random(0,217),random(1,5),random(2,4))
  }
  g.strokeStyle='#eadc98ad'
  for(let i=0;i<10;i++)for(const side of [-1,1]){
    g.beginPath();g.moveTo(64,206-i*17)
    g.quadraticCurveTo(64+side*38,174-i*17,64+side*46,130-i*17)
    g.stroke()
  }
  g.restore()
  g.fillStyle='#dcc68b';g.fillRect(62,26,4,230)
  const map = new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const geo=new T.PlaneGeometry(1,1,2,1).translate(0,.5,0)
  for(const i of [0,2,3,5])geo.attributes.position.setZ(i,.16)
  geo.computeVertexNormals()
  return {geo,material:mat({map,alphaTest:.39,side:T.DoubleSide,roughness:.93})}
}
// Displace bark and its leaves with one world-space wind field. Adjacent
// instanced segments share the same deflection at the forks. Root collars
// and grates stay fixed below the first metre.
function treeWind(material,wind){
  material.userData.treeWind=wind
  material.customProgramCacheKey=()=>'avenue-tree-bend'
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeWind=wind
    shader.vertexShader='uniform vec2 treeWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 rest=(instanceMatrix*vec4(transformed,1.)).xyz;
      float flex=smoothstep(1.05,8.8,rest.y);
      float phase=treeWind.x*2.5-.29*rest.x+.17*rest.z;
      float pressure=treeWind.y*flex;
      vec3 shift=vec3(.18+.115*sin(phase)+.037*sin(phase*2.78+rest.y*.66),
        -.03*pressure,.057*sin(phase*1.46+rest.x*.61))*pressure;
      #ifdef USE_ALPHATEST
        shift+=pressure*vec3(.031,.065,.04)*sin(phase*3.8+rest.x*2.81+rest.z*3.)*uv.y;
      #endif
      transformed+=inverse(mat3(instanceMatrix))*shift;
    `)
  }
}
function branches(group){
  const bark=new Parts(mat({map:tex('concrete-albedo',true),roughness:1}))
  const {geo,material}=leafSprig(random)
  const wind={value:new T.Vector2()}
  treeWind(bark.material,wind);treeWind(material,wind)
  const canopy=new Parts(material)
  const leafColor=[0x979553,0x787c3e,0x656928,0xc1ae5d,0x877932]
  const wood=[0x69543c,0x514332,0x6d5744]
  const trunk=new T.CylinderGeometry(.32,.55,1,10,2,true)
  const limb=new T.CylinderGeometry(.285,.53,1,5,1,true)
  const twig=new T.CylinderGeometry(.09,.53,1,3,1,true)
  function grow(x,y,z,length,theta,tilt,depth,taper){
    const X=x+length*Math.sin(tilt)*Math.cos(theta),Z=z+length*Math.sin(tilt)*Math.sin(theta),Y=y+length*Math.cos(tilt)
    bark.beam(x,y,z,X,Y,Z,taper,pick(wood),depth>3?trunk:depth>1?limb:twig)
    if(depth>0){
      const children=depth===5||depth===3?3:2
      for(let i=0;i<children;i++){
        const f=i===0?1:random(.53,.98)
        const spread=i===0?random(-.37,.37):random(.23,1.15)
        const direction=theta+i*2.07+random(-.58,.36)
        grow(x+(X-x)*f,y+(Y-y)*f,z+(Z-z)*f,
          length*random(.53,.83),direction,Math.min(1.91,tilt*.71+spread),depth-1,taper*random(.46,.74))
      }
    }
    if(depth===0||depth===1) {
      const count=depth===0?7:4
      for(let i=0;i<count;i++){
        if(random()>.87)continue
        const s=random(.075,.185),f=(i+.55)/count
        const angle=theta+i*2.41
        canopy.box(x+(X-x)*f,y+(Y-y)*f,z+(Z-z)*f,s*.67,s,s*.47,pick(leafColor),
          random(-.66,.57),angle,random(.73,2.47),material,geo)
      }
    }
  }
  for(const [x,z] of trees){
    bark.box(x,.181,z,1.37,.033,1.32,0x3e3930)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      bark.beam(x,.52,z,x+Math.cos(a)*.42,.172,z+Math.sin(a)*.42,.134,pick(wood),limb)
    }
    grow(x,.18,z,random(2.45,3.21),random(0,tau),random(.06,.19),5,.294)
  }
  bark.flush(group)
  const leaves=new T.Group();group.add(leaves)
  canopy.flush(leaves)
  return leaves
}

// Snow and dry river sediment accumulate on a single terrain. Densify the
// sampling on streets and feather drifts into the lee of each obstacle.
function winterAndDrought(snow,desert){
  const half=[]
  for(let x=0;x<195;x+=x<12?.168:x<29?.32:x<55?.84:4.2)half.push(x)
  const axis=half.slice(1).reverse().map(x=>-x).concat(half)
  const size=axis.length
  const ice=new T.PlaneGeometry(1,1,size-1,size-1).rotateX(-Math.PI/2)
  // Omit the interior of buried blocks. Keep a border beneath sidewalks so
  // the drifts remain unbroken when the cutaway camera hides a building.
  const faces=[]
  for(let j=1;j<size;j++)for(let i=1;i<size;i++){
    const dx=Math.min(Math.abs(axis[i-1]),Math.abs(axis[i]))
    const dz=Math.min(Math.abs(axis[j-1]),Math.abs(axis[j]))
    if(dx>15&&dz>15)continue
    const d=j*size+i, c=d-1,b=d-size,a=b-1
    faces.push(a,c,b,c,d,b)
  }
  ice.setIndex(faces)
  const dry=ice.clone(), colors=[],dust=[]
  const cars=vehicleObstacles.map(({x,z,w,l,yaw})=>({
    x,z,halfW:w*.5,halfL:l*.5,s:Math.sin(yaw),c:Math.cos(yaw),height:random(.59,1.19)
  }))
  for(let j=0;j<size;j++){
    const z=axis[j]
    const nearby=cars.filter(car=>Math.abs(car.z-z)<car.halfL+4)
    for(let i=0;i<size;i++){
      const x=axis[i],ix=j*size+i
      if(Math.abs(x)>17&&Math.abs(z)>17){colors.push(1,1,1);dust.push(0);continue}
      const low=turbulence(x*.16,z*.14),mid=turbulence(x*.36+4,z*.46)
      const high=turbulence(x*1.47,z*1.64),grain=turbulence(x*2.8,z*3.4)
      const bank=smooth(Math.min(Math.abs(x),Math.abs(z))+mid*.61,5.9,10)
      let drift=0,occlusion=0
      for(const car of nearby){
        const dx=x-car.x,dz=z-car.z
        if(Math.abs(dx)>car.halfL+4)continue
        const a=Math.max(0,Math.abs(dx*car.c-dz*car.s)-car.halfW+.27)
        const b=Math.max(0,Math.abs(dx*car.s+dz*car.c)-car.halfL+.37)
        const d=Math.sqrt(a*a+b*b)-.24
        if(d>3.3)continue
        const wind=(.91*dx-.42*dz)/Math.max(.01,Math.hypot(dx,dz))
        const spread=1.46+wind*.63+mid*1.36
        const factor=car.height*(1-smooth(d+.16*high,-.46,Math.max(.67,spread)))
        drift=Math.max(drift,factor)
        occlusion=Math.max(occlusion,1-smooth(d,-.24,.62))
      }
      const iceHeight=.43+bank*.42+drift*.38+.29*low+mid*.12+high*.035+grain*.012
      const deposit=bank*.53+drift*.74+low*.25+mid*.18+high*.042
      const sandHeight=.069+Math.max(0,deposit-.06)*.69+high*.023+grain*.018
      for(const [geo,y,span] of [[ice,iceHeight,5],[dry,sandHeight,6.2]]){
        geo.attributes.position.setXYZ(ix,x,y,z)
        geo.attributes.uv.setXY(ix,x/span,-z/span)
      }
      const shade=.96-occlusion*.48+low*.13+grain*.047
      colors.push(shade,shade,shade)
      dust.push(smooth(deposit,.07,.49))
    }
  }
  ice.computeVertexNormals()
  dry.computeVertexNormals()
  const ao=new T.Float32BufferAttribute(colors,3)
  ice.setAttribute('color',ao);dry.setAttribute('color',ao)
  dry.setAttribute('deposition',new T.Float32BufferAttribute(dust,1))
  const powder=pbr('snow',{vertexColors:true,normalScale:new T.Vector2(.46,.46)})
  powder.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float churned=smoothstep(.61,.83,vColor.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.87,.915),.48+churned*.39);`)
  }
  const clay=pbr('mud',{vertexColors:true,normalScale:new T.Vector2(1.1,1.1),color:0xc5ac91})
  clay.userData.groundCover=powder.userData.groundCover=true
  const sand={
    sandAlbedo:{value:tex('sand-albedo',true)},sandRoughness:{value:tex('sand-rough')},sandNormal:{value:tex('sand-normal')}
  }
  clay.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,sand)
    shader.vertexShader='attribute float deposition; varying float deposit;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n deposit=deposition;')
    shader.fragmentShader='varying float deposit;uniform sampler2D sandAlbedo,sandRoughness,sandNormal;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 sandUV=vMapUv*1.62;
        vec3 sand=texture2D(sandAlbedo,sandUV).rgb;
        float mask=smoothstep(.0,.86,deposit+(sand.g-.37)*1.48);
        diffuseColor.rgb=mix(diffuseColor.rgb,sand*vec3(.81,.69,.59),mask);`)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,texture2D(sandRoughness,sandUV).g,mask);`)
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps
        .replace('mapN.xy *= normalScale;', `
          mapN=mix(mapN,texture2D(sandNormal,sandUV).xyz*2.-1.,mask);
          mapN.xy*=normalScale*mix(1.,.58,mask);`))
  }
  mesh(snow,ice,powder,false)
  mesh(desert,dry,clay,false)
}

// An abrasion atlas in street coordinates. Long tire marks have interrupted
// tread edges; edge fissures split into narrower subcracks.
function wearAtlas(){
  const r=rng(6661)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=2048
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,2048,2048)
  ctx.translate(1024,1024);ctx.scale(48,48)
  ctx.lineJoin='round'
  function split(x,z,angle,length,width,depth){
    const count=Math.ceil(length/.086)
    ctx.beginPath();ctx.moveTo(x,z)
    const cracks=[]
    for(let j=0;j<count;j++){
      angle+=r(-.77,.78)
      x+=Math.cos(angle)*.088+r(-.013,.016)
      z+=Math.sin(angle)*.088+r(-.016,.016)
      ctx.lineTo(x,z)
      if(depth&&r()<.062)cracks.push([x,z,angle+r(-1.25,1.25),r(.42,1.78),width*.53,depth-1])
    }
    for(const [factor,col] of [[6.2,'#331d0e16'],[2.35,'#64452b4a'],[1,'#110f0bd6']]){
      ctx.strokeStyle=col;ctx.lineWidth=width*factor;ctx.stroke()
    }
    for(const c of cracks)split(...c)
  }
  for(let i=0;i<95;i++)split(r(-21,21),r(-21,21),r(0,tau),r(1.5,5.2),r(.014,.041),2)
  for(let i=0;i<21;i++){
    ctx.save()
    ctx.translate(r(-2,2),r(-3,3))
    ctx.rotate(i*1.57+r(-.28,.28))
    const x=r(-6,6),y=r(-24,3),length=r(4,21),skew=r(-3,5)
    for(const tire of [-.79,.79]){
      for(let track=-2;track<=2;track++){
        const offset=tire+track*.043
        ctx.beginPath()
        ctx.moveTo(x+offset,y)
        ctx.bezierCurveTo(x+offset,y+length*.6,x+offset+skew*.54,y+length*.88,x+offset+skew,y+length)
        ctx.lineWidth=.038;ctx.strokeStyle='rgba(16,12,10,'+r(.22,.44)+')'
        ctx.setLineDash([r(.06,.12),r(.006,.018)])
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  for(let i=0;i<70;i++){
    const x=r(-21,21),z=r(-21,21)
    const size=r(.23,1.8)
    ctx.fillStyle='#3023130c'
    for(let j=0;j<68;j++){
      ctx.beginPath()
      ctx.ellipse(x+r(-size,size)*r(),z+r(-size,size)*r(),r(.015,.42)*size,r(.012,.22)*size,r(0,tau),0,tau)
      ctx.fill()
    }
  }
  const t=new T.CanvasTexture(canvas)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
function wornPaving(m,mask,painted=false){
  m.onBeforeCompile=shader=>{
    shader.uniforms.damage={value:mask}
    shader.uniforms.sludge={value:tex('concrete-albedo',true)}
    shader.fragmentShader='uniform sampler2D damage,sludge;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 worldRoad=cameraPosition.xz-(vec4(vViewPosition,0.)*viewMatrix).xz;
      vec2 damageUV=worldRoad*vec2(.0234375,-.0234375)+.5;
      float scars=texture2D(damage,damageUV).r;
      float sediment=texture2D(sludge,worldRoad*.116).r;
      float gritStain=texture2D(sludge,worldRoad*.852).r;
      diffuseColor.rgb*=(.28+.72*scars)*(.45+sediment*1.42+gritStain*.53);
      ${painted?`
        if(scars*.55+gritStain*.51+sediment*.25<.54)discard;
        diffuseColor.rgb*=mix(.26,.87,smoothstep(.2,.96,scars));
      `:''}`).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor*.83+(.5-sediment)*.17-(1.-scars)*.17,.27,.99);`)
  }
  m.customProgramCacheKey=()=>painted?'scuffed-paint':'scuffed-road'
  return m
}

function covers(scene){
  const cast=new Parts(mat({map:tex('concrete-albedo',true),roughness:.56,metalness:.53}))
  const cylinder=new T.CylinderGeometry(.5,.5,1,44)
  for(const [x,z] of [[1.6,16.5],[-.35,2.8],[-2,-20.5],[17,1.4],[-28,-1.41],[.53,37.96]]){
    cast.orient(x,z,random(0,tau))
    for(const [diameter,y,c] of [[1.13,.002,0x231b17],[1.02,.009,0x896953],[.947,.012,0x1c1916],[.89,.013,0x886c57]]){
      cast.box(0,y,0,diameter,.008,diameter,c,0,0,0,cast.material,cylinder)
    }
    for(let d=-.38;d<.4;d+=.073)for(let f=-.38;f<.4;f+=.073){
      if(d*d+f*f>.167)continue
      cast.box(d,.02,f,.052,.011,.046,0xab9484,0,.785)
    }
    for(const a of [-1,1])cast.box(.379*a,.021,0,.079,.016,.034,0x191515)
  }
  for(let k=0;k<4;k++){
    cast.orient(0,0,k*Math.PI/2)
    for(const z of [-27.3,-12.84,13.72,36.8]){
      cast.box(8,.005,z,.694,.023,1.21,0x735d51)
      cast.box(8,.017,z,.609,.01,1.12,0x100f0d)
      for(let j=-7;j<=7;j++)cast.box(8,.026,z+j*.074,.61,.018,.031,0x746153)
      for(let j=-1;j<=1;j++)cast.box(8+j*.17,.027,z,.02,.02,1.12,0x716454)
    }
  }
  cast.flush(scene,false)
}

export function terrain(scene){
  const paving=new Sheets(),parts=new Parts(),mask=wearAtlas()
  const asphalt=wornPaving(pbr('road',{color:0xc9c8c6,normalScale:new T.Vector2(.61,.61)}),mask)
  const concrete=wornPaving(pbr('concrete',{color:0xc2bbb4}),mask)
  const marks=wornPaving(pbr('concrete',{roughness:.93,normalScale:new T.Vector2(.43,.43)}),mask,true)
  paving.face(asphalt,[-320,0,320],[640,0,0],[0,0,-640],[0,0,150,150])
  const curb=pbr('concrete',{roughness:.95})
  for(const a of [-1,1])for(const b of [-1,1]){
    const o=8.5
    const x=a*(o+52),z=b*(o+52)
    parts.box(x,.081,z,104,.162,104,0x625e55)
    paving.face(concrete,[x-52,.18,z+52],[104,0,0],[0,0,-104],[0,0,29,29])
    for(let i=0;i<52;i++){
      const color=pick([0xc2b9aa,0xaaa39b,0xc9beb0,0xbeb5a6])
      for(const k of [0,1]){
        const at=a*(o+(k?1+2*i:0)), back=b*(o+(k?0:1+2*i))
        const h=random(.184,.209)
        parts.box(at,h/2,back,k?1.986:.28,h,k?.28:1.986,color,0,0,0,curb)
      }
      if(i>26)continue
      const joint=0x544f45
      parts.box(a*(o+1.8),.18,b*(o+2*i),3.39,.009,.018,joint)
      parts.box(a*(o+2*i),.18,b*(o+1.8),.018,.009,3.39,joint)
    }
  }
  for(let k=0;k<4;k++){
    const c=Math.round(Math.cos(k*Math.PI/2)),s=Math.round(Math.sin(k*Math.PI/2))
    function line(x,z,w,d,col=0xdad8d3){
      const u=random(),v=random()
      paving.face(marks,[c*(x-w/2)-s*(z+d/2),.006,s*(x-w/2)+c*(z+d/2)],[c*w,0,s*w],[s*d,0,-c*d],[u,v,u+w*.57,v+d*.57],col)
    }
    for(let x=-7.35;x<=7.4;x+=1.07)line(x,10,.54,2.86)
    line(4.12,12.4,7.61,.38)
    for(let i=0;i<15;i++)line(3.94,16+6*i,.16,3.18)
    for(const x of [-.16,.16])line(x,56,.109,88,0xffb434)
    line(7.43,56,.15,88)
  }
  parts.flush(scene);paving.flush(scene,false)
  covers(scene)
  scatter(scene)
  const canopy=branches(scene)
  const snow=new T.Group(),desert=new T.Group()
  scene.add(snow,desert)
  winterAndDrought(snow,desert)
  return mode=>{
    snow.visible=mode==='snow'
    desert.visible=mode==='drought'
    canopy.visible=!['snow','drought','impact','heat'].includes(mode)
  }
}

// Accumulation respects surface slope, while moisture darkens masonry at the waterline.
export function weatherMaterials(scene){
  const mode={value:0},line={value:1},wet={value:0},powder={value:0},fine={value:tex("concrete-rough")}
  const processed=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!m?.isMeshStandardMaterial||m.userData.groundCover||processed.has(m))return
    processed.add(m)
    const original=m.onBeforeCompile
    const key=m.customProgramCacheKey()
    m.onBeforeCompile=function(shader,renderer){
      original.call(m,shader,renderer)
      Object.assign(shader.uniforms,{climate:mode,waterline:line,wetness:wet,flurry:powder,cityGrain:fine})
      shader.vertexShader='varying vec3 cityPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        cityPos = (vec4(mvPosition.xyz,0.) * viewMatrix).xyz + cameraPosition;
      `)
      shader.fragmentShader='uniform float wetness,flurry; uniform sampler2D cityGrain; uniform float climate; uniform float waterline; varying vec3 cityPos;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float vertical = inverseTransformDirection(normal, viewMatrix).y;
        vec2 surfaceUV=cityPos.xz+cityPos.y*vec2(.37,.67);
        float cityWeatherFleck=texture2D(cityGrain,surfaceUV*.31).r;
        float grit = (cityWeatherFleck-.59)*.32;
        float fineDirt=texture2D(cityGrain,surfaceUV*1.72).g;
        roughnessFactor=clamp(roughnessFactor+(fineDirt-.56)*.14,.085,1.);
        diffuseColor.rgb*=1.+(fineDirt-.57)*.165;
        float slick=wetness*(.29+max(0.,vertical)*.58)*smoothstep(.07,.66,cityWeatherFleck);
        roughnessFactor=mix(roughnessFactor,.132,slick);
        diffuseColor.rgb*=1.-slick*.37;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.89,.95),flurry*smoothstep(.46,.88,vertical+grit)*.67);
        if (climate==1.) {
          float frost=smoothstep(.22,.6,vertical+grit);
          diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.82,.91,1.)+.03,vec3(.77,.86,.94)+grit*.18,frost);
          metalnessFactor*=1.-frost;
          roughnessFactor=mix(roughnessFactor,.87,frost);
        }
        if (climate==2.) {
          float soaked = 1.-smoothstep(waterline+.04,waterline+.56,cityPos.y+grit);
          diffuseColor.rgb*=.91-soaked*.41;
          roughnessFactor*=.86-soaked*.38;
        }
        if(climate==3.) {
          float dust=smoothstep(-.14,.79,vertical+grit);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.34,.18)+grit*.3,dust*.48+.11);
          roughnessFactor+=dust*.14;
        }
      `)
    }
    m.customProgramCacheKey=()=>key+'cityWeather'
  })
  return (id,level,state)=>{wet.value=state?.rain||0;powder.value=state?.snow?1:0;mode.value=id==='snow'?1:id==='flood'?2:id==='drought'?3:0;line.value=level}
}
