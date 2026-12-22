import * as T from 'three'
import {rng,mat,tex} from './utils.js'
import {vehicleObstacles} from './vehicles.js'
import {leafSprig,newsprint} from './ground.js'

const {sin,cos,max,abs}=Math
const {smoothstep}=T.MathUtils

// Broad updrafts around roofs keep loose matter above the actual traffic.
// Test in each vehicle's frame and taper the airflow before reaching the hull.
const cars=vehicleObstacles.filter(o=>abs(o.x)<40&&abs(o.z)<24).map(({x,z,w,l,yaw})=>({
  x,z,s:sin(yaw),c:cos(yaw),a:w*.5+.53,b:l*.5+.51,
  height:l>9?3.94:l>6?3.39:2.24
}))
function clearance(x,z,floor,flood){
  let y=floor
  for(const car of cars){
    const dx=x-car.x,dz=z-car.z
    if(abs(dx)>car.b+4||abs(dz)>car.b+4)continue
    const u=max(0,abs(dx*car.c-dz*car.s)-car.a)
    const v=max(0,abs(dx*car.s+dz*car.c)-car.b)
    const weight=1-smoothstep(u*u+v*v,0,13)
    const hull=car.height+(car.height<3?flood*.69:flood*.06)
    y=max(y,floor+(hull-floor)*weight)
  }
  return y
}

export function createGusts(scene){
  const r=rng(Math.random()*4294967296)
  const trees=new Set()
  scene.traverse(o=>{if(o.material?.userData?.treeWind)trees.add(o.material.userData.treeWind)})
  const root=new T.Group()
  root.name='Windborne litter'
  scene.add(root)
  const bands=[]
  const dummy=new T.Object3D()
  function band(geometry,material,n,kind,swatches){
    const set=new T.InstancedMesh(geometry,material,n)
    set.frustumCulled=false
    set.instanceMatrix.setUsage(T.DynamicDrawUsage)
    set.receiveShadow=true
    root.add(set)
    const list=[]
    for(let j=0;j<n;j++){
      const length=kind==='paper'?r(.271,.479):kind==='leaf'?r(.114,.215):r(.11,.259)
      const cluster=j%4
      list.push({x:r(-32,32),z:r(-6.52,6.52),length,
        phase:r(0,6.28),pace:r(.76,1.24),lift:r(.31,1.2),
        threshold:r(.07,.81),cluster,spin:r(1.69,3.71)*(r()<.5?-1:1)})
      list[j].color=new T.Color(swatches[Math.floor(r(0,swatches.length))])
      set.setColorAt(j,list[j].color)
    }
    set.instanceColor.setUsage(T.DynamicDrawUsage)
    bands.push({set,list,kind})
  }
  const {piece,ink}=newsprint(r)
  const pos=piece.attributes.position
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i),x=pos.getX(i)
    pos.setY(i,.38*x*x+.13*z+.08*sin(z*8+x*2)+r(-.018,.018))
    if(x>.39&&z>.37)pos.setX(i,x-.27)
  }
  piece.computeVertexNormals()
  band(piece,ink,27,'paper',[0xb5a285,0xf2eee4,0x94887b,0xd3d0c8])
  const leaf=leafSprig(r)
  leaf.geo.translate(0,-.5,0)
  band(leaf.geo,leaf.material,63,'leaf',[0x977249,0x80522d,0x778322,0x558733,0x625525])
  band(new T.DodecahedronGeometry(.5,0),mat({map:tex('concrete-albedo',true)}),18,'bark',[0x4a4031,0xb6956f,0x684338])
  let last=0,travel=0
  return function update(t,gust,state,id,height=1.02){
    const dt=T.MathUtils.clamp(t-last,0,.12)
    last=t
    const flood=id==='flood'?height:0
    const wet=state.rain*.26+(flood ? .16 : 0)+(state.snow ? .26 : 0)
    const floor=flood?height+.13:id==='snow'?1.35:id==='drought'?1.15:.2
    for(const wind of trees)wind.value.set(t,gust)
    const speed=.43+gust*9.66
    travel+=dt*speed
    for(const {set,list,kind} of bands){
      const paper=kind==='paper',leaf=kind==='leaf'
      const force=gust*(1-wet)+(leaf ? .101 : paper ? .035 : -.127)
      let visible=0
      for(const obj of list){
        const {phase,pace,lift,threshold,cluster,spin,length}=obj
        // A packet of turbulence drifts along the avenue behind each gust.
        // Integrate wind speed so its changing strength never jumps a particle.
        const pulse=.5+.5*sin(t*.93+cluster*1.63+.3*phase)
        const activity=smoothstep(force*(.67+.42*pulse),threshold-.14,threshold+.086)
        obj.x+=dt*speed*pace*(.87+.19*pulse)
        if(obj.x>32){obj.x-=64;obj.z=r(-6.52,6.52)}
        if(activity<=.001)continue
        const x=obj.x
        const wave=travel*.42*pace+phase
        const z=obj.z+sin(x*.25+phase)*.65+.71*gust*cos(wave*.68)
        const arc=.5+.5*cos(wave*.48+phase)
        const swirl=.5+.5*sin(wave+phase)
        const heightScale=leaf?1:paper?1.1:.37
        const up=heightScale*lift*(.24+gust*gust*(2.5+9*pulse))*(.17+.51*arc+.32*swirl)
        const y=clearance(x,z,floor,flood)+up+length*.8
        const size=length*activity*(1-smoothstep(abs(x),23,32))
        dummy.position.set(x,y,z)
        dummy.rotation.set(.59*sin(wave*2.3)+wave*spin*.42,phase+.83*sin(wave*.92),wave*spin*.68)
        if(paper)dummy.scale.set(size*.76,size,size)
        else if(leaf)dummy.scale.set(size*.7,size,size*.72)
        else dummy.scale.set(size,.17*size,.22*size)
        dummy.updateMatrix()
        set.setColorAt(visible,obj.color)
        set.setMatrixAt(visible++,dummy.matrix)
      }
      set.count=visible
      set.visible=visible>0
      set.instanceColor.needsUpdate=true
      set.instanceMatrix.needsUpdate=true
    }
  }
}
