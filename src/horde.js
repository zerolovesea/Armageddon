import {asset} from './asset.js'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { vehicleObstacles } from './vehicles.js'

const smooth = THREE.MathUtils.smoothstep
const obstacles = vehicleObstacles.map(v => ({ ...v, c: Math.cos(v.yaw), s: Math.sin(v.yaw) }))

// The models face local +Z. Arm pivots and neutral arm angles differ with
// the source poses. Angles are in radians, pivot distances are in metres.
const rigs = {
  jacket: { pivot: [0.214, 1.49, -0.02], arm: 0, waist: 0.01, neck: 0.036 },
  shirt:  { pivot: [0.223, 1.43, 0.05], arm: 0.5, waist: 0.01, neck: 0.135 },
  dress:  { pivot: [0.177, 1.5, 0], arm: 1.44, waist: 0.035, neck: 0.025 }
}

// Forward lean, roll, left and right arm elevation, stride, head roll.
const poses = [
  [0.42, -0.115, 1.32, 0.18, 0.205, 0.2],
  [0.23, 0.07, 0.38, 1.14, -0.115, -0.3],
  [0.51, 0.15, 0.02, 0.54, 0.166, -0.24],
  [0.19, -0.03, 1.36, 1.52, -0.19, 0.13],
  [0.32, 0.08, -0.06, 0.21, 0.153, 0.24],
]
const coats = {
  jacket: [0xd4edff, 0xaf8b7e, 0x86c2b0, 0xf9ddba, 0x8ea6e6],
  shirt: [0x98b7c5, 0xcab59b, 0x899995, 0xe6ddcf, 0x9c6b65],
  dress: [0xc19b89, 0xc7dad7, 0x65788c, 0xb56048, 0xa0b19d],
  crawler: [0xbab2ad, 0x87a0b7],
}
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)

function makePose(base, type, variant) {
  const geo = base.clone()
  const { position, normal } = geo.attributes
  const cfg = rigs[type]
  const [lean, roll, left, right, stride, headRoll] = poses[variant]
  const fabric = new THREE.Color(coats[type][variant])
  const color = new THREE.Color()
  const point = new THREE.Vector3(), norm = new THREE.Vector3()
  const pivot = new THREE.Vector3()
  const colors = new Float32Array(position.count * 3)
  const sway = new Float32Array(position.count * 3)
  const lurch = new Float32Array(position.count * 3)
  const legs = type === 'crawler' ? [] : Array.from({length:4}, () => new Float32Array(position.count * 3))
  let lowest = Infinity

  function rotate(axis, radians) {
    point.sub(pivot).applyAxisAngle(axis, radians).add(pivot)
    norm.applyAxisAngle(axis, radians)
  }

  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    norm.fromBufferAttribute(normal, i)
    const { x, y, z } = point
    const side = x > 0 ? 1 : -1
    const ax = Math.abs(x)
    const index = i * 3
    let garment

    if (type === 'crawler') {
      // Hands stay planted while the head scans and the back shifts.
      const head = smooth(y, 0.62, 0.81)
      pivot.set(0, 0.72, 0.18)
      rotate(Y, (variant ? 0.3 : -0.24) * head)
      rotate(Z, head * headRoll)
      garment = smooth(y, 0.35, 0.52) * (1 - head)
      sway[index] = 0.026 * y + 0.038 * head
      lurch[index + 1] = 0.022 * y
      lurch[index + 2] = 0.047 * y
    } else {
      const [sx, sy, sz] = cfg.pivot
      // Isolate the hanging sleeves from the loose coat and skirt below.
      const armMin = type === 'dress' ? 1.19 : type === 'shirt' ? 0.83 : 0.7
      const armpit = smooth(y, 1.17, sy + 0.03)
      const shoulder = smooth(y, armMin, armMin + 0.05) * smooth(ax,
        0.226 - (0.28 - sx) * armpit, 0.29 - (0.25 - sx) * armpit)
      const head = smooth(y, 1.51, 1.65)
      const torso = Math.max(shoulder, smooth(y, 0.87, 1.25))
      const leg = (1 - shoulder) * (1 - smooth(y, 0.48, 1.0))
      const elbow = shoulder * Math.min(1, Math.hypot(ax - sx, y - sy, z - sz) * 1.6)
      const knee = leg * smooth(y, 0.08, 0.46)
      const ed = type === 'dress' ? 0.52 : 1
      point.z += knee * 0.081 * ed
      point.x -= leg * side * (type === 'shirt' ? 0.048 : 0.026) * smooth(ax, 0, 0.095)

      // The shoulder first counter-rotates the inclination of the spine.
      pivot.set(side * sx, sy, sz)
      rotate(X, shoulder * (cfg.arm - (side === 1 ? left : right) - lean))
      rotate(Y, -side * (0.27 + 0.19 * elbow) * elbow)
      pivot.set(0, 1.55, cfg.neck)
      rotate(X, -head * lean * 0.54)
      rotate(Z, head * headRoll)
      rotate(Y, -head * headRoll * 1.4)
      pivot.set(0, 0.96, cfg.waist)
      rotate(X, lean * torso)
      rotate(Z, roll * torso)
      rotate(Y, stride * torso)

      // Independent stance and swing strokes. Only the loaded side carries
      // the body; the opposite knee advances while the boot clears the road.
      const stroke = legs[side > 0 ? 0 : 1], lift = legs[side > 0 ? 2 : 3]
      const kneeWeight = smooth(y, .12, .49) * (1 - smooth(y, .49, .87)) * (1 - shoulder)
      const garmentWeight = type === 'dress' ? 1 - .79 * smooth(y, .18, .46) : 1
      stroke[index + 2] = leg * (1 - .52 * smooth(y, .14, .67)) * garmentWeight - elbow * .48
      stroke[index + 1] = -.16 * elbow
      lift[index + 1] = leg * (.076 - .038 * smooth(y,.16,.45)) * garmentWeight
      lift[index + 2] = .092 * kneeWeight * garmentWeight - .024 * leg * (1 - smooth(y,.11,.41))
      for (let j=2;j<=3;j++) {
        legs[j][index] += (j===2 ? -.024 : .024) * torso
        legs[j][index + 1] += .022 * torso
        legs[j][index + 2] += .019 * torso
      }
      const spine = Math.max(0, y - 0.75) * torso
      sway[index] = 0.072 * spine + 0.028 * head + 0.03 * elbow
      sway[index + 1] = -0.046 * x * torso
      sway[index + 2] = 0.036 * elbow * side
      lurch[index + 1] = -0.055 * spine + elbow * side * 0.079
      lurch[index + 2] = 0.084 * spine + 0.034 * elbow
      garment = smooth(y, type === 'dress' ? 0.12 : 0.77, type === 'dress' ? 0.22 : 0.93)
        * (1 - head) * (1 - smooth(elbow, 0.81, 1))
    }

    const dirt = 0.91 + 0.076 * Math.sin(34 * y + 18 * z + 7 * x) * Math.cos(x * 24 - z * 47)
    color.setRGB(0.89, 0.84, 0.8).lerp(fabric, garment).multiplyScalar(dirt)
    color.toArray(colors, index)
    lowest = Math.min(lowest, point.y)
    position.setXYZ(i, point.x, point.y, point.z)
    normal.setXYZ(i, norm.x, norm.y, norm.z)
  }
  geo.translate(0, -lowest, 0)
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [sway, lurch, ...legs].map(arr => new THREE.BufferAttribute(arr, 3))
  geo.computeBoundingSphere()
  return geo
}

// Small packs converge on separate areas of the collision. Clearance is
// tested against the actual orientation and length of each abandoned vehicle.
function distribute() {
  let seed = 92471
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
  const people = []
  const groups = [
    // Pack centre, spread, target, count
    [2.5, 12, 5.6, 4.1, 4, 16, 12], [-3, 15, 4.5, 4, 1.7, 14, 7],
    [4, 2, 5.6, 6.1, 6, -4, 13], [-6, -1, 5.7, 7.6, -4, 1, 12],
    [1.8, -12, 6, 6.2, 1, 2, 11], [0.3, -24, 7.3, 9, -2, -5, 9],
    [-19, -0.3, 8, 6, -4, 1, 8], [18, 0, 9, 7, 4, 4, 8],
    [0, 28, 6, 8, 3, 15, 6], [-1, -43, 6, 12, 4, 0, 7],
    [-37, 0, 11, 6, 0, 1, 4], [38, 0, 10, 6, 1, -2, 4]
  ]
  for (const [cx, cz, dx, dz, tx, tz, count] of groups) {
    for (let n = 0, trial = 0; n < count && trial < count * 100; trial++) {
      const x = cx + dx * (random() * 2 - 1)
      const z = cz + dz * (random() * 2 - 1)
      if (Math.min(Math.abs(x), Math.abs(z)) > 8) continue
      if (obstacles.some(v => {
        const u = x - v.x, w = z - v.z
        return Math.abs(v.c * u - v.s * w) < v.w * 0.5 + 0.52 &&
          Math.abs(v.s * u + v.c * w) < v.l * 0.5 + 0.52
      })) continue
      if (people.some(p => Math.hypot(p.x - x, p.z - z) < 1.12)) continue
      const yaw = Math.atan2(tx - x, tz - z) + (random() - 0.5) * (random() > 0.13 ? 1.56 : 6.28)
      const pick = random()
      const type = pick < 0.38 ? 'jacket' : pick < 0.69 ? 'shirt' : pick < 0.92 ? 'dress' : 'crawler'
      const variant = Math.floor(random() * coats[type].length)
      people.push({ x, z, yaw, type, variant, width: 0.84 + 0.21 * random(),
        scale: 0.872 + 0.13 * random() - (type === 'dress' ? 0.04 : 0),
        phase: random() * 6.28, rate: 0.73 + random() * 0.83, brightness: 0.67 + random() * 0.46 })
      n++
    }
  }
  return people.sort((a,b) => Math.hypot(a.x - 7, a.z - 24) - Math.hypot(b.x - 7, b.z - 24))
}

// Reserve short segments in the walkable cross streets. Test each swept
// segment in vehicle space, including mirrors and an allowance for stride.
function passable(p, x, z, people) {
  if (Math.min(Math.abs(x),Math.abs(z)) > 8 ||
      (x-p.homeX)**2 + (z-p.homeZ)**2 > 49) return false
  for (const v of obstacles){
    const u=x-v.x, w=z-v.z
    if (Math.abs(u)>8 || Math.abs(w)>8) continue
    if (Math.abs(v.c*u-v.s*w)<v.w*.5+.52 && Math.abs(v.s*u+v.c*w)<v.l*.5+.52) return false
  }
  for(const other of people) {
    if (other === p) continue
    const dx=x-other.x, dz=z-other.z
    if (dx*dx+dz*dz < 1.02) return false
  }
  return true
}

function route(p,people) {
  let best = 0, angle = p.yaw
  const steps = 4 + Math.floor(Math.random()*10)
  for (let i=0;i<14;i++) {
    const a=p.yaw+(i<4?1.7:6.28)*(Math.random()-.5)
    const dx=Math.sin(a)*p.step*.5, dz=Math.cos(a)*p.step*.5
    let count=0
    for(let j=1;j<=2*steps;j++){
      if(!passable(p,p.x+dx*j,p.z+dz*j,people))break
      if(j%2===0)count++
    }
    if(count>best){best=count;angle=a}
    if(best>=Math.min(5,steps))break
  }
  p.heading=angle
  p.left=best
  if(!best)p.wait=.32+Math.random()*.83
}

function advance(p,people,t,dt) {
  if ((p.wait-=dt)>0) {
    // A blocked step settles to double support during the hesitation.
    const remaining=Math.round(p.cycle)-p.cycle
    p.cycle+=THREE.MathUtils.clamp(remaining,-dt*2.27,dt*2.27)
    return
  }
  if(p.left<=0)route(p,people)
  const turn=THREE.MathUtils.clamp(p.heading-p.yaw,-2.01*dt,2.01*dt)
  p.yaw+=turn
  if (Math.abs(p.heading-p.yaw)>.007 || p.left<=0)return
  const falter=1-.47*Math.pow(Math.max(0,Math.sin(2.07*t+p.phase)),6)
  const stride=Math.min(p.left,dt*p.cadence*falter*(1+.14*Math.sin(p.cycle*Math.PI)))
  const x=p.x+p.step*stride*Math.sin(p.yaw)
  const z=p.z+p.step*stride*Math.cos(p.yaw)
  // Recheck a moving neighbour even if the route was clear when planned.
  if(passable(p,x,z,people)){
    p.x=x
    p.z=z
    p.cycle+=stride
    p.left-=stride
  }else p.left=0
  if(p.left<=0)p.wait=.29+Math.random()**2*2.3
}

function contactShadows(people) {
  const n = 48, data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) / (n - 1) - 0.5, Math.floor(i / n) / (n - 1) - 0.5)
    data[i * 4 + 3] = 164 * (1 - smooth(r, 0, 0.5))
  }
  const map = new THREE.DataTexture(data, n, n)
  map.minFilter = map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  const shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    people.reduce((n,p)=>n+(p.type==='crawler'?1:3),0))
  shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  shadow.frustumCulled=false
  return shadow
}

export function createHorde() {
  const group = new THREE.Group()
  group.name = 'Infected'
  const batches = []
  const dummy = new THREE.Object3D()
  let people=[], shadow, last=0, clock=0
  function print(i,x,z,w,d,yaw){
    dummy.position.set(x,.023,z)
    dummy.rotation.set(0,yaw,0)
    dummy.scale.set(w,1,d)
    dummy.updateMatrix()
    shadow.setMatrixAt(i,dummy.matrix)
  }
  group.userData.update = time => {
    if(!shadow)return
    const elapsed=time-last
    const dt=elapsed>=0&&elapsed<.22 ? elapsed : 0
    last=time
    clock+=dt
    let foot=0
    for (const { mesh, members, morphState } of batches) {
      const weights=morphState.morphTargetInfluences
      for (let i = 0; i < members.length; i++) {
        const p = members[i], t = clock * p.rate + p.phase
        weights[0] = 0.72 * Math.sin(1.92 * t) + 0.23 * Math.sin(3.54 * t)
        weights[1] = Math.pow(Math.sin(1.13 * t - p.phase * 1.65), 5) + 0.14 * Math.sin(4.9 * t)
        if(p.type==='crawler'){
          print(foot++,p.x,p.z,1.08,1.3,p.yaw)
        }else{
          if(dt>0)advance(p,people,clock,dt)
          const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
          print(foot++,p.x,p.z,.98,.93,p.yaw)
          const f=p.cycle%1
          const lift=Math.sin(Math.PI*f)**2
          const stroke=p.step/p.scale
          const planted=Math.floor(p.cycle)%2, swinging=1-planted
          // A planted foot travels backward exactly as far as the hip
          // advances. The free foot eases through a complete pair of steps.
          weights[2+planted]=stroke*(.5-f)
          weights[2+swinging]=stroke*(-.5-f+2*f*f*(3-2*f))
          weights[4+planted]=0
          weights[4+swinging]=lift
          for(let j=0;j<2;j++){
            const u=(j===0?1:-1)*p.width*(p.type==='shirt'?.164:.132)
            const v=(weights[2+j]+(p.type==='shirt'?-.046:.055))*p.scale
            const q=1-.57*weights[4+j]
            print(foot++,p.x+c*u+s*v,p.z-s*u+c*v,.301*q,.47*q,p.yaw)
          }
          dummy.position.set(p.x,0,p.z)
          dummy.rotation.set(0,p.yaw,0)
          dummy.scale.set(p.width,p.scale,p.scale)
          dummy.updateMatrix()
          mesh.setMatrixAt(i,dummy.matrix)
        }
        mesh.setMorphAt(i, morphState)
      }
      mesh.instanceMatrix.needsUpdate=true
      mesh.morphTexture.needsUpdate = true
    }
    shadow.instanceMatrix.needsUpdate=true
  }

  const url = asset('/horde/infected.glb')
  group.userData.ready = new GLTFLoader().loadAsync(url).then(({ scene }) => {
    people = distribute()
    const packs = new Map()
    people.forEach((person, index) => {
      Object.assign(person,{
        homeX:person.x,homeZ:person.z,heading:person.yaw,left:0,
        wait:Math.random()**3*2,cycle:index%2,
        step:person.scale*(person.type==='dress'?.272:.338+Math.random()*.13),
        cadence:.96+Math.random()*.92
      })
      const name = person.type + (index < 19 ? '' : '-far')
      const key = name + person.variant
      if (!packs.has(key)) packs.set(key, { source: scene.getObjectByName(name), members: [] })
      packs.get(key).members.push(person)
    })

    for (const { source, members } of packs.values()) {
      const { type, variant } = members[0]
      const geometry = makePose(source.geometry, type, variant)
      source.material.vertexColors = true
      const mesh = new THREE.InstancedMesh(geometry, source.material, members.length)
      mesh.name = source.name + '-' + variant
      mesh.castShadow = true
      mesh.receiveShadow = true
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.frustumCulled = false
      members.forEach((p, i) => {
        dummy.position.set(p.x, 0, p.z)
        dummy.rotation.set(0, p.yaw, 0)
        dummy.scale.set(p.width, p.scale, p.scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        mesh.setColorAt(i, new THREE.Color().setScalar(p.brightness))
      })
      group.add(mesh)
      const morphState={morphTargetInfluences:new Array(geometry.morphAttributes.position.length).fill(0)}
      batches.push({ mesh, members, morphState })
    }
    shadow=contactShadows(people)
    group.add(shadow)
    group.userData.update(0)
    scene.traverse(child => child.geometry?.dispose())
  })
  return group
}
