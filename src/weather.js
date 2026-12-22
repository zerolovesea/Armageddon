import {precipitation} from './rainfall.js'
import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import {rng,tex,mesh,mat,Parts} from './utils.js'

const r=rng(463)
function plumeMap(){
  const n=new ImprovedNoise(), size=256
  const data=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(x+y*size)*4,u=x/size-.5,v=y/size-.5
    let d=.56
    for(let f=3;f<112;f*=2)d+=n.noise(u*f,v*f,2.64)*Math.pow(f/3,-.65)*.52
    const val=Math.min(255,Math.max(30,d*320))
    data[i]=data[i+1]=data[i+2]=val
    data[i+3]=255*Math.min(1,Math.max(0,d*1.5)*Math.pow(Math.max(0,1-4*(u*u+v*v)),2.1))
  }
  const t=new T.DataTexture(data,size,size)
  t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true
  t.needsUpdate=true
  return t
}
function cyclone(scene,map){
  const group=new T.Group(),layers=[]
  scene.add(group)
  const mat=new T.SpriteMaterial({map,color:0x3d3937,depthWrite:false,transparent:true,fog:false})
  for(let i=0;i<460;i++){
    const sprite=new T.Sprite(mat.clone()), y=r(0,1)**1.64*61
    const width = 1.87+y*.25+Math.exp(-y*.66)*7
    const scale=width*r(.8,2.4)
    sprite.material.color.setScalar(r(.019,.136))
    sprite.material.opacity=r(.37,.88)
    sprite.scale.set(scale*1.29,scale,1)
    sprite.renderOrder=1
    group.add(sprite)
    layers.push({sprite,y,width,dist:r(.18,.91),angle:r(0,6.28)})
  }
  const fragments=new Parts()
  for(let i=0;i<385;i++){
    const y=r(0,19), rad=r(4,9)+y*.12, ang=r(0,6.28)
    fragments.box(Math.cos(ang)*rad,y,Math.sin(ang)*rad,r(.07,.45),r(.03,.13),r(.13,.81),r()>.6?0x82684a:0x383739,r(0,5),r(0,6),r(0,6))
  }
  const debris=new T.Group()
  fragments.flush(debris,false)
  group.add(debris)
  return (t,show,front)=>{
    group.visible=show
    if(!show)return
    const wobble=Math.sin(t*.436)*1.83+Math.cos(t*.82)*1.16
    group.position.set(1+wobble+Math.sin(front.travel*.051)*1.69,0,-18+Math.sin(t*.32)*6.6)
    group.scale.set(1+front.gust*.13,1,1+front.gust*.16)
    group.rotation.z=Math.sin(front.travel*.047)*.124
    debris.rotation.y=-t*2.32
    for(const {sprite,y,width,dist,angle} of layers){
      const a=angle+t*(.3+2.8*Math.exp(-y*.068))
      sprite.position.set(Math.cos(a)*width*dist+Math.sin(y*.23+t*.6)*1.35,y+.88*Math.sin(t*3+angle),Math.sin(a)*width*dist)
      sprite.material.rotation=a*.61
    }
  }
}
function impact(scene,map){
  const g=new T.Group()
  scene.add(g)
  const noise=new ImprovedNoise()
  const rock=new T.IcosahedronGeometry(4.53,28),v=rock.attributes.position
  for(let i=0;i<v.count;i++){
    const p=new T.Vector3().fromBufferAttribute(v,i)
    let n=.98
    for(let k=.44;k<6;k*=2)n+=noise.noise(p.x*k,p.y*k,p.z*k)*.117/k
    p.multiplyScalar(n);v.setXYZ(i,p.x,p.y,p.z)
  }
  rock.computeVertexNormals()
  const body=mesh(g,rock,mat({map:tex('concrete-albedo',true),color:0x5c342a,emissiveMap:tex('mud-albedo',true),emissive:0xff3b03,emissiveIntensity:.91,flatShading:true}))
  const trail=[]
  for(let i=0;i<75;i++){
    const s=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending,transparent:true,fog:false}))
    s.material.color.setRGB(5,r(.048,.78),.017)
    s.material.opacity=r(.14,.56)
    s.scale.setScalar(r(5.2,14.4))
    g.add(s)
    trail.push({s,angle:r(0,6.28),seed:r()})
  }
  // Slow-motion terminal descent. Fragments erupt from the road on contact.
  const shock=new T.Group(), pieces=[]
  scene.add(shock)
  const burst=new T.PointLight(0xff7831,0,47,2)
  burst.position.set(-3.6,4,-23)
  scene.add(burst)
  const chunk=new T.DodecahedronGeometry(1), charcoal=mat({color:0x281b17,emissive:0x7e1e04})
  for(let i=0;i<38;i++){
    const a=i*2.4
    const piece=mesh(shock,chunk,charcoal,false)
    piece.scale.setScalar(r(.08,.55))
    const cloud=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,color:0xff7338}))
    cloud.material.rotation=r(0,6)
    shock.add(cloud)
    pieces.push({a,piece,cloud,speed:r(2,7),height:r(4,15)})
  }
  let start=0,duration=25,aim=-3.6,depth=-23
  return (t,show)=>{
    if(!show){
      g.visible=shock.visible=false
      burst.intensity=0
      start=t
      return 0
    }
    if(t-start+6>=duration){
      start+=duration
      aim=Math.random()*10-5
      depth=-15-Math.random()*13
      duration=22.5+Math.random()*9
    }
    const age=t-start+6, hit=age-16
    const altitude=2+Math.pow(1-age/16,2)*7-hit*.87
    g.visible=hit<4
    g.position.set(aim+.28*altitude,altitude,depth-altitude*.65)
    burst.position.set(aim,4,depth)
    body.rotation.y=t*.17
    shock.visible=hit>-.45
    const elapsed=Math.max(0,hit)
    const flash=T.MathUtils.smoothstep(hit,-.47,.21)*(1-T.MathUtils.smoothstep(hit,.48,4.3))
    burst.intensity=72+7200*flash
    if(shock.visible)for(const {a,piece,cloud,speed,height} of pieces){
      const radius=elapsed*speed
      piece.position.set(aim+Math.cos(a)*radius,elapsed*(height-elapsed*4.92),depth+Math.sin(a)*radius)
      piece.rotation.set(a+elapsed*1.7,a+elapsed*5,elapsed)
      cloud.position.set(aim+Math.cos(a)*radius*.76,elapsed*height*.19,depth+Math.sin(a)*radius*.76)
      cloud.scale.setScalar((8+elapsed*2)*speed*.32)
      cloud.material.opacity=T.MathUtils.smoothstep(hit,-.45,.28)*(1.-T.MathUtils.smoothstep(hit,3,9))*.72
      cloud.material.color.setRGB(2.9*flash+.17,.73*flash+.122,.112*flash+.083)
    }
    for(const {s,angle,seed} of trail){
      const f=(seed+t*.32)%1
      s.position.set(Math.cos(angle)*3.94+f*12,Math.sin(angle)*3.72+f*37,-f*28)
      s.material.opacity=(1-f)*.54*(1-T.MathUtils.smoothstep(hit,-.5,2))
      s.material.rotation=seed*9+t
    }
    return flash
  }
}
export function weather(scene){
  const map=plumeMap(), drops=precipitation(scene,r), haze=[]
  const vortex=cyclone(scene,map), bolide=impact(scene,map)
  for(let i=0;i<94;i++){
    const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,transparent:true,fog:false}))
    const x=r(-11,11),z=r(-57,57)
    const scale=r(6,16)
    const data={sprite,x:i%3?x:z,z:i%3?z:x,scale,speed:r(.21,.59),phase:r(0,6.28),y:r(-.42,1.31)}
    sprite.renderOrder=1
    scene.add(sprite);haze.push(data)
  }
  const modes={
    flood:[0xc6e0e5,.124,.31,1.12],
    snow:[0xb9cfe2,.29,.42,.39],
    zombie:[0x9e9686,.15,.49,.21],
    heat:[0xd88847,.21,.52,.4],
    drought:[0xe1bc8d,.32,.48,.48],
    gas:[0xb3c24d,.61,.65,1.05],
    tornado:[0x837665,.37,.67,.24],
    impact:[0xae6247,.21,.52,.14]
  }
  let mode=''
  return (t,id,state,camera,level,front)=>{
    const [color,opacity,scaleY,start]=modes[id]
    if(mode!==state){
      mode=state
      const {rain,w,dark}=state
      for(const {sprite,scale,phase} of haze){
        const fog=w==='fog'||w==='dust'||rain>.7
        sprite.material.color.set(color).lerp(state.fog,fog?.78:.15).multiplyScalar((.88+.13*Math.sin(phase))*(1-.87*dark))
        sprite.userData.alpha=opacity*(w==='clear'&&id!=='gas'?.65:1)+(fog?.17:0)
        sprite.scale.set(scale*1.39,scaleY*scale*(fog?1.65:1),1)
      }
    }
    const {gust,travel}=front
    drops(t,id,state,level,front)
    for(const {sprite,x,z,speed,phase,y} of haze){
      sprite.position.set(x+Math.sin(t*speed+phase+travel*.019)*(2.7+gust*5.),(id==="flood"?level:start)+y*.74+Math.sin(phase+t*.73)*.23,z+Math.sin(t*.6+phase)*2.8)
      sprite.material.opacity=sprite.userData.alpha*(.65+.48*gust+.11*Math.cos(phase+t*.51))*T.MathUtils.smoothstep(camera.position.distanceTo(sprite.position),4,15)
      sprite.material.rotation=Math.sin(phase+t*.19)*.26
    }
    vortex(t,id==='tornado',front)
    return bolide(t,id==='impact')
  }
}
