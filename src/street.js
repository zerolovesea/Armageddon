import * as THREE from 'three'

const PI = Math.PI
const steel = 0xacb0ab
const iron = 0x424844
const cord = 0x232322
const amber = 0xe3931b
const green = 0x16473d

// One atlas for all printed and enamel surfaces. Signs have individual grime,
// pale drip edges and fading, baked at load time to keep the render pass cheap.
function makeSigns(random) {
  const canvas = document.createElement('canvas')
  const scale=2
  canvas.width=1024*scale
  canvas.height=1280*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  const rects = {}
  const ink = '#111714'
  const white = '#fffdeb'

  function print(str,x,y,size,fill=white,w=1024,weight=700) {
    ctx.font = weight + ' ' + size + 'px Helvetica, Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fill
    ctx.fillText(str,x,y,w)
  }
  function rect(x,y,w,h,fill) {
    ctx.fillStyle = fill
    ctx.fillRect(x,y,w,h)
  }
  function paint(key,x,y,w,h,bg,painted) {
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,0,w,h)
    ctx.clip()
    rect(0,0,w,h,bg)
    painted()
    const tint = ctx.createLinearGradient(0,0,w*.15,h)
    tint.addColorStop(0,'#08090475')
    tint.addColorStop(.18,'#e2ddc42a')
    tint.addColorStop(.65,'#ceccaa00')
    tint.addColorStop(1,'#11181534')
    rect(0,0,w,h,tint)
    for(let i=0; i<w*.18; i++) {
      rect(random()*w,0,random()*6,h*random(),random()>.45?'#4b352117':'#f2e5d611')
    }
    for(let i=0; i<w*h*.012; i++) {
      rect(random()*w,random()*h,random()*4,random()*6,random()>.5?'#51403256':'#f2ddcd4a')
    }
    ctx.restore()
    rects[key] = [(x+1)/1024,1-(y+h-1)/1280,(w-2)/1024,(h-2)/1280]
  }
  for(const [i,key] of ['W 23 St','8 Av'].entries()) {
    const w = i ? 352:496
    paint(key,0,i*140,w,136,'#006240',()=>{
      ctx.strokeStyle=white
      ctx.lineWidth=4
      ctx.beginPath()
      ctx.roundRect(5,5,w-10,126,12)
      ctx.stroke()
      print(key,w/2,73,104,white,w-35)
    })
    paint(i?'left':'right',504,i*140,512,136,ink,()=>{
      if(i){ ctx.translate(512,0); ctx.scale(-1,1) }
      rect(13,20,402,96,white)
      ctx.beginPath()
      ctx.moveTo(412,5)
      ctx.lineTo(501,68)
      ctx.lineTo(412,131)
      ctx.closePath()
      ctx.fill()
      if(i){ ctx.translate(512,0); ctx.scale(-1,1) }
      print('ONE WAY',i?299:213,73,80,ink,385,900)
    })
  }
  paint('LED',369,150,120,120,'#222222',()=>{
    const glow = ctx.createRadialGradient(60,60,4,60,60,62)
    glow.addColorStop(0,'#b2b2b2')
    glow.addColorStop(.77,'#7c7c7c')
    glow.addColorStop(1,'#282828')
    rect(0,0,120,120,glow)
    for(let y=0;y<120;y+=6) {
      for(let x=(y%12?0:-3);x<120;x+=6) {
        ctx.beginPath()
        ctx.arc(x+3,y+3,2.6,0,2*PI)
        ctx.fillStyle = '#ffffffdb'
        ctx.fill()
        ctx.strokeStyle = '#00000095'
        ctx.lineWidth = .88
        ctx.stroke()
      }
    }
  })
  paint('no parking',0,286,206,288,'#982c21',()=>{
    print('NO',103,52,69)
    print('STANDING',103,107,47,white,188)
    print('Anytime',103,175,42)
    print('↔',103,235,92)
  })
  paint('station',214,286,508,132,'#101313',()=>{
    rect(10,11,488,4,white)
    print('23 Street',178,79,75,white,310)
    for (const [i,letter] of ['C','E'].entries()){
      ctx.fillStyle='#2359b2'
      ctx.beginPath()
      ctx.arc(380+i*77,73,36,0,2*PI)
      ctx.fill()
      print(letter,380+i*77,78,54)
    }
  })
  paint('stop',731,286,256,256,'#0f1010',()=>{
    for (const [i,h] of [45,25,16,32].entries()){
      ctx.beginPath()
      ctx.roundRect(52+i*40,h,32,180-h,15)
      ctx.fillStyle = '#ff691e'
      ctx.fill()
    }
    ctx.beginPath()
    ctx.roundRect(52,118,152,115,44)
    ctx.fill()
    ctx.translate(75,163)
    ctx.rotate(-.72)
    ctx.beginPath()
    ctx.roundRect(-23,-93,42,130,22)
    ctx.fill()
    ctx.setTransform(scale,0,0,scale,0,0)
    for (let x=731;x<987;x+=7) rect(x,286,2,256,'#180e0777')
    for (let y=286;y<542;y+=7) rect(731,y,256,2,'#180e0777')
  })
  paint('paper',216,430,290,390,'#d8d3bd',()=>{
    rect(0,0,290,72,'#5b201a')
    print('THE DAILY',145,40,55,white,268,900)
    print('BLACKOUT',145,117,61,ink,263,900)
    rect(15,151,260,131,'#363d3c')
    for(let i=0;i<20;i++)rect(i*12+26,280,14,-100*random(),'#111413')
    for(let i=0;i<13;i++)for(let j=0;j<3;j++)rect(16+j*90,296+i*7,79*random(),4,'#635c50')
  })
  paint('mail',0,584,208,176,'#102d4b',()=>{
    for (let i=0; i<4; i++) rect(29+i*15,20+i*16,153-i*32,10,white)
    print('U.S. MAIL',104,115,40,white,181)
    print('COLLECTION',104,148,17,white)
  })
  paint('warning',0,842,992,160,white,()=>{
    ctx.transform(1,0,-.5,1,0,0)
    for (let i=0;i<8;i++)rect(i*142,-1,71,164,'#cf4c1e')
  })
  paint('speed',530,550,204,274,white,()=>{
    print('SPEED',102,38,48,ink,178)
    print('LIMIT',102,83,48,ink,172)
    print('25',102,199,171,ink,177,800)
  })
  paint('road',756,552,258,253,'#ff8615',()=>{
    print('ROAD',129,61,61,ink,226)
    print('WORK',129,128,61,ink,226)
    print('AHEAD',129,193,61,ink,226)
  })
  paint('routes',0,1024,172,248,'#d5d4bd',()=>{
    ctx.save()
    ctx.translate(75,140)
    ctx.rotate(.38)
    for(let i=-13; i<=13; i++) rect(-170,i*12,340,3,'#f5f5e7')
    for(let i=-6; i<=6; i++) rect(i*33,-200,6,400,'#f5f5e7')
    for(const [x,color] of [[-31,'#146596'],[9,'#c34c2b'],[36,'#119383']]) {
      rect(x,-200,4,400,color)
      for(let i=-4;i<=4;i++)rect(x-1,i*36,6,5,ink)
    }
    rect(-170,12,340,4,'#c38f26')
    rect(-170,-48,340,4,'#285c95')
    ctx.restore()
    rect(0,0,172,30,'#09172a')
    print('Chelsea',52,17,21)
    print('23 St',144,15,13)
    rect(0,223,172,25,ink)
    print('MANHATTAN  /  BUS SERVICE',86,237,10)
  })
  paint('bus',177,1024,234,236,'#0c497c',()=>{
    print('M20',117,65,108,white,217)
    rect(0,119,234,117,white)
    print('8 AV',117,155,48,ink)
    print('W 23 ST',117,205,40,ink)
  })
  paint('stationName',418,1024,600,65,'#0e262c',()=>print('8 Avenue    /    W 23 Street',300,35,44))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return { texture,rects }
}

// Periodic dirt and corrosion mask in metre-scale world coordinates.
function patina(random) {
  const N = 512
  const values = new Float32Array(N*N)
  for(let size=4; size<=N; size*=2) {
    const grid = Float32Array.from({length:size*size},()=>random()-.5)
    const point = (x,y)=>grid[(x%size)+(y%size)*size]
    for(let i=0;i<N*N;i++) {
      const x = i%N*size/N, y = Math.floor(i/N)*size/N
      const a = Math.floor(x), b = Math.floor(y)
      values[i] += THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(point(a,b),point(a+1,b),x-a),
        THREE.MathUtils.lerp(point(a,b+1),point(a+1,b+1),x-a),
        y-b
      )*.178
    }
  }
  const pixels = new Uint8ClampedArray(N*N*4)
  values.forEach((value,i)=>{
    const oxide=THREE.MathUtils.smoothstep(value,.16,.39)
    const shade=.77-value*.89-(random()>.989?.46:0)
    pixels[4*i]=(shade+.18*oxide)*255
    pixels[4*i+1]=(shade-.19*oxide)*255
    pixels[4*i+2]=(shade-.34*oxide)*255
    pixels[4*i+3] = 255
  })
  const texture = new THREE.DataTexture(new Uint8Array(pixels.buffer),N,N)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy=4
  texture.needsUpdate = true
  return texture
}

function radialTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'rgba(255,255,255,1)')
  g.addColorStop(.22,'rgba(255,255,255,.6)')
  g.addColorStop(.55,'rgba(255,255,255,.14)')
  g.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,128,128)
  return new THREE.CanvasTexture(c)
}

export function createStreet() {
  let seed = 53289
  const random = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const dirt = patina(random)
  const { texture,rects } = makeSigns(random)
  const falloff = radialTexture()
  const weathered = { vertexColors:true, map:dirt, roughnessMap:dirt, bumpMap:dirt, bumpScale:.0024 }
  const materials = {
    steel: new THREE.MeshStandardMaterial({...weathered,metalness:.79,roughness:.68}),
    paint: new THREE.MeshStandardMaterial({...weathered,metalness:.14,roughness:.74}),
    sign: new THREE.MeshStandardMaterial({map:texture,roughness:.55,metalness:.1}),
    optic: new THREE.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.37}),
    hand: new THREE.MeshBasicMaterial({map:texture}),
    lens: new THREE.MeshBasicMaterial({vertexColors:true}),
    LED: new THREE.MeshBasicMaterial({map:texture,vertexColors:true}),
    glass: new THREE.MeshStandardMaterial({color:0x86a9a9,roughness:.22,metalness:.33,
      transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide,roughnessMap:dirt}),
    halo: new THREE.MeshBasicMaterial({map:falloff,vertexColors:true,transparent:true,
      opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}),
    ao: new THREE.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,
      color:0x070605,opacity:.85,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  }
  // Bake transforms into indexed buffers. The entire intersection uses a
  // single draw per finish, including every nut, cable and signal lens.
  const all = new THREE.Group()
  all.name = 'Street furniture'
  all.userData.lamps=[]
  const batches = {}
  const up = new THREE.Vector3(0,1,0)
  const orient = new THREE.Quaternion()
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  const normalMatrix = new THREE.Matrix3()
  const transform = new THREE.Matrix4()
  const tint = new THREE.Color()
  let frame = new THREE.Matrix4()
  function at(x,y,z,yaw,build,roll=0,pitch=0) {
    const parent = frame
    frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ'))
    frame.setPosition(x,y,z).premultiply(parent)
    build()
    frame = parent
  }
  function stamp(geo,x,y,z,w,h,d,color,finish='paint',q,rect) {
    const b = batches[finish] ??= {position:[],normal:[],color:[],uv:[],index:[]}
    const first = b.position.length/3
    const pts = geo.attributes
    if(q) transform.makeRotationFromQuaternion(q)
    else transform.identity()
    transform.scale(p.set(w,h,d)).setPosition(x,y,z).premultiply(frame)
    normalMatrix.getNormalMatrix(transform)
    if(color?.isColor) tint.copy(color)
    else tint.set(color)
    for(let i=0;i<pts.position.count;i++) {
      p.fromBufferAttribute(pts.position,i).applyMatrix4(transform)
      n.fromBufferAttribute(pts.normal,i).applyNormalMatrix(normalMatrix)
      b.position.push(p.x,p.y,p.z)
      b.normal.push(n.x,n.y,n.z)
      const ao = (finish==='paint'||finish==='steel') ? .58+.42*Math.min(1,Math.max(0,p.y-.18)*3.5) : 1
      b.color.push(tint.r*ao,tint.g*ao,tint.b*ao)
      if(rect) b.uv.push(rect[0]+pts.uv.getX(i)*rect[2],rect[1]+pts.uv.getY(i)*rect[3])
      else if(finish==='paint'||finish==='steel') b.uv.push(p.x+p.z*.8,p.y+p.z*.49)
      else b.uv.push(pts.uv.getX(i),pts.uv.getY(i))
    }
    for(const idx of geo.index.array)b.index.push(idx+first)
  }
  const boxUnit = new THREE.BoxGeometry()
  const planeUnit = new THREE.PlaneGeometry()
  const disk = new THREE.CircleGeometry(1,24)
  const sphereUnit = new THREE.SphereGeometry(1,10,6)
  const cylCache = new Map()
  function tubeUnit(ratio,sides,open=false,angle=2*PI) {
    const key = [ratio,sides,open,angle].join('-')
    if(!cylCache.has(key)) cylCache.set(key,new THREE.CylinderGeometry(ratio,1,1,sides,1,open,0,angle))
    return cylCache.get(key)
  }
  function box(x,y,z,w,h,d,color,finish) {
    stamp(boxUnit,x,y,z,w,h,d,color,finish)
  }
  function ball(x,y,z,rx,ry,rz,color,finish) {
    stamp(sphereUnit,x,y,z,rx,ry,rz,color,finish)
  }
  function pole(x,y,z,r,h,color,finish,top=r,sides=10) {
    stamp(tubeUnit(top/r,sides),x,y,z,r,h,r,color,finish)
  }
  function rod(start,end,r,color,finish,sides=7) {
    const delta = new THREE.Vector3(...end).sub(new THREE.Vector3(...start))
    const length = delta.length()
    orient.setFromUnitVectors(up,delta.normalize())
    stamp(tubeUnit(1,sides),...(start.map((v,i)=>(v+end[i])/2)),r,length,r,color,finish,orient)
  }
  function curve(points,r,color,finish,steps=12,sides=6) {
    const path = new THREE.CatmullRomCurve3(points.map(point=>new THREE.Vector3(...point)))
    const shape = new THREE.TubeGeometry(path,steps,r,sides)
    stamp(shape,0,0,0,1,1,1,color,finish)
  }
  function label(key,x,y,z,w,h) {
    stamp(planeUnit,x,y,z,w,h,1,0xffffff,key==='stop'?'hand':'sign',null,rects[key])
  }
  function board(key,x,y,z,w,h,reverse=key) {
    box(x,y,z,w+.012,h+.012,.032,steel,'steel')
    label(key,x,y,z+.017,w,h)
    if(reverse) at(x,y,z,PI,()=>label(reverse,0,0,.017,w,h))
    if(['8 Av','W 23 St','left','right','station','warning','speed'].includes(key)){
      for(const s of [-1,1]){
        const u=x+s*w*.441
        rod([u,y,z-.021],[u,y,z+.022],.017,0x413931,'steel',9)
        rod([u,y,z+.022],[u,y,z+.031],.012,steel,'steel',6)
      }
    }
  }
  function shadow(x,z,w,d) {
    orient.setFromAxisAngle(new THREE.Vector3(1,0,0),-PI/2)
    stamp(planeUnit,x,.004,z,w,d,1,0xffffff,'ao',orient)
  }

  function mastFoot(tall) {
    shadow(0,0,1.3,1.3)
    box(0,.045,0,.52,.09,.52,iron,'steel')
    for (const x of [-.19,.19]) for(const z of [-.19,.19]) {
      pole(x,.099,z,.046,.018,0x69593e,'steel',.046,10)
      pole(x,.123,z,.032,.035,steel,'steel',.032,6)
      pole(x,.146,z,.019,.016,0x78583c,'steel',.019,8)
    }
    pole(0,.155,0,.245,.164,iron,'steel',.222,12)
    pole(0,.58,0,.215,.74,0x6b706c,'steel',.163,12)
    pole(0,1,0,.188,.13,steel,'steel',.12,12)
    box(0,.541,.19,.156,.423,.029,iron)
    box(0,.542,.206,.13,.39,.016,0x777670,'steel')
    for(const y of [.381,.696])rod([0,y,.21],[0,y,.225],.014,steel,'steel',6)
    for(const side of [-1,1]){
      box(.084*side,.553,.192,.011,.37,.027,0x514b41)
      pole(.079*side,.713,.187,.015,.056,0x958167,'steel')
    }
    for(const h of [.214,.239,.91,1.071])pole(0,h,0,h<.3?.238:.19,.021,0x695941,'steel',undefined,14)
    pole(0,.88+tall/2,0,.123,tall,steel,'steel',.071,12)
    pole(0,1.13,0,.132,.044,iron,'steel')
    pole(0,1.21,0,.132,.035,steel,'steel')
  }

  const redLight = new THREE.Color().setRGB(4.3,.026,.009)
  const amberLight = new THREE.Color().setRGB(4.2,1.03,.012)
  const visorAxis = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI/2,0,PI/2,'ZXY'))

  function signalHead(lit) {
    // Back panel, door seams, hinges and individual cutaway hoods.
    box(0,0,0,.452,1.36,.247,0xb96e13)
    box(0,0,-.137,.35,1.24,.051,amber)
    for(const x of [-.206,.206]){
      box(x,0,-.112,.018,1.36,.061,0xa05811)
      box(x,0,.103,.023,1.327,.024,0x402e1d)
    }
    for(const y of [-.652,-.216,.216,.652]){
      box(0,y,-.154,.37,.032,.031,0x92530e)
      box(0,y,.11,.419,.027,.038,0x564b34)
    }
    curve([[-.1,.71,-.07],[-.18,.58,-.207],[-.123,.165,-.25],[0,.025,-.267]],.015,cord)
    for(const y of [-.34,.38])rod([0,y,-.318],[0,y,-.164],.052,iron,'steel',8)
    for (let i=0;i<3;i++) {
      const y = (1-i)*.44
      box(0,y,.112,.438,.428,.088,amber)
      box(0,y,-.173,.26,.347,.024,0xd58c1a)
      for(const x of [-.222,.222]){
        box(x,y+.115,.104,.029,.088,.071,0xd7861d)
        box(x,y-.115,.104,.029,.088,.071,0xd7861d)
        pole(x,y,.114,.012,.37,0x73523a,'steel')
        for (const v of [-.174,.174]){
          const u=x*.79
          rod([u,y+v,.152],[u,y+v,.164],.019,0x423b30,'steel',10)
          rod([u,y+v,.164],[u,y+v,.177],.013,0xaea697,'steel',6)
        }
      }
      rod([0,y,.14],[0,y,.188],.194,0x4b351c,'paint',18)
      rod([0,y,.185],[0,y,.206],.169,0x161915,'paint',18)
      const lightColor = i===0 ? redLight:amberLight
      if(i===lit) stamp(disk,0,y,.208,.156,.156,1,lightColor,'LED',null,rects.LED)
      else {
        stamp(disk,0,y,.207,.154,.154,1,[0x321611,0x332319,0x10221b][i],'LED',null,rects.LED)
        for(let j=0;j<3;j++){
          const r=.147-j*.012
          const points=Array.from({length:16},(_,k)=>[r*Math.cos(k*.412),y+r*Math.sin(k*.412),.211])
          curve(points,.0024,0x2b261d,'optic',21,4)
        }
      }
      // The cylinder's open half is downward, leaving the light readable from the street.
      stamp(tubeUnit(1,22,true,PI),0,y,.311,.194,.31,.194,0xb36915,'paint',visorAxis)
      const rim=Array.from({length:13},(_,j)=>[Math.cos(PI*j/12)*.192,y+.192*Math.sin(PI*j/12),.466])
      curve(rim,.0054,0x66543d,'steel',20,4)
      stamp(tubeUnit(1,22,true,PI),0,y,.311,.19,-.31,.19,0x261f17,'paint',visorAxis)
      if(i===lit) stamp(planeUnit,0,y,.251,1.14,1.14,1,lightColor,'halo')
    }
    for(const s of [-1,1]) pole(0,s*.724,0,.069,.101,0xcd801a,'paint')
    rod([0,-.786,0],[0,-.786,-.275],.042,amber)
    rod([0,-.79,-.274],[0,.791,-.274],.04,0xb5770c)
    rod([0,.784,-.274],[0,.784,0],.042,amber)
  }

  function pedestrianLight() {
    rod([0,2.42,0],[-.5,2.42,0],.038,iron,'steel')
    rod([0,3.06,0],[-.5,3.06,0],.038,iron,'steel')
    box(-.493,2.74,0,.56,.62,.266,0xd18519)
    box(-.493,2.74,.135,.539,.56,.04,0x1c1b17)
    label('stop',-.493,2.74,.158,.48,.48)
    box(-.493,3.03,.19,.565,.029,.29,iron)
    for(const x of [-.765,-.223]) box(x,2.74,.2,.025,.588,.252,iron)
  }

  function signalMast(k) {
    mastFoot(6.86)
    pole(0,7.75,0,.095,.119,steel,'steel',.08)
    ball(0,7.814,0,.094,.058,.094,iron,'steel')
    const dropped = k===1
    const long = k%2===0
    const reach = long?6.7:5.75
    const elbow = [[-.09,5.25,0],[-.73,5.87,0],[-2.12,6.71,0],[-3.51,7.03,0],[-reach,7.16,0]]
    curve(elbow,.073,steel,'steel',18,10)
    rod([0,7.56,0],[-3.5,7.04,0],.038,iron,'steel')
    rod([0,6.58,0],[-1.28,6.27,0],.039,steel,'steel')
    for(const h of [5.24,6.58,7.56]) {
      pole(0,h,0,.128,.182,iron,'steel',.128,14)
      for(const y of [h+.079,h-.079])pole(0,y,0,.138,.021,0x8c826c,'steel',.138,14)
      box(-.129,h,0,.048,.178,.138,0x888377,'steel')
      for(const y of [h-.056,h+.056])rod([-.13,y,-.084],[-.13,y,.084],.018,0x63553c,'steel',6)
    }
    curve([[0,7.52,0],[-2.2,7.02,.05],[-4.8,6.81,.114],[-reach+.06,7.16,0]],.017,cord)
    for(const x of [-reach,-3.48]) {
      const y = x===-reach?7.16:7.03
      rod([x-.087,y,0],[x+.086,y,0],.091,iron,'steel',14)
      for(const dx of [-.068,.068]){
        rod([x+dx-.009,y,0],[x+dx+.009,y,0],.096,0x918b80,'steel',14)
        rod([x+dx,y+.06,0],[x+dx,y+.134,0],.019,0x534439,'steel',6)
      }
      box(x,y+.079,0,.185,.052,.087,0x796f5d,'steel')
      if (x!==-reach && !long) continue
      const detached = dropped && x===-reach
      const neck = detached?1.24:.25
      rod([x,y,0],[x,y-neck,0],detached?.016:.046,detached?cord:steel)
      if(!detached){
        pole(x,y-.188,0,.057,.047,0x6b5943,'steel')
        curve([[x+.228,y+.01,0],[x+.143,y-.125,-.048],[x+.114,y-.283,-.017],[x+.063,y-.339,-.033]],.011,cord)
      }
      at(x,y-neck,0,x===-reach?.125:-.035,()=>{
        at(0,-.79,0,0,()=>signalHead(k===0||k===2?0:detached?-1:1))
      },detached?.53:0,detached?.23:0)
    }
    const w = long?2.23:1.48
    for(const s of [-1,1]) {
      const x = -1.76+s*w*.32
      const high = x< -1.8?6.835:(long?6.104:6.272)
      const attachment = 5.48 + (k===3 ? -.154:.006)*s*w*.32
      rod([x,high,0],[x,attachment,.09],.022,iron,'steel')
      rod([x,high-.101,0],[x,high+.031,0],.046,0x776553,'steel')
      box(x,attachment+.034,.093,.096,.081,.043,0x615443,'steel')
      rod([x,attachment,.054],[x,attachment,.131],.014,steel,'steel',6)
    }
    at(-1.76,5.24,.1,0,()=>board(long?'W 23 St':'8 Av',0,0,0,w,.597),k===3?-.154:.006)
    pole(0,3.48,0,.119,.38,steel,'steel')
    board('right',-.24,3.58,.134,1.24,.331,'left')
    at(0,3.99,0,-PI/2,()=>board(long?'8 Av':'W 23 St',-.26,0,.124,long?1:1.4,.36))
    at(0,0,0,PI,()=>pedestrianLight())
    at(0,0,0,-PI/2,()=>pedestrianLight())
    box(.162,1.74,0,.274,.57,.43,0x929388,'steel')
    curve([[.22,2,0],[.19,2.26,.02],[0,2.44,0]],.019,cord)
  }

  function lampPost(damaged,lit) {
    mastFoot(6.53)
    pole(0,7.412,0,.099,.142,iron,'steel')
    at(0,7.42,0,0,()=>{
      curve([[0,0,0],[-.106,.457,0],[-.493,.86,0],[-1.16,1.123,0],[-2.81,1.316,0]],.067,steel,'steel')
      rod([-.03,-.64,0],[-1.85,1.2,0],.033,steel,'steel')
      rod([-.97,.293,0],[-.97,1.06,0],.024,steel,'steel')
      rod([-2.5,1.293,0],[-2.88,1.328,0],.091,iron,'steel')
      at(-3.101,1.327,0,0,()=>{
        ball(0,0,0,.557,.164,.242,0x81857f,'steel')
        box(0,-.037,0,.992,.062,.413,iron,'steel')
        box(-.15,-.075,0,.621,.09,.363,0x363936)
        const glass = lit ? new THREE.Color().setRGB(3.31,1.74,.49) : 0x9b9b84
        ball(-.15,-.108,0,.291,.088,.167,glass,lit?'lens':'paint')
        if(lit) {
          if(!damaged)all.userData.lamps.push(new THREE.Vector3(-.15,-.20,0).applyMatrix4(frame).toArray())
          stamp(planeUnit,-.153,-.14,0,1.64,1.52,1,glass,'halo')
          at(0,0,0,PI,()=>stamp(planeUnit,.153,-.14,0,1.64,1.52,1,glass,'halo'))
        }
        pole(.227,.166,0,.042,.09,iron,'steel')
        for(let j=0;j<6;j++){
          const x=.064+j*.052
          box(x,.137,0,.022,.042,.205,0x4f554e,'steel')
        }
        for(const side of [-1,1]){
          rod([-.39,-.083,.195*side],[.047,-.083,.195*side],.009,0x90806d,'steel',5)
          box(.29,-.055,.217*side,.087,.078,.031,0x837463,'steel')
        }
      },damaged?.48:0)
    },damaged?.37:0)
    if(damaged) curve([[0,7.4,0],[-1.729,6.915,.12],[-2.798,7.3,.13],[-2.98,7.59,0]],.027,cord)
  }

  function hydrant() {
    shadow(0,0,.99,.99)
    pole(0,.092,0,.217,.147,iron)
    pole(0,.447,0,.158,.65,0x222a27)
    for(const h of [.172,.71]) pole(0,h,0,.185,.061,iron,'steel')
    ball(0,.751,0,.179,.153,.179,steel,'steel')
    pole(0,.91,0,.057,.062,iron,'steel',.057,5)
    for(let j=0;j<8;j++){
      const u=Math.cos(j*.785)*.165,v=Math.sin(j*.785)*.165
      pole(u,.737,v,.021,.032,0x928573,'steel',.021,6)
      rod([u*.75,.814,v*.75],[u*.29,.899,v*.29],.021,steel,'steel',5)
    }
    for(let i=0;i<3;i++) at(0,0,0,(i-1)*PI/2,()=>{
      const r = i===1?.127:.092
      rod([0,.486,.097],[0,.486,.235],r,iron)
      rod([0,.486,.204],[0,.486,.266],r*1.13,steel,'steel',10)
      rod([0,.486,.266],[0,.486,.315],.043,iron,'steel',5)
    })
    const chain=new THREE.CatmullRomCurve3([[-.23,.493,0],[-.217,.186,.125],[-.101,.209,.217],[0,.477,.291]].map(p=>new THREE.Vector3(...p)))
    const ring=new THREE.TorusGeometry(.019,.004,3,8)
    for(let j=0;j<=24;j++){
      const q=chain.getPointAt(j/24)
      orient.setFromUnitVectors(up,chain.getTangentAt(j/24))
      if(j%2)orient.multiply(new THREE.Quaternion().setFromAxisAngle(up,PI/2))
      stamp(ring,q.x,q.y,q.z,.71,1.17,.68,steel,'steel',orient)
    }
  }

  function kiosk() {
    shadow(0,0,1.43,1.35)
    for(const x of [-.266,.266]) box(x,.169,0,.104,.33,.499,0x1d334a)
    box(0,.604,0,.645,.837,.571,0x1b3454)
    at(0,1.016,0,PI/2,()=>rod([0,0,-.321],[0,0,.321],.285,0x26466b,'paint',18))
    box(0,.961,.273,.594,.135,.064,0x233954)
    box(0,.957,.306,.482,.052,.017,cord)
    box(0,.927,.339,.481,.026,.059,iron,'steel')
    label('mail',0,.647,.287,.428,.351)
    for(const s of [-1,1]) at(s*.323,.622,0,s*PI/2,()=>label('mail',0,0,0,.407,.353))
  }

  function newsBox(col) {
    shadow(0,0,1.16,1.1)
    box(0,.032,0,.563,.061,.467,iron)
    box(0,.286,0,.332,.52,.334,col)
    box(0,.866,0,.61,.727,.423,col)
    box(0,1.236,.044,.64,.052,.521,col)
    box(0,.874,.228,.504,.612,.058,iron)
    label('paper',0,.876,.258,.469,.588)
    box(0,.542,.262,.379,.036,.074,steel,'steel')
  }

  function litter() {
    shadow(0,0,1.2,1.2)
    pole(0,.439,0,.271,.846,0x27302c,'paint',.349,12)
    for(let i=0;i<12;i++) at(0,0,0,2*PI*i/12,()=>rod([0,0,.274],[0,.89,.354],.019,iron,'steel',4))
    for(const [h,r] of [[.088,.303],[.804,.361],[.9,.39]]) pole(0,h,0,r,.06,iron)
    pole(0,.92,0,.341,.041,0x161919)
    for(let i=0;i<3;i++) ball((i-1)*.15,.937,(i%2-.5)*.154,.151,.061+random()*.165,.147,0x242a2b)
  }

  function railing() {
    for(const x of [-.903,.903]) {
      box(x,.069,0,.148,.134,.568,iron,'steel')
      box(x,.614,0,.096,1.22,.105,0xd1742e)
      pole(x,1.25,0,.084,.107,0xe78516,'paint')
    }
    for(const y of [.47,.96]) board('warning',0,y,.07,2.186,.276)
  }

  function subway() {
    // Paired orb finials and the green cast-iron fence of a downtown stairwell.
    const extent = 2.543
    box(0,.018,0,1.92,.035,extent*2,0x171c1b)
    for(const x of [-1,1]) {
      shadow(x,0,.98,7.3)
      for(let i=-2;i<=2;i++) {
        const z = i*extent/2
        box(x,.619,z,.109,1.238,.115,green)
        box(x,.145,z,.186,.29,.171,iron)
        box(x,1.219,z,.151,.091,.15,green)
        if(i===2) {
          pole(x,1.98,z,.055,1.622,green)
          pole(x,2.731,z,.122,.162,iron,'steel',.165)
          ball(x,2.965,z,.223,.226,.223,0xb1c6af)
          pole(x,3.015,z,.229,.099,green)
          ball(x,3.072,z,.216,.169,.216,0x00734b)
        }
      }
      for(let i=0;i<32;i++) box(x,.621,-extent+extent*(i+.5)/16,.029,.84,.029,green)
      for(const y of [.173,1.081]) box(x,y,0,.109,.108,5.16,green)
      for(const z of [-.896,1.34]) at(x,.837,z,x*PI/2,()=> board('station',0,0,.054,1.789,.472))
    }
    for(const y of [.173,1.081]) box(0,y,-extent,2,.108,.109,green)
    for(let i=0;i<13;i++) box(-.9+i*.15,.616,-extent,.029,.844,.029,green)
    board('station',0,.813,-extent-.044,1.8,.473)
    for(let i=0;i<7;i++) box(0,.04,.36+i*.313,1.884,.014,.033,0x262922+i*0x0a0a0a)
  }

  function busShelter() {
    // Cantilevered glass roof, slatted benches and printed route map.
    shadow(0,-.26,6.1,2.35)
    for(const x of [-1.84,-.64,.64,1.84]) {
      box(x,1.24,-.6,.092,2.48,.091,steel,'steel')
      box(x,.072,-.6,.17,.144,.187,iron)
      rod([x,1.967,-.6],[x,2.47,.37],.032,steel,'steel')
      box(x,2.47,0,.076,.083,1.64,steel,'steel')
    }
    for(const z of [-.767,.767]) box(0,2.512,z,4.36,.13,.087,iron,'steel')
    for(const x of [-2.12,2.12]) box(x,2.512,0,.129,.13,1.6,iron,'steel')
    box(0,2.531,0,4.21,.043,1.47,0x58676b)
    board('stationName',-.4,2.356,.791,3.11,.315,false)
    // One panel has been knocked out, leaving only the clamping hardware.
    for(const x of [-1.242,1.242]) box(x,1.272,-.622,1.138,2.128,.012,0xffffff,'glass')
    for(const x of [-.58,.58]) for(const y of [.25,2.08]) box(x,y,-.605,.138,.054,.064,iron)
    for(const x of [-1.06,1.06]) {
      box(x,.233,-.18,.073,.465,.253,iron)
      box(x,.411,-.18,.08,.06,.615,steel,'steel')
    }
    for(let i=0;i<6;i++) box(0,.47,-.396+.093*i,2.64,.067,.079,0x69442b)
    for(const x of [-1.21,0,1.21]) {
      curve([[x,.473,-.4],[x,.68,-.362],[x,.671,.052],[x,.491,.082]],.022,steel,'steel',8,6)
    }
    at(-1.895,1.335,0,-PI/2,()=>board('routes',0,0,0,1.327,1.983))
    pole(-1.897,1.471,.672,.044,2.942,steel,'steel')
    at(-1.895,3.252,.673,-1.34,()=>board('bus',0,0,0,.662,.668),-.073)
  }

  function parkingSign(key,tilt=0) {
    shadow(0,0,.74,.74)
    at(0,0,0,0,()=>{
      box(0,1.489,0,.079,2.978,.044,0x818781,'steel')
      for(const x of [-.035,.035]) box(x,1.476,-.031,.014,2.953,.055,steel,'steel')
      const w = key==='road'?.795:.532
      board(key,0,2.649,.045,w,.763,false)
      for(const y of [2.342,2.924]) rod([0,y,.05],[0,y,.073],.012,steel,'steel',6)
    },tilt)
  }

  for(let k=0;k<4;k++) at(0,.18,0,k*PI/2,()=>{
    at(9.248,0,9.248,0,()=>signalMast(k))
    // Each rotated block contributes its two east sidewalks.
    for(const s of [-1,1]) {
      const index = 2*k+Number(s>0)
      const offset = index%3*2
      const z = index===1 ? 41.8 : s*(25+offset)
      const broken = index===3 || index===4
      at(9.1,0,z,0,()=>lampPost(broken,index%3===0||index===5||index===2),broken?.191:0)
      at(9.1,0,index===5 ? -51 : s*(51+offset),0,()=>lampPost(false,index%3===2))
      at(9.1,0,s*(79-offset),0,()=>lampPost(false,false))
      at(9.15,0,s*12.138,-PI/2,hydrant)
      at(9.155,0,s*(35+offset*.3),-.15,()=>parkingSign(index%3===2?'speed':'no parking',index===0?.176:0))
      at(9.17,0,s*60,-PI/2,hydrant)
      if(index%2===0) at(9.117,0,s*31,-PI/2,litter)
      if(index===1||index===3) at(10.061,0,17.517*s,(s+1)*PI/2,subway)
      if([0,3,5,6].includes(index)) {
        at(9.104,0,s*13.381,-PI/2,kiosk)
        at(9.121,0,s*14.206,-PI/2,()=> newsBox(index===5 ? 0xbc3526 : 0xd99b20))
      }
      if(index===2||index===7) {
        at(9.296,0,s*17.65,-PI/2+.12,railing)
        at(9.238,0,s*20.074,-PI/2-.16,railing)
        at(9.291,0,s*14.368,0,()=>parkingSign('road',.106))
      }
      if(index%2===1) {
        at(9.53,0,45,-PI/2+.2,railing)
        at(9.13,0,47,-PI/2,litter)
      }
      // Sagging service wire and a torn secondary loop at the leaning posts.
      if(index===0||index===6||index===7) {
        curve([[9.248,7.48,9.248*s],[9.35,6.58,s*16],[9.08,7.31,z]],.024,cord,'paint',16,5)
        curve([[9.248,7.5,9.248*s],[9.45,5.85,s*14],[9.42,6.27,s*19],[9.12,7.42,z]],.017,cord,'paint',16,5)
      }
    }
  })
  at(-9.489,.18,-17.778,PI/2,busShelter)
  // The south-east lamp is set far back from the intersection, past an
  // entrance to the subway. Its damaged service loop terminates at the wall.
  curve([[9.248,7.56,9.248],[10.08,6.77,13.2],[11.32,7.85,16.84],[12.02,9.44,19.18]],.024,cord,'paint',16,5)
  curve([[9.248,7.56,9.248],[10.23,6.32,13.1],[10.96,6.02,14.8],[10.85,5.71,15.17],[10.76,4.58,15.31]],.021,cord,'paint',18,5)
  curve([[-9.248,7.5,9.248],[-2.9,6.41,8.39],[3.8,6.58,8.57],[9.248,7.5,9.248]],.018,cord,'paint',16,5)
  curve([[-9.248,7.5,-9.248],[-2.9,6.63,-8.61],[3.8,6.8,-8.44],[9.248,7.5,-9.248]],.021,cord,'paint',16,5)
  for(const [key,b] of Object.entries(batches)) {
    const geo = new THREE.BufferGeometry()
    for(const name of ['position','normal','color','uv']) {
      geo.setAttribute(name,new THREE.Float32BufferAttribute(b[name],name==='uv'?2:3))
    }
    geo.setIndex(b.index)
    const mesh = new THREE.Mesh(geo,materials[key])
    mesh.name = 'Street / '+key
    mesh.castShadow = mesh.receiveShadow = key==='steel'||key==='paint'
    all.add(mesh)
  }
  return all
}

// Sidewalk tree pits, kept clear of signposts, subway entrances and fixtures.
export const trees = [
  [-9.5,19.5], [9.5,-15.7], [-9.5,-23.2], [19.5,9.5], [9.5,38],
  [-9.5,43], [9.5,-47], [-42,9.5], [-23,-9.5], [23,-9.5], [-9.5,-48], [41,9.5]
]
