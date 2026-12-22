import * as T from 'three'
import { Parts, mat, rng } from './utils.js'

const pi = Math.PI
const plate = 0x564a40
const cap = 0x716254
const iron = 0x403c36
const rust = 0x975637
const coal = 0x282928
const silver = 0xcccbc3

function finish(random) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#dedbce'
  ctx.fillRect(0,0,256,256)
  for(let i=0;i<9200;i++) {
    ctx.fillStyle = i%2 ? '#23170915' : '#ffffec20'
    ctx.fillRect(random(0,256),random(-10,256),random(.25,3),random(.3,18))
  }
  for(let i=0;i<30;i++) {
    const x = random(0,256), y = random(0,256)
    const stain = ctx.createRadialGradient(x,y,0,x,y,random(5,36))
    stain.addColorStop(0,'#5c371f50')
    stain.addColorStop(1,'#74513600')
    ctx.fillStyle = stain
    ctx.fillRect(x-40,y-40,80,80)
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  return map
}

function destination() {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#12120d'
  g.fillRect(0,0,512,128)
  g.fillStyle = '#104cbe'
  g.beginPath(); g.arc(69,64,54,0,2*pi); g.fill()
  g.textBaseline = 'middle'
  g.fillStyle = '#fff5da'; g.font = 'bold 90px Helvetica'
  g.fillText('E',38,71)
  g.fillStyle = '#ffb752'; g.font = 'bold 72px Helvetica'
  g.fillText('DOWNTOWN',141,70,348)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
}

// Two broken spans pivot independently at the surviving pier bearings. The
// train's rear truck remains on the left rail, the leading truck has jumped it.
export function createBridge() {
  const group = new T.Group()
  group.name = 'Collapsed elevated railway'
  group.position.z = -57
  const random = rng(583924)
  const map = finish(random)
  const steel = mat({roughness:.73,metalness:.43,map,roughnessMap:map,bumpMap:map,bumpScale:.0016})
  const body = mat({roughness:.51,metalness:.56,map,roughnessMap:map})
  const glass = mat({roughness:.18,metalness:.47})
  const light = new T.MeshBasicMaterial()
  const sign = destination()
  const model = new Parts(steel)
  const cube = new T.BoxGeometry()
  const round = new T.CylinderGeometry(.5,.5,1,12)
  const plane = new T.PlaneGeometry()
  const box = model.box.bind(model)
  const beam = (a,b,d,color) => model.beam(...a,...b,d,color,cube)
  function frame(x,y,z,angle=0) {
    model.anchor.makeRotationZ(angle).setPosition(x,y,z)
  }
  function looseWire(points) {
    const line = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    const tube = new T.TubeGeometry(line,18,.029,5,false)
    box(0,0,0,1,1,1,coal,0,0,0,steel,tube)
  }

  // Built-up I-columns, bearings, bracing and concrete footings.
  for (const x of [-41,-25,-10.2,10.2,25,41]) {
    frame(x,0,0)
    for(const s of [-1,1]){
      const z=1.88*s
      box(0,.55,z,1.17,1.1,1.15,0x8e8374)
      box(0,1.13,z,.98,.21,.97,iron)
      box(0,4,z,.115,5.73,.623,plate)
      for (const side of [-1,1]) {
        box(0,4,z+side*.314,.62,5.73,.096,cap)
        beam([0,4.96,z],[side*1.86,6.769,z],.274,plate)
        for(const h of [1.47,3.14,5.08,6.56])box(0,h,z+side*.38,.65,.209,.055,iron)
      }
      box(0,6.718,z,1.111,.38,.93,iron)
    }
    for (const s of [-1,1]) beam([0,3.8,s*1.85],[0,6.78,-s*1.85],.188,cap)
    box(0,6.81,0,1.14,.29,4.82,plate)
  }

  function deck(left,right,broken) {
    const length = right-left, mid = (right+left)/2
    for(const side of [-1,1]){
      const z=2.078*side
      box(mid,-.955,z,length,1.14,.186,plate)
      for (const y of [-1.57,-.337]) box(mid,y,z,length,.122,.45,cap)
      const count=Math.round(length/1.33)
      for(let i=0;i<=count;i++) {
        const x=left+i*length/count
        box(x,-.955,z+.12*side,.116,1.15,.135,random()>.72?rust:cap)
        if(broken) {
          for(const y of [-.526,-1.365]) box(x,y,z+.2*side,.059,.062,.057,iron)
        }
        if (i%2===0) box(x,-.85,0,.216,.836,4.14,iron)
      }
      // Load-bearing stringers and the running surfaces of both rails.
      box(mid,-.796,.728*side,length,.685,.31,iron)
      box(mid,-.121,.728*side,length,.19,.088,cap)
      box(mid,-.025,.728*side,length,.062,.149,silver)
      box(mid,-.298,1.694*side,length,.146,.408,0x6c5a46)
      if(!broken) {
        for(let i=0;i<=count;i++)box(left+i*length/count,.161,z,.064,1.096,.064,cap)
        box(mid,.723,z,length,.059,.057,cap)
      }
    }
    for(let x=left+.23;x<right;x+=.585){
      if (broken && (Math.abs(x)>length-1.46 && random()>.45)) continue
      box(x,-.318,0,.243,.211,3.112,random()>.46?0x4a3826:0x655240,0,random(-.025,.025))
    }
    box(mid,-.096,-1.194,length,.145,.103,iron)
  }
  frame(0,8.5,0)
  deck(-44,-10.2,false)
  deck(10.2,44,false)

  // The far lattice is still standing in places. The bent front chord and
  // snapped braces expose the derailed car instead of hiding it behind steel.
  function truss(points,z) {
    for(let i=0;i<points.length;i++) {
      const [x,h,bent=z]=points[i]
      const pos=[x,h,bent]
      if(i>0) {
        const [a,b,offset=z]=points[i-1]
        beam([a,b,offset],pos,.31,plate)
        beam([a,b+.17,offset],[x,h+.17,bent],.079,cap)
        if(i%2) beam([a,-.27,z],pos,.191,cap)
        else beam([a,b,offset],[x,-.27,z],.191,plate)
      }
      beam([x,-.3,z],pos,.182,cap)
      box(x,h,bent,.446,.441,.349,random()>.52?rust:iron)
      for(const dx of [-.118,.118])for(const dy of [-.114,.114])
        box(x+dx,h+dy,bent+Math.sign(z)*.186,.054,.054,.044,cap)
    }
    const [x,h,bent=z]=points.at(-1)
    const s=Math.sign(x)
    beam([x,h,bent],[x+s*1.091,h-.37,bent+.11],.27,rust)
    beam([x,h,bent],[x+s*.774,h-1.92,bent-.31],.122,iron)
  }
  frame(-10.2,8.5,0,-.205)
  deck(0,11.746,true)
  truss([[0,4.83],[2.72,5.37],[5.432,5.82],[8.12,5.58],[10.55,4.86]],-2.09)
  truss([[0,4.83],[2.72,5.37],[5.432,5.82]],2.09)
  for(const [x,y] of [[0,4.83],[2.72,5.37],[5.432,5.82]])box(x,y,0,.213,.271,4.4,plate)
  beam([2.72,5.37,-2.09],[5.432,5.82,2.09],.14,cap)
  beam([5.432,5.82,-2.09],[2.72,5.37,2.09],.14,cap)
  for(const s of [-1,1]) {
    beam([11.51,-.06,s*.72],[12.796,-.445,.818*s],.132,rust)
    beam([11.744,-1.47,2.077*s],[12.407,-2.48,2.265*s],.131,cap)
  }
  beam([8,-.317,2.07],[8.62,2.331,2.454],.11,rust)
  beam([8,-.317,2.07],[9.73,1.738,2.413],.147,iron)
  looseWire([[5.4,5.71,2.04],[6.821,4.895,2.63],[7.555,2.1,2.73],[7.24,1.41,2.73],[7.147,.164,2.93]])
  looseWire([[10.39,-1.58,2],[11.43,-2.012,2],[11.51,-4.13,2.24],[11.28,-4.84,2.12]])

  frame(10.2,8.5,0,.735)
  deck(-9.11,0,true)
  for(const s of [-1,1]){
    truss([[0,3.284],[-2.71,5.148],[-5.208,4.72,s===1?3.16:-2.09],[-7.812,3.523,s===1?3.492:-2.09]],2.09*s)
    beam([-9.05,-.1,s*.72],[-10.415,.09,.821*s],.132,rust)
    beam([-9.1,-.319,2.07*s],[-10.45,.271,2.46*s],.143,iron)
  }
  for(const [x,h] of [[0,3.284],[-2.71,5.148]])box(x,h,0,.221,.212,4.4,plate)
  looseWire([[-1,4.022,2.11],[-3,3.45,2.584],[-6,3.18,3.38],[-7.8,3.53,3.492]])
  frame(0,0,0)
  looseWire([[-9.217,13.23,2.09],[-6.25,11.36,2.16],[-2.55,10.82,2.48],[1.7,9.553,2.78],[4.75,10.49,2.09]])

  // Stainless-steel rapid transit car. Its local origin is the midpoint
  // between the wheelsets at rail height.
  model.anchor.makeRotationFromEuler(new T.Euler(.095,-.119,-.212,'ZYX')).setPosition(-4.27,7.258,.323)
  const car = (...args) => box(...args,0,0,0,body)
  const window = (...args) => box(...args,0,0,0,glass)
  const hot = new T.Color().setRGB(6.1,3.42,1.347)
  const red = new T.Color().setRGB(4.3,.018,.01)
  const inside = new T.Color().setRGB(1.77,.954,.31)
  car(0,2.356,0,16.94,2.718,2.765,silver)
  car(0,3.812,0,16.916,.235,2.427,0xa7a9a6)
  car(0,.946,0,16.78,.273,2.486,coal)
  for (const s of [-1,1]){
    box(0,3.723,s*1.264,16.866,.139,.301,0xa8a7a1,s*.704,0,0,body)
    car(0,3.619,1.392*s,16.874,.122,.064,iron)
    car(0,1.846,1.39*s,16.91,.18,.038,0x254884)
    car(0,3.293,1.388*s,16.723,.028,.043,plate)
    for(let i=0;i<6;i++) car(0,1.16+.09*i,1.392*s,16.831,.034,.037,0x92968f)
    for (const x of [-5.574,-4.195,-.719,.68,4.195,5.574,7.748,-7.748]) {
      const w = Math.abs(x)>7?.837:1.305
      car(x,2.612,1.419*s,w,1.139,.053,0x272828)
      const occupied = random()>.72
      if(occupied) box(x,2.61,1.45*s,w-.13,1.011,.024,inside,0,0,0,light)
      else window(x,2.61,1.45*s,w-.13,1.011,.024,random()>.5?0x253238:0x19282d)
      car(x,2.921,1.474*s,w,.036,.041,0x777974)
    }
    for(const x of [-6.755,-2.479,2.479,6.755]) {
      car(x,2.258,1.42*s,1.32,2.486,.069,coal)
      for(const d of [-1,1]) {
        const u=x+.325*d
        car(u,2.263,1.464*s,.612,2.383,.054,0xa9aca6)
        car(u,2.69,1.499*s,.499,1.161,.047,0x323c40)
        window(u,2.69,1.531*s,.41,1.079,.029,0x233338)
      }
      car(x,1.087,1.493*s,1.389,.062,.124,iron)
    }
    box(0,3.382,1.408*s,1.939,.458,1,0xffffff,0,s>0?0:pi,0,sign,plane)
    car(s*8.485,2.392,0,.074,2.455,2.657,coal)
    for(const d of [-1,1]) {
      window(s*8.533,2.713,.842*d,.045,1.278,.776,0x2d4149)
      car(s*8.527,1.566,d*.936,.17,.672,.728,silver)
      box(s*8.64,1.611,d*.959,.25,.092,.25,s===1?hot:red,0,0,pi/2,light,round)
      car(s*8.533,.968,d*.884,.27,.234,1.027,iron)
    }
    car(s*8.557,2.308,0,.124,2.49,.802,0x9e9e96)
    window(s*8.637,2.549,0,.062,1.2,.65,0x1d2a33)
    box(s*8.641,3.354,0,1.16,.289,1,0xffffff,0,pi/2*s,0,sign,plane)
    car(s*8.567,.591,0,.79,.314,.446,coal)
    car(6.044*s,.573,0,3.026,.487,2.033,iron)
    for(const axle of [-1,1]){
      const x=6.044*s+axle*.976
      for (const z of [-.731,.731]){
        box(x,.408,z,.819,.15,.819,coal,pi/2,0,0,steel,round)
        box(x,.408,z*1.18,.52,.135,.52,plate,pi/2,0,0,steel,round)
      }
    }
    for (const z of [-1.142,1.142]){
      car(s*6.044,.512,z,2.992,.303,.15,coal)
      for(let i=0;i<6;i++)car(s*6.044+i*.128-.32,.48,z*1.09,.072,.424,.114,iron)
    }
  }
  for(const x of [-3.03,0,3.03]) {
    car(x,.554,0,2.847,.57,2.12,0x373835)
    car(x,3.988,0,2.616,.19,1.786,0x8f928e)
    for(let i=0;i<12;i++) car(x+i*.177-.968,4.096,0,.093,.044,1.421,iron)
  }
  model.flush(group)
  return group
}
