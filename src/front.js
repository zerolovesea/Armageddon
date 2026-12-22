import * as T from 'three'
import {rng} from './utils.js'

const {clamp,smoothstep}=T.MathUtils
const {sin,cos,exp}=Math

// Each front carries its own pressure curve. Wind displacement is integrated so a
// gust changes the velocity of rain, not the positions of all drops at once.
export function createFront(seed=Math.random()*4294967296){
  const r=rng(seed),offset=r(0,123)
  const frame={gust:.19,travel:0,cover:1,shower:1,flash:0,power:1,strike:false,discharge:0}
  let last=0,peak=0,width=2,strength=.45,next=0
  let lastWeather='',bolt=-100,thunder=Infinity,arc=-100,duration=0,nextArc=0,nextBolt=0
  const wind={clear:.085,cloud:.21,rain:.25,downpour:.41,storm:.53,blizzard:.59,dust:.63,fog:.061}
  return (t,state,id,reduced=false)=>{
    const dt=clamp(t-last,0,.09),w=state.w
    last=t
    if(lastWeather!==w){
      bolt=arc=-100
      nextBolt=t+r(2.4,5.6)
      nextArc=t+(w==='clear'||w==='fog'?r(27,73):r(5,13))
      lastWeather=w
      thunder=Infinity
    }
    if(t>=next){
      width=r(1.28,4.5)
      peak=t+width
      strength=r(.35,1)
      next=peak+width+r(.84,5.5)
    }
    const squall=strength*exp(-((t-peak)**2)/(width*width*.37))
    const x=t+offset
    const breeze=(wind[w]??.18)+(id==='tornado'?.13:id==='drought'?.075:0)
    const target=clamp(breeze*(.95+.16*sin(x*1.78)+.12*cos(.77*x))+squall*(.13+.61*breeze),0,1)
    frame.gust+=(target-frame.gust)*(1.-exp(-dt*3.2))
    frame.travel+=(1.26+13.15*frame.gust)*dt
    frame.cover=1-(.51+.23*sin(x*.57)+.13*sin(.22*x)+.31*squall)*(state.storm?.36:w==='clear'?.066:.17)
    frame.shower=.86+.09*sin(x*.87)+.08*cos(x*1.63)+.36*squall
    frame.strike=false
    if(w==='storm'&&t>=nextBolt){
      bolt=t
      nextBolt=t+r(5.3,16.7)
      thunder=bolt+r(.42,1.95)
      frame.strike=true
      frame.strikeX=r(-7,8)
      frame.strikeZ=r(-64,-31)
      frame.echo=r(.24,.44)
      frame.force=r(.6,1.16)
      if(r()<.48)nextArc=t+r(.49,1.14)
    }
    frame.thunder=t>=thunder
    if(frame.thunder)thunder=Infinity
    const age=t-bolt
    frame.flash=(reduced||age>1.5)?0:frame.force*Math.max(exp(-age*9.2),
      age>frame.echo?.37*exp(-(age-frame.echo)*15):0)
    if(t>=nextArc){
      arc=t
      frame.pole=Math.floor(r(0,4))
      duration=r(1.53,4.74)
      nextArc=t+(state.storm||id==='tornado'?r(9,22):w==='clear'||w==='fog'?r(65,155):r(18,41))
    }
    const a=t-arc
    frame.discharge=a
    frame.power=reduced?1:1.-.94*smoothstep(a,0,.17)*(1.-smoothstep(a,duration,duration+.75))
    return frame
  }
}

// Insulator failure on the existing signal masts. A few hot fragments cool
// while falling. Fixtures are located on the four actual corner clamps.
export function shortCircuit(scene){
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0xffffff,fog:true}),45)
  mesh.frustumCulled=false
  const arcLight=new T.PointLight(0xb1daff,0,7.5,2)
  const d=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0),velocity=new T.Vector3()
  let lastPole=-1,lastTime=Infinity
  const shards=[]
  scene.add(mesh,arcLight)
  return (front,reduced)=>{
    const t=front.discharge
    mesh.visible=!reduced&&t<1.59
    arcLight.intensity=0
    if(!mesh.visible)return
    if(t<lastTime||lastPole!==front.pole){
      lastPole=front.pole
      const r=rng(Math.random()*4294967296)
      const pole=new T.Vector3(9.17,7.64,9.24).applyAxisAngle(up,front.pole*Math.PI/2)
      mesh.position.copy(pole)
      arcLight.position.copy(pole)
      for(let i=0;i<mesh.count;i++){
        const a=r(-Math.PI,Math.PI),v=r(.49,2.92)
        shards[i]=[cos(a)*v,r(-1,2.14),sin(a)*v,r(.3,1.27),r(.0,.16),r(.005,.017)]
      }
    }
    lastTime=t
    arcLight.intensity=53*exp(-t*14)
    for(const [i,[vx,vy,vz,life,delay,radius]] of shards.entries()){
      const age=Math.max(0,t-delay),f=clamp(1-age/life,0,1)
      d.position.set(vx*age+front.gust*age*age,vy*age-4.905*age*age,vz*age)
      velocity.set(vx,vy-9.81*age,vz)
      d.quaternion.setFromUnitVectors(up,velocity.normalize())
      d.scale.set(radius,.025+.058*age,radius).multiplyScalar(age?f:0)
      d.updateMatrix();mesh.setMatrixAt(i,d.matrix)
      mesh.setColorAt(i,color.setRGB(6*f+1,3.6*f*f,.37*f**6))
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
