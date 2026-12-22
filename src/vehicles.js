import * as THREE from 'three'
import {asset} from './asset.js'
import {saloon} from './carbody.js'

const sizes = {
  bus: [2.56, 11.85], ambulance: [2.42, 6.84],
  taxi: [1.94, 5.16], suv: [1.98, 4.96], sedan: [1.84, 4.72]
}

// X, Z, heading (degrees from +Z), paint, collision damage
const fleet = [
  ['bus', -3.97, 0, -31, 0xe6e4dc, 1],
  ['taxi', 4.0, 14, -44, 0xffb209, 1],
  ['ambulance', 5.8, -3.6, -120, 0xeeeae5, 1],
  ['suv', -5.7, 8.6, 49, 0x455d67, 1],
  ['sedan', -0.25, 8.1, -70, 0x9f3126, 2],
  ['sedan', 2.3, 3.85, -153, 0xc9cbcd, 1],
  ['taxi', -5.35, -7.1, 17, 0xe89408, 0],
  ['sedan', 1.5, -2.1, -29, 0x383f46, 1],
  ['suv', -1.25, -9.7, -21, 0xcebca9, 1],
  ['sedan', 1.33, -12, 199, 0x253444, 1],
  ['suv', -1.87, 17.65, 152, 0x596454, 0],
  ['sedan', -6.3, 14.9, -8, 0x88827d, 0],
  ['sedan', 5.8, 21.2, 149, 0x485e6c, 2],
  ['taxi', -6.79, 23, 1, 0xfbb617, 0],
  ['sedan', 5.95, -15, 183, 0xd7d8d1, 0],
  ['suv', -6.33, -17, -8, 0x20272e, 0],
  ['taxi', 0.4, -18.85, 97, 0xf4a007, 1],
  ['sedan', -10.85, 4, 42, 0x404e59, 1],
  ['suv', -12, -3.1, -70, 0xa8a99f, 0],
  ['sedan', 12.25, -2.5, -104, 0x353b43, 1],
  ['taxi', 11.65, 2.6, 84, 0xfbab13, 0],
  ['sedan', 17.64, 4.8, 89, 0x989da2, 1],
  ['suv', -0.7, 25.6, -28, 0xb9b8b7, 0],
  ['sedan', 5.87, 29.45, 171, 0xd2c3ad, 0],
  ['taxi', 3.07, -25.1, 185, 0xf3a004, 0],
  ['suv', -4.6, -27.5, 6, 0x5b6c73, 0],
  ['sedan', -19.2, -6.88, -89, 0x5a6465, 0],
  ['taxi', -18, 2.9, 79, 0xe7a72d, 0],
  ['sedan', -24, 5.7, 116, 0xc2b7a9, 0],
  ['suv', 21, -5.95, -90, 0x834434, 0],
  ['sedan', 27, 2.9, 99, 0x262a2e, 0],
  ['sedan', 31, -3.8, -60, 0x898a90, 0],
  ['bus', 3.8, -39, 162, 0xb8c0bd, 0],
  ['sedan', -4.3, 34, 9, 0x222a35, 0],
  ['ambulance', -30.5, -3, -101, 0xd0cdc8, 0],
  ['sedan', -3.1, -41, -6, 0x832b23, 0],
  ['suv', -6.5, -46.5, 7, 0x28333e, 0],
  ['sedan', -1.55, -51, 18, 0x999b9d, 0],
  ['taxi', 4, -56.5, 160, 0xffb600, 0],
  ['suv', -4.3, -66, 11, 0xb1aa9f, 0],
  ['sedan', 2.1, 48, 170, 0x454a4f, 0],
  ['taxi', 6.7, 53, 181, 0xffac07, 0],
  ['sedan', -48.5, -4.2, -61, 0xe0dcd8, 0],
  ['suv', -55, 5, 76, 0x31333a, 0],
  ['sedan', 46, -5, -92, 0xbeb4a8, 0],
  ['taxi', 52, 4.9, 96, 0xe79905, 0],
  ['suv', 68, -1.7, -82, 0xb1b2b6, 0],
  ['sedan', -3.6, 71, -14, 0x5d3c3b, 0],
  ['sedan', 3, -74, 155, 0x4e585f, 0],
  ['taxi', -4.8, -82, -1, 0xeeb125, 0],
  ['sedan', -74, -6.7, -91, 0x76726e, 0],
  ['suv', 2.4, 84, 188, 0x333331, 0]
]

export const vehicleObstacles = fleet.map(([type, x, z, angle, , damage]) => {
  const [w, l] = sizes[type]
  return { x, z, yaw: THREE.MathUtils.degToRad(angle), w: damage === 2 ? 1.6 : w, l }
})

// One local texture atlas for all decals, vehicle liveries and plates.
function livery() {
  const canvas = document.createElement('canvas')
  canvas.width=1536;canvas.height=1024
  const c = canvas.getContext('2d')
  const regions = {}
  c.save()
  function area(id, x, y, w, h, bg) {
    c.restore()
    c.save()
    c.setTransform(1, 0, 0, 1, x, y)
    c.beginPath()
    c.rect(0,0,w,h)
    c.clip()
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    regions[id] = [(x + 2) / canvas.width, 1 - (y + h - 2) / 1024, (x + w - 2) / canvas.width, 1 - (y + 2) / 1024]
  }
  function text(str, x, y, size, color, width) {
    c.font = '900 ' + size + 'px Arial, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(str, x, y, width)
  }
  const ink = '#16181a', amber = '#ffb206', white = '#f2f0e4', red = '#ad211f'
  area('cab', 0, 0, 256, 96, white)
  text('TAXI',128,54,96,ink,224)
  area('cabEnd', 256, 0, 128, 96, ink)
  text('8H61',64,53,58,amber,110)
  area('door', 384, 0, 384, 140, 'transparent')
  text('NYC',98,77,75,ink,167)
  c.fillStyle = ink
  c.beginPath(); c.arc(250,70,65,0,2*Math.PI); c.fill()
  text('T',250,79,115,amber,102)
  for(let i=0;i<fleet.length;i++){
    const [kind]=fleet[i],cab=kind==='taxi'
    const chars='BDFGHJKLMNPRSTVWXYZ'
    const serial=cab?i===1?'8H61':(1197+i*941)%98+'A'+(207+i*41)%100:
      chars[(i*7+1)%19]+chars[(11*i+13)%19]+chars[(13*i+2)%19]+'-'+(1039+i*2733%8731)
    area('plate'+i,1280+i%2*128,Math.floor(i/2)*38,128,38,cab||i%3?'#f4b23b':white)
    c.fillStyle = '#1b2a42'; c.fillRect(0,0,128,10)
    text('NEW YORK',64,6,8,white,117)
    text(serial,64,21,21,'#172031',117)
    text(cab?'TAXI':'EMPIRE STATE',64,33,6,ink,103)
  }
  area('bus', 0, 140, 768, 104, '#0d1012')
  text('M23   CHELSEA PIERS', 384,57,83,'#ffac35',731)
  c.fillStyle='rgba(0,0,0,.52)'
  for (let i=0; i<768; i+=5) c.fillRect(i,0,1.4,104)
  for (let i=0; i<104; i+=5) c.fillRect(0,i,768,1.4)
  area('id', 768, 140, 256, 104, white)
  text('4968', 128,57,94,ink,233)
  area('ems', 0, 244, 768, 128, white)
  text('AMBULANCE', 384,69,116,red,732)
  area('emsStrip', 0, 372, 768, 96, red)
  text('EMERGENCY MEDICAL SERVICE',384,54,66,white,736)
  area('star', 768,244,256,256,white)
  c.translate(128,128)
  for(let i=0;i<3;i++) {
    c.fillStyle = '#19517c'; c.fillRect(-29,-115,58,230); c.rotate(Math.PI/3)
  }
  c.fillStyle=white; c.fillRect(-5,-86,10,170)
  c.beginPath()
  for(let i=-70;i<75;i++) c.lineTo(16*Math.sin(i*.13),i)
  c.strokeStyle=white; c.lineWidth=6; c.stroke()
  area('ny', 0,468,768,96,'#203960')
  text('New York City Bus', 384,56,77,white,723)
  area('fan', 768,500,256,256,'#919696')
  c.translate(128,128)
  c.fillStyle='#181d23'; c.beginPath(); c.arc(0,0,121,0,2*Math.PI); c.fill()
  c.fillStyle='#5d6366'
  for(let i=0;i<10;i++) {
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(-9,-51,36,-103)
    c.lineTo(62,-87); c.lineTo(6,0); c.fill(); c.rotate(Math.PI/5)
  }
  c.strokeStyle='#767876'; c.lineWidth=3
  for(let i=0;i<16;i++) { c.beginPath(); c.arc(0,0,8+i*7.5,0,2*Math.PI); c.stroke() }
  c.fillStyle='#30383d'; c.fillRect(-113,-5,226,10); c.fillRect(-5,-113,10,226)
  area('hazard',0,564,768,192,red)
  c.fillStyle = '#eadc75'
  for(let i=-230;i<950;i+=102) {
    c.beginPath(); c.moveTo(i,0); c.lineTo(i+57,0); c.lineTo(i+249,192); c.lineTo(i+192,192); c.fill()
  }
  area('fare',1024,640,244,103,'transparent')
  c.strokeStyle=ink; c.lineWidth=4; c.strokeRect(4,4,230,89)
  c.fillStyle=ink;c.fillRect(4,4,44,89)
  text('i',24,52,72,amber,32)
  text('METERED FARE',143,26,26,ink,166)
  text('TOLLS & TIP EXTRA',143,53,18,ink,164)
  text('NO SMOKING',143,76,22,ink,163)
  area('crack', 0,756,512,268,'#202321')
  c.translate(187,102)
  let seed = 4172
  function random() { seed=(seed*16807)%2147483647; return seed/2147483647 }
  for(let i=0;i<40;i++) {
    c.rotate(.158)
    let x=0, y=0
    c.beginPath(); c.moveTo(0,0)
    const n=3+random()*14
    for(let j=0;j<n;j++) {
      x+=random()*22; y+=random()*13-6.5
      c.lineTo(x,y)
      if(random()>.7){c.lineTo(x-4,y+13);c.lineTo(x+6,y+19);c.moveTo(x,y)}
    }
    c.strokeStyle='rgba(216,229,228,' + (.11 + random()*.5) + ')'
    c.lineWidth=.5+random()*1.7; c.stroke()
  }
  area('grille',512,756,512,268,'#171b1f')
  for(let i=0;i<26;i++) {
    c.fillStyle='#6d7477'; c.fillRect(0,i*10,512,3)
    c.fillStyle='#454d51'; c.fillRect(0,i*10+3,512,2)
  }
  for(let i=0;i<4;i++) { c.fillStyle='#383e42'; c.fillRect(i*170,0,6,268) }
  c.restore()
  for(let i=0;i<4600;i++) {
    c.fillStyle='rgba(18,12,8,' + random()*.36 + ')'
    c.fillRect(random()*1024,random()*1024,random()*3,random()*6)
  }
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return { map, regions }
}

// The bodywork uses measured wear from a photographed metal sheet. Its
// pigmentation is replaced by an enamel topcoat, leaving exposed steel at pits.
function autoFinishes(){
  const loader=new THREE.TextureLoader()
  function texture(name){
    const map=loader.load(asset('/vehicles/'+name+'.jpg'))
    map.wrapS=map.wrapT=THREE.RepeatWrapping
    map.anisotropy=8
    return map
  }
  const map=texture('rusty_metal_03'), normalMap=texture('nor_gl'), roughnessMap=texture('Rough')
  const defaults={side:THREE.DoubleSide,vertexColors:true,map,normalMap,roughnessMap}
  function finish(kind,r,m,ns,env){
    const common={...defaults,roughness:r,metalness:m,normalScale:new THREE.Vector2(ns,ns),envMapIntensity:env}
    const mat=kind==='paint'?new THREE.MeshPhysicalMaterial({...common,clearcoat:.70,clearcoatRoughness:.148}):new THREE.MeshStandardMaterial(common)
    mat.customProgramCacheKey=()=> 'auto-v4:'+kind
    mat.onBeforeCompile=shader=>{
      const props='varying vec3 bodyPosition; varying vec3 bodyNormal;\n'
      shader.vertexShader=props+shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        bodyPosition=position;
        bodyNormal=normal;
      `)
      shader.fragmentShader=props+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 rest=bodyPosition;
        vec3 n=normalize(bodyNormal);
        vec3 w=n*n;
        w=w*w*w;
        w/=dot(w,vec3(1.));
        vec3 photo=texture2D(map,rest.zy*.58).rgb*w.x+
          texture2D(map,rest.xz*.5).rgb*w.y+
          texture2D(map,rest.xy*.58).rgb*w.z;
        vec3 track=texture2D(map,vMapUv*vec2(1.84,1.13)+vec2(.29,.14)).rgb;
        float scar=1.-smoothstep(.09,.25,photo.g*.67+track.g*.33);
        float dust=clamp((.55-photo.g)*.81+(.54-track.g)*.42+.03,.0,.87);
        diffuseColor.rgb*=clamp(.71+photo.rrr*.46-.11*dust,.53,1.13);
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        float h=(vec4(-vViewPosition,0.)*viewMatrix).y+cameraPosition.y;
        float dirtBelt=1.-smoothstep(.32,.76,h-.35*dust);
        ${kind==='paint'?`
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.123,.090,.065),dust*.18+dirtBelt*(.109+.36*dust));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.064,.028)*(.6+photo.r),scar*.32);
        `:kind==='chrome'?`diffuseColor.rgb*=.98-.33*dust;`:`diffuseColor.rgb+=dust*vec3(.013,.012,.011);`}
      `).replace('#include <roughnessmap_fragment>',`
        float weather=texture2D(roughnessMap,rest.zy*.58).g*w.x+
          texture2D(roughnessMap,rest.xz*.5).g*w.y+
          texture2D(roughnessMap,rest.xy*.58).g*w.z;
        float roughnessFactor=clamp(roughness*(.44+weather*.83)+.27*dust+.08*dirtBelt,.04,1.);
      `).replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoatRoughness+=.43*dust+.14*scar;
          material.clearcoat*=1.-.72*scar-.23*dirtBelt;
        #endif
      `)
    }
    return mat
  }
  const screen=finish('screen',.091,.23,.009,1.64)
  screen.transparent=true
  screen.opacity=.48
  screen.depthWrite=false
  screen.forceSinglePass=true
  const compile=screen.onBeforeCompile
  screen.onBeforeCompile=shader=>{
    compile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a=clamp(diffuseColor.a+.22*dust+pow(1.-abs(dot(normal,normalize(vViewPosition))),3.)*.51,.26,.96);
      #include <opaque_fragment>
    `)
  }
  const cabin=finish('cabin',.82,.02,.07,.25)
  // Upholstery under the roof is sheltered from the outdoor dust/snow shader.
  cabin.userData.groundCover=true
  return {cabin,paint:finish('paint',.28,.231,.036,1.09), trim:finish('trim',.77,.055,.092,.76),
    chrome:finish('chrome',.237,.92,.022,1.42),glass:finish('glass',.143,.26,.021,1.64),screen}
}

function contactTexture(glow=false) {
  const n=64
  const data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    if(glow){
      const i=(y*n+x)*4, r=Math.hypot(x/31.5-1,y/31.5-1)
      data[i]=data[i+1]=data[i+2]=255
      data[i+3]=255*Math.max(0,1-r)**2.7
      continue
    }
    const d=Math.pow(Math.abs(x/31.5-1),4)+Math.pow(Math.abs(y/31.5-1),4)
    data[(y*n+x)*4+3]=204*Math.max(0,1-Math.pow(d,.33))**.65
  }
  const t=new THREE.DataTexture(data,n,n)
  t.needsUpdate=true; t.magFilter=THREE.LinearFilter
  return t
}

function makeBatch(material) {
  const position=[], color=[], uv=[], index=[], ends=[]
  function quad(a,b,c,d,tint,coords) {
    const base=position.length/3
    position.push(...a,...b,...c,...d)
    for(let i=0;i<4;i++) color.push(tint.r,tint.g,tint.b)
    index.push(base,base+1,base+2,base,base+2,base+3)
    if(coords) {
      const [u0,v0,u1,v1]=coords
      uv.push(u0,v0,u1,v0,u1,v1,u0,v1)
    } else for (const [x,y,z] of [a,b,c,d]) uv.push(.72*x+.21*z+.39*y, .72*z+.68*y)
  }
  // Smooth normals only across a continuous stamping. Separate closures use
  // separate lattices, preserving the crisp line at every real shut edge.
  function grid(n,m,f,tint,coords){
    const start=position.length/3
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m
      const [x,y,z]=f(u,v,i,j)
      position.push(x,y,z)
      color.push(tint.r,tint.g,tint.b)
      if(coords)uv.push(mix(coords[0],coords[2],u),mix(coords[1],coords[3],v))
      else uv.push((x+.76*z)*.43,(y-.53*z+.41*x)*.5)
      if(i<n&&j<m){
        const a=start+j*(n+1)+i,b=a+n+1
        index.push(a,a+1,b+1,a,b+1,b)
      }
    }
  }
  function finish(group,name) {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(position,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(color,3))
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    g.setIndex(index)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const m = new THREE.Mesh(g,material)
    m.castShadow=m.receiveShadow=!material.transparent
    m.name=name
    group.add(m)
    if (name.endsWith('shadow')) return () => {}
    const {position:pos,normal}=g.attributes
    const points=pos.clone(),normals=normal.clone()
    const v=new THREE.Vector3()
    return transforms=>{
      let start=0
      for(let i=0;i<ends.length;i++) {
        const matrix=transforms[i]
        for(let j=start;j<ends[i];j++) {
          v.fromBufferAttribute(points,j).applyMatrix4(matrix)
          pos.setXYZ(j,v.x,v.y,v.z)
          v.fromBufferAttribute(normals,j).transformDirection(matrix)
          normal.setXYZ(j,v.x,v.y,v.z)
        }
        start=ends[i]
      }
      pos.needsUpdate=normal.needsUpdate=true
    }
  }
  return {quad,grid,finish,endVehicle:()=>ends.push(position.length/3)}
}

const black=0x14181c, tire=0x242628, silver=0xc0c6c9, red=0xa70708, orange=0xe56006, ivory=0xe1ded4
const blue=0x1d3652
const mix=(a,b,t)=>a+(b-a)*t

export function createVehicles() {
  const result = new THREE.Group()
  result.name = 'Abandoned traffic'
  const {map,regions} = livery()
  const standard = opts=>new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,...opts})
  const bulbs=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,transparent:true,opacity:0,depthWrite:false})
  const halos=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,transparent:true,map:contactTexture(true),opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})
  const ink=standard({map,roughness:.47,metalness:.075,alphaTest:.65})
  // Preserve the printed lettering as the source of the night-time emission.
  // UV bounds are in atlas pixels, left-to-right from the upper left.
  const signLevel={value:0}
  ink.customProgramCacheKey=()=> 'backlit-livery'
  ink.onBeforeCompile=shader=>{
    shader.uniforms.signLevel=signLevel
    shader.fragmentShader='uniform float signLevel;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec2 pixel=vec2(vMapUv.x,1.-vMapUv.y)*vec2(${map.image.width}.,${map.image.height}.);
      if(pixel.x < 384. && pixel.y < 96.){
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.71,1.17,.63)*signLevel;
      }else if(pixel.x < 768. && pixel.y > 140. && pixel.y < 244.){
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(3.82,3.12,1.4)*signLevel;
      }
    `)
  }
  const cracked=standard({map,roughness:.127,metalness:.29,transparent:true,depthWrite:false,opacity:.56,envMapIntensity:1.56})
  cracked.forceSinglePass=true
  const batches = {
    ...Object.fromEntries(Object.entries(autoFinishes()).map(([name,m])=>[name,makeBatch(m)])),
    crack:makeBatch(cracked),
    decal:makeBatch(ink),
    lights:makeBatch(bulbs),
    glints:makeBatch(halos),
    shadow:makeBatch(new THREE.MeshBasicMaterial({map:contactTexture(),side:THREE.DoubleSide,transparent:true,depthWrite:false}))
  }
  result.userData.darkness=(amount=0)=>{
    signLevel.value=amount
    bulbs.color.setScalar(1+amount*7.2)
    bulbs.opacity=Math.min(1,amount*1.9)
    halos.opacity=amount*.73
  }
  fleet.forEach(([type, , , , paint, damage],i)=>{
    const obstacle=vehicleObstacles[i]
    const {x,z,yaw,w,l}=obstacle
    const detailed=Math.hypot(x,z)<26
    const hero=[0,1,2,3,4,5,6,10,11,12,13].includes(i)
    const lit=[0,2,3,7,10,16,18,24,27,32].includes(i)
    const c=Math.cos(yaw), s=Math.sin(yaw)
    const width=sizes[type][0], side=width*.5, half=l*.5
    const hasCab=type!=='bus' && type!=='ambulance'
    function world([a,b,d], grounded) {
      if (!grounded && damage===2) [a,b]=[b-.79,side-a]
      if (!grounded && damage===1) {
        const hit=Math.max(0, d-half+1.28)*Math.max(0,.5-a/width)
        d -= hit*(hasCab?.087:.132)
        a += Math.sin(d*27+b*10)*hit*(hasCab?.016:.022)
        b += Math.sin(d*12+a*9)*hit*.019 + hit*.014
      }
      return [x+c*a+s*d,b,z-s*a+c*d]
    }
    const rgb = new THREE.Color()
    function q(mat,col,a,b,c,d,uv) {
      const shadow = mat==='shadow'
      batches[mat].quad(world(a,shadow),world(b,shadow),world(c,shadow),world(d,shadow),rgb.set(col),uv)
    }
    function grid(mat,col,n,m,point,uv){
      batches[mat].grid(n,m,(...args)=>world(point(...args)),rgb.set(col),uv)
    }
    function lamp(col,x,y,z,w,h,f=1,round=false){
      const rect=(mat,w,h,offset)=>{
        const p=(u,v)=>[x+u*w,y+v*h,z+f*offset]
        q(mat,col,p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),[0,0,1,1])
      }
      if(round)grid('lights',col,12,1,(u,v)=>[x+.5*w*v*Math.cos(2*Math.PI*u),y+.5*h*v*Math.sin(2*Math.PI*u),z+f*.002])
      else rect('lights',w,h,.002)
      rect('glints',w*3.6,h*4.6,.017)
    }
    function box(mat,col,x,y,z,dx,dy,dz) {
      const x0=x-dx/2,x1=x+dx/2,y0=y-dy/2,y1=y+dy/2,z0=z-dz/2,z1=z+dz/2
      const a=[x0,y0,z0], b=[x1,y0,z0], c=[x1,y0,z1], d=[x0,y0,z1]
      const e=[x0,y1,z0], f=[x1,y1,z0], g=[x1,y1,z1], h=[x0,y1,z1]
      q(mat,col,d,c,g,h); q(mat,col,c,b,f,g)
      q(mat,col,b,a,e,f); q(mat,col,a,d,h,e)
      q(mat,col,h,g,f,e); q(mat,col,a,b,c,d)
    }
    function label(id,x,y,z,w,h,axis=0,tint=0xffffff) {
      const a = w/2,b = h/2
      const p=(u,v)=>axis===2 ? [x+u,y,z-v] : axis ? [x,y+v,z-axis*u]:[x+u,y+v,z]
      q('decal',tint,p(-a,-b),p(a,-b),p(a,b),p(-a,b),regions[id==='plate'?id+i:id])
    }
    function line(mat,col,a,b,w) {
      const d=new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)).normalize()
      const n=new THREE.Vector3(0,Math.abs(d.y)>.95?0:1,Math.abs(d.y)>.95?1:0)
      n.cross(d).setLength(w*.5)
      const m=new THREE.Vector3().crossVectors(d,n).setLength(w*.5)
      const offsets=[n,m,n.clone().negate(),m.clone().negate()]
      const start=offsets.map(v=>[v.x+a[0],v.y+a[1],v.z+a[2]])
      const end=offsets.map(v=>[v.x+b[0],v.y+b[1],v.z+b[2]])
      for(let j=0;j<4;j++)q(mat,col,start[j],start[(j+1)%4],end[(j+1)%4],end[j])
    }
    function shade(x,z,w,l,y) {
      q('shadow',0x000000,[x-w/2,y,z-l/2],[x+w/2,y,z-l/2],[x+w/2,y,z+l/2],[x-w/2,y,z+l/2],[0,0,1,1])
    }
    shade(0,0,w*1.56,l*1.27,.019)
    function wheels(axle,r,spread=side) {
      const steps=hero?34:detailed?20:12
      for (const sign of [-1,1]) {
        if(damage!==2 && detailed) shade((spread-.14)*sign,axle,r*1.82,r*2.1,.022)
        const ring=(depth,rad,j)=>{
          const angle=2*Math.PI*j/steps
          return [sign*(spread+depth),r*(.98+rad*Math.cos(angle)),axle+r*rad*Math.sin(angle)]
        }
        function band(mat,col,x0,r0,x1,r1) {
          grid(mat,col,steps,1,(u,v)=>ring(mix(x0,x1,v),mix(r0,r1,v),steps*u))
        }
        const profile=hero?[[-.26,.85],[-.245,.971],[-.23,.995],[-.19,1],[-.186,.976],[-.18,1],[-.134,1],[-.13,.982],[-.125,1],[-.073,1],[-.052,.984],[-.029,.94],[-.009,.85],[-.012,.75],[-.021,.68],[-.017,.635]]:[[-.26,1],[-.05,1],[-.012,.85],[-.014,.63]]
        grid('trim',tire,steps,profile.length-1,(u,v,i,j)=>ring(...profile[j],i))
        band('chrome',silver,-.02,.64,-.011,.57)
        band('trim',0x292a29,-.011,.57,-.045,.53)
        band('trim',0x141616,-.045,.54,-.045,0)
        if(detailed||damage===2)band('trim',0x191b1c,-.26,.866,-.26,0)
        if(hero){
          band('trim',0x393938,-.009,.826,-.009,.815)
          band('trim',0x383633,-.009,.709,-.009,.69)
          band('chrome',0x918e88,-.044,.459,-.044,.197)
        }
        const spokes=type==='taxi'?13:type==='suv'?6:8
        for(let k=0;k<spokes;k++){
          const at=(f,depth,rad)=>ring(depth,rad,(k+f)*steps/spokes)
          const steel=type==='taxi'
          const y=steel?.4:.21
          const spoke=steel?'trim':'chrome'
          const col=steel?0x424445:0xabaead
          q(spoke,col,at(0,-.007,y),at(.66,-.007,y),at(.41,-.013,.57),at(.035,-.013,.57))
          if(hero)q('trim',0x3e4146,at(.66,-.007,y),at(.71,-.034,y),at(.46,-.034,.57),at(.41,-.013,.57))
        }
        if(type==='taxi')band('trim',0x44464a,-.007,.42,-.013,.18)
        band('chrome',0x848786,-.006,.24,.012,.184)
        band('chrome',silver,.012,.184,.014,0)
        if(hero)for(let k=0;k<5;k++){
          const [x,y,z]=ring(.014,.163,steps*k/5)
          box('chrome',0x646773,x,y,z,.014,.019,.019)
        }
      }
    }
    const kit={box,q,grid,wheels,line,label,lamp,regions,side,half,paint,detailed,hero,lit,damage,type,i}
    if (hasCab) saloon(kit)
    else if (type==='bus') cityBus(kit)
    else ambulance(kit)
    for(const batch of Object.values(batches))batch.endVehicle()
  })
  const transforms=Object.entries(batches).map(([name,batch])=>batch.finish(result,'Traffic · '+name))
  // The engine end rides lower. The heavier bus and ambulance remain pinned
  // against the road, listing toward one another as the water rises.
  let previous=0
  result.userData.flooded=(on,height=1.02)=>{
    const water=on?Math.max(0,height-.44):0
    if (water===previous) return
    previous=water
    const matrices=vehicleObstacles.map(({x,z,yaw},i)=>{
      const [kind,,,,,damage]=fleet[i]
      const t=Math.min(1,water/.58)
      let lift=water*(.32+.19*Math.sin(i*13.26))
      let pitch=.069+.03*Math.cos(i*22.14), roll=.128*Math.sin(i*73.73)
      if(kind==='taxi') {lift=water*.71;pitch=.057;roll=.103}
      if(damage===2) {lift=.026*t;pitch=.032;roll=.077}
      if(kind==='bus') {lift=.094*t;pitch=.048;roll=-.119}
      if(kind==='ambulance') {lift=.064*t;pitch=-.047;roll=.099}
      if(!water)return new THREE.Matrix4()
      const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch*t,yaw,roll*t,'YXZ'))
      m.multiply(new THREE.Matrix4().makeRotationY(-yaw))
      m.setPosition(x,.72+lift,z)
      return m.multiply(new THREE.Matrix4().makeTranslation(-x,-.72,-z))
    })
    for (const apply of transforms) apply(matrices)
  }
  return result
}

function cityBus({box,q,wheels,line,label,regions,side,half,paint,detailed,damage,lamp,lit}) {
  const axles=[-3.07,3.56]
  const glass=0x212725
  // Recess the chassis behind the side panels and the two door bays.
  box('trim',black,0,.942,0,2.03,1.216,11.55)
  // Rows of seats and a visible amber grab-rail behind the bus glazing.
  for(const s of [-1,1]){
    box('cabin',0x4c4c48,s*.972,2.64,0,.394,.128,11.25)
    box('paint',0xa3803c,s*.684,2.498,0,.028,.028,11.12)
    for(let i=0;i<13;i++){
      const z=-4.95+i*.792
      box('cabin',0x263842,s*.891,1.693,z,.534,.441,.09)
      box('cabin',0x344956,s*.891,1.941,z,.448,.102,.092)
      box('chrome',0x9d9f9a,s*.891,2.011,z,.382,.026,.026)
      if(i%3===2)box('paint',0xb29150,s*.681,1.996,z,.037,1.11,.037)
    }
  }
  box('cabin',black,.619,1.991,4.559,.643,.87,.221)
  box('cabin',0x35332f,.619,1.491,5.351,.784,.314,.725)
  box('cabin',0x232427,0,1.266,5.52,2.304,.226,.496)
  box('cabin',0x333433,0,2.706,0,2.46,.159,11.72)
  for (const z of axles) wheels(z,.505)
  box('cabin',black,0,2.031,-5.71,2.43,1.379,.288)
  box('paint',paint,0,2.838,0,2.538,.177,half*2-.071)
  box('paint',paint,0,2.971,0,2.26,.153,half*2-.21)
  box('paint',0xa3a8a6,0,3.061,0,2.095,.049,half*2-.36)
  for(const s of [-1,1]) {
    const cove=[[1.28,2.92,.03],[1.264,2.981,.054],[1.221,3.034,.101],[1.162,3.07,.132],[1.046,3.087,.18]]
    for(let j=1;j<cove.length;j++) {
      const p=(i,f)=>[s*cove[i][0],cove[i][1],f*(half-cove[i][2])]
      q('paint',paint,p(j-1,-1),p(j-1,1),p(j,1),p(j,-1))
      for(const f of [-1,1])q('paint',paint,p(j-1,f),[0,cove[j-1][1],p(j-1,f)[2]],[0,cove[j][1],p(j,f)[2]],p(j,f))
    }
    const X=s*side
    box('trim',0x505352,s*1.278,2.728,0,.034,.074,half*2-.203)
    box('chrome',0x919593,s*1.284,2.76,0,.035,.019,half*2-.169)
    box('paint',blue,s*1.28,2.895,0,.027,.055,half*2-.135)
    box('chrome',0xb8bdb6,s*1.094,3.079,0,.041,.026,half*2-.484)
    for(let j=0;j<6;j++) box('paint',0xc4c4bf,s*(j+.5)*.162,3.086,1.946,.047,.025,7.092)
    for(const [a,b] of [[-half,-3.66],[-2.48,2.97],[4.15,half]]) {
      box('paint',paint,s*1.129,.817,(a+b)/2,.289,1.032,b-a)
      box('trim',black,s*1.152,.33,(a+b)/2,.246,.101,b-a)
    }
    for (const z of axles) {
      box('paint',paint,s*1.128,1.205,z,.289,.286,1.19)
      const edge=j=>[X,.523+.573*Math.sin(Math.PI*j/12),z+.588*Math.cos(Math.PI*j/12)]
      for(let i=0;i<12;i++) {
        const a=edge(i), b=edge(i+1)
        q('paint',paint,a,b,[X,1.19,b[2]],[X,1.19,a[2]])
        line('trim',black,a,b,.044)
      }
    }
    box('paint',paint,s*1.135,1.448,0,.284,.252,half*2-.03)
    box('paint',blue,X,1.286,0,.016,.321,half*2-.031)
    box('paint',blue,X,.976,0,.021,.044,4.535)
    box('trim',black,X,1.587,0,.015,.081,half*2-.143)
    for (let n=0;n<9;n++) {
      const z=-5.02+1.246*n, x=s*1.272
      const broken=damage&&[2,7].includes(n)
      const a=z-.579,b=z+.579
      const pane=(y0,y1,u0,u1,tint)=>{
        const u=(n%4)*.25
        q('screen',tint,[x,y0,a],[x,y0,b],[x,y1,b],[x,y1,a],[u,u0,u+.25,u1])
      }
      pane(2.442,2.648,.79,1,0x262a2a)
      if(broken) q('crack',0xd7e0e5,[x,1.626,a],[x,1.626,b],[x,2.414,b],[x,2.414,a],regions.crack)
      else if(damage&&n===5) {
        // Fragments held in a broken side window's bottom seal.
        for(let k=0;k<12;k++) {
          const h=.046+Math.abs(Math.sin(k*4.11))*.14
          const l=a+k*.096
          q('glass',0x6f909c,[x,1.627,l],[x,1.627,l+.097],[x,1.657,l+.091],[x,1.62+h,l+.041])
        }
        box('trim',0x846e43,x,2.026,z+.283,.014,.814,.036)
        box('trim',0x6d6146,x,2.227,z,.016,.022,1.14)
      } else pane(1.626,2.414,0,.764,n%3===1?0x292f2e:0x303733)
      box('trim',black,s*1.251,2.148,z+.621,.059,1.153,.093)
      box('trim',black,s*1.28,2.428,z,.022,.031,1.159)
      box('chrome',0x888e91,s*1.29,2.431,z,.011,.011,1.158)
      box('trim',black,s*1.277,2.548,z,.027,.215,.045)
      if(detailed) {
        box('paint',paint,s*1.292,2.829,z,.015,.083,.011)
        box('chrome',0x989f9e,s*1.284,1.619,z,.021,.017,1.151)
        box('trim',0x7c7e7e,s*1.286,1.521,z-.527,.01,.111,.013)
        if (n===1||n===6)box('paint',red,s*1.292,2.377,z,.012,.039,.235)
        box('chrome',0x888f96,s*1.279,2.101,z-.611,.015,1.174,.016)
        box('trim',black,s*1.277,2.14,z+.611,.017,1.182,.054)
      }
    }
    for(const z of [-5.66,-4.434,-2.224,-.858,.188,1.432,2.655,4.374]){
      box('trim',0x51545a,s*1.279,.734,z,.019,.678,.014)
      box('chrome',silver,s*1.29,.994,z+.049,.013,.057,.066)
    }
    for(let j=-4;j<=4;j++)box('chrome',0xa0a199,s*1.28,.498+j*.057,-5.02,.024,.025,1.33)
    label('ny',s*1.292,1.286,2.24,2.492,.307,s)
    label('bus',s*1.305,2.551,3.071,1.21,.178,s)
    label('id',s*1.292,1.013,-4.122,.45,.181,s)
    label('grille',s*1.298,.698,-5.01,1.372,.502,s)
    box('trim',black,s*1.243,2.164,5.788,.107,1.184,.266)
    if(s<0) for(const z of [5.068,-1.53]) {
      box('trim',black,s*1.303,1.452,z,.05,2.237,1.334)
      for(const t of [-1,1]) {
        box('glass',0x202523,s*1.34,1.5,z+t*.312,.021,1.911,.543)
        box('trim',0x303338,s*1.357,1.237,z+t*.311,.01,.113,.568)
        box('chrome',0x949698,s*1.355,1.494,z+t*.59,.018,2.08,.021)
      }
      box('paint',0xe3b646,s*1.334,.324,z,.093,.048,1.318)
    }
    for (const z of [-4.84,-2.46,1.22,4.3])box('glass',orange,s*1.28,2.825,z,.014,.063,.176)
    box('trim',black,s*1.311,2.51,5.786,.59,.047,.06)
    box('trim',black,s*1.576,2.289,5.789,.196,.411,.092)
    box('glass',0x939ca3,s*1.576,2.289,5.735,.162,.383,.027)
    for(const f of [-1,1]) {
      const z=half*f
      box('paint',paint,s*1.16,1.974,z-.035*f,.187,1.786,.094)
      box('trim',black,.951*s,.857,z+f*.027,.421,.224,.071)
      box('glass',f===1?0xe4e4df:red,.9*s,.858,z+f*.072,.256,.176,.039)
      box('glass',orange,1.102*s,.858,z+f*.072,.101,.182,.037)
      box('glass',f===1?orange:red,1.075*s,2.849,z+.016*f,.194,.084,.054)
      if(lit){
        lamp(f===1?0xffca71:0xff220e,s*1.075,2.849,z+.046*f,.171,.07,f)
        lamp(f===1?0xffdeac:0xff200f,s*.90,.859,z+.096*f,.211,.133,f)
      }
    }
    const a=[s*.036,1.226,half+.004], b=[s*1.151,1.226,half+.002]
    const c=[s*1.151,2.329,half-.054], d=[s*.036,2.329,half-.054]
    if(s<0&&damage)q('crack',0xd7e1e9,a,b,c,d,regions.crack)
    else q('screen',glass,a,b,c,d)
    line('trim',0x2b2c2d,[s*.893,1.209,half+.033],[s*.47,1.51,half+.023],.027)
    line('trim',black,[s*.96,1.381,half+.041],[s*.146,1.589,half+.031],.047)
  }
  for (const f of [-1,1]) {
    const z=f*half
    box('paint',paint,0,.774,z-f*.111,side*2-.04,.882,.236)
    box('trim',black,0,.464,z-f*.021,side*2+.026,.197,.241)
    box('paint',blue,0,1.122,z,.06+side*1.945,.179,.036)
    label('plate',0,.746,z+f*.026,f*.336,.169)
    label('id',.789*f,.651,z+f*.025,f*.317,.12)
    for(const i of [-1,0,1])box('glass',f===1?orange:red,i*.278,2.867,z,.115,.055,.071)
  }
  box('trim',black,0,2.499,half-.043,2.347,.386,.097)
  label('bus',0,2.52,half+.013,2.24,.302)
  if(damage) {
    // Torn trim and a bent mirror bracket at the point of impact.
    line('chrome',silver,[-1.18,2.78,half-.03],[-1.41,2.49,half+.31],.045)
    line('trim',black,[-1.41,2.49,half+.31],[-1.27,1.64,half+.29],.029)
    line('trim',black,[-1.27,1.64,half+.29],[-1.12,1.39,half+.21],.026)
  }
  box('trim',black,0,1.737,half-.029,.067,1.205,.078)
  box('paint',paint,0,2.017,-half+.008,2.451,1.684,.024)
  label('grille',0,1.777,-half-.023,2.035,.796)
  label('ny',0,2.473,-half-.023,-1.715,.214)
  // Raised rooftop condenser, service hatches and electrical conduits.
  box('trim',0x6a7070,0,3.137,-3.118,2.11,.135,3.707)
  box('paint',0xb7bab5,0,3.223,-3.118,2.085,.191,3.683)
  for (const s of [-1,1]) {
    for(let j=0;j<3;j++)label('fan',s*.481,3.321,-4.247+1.106*j,.886,.886,2,0xd6d4cb)
    label('grille',s*1.048,3.225,-3.119,3.317,.153,s)
    box('trim',0x6b7375,s*.647,3.123,1.587,.041,.077,5.768)
    box('trim',0x606666,s*.983,3.344,-3.16,.033,.082,3.546)
    for(let j=0;j<5;j++)box('chrome',silver,s*.964,3.345,-4.805+j*.816,.082,.098,.065)
    for(const z of [-.567,1.42,3.77])box('chrome',silver,s*.646,3.148,z,.14,.034,.094)
  }
  for (const z of [-.126,2.122,4.162]) {
    box('trim',0x5a5b59,0,3.114,z,1.037,.073,.784)
    box('paint',paint,0,3.18,z,1.011,.092,.753)
    box('chrome',0x828687,0,3.234,z,.848,.027,.597)
    label('grille',0,3.249,z,.782,.516,2)
    for (const s of [-1,1])box('chrome',silver,s*.459,3.237,z,.037,.034,.289)
  }
  line('trim',black,[.729,3.092,-.202],[.76,3.571,-.261],.026)
  line('trim',black,[.76,3.571,-.261],[.834,3.811,-.573],.016)
  box('trim',black,.729,3.142,-.202,.114,.113,.107)
}

function ambulance({box,q,wheels,line,label,regions,side,half,paint,damage,lamp,lit}) {
  const ruby=0xbc0c0b, glass=0x252824
  wheels(-1.76,.435)
  wheels(2.456,.435,1.03)
  box('trim',black,0,.424,0,1.66,.271,6.51)
  box('paint',paint,0,1.927,-1.184,2.402,2.04,4.449)
  box('paint',paint,0,2.957,-1.187,2.28,.093,4.342)
  box('paint',paint,0,1.01,2.17,2.037,.232,2.496)
  box('paint',paint,0,1.653,1.464,2.028,1.111,.879)
  box('paint',paint,0,2.144,1.636,2.067,.179,1.189)
  box('paint',paint,0,.812,3.199,2.029,.942,.422)
  box('paint',paint,0,.822,1.553,2.046,.988,.771)
  box('trim',black,0,.474,3.384,2.123,.208,.211)
  label('grille',0,.965,3.424,1.226,.465)
  label('plate',0,.476,3.497,.36,.18)
  const a=[-.972,1.28,2.791], b=[.972,1.28,2.791], c=[.958,2.109,2.185], d=[-.958,2.109,2.185]
  if(damage)q('decal',0xd0d9df,a,b,c,d,regions.crack)
  else q('glass',glass,a,b,c,d)
  box('paint',paint,0,1.201,2.438,1.95,.162,1.064)
  label('ems',0,2.489,1.05,2.07,.326)
  label('ems',0,2.721,-half-.046,-1.847,.308)
  label('ems',0,3.008,-1.181,1.931,.335,2)
  box('trim',black,0,3.042,-.041,1.389,.078,.771)
  box('paint',ivory,0,3.127,-.041,1.326,.126,.723)
  box('trim',black,0,3.028,-2.747,.811,.045,.717)
  box('paint',paint,0,3.083,-2.747,.763,.085,.652)
  box('trim',black,0,1.414,-half,.123,2.246,.029)
  box('chrome',silver,0,1.414,-half-.014,.053,2.246,.028)
  line('trim',black,[.863,3.014,-.176],[.887,3.516,-.271],.022)
  for(const s of [-1,1]) {
    const x=s*side
    label('fan',s*.322,3.191,-.041,.588,.588,2)
    box('chrome',silver,s*1.153,2.995,-1.176,.044,.058,4.346)
    for(const z of [-3.365,1.002])box('chrome',silver,x,1.734,z,.055,2.439,.059)
    for (const z of [-3.215,-2.039,-.566,.769]) {
      box('trim',0x656867,s*1.204,2.189,z,.008,.958,.014)
      box('trim',0x656867,s*1.204,.914,z,.008,.452,.014)
    }
    for (const z of [-2.95,.371]) {
      box('trim',black,x,1.899,z,.041,.129,.191)
      box('chrome',silver,s*1.227,1.898,z,.016,.054,.123)
    }
    label('grille',s*1.21,2.367,-2.669,.582,.332,s)
    box('trim',black,s*1.21,2.28,.024,.04,.433,.896)
    box('glass',0x383d3d,s*1.237,2.28,.024,.019,.355,.834)
    box('chrome',silver,s*1.253,2.28,.024,.016,.036,.846)
    for(const [a,b] of [[-half,-2.27],[-1.25,1.019]])box('paint',paint,s*1.063,.674,(a+b)/2,.277,.567,b-a)
    box('paint',ruby,x,1.46,-1.178,.024,.437,4.416)
    box('paint',ruby,x,1.172,-1.179,.029,.057,4.422)
    box('chrome',silver,x,2.935,-1.182,.055,.059,4.435)
    label('star',s*1.211,2.188,-1.177,.897,.897,s)
    label('emsStrip',s*1.226,1.462,-1.182,3.279,.413,s)
    for(const z of [-3.179,-1.184,.819]) {
      box('chrome',silver,x,2.751,z,.054,.211,.386)
      box('glass',ruby,s*1.242,2.756,z,.026,.164,.342)
      box('trim',black,s*1.209,.814,z,.019,.73,.016)
    }
    for (const z of [-2.361,.441])box('chrome',silver,s*1.208,.805,z,.046,.116,.172)
    box('paint',paint,s*.577,1.427,-half,.998,2.239,.041)
    for(const y of [.697,1.394,2.264])box('chrome',silver,s*1.072,y,-half-.033,.11,.165,.049)
    box('trim',black,s*.581,1.94,-half-.023,.821,.772,.022)
    box('chrome',silver,s*.951,1.679,-half-.067,.039,.628,.044)
    label('hazard',s*.58,.855,-half-.027,-.981,.693)
    label('hazard',s*.58,1.319,-half-.027,-.981,.201)
    box('glass',glass,s*.581,1.94,-half-.027,.781,.718,.032)
    box('chrome',silver,s*.173,1.407,-half-.028,.071,.233,.033)
    box('trim',black,s*1.127,.839,-half,.163,.601,.061)
    box('glass',ruby,s*1.127,.834,-half-.038,.122,.547,.033)
    if(lit) {
      lamp(0xff1205,s*1.127,.891,-half-.057,.107,.269,-1)
      lamp(s>0?0xe53517:0x3762e3,s*.633,2.325,1.992,.298,.132)
    }
    box('trim',black,s*.543,.369,-half,.991,.137,.237)
    box('glass',ivory,s*.838,1.004,half-.017,.372,.243,.086)
    box('glass',orange,s*.931,.839,half-.019,.164,.061,.087)
    box('paint',ruby,s*1.026,1.059,1.524,.022,.144,.799)
    label('star',s*1.028,.791,1.532,.343,.341,s)
    q('glass',glass,[s*1.025,1.291,1.199],[s*1.025,1.291,2.654],[s*1.021,2.098,2.107],[s*1.021,2.098,1.197])
    line('paint',paint,[s*.982,1.243,2.768],[s*.979,2.137,2.152],.123)
    box('trim',black,s*1.142,1.524,2.238,.337,.056,.076)
    box('trim',black,s*1.297,1.623,2.236,.138,.308,.132)
    for(const z of [1.068,-half-.058])box('glass',ruby,s*.991,2.782,z,.286,.232,.073)
    box('glass',s===1?ruby:blue,s*.633,2.326,1.783,.625,.182,.378)
  }
  box('paint',ivory,0,2.317,1.785,.649,.146,.363)
  for(let i=-4;i<=4;i++) {
    box('glass',i%2===0?ruby:ivory,i*.211,2.943,-half-.006,.157,.058,.061)
    if(lit)lamp(i%2===0?0xf32a16:0xfec489,i*.211,2.943,-half-.038,.133,.045,-1)
  }
}
