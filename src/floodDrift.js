import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {vehicleObstacles} from './vehicles.js'
import {rng,tex} from './utils.js'

const {sin,cos,PI,hypot,abs,min,max}=Math
const tau=PI*2
const point=(...xyz)=>new T.Vector3(...xyz)

// All dimensions are metres. Assemble each object as one rigid body and one
// draw, with a shared wet finish and a stain line around its nominal draft.
function salvage(kind,r){
  const pieces=[]
  function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(g.index)g=g.toNonIndexed()
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
    const {position,uv}=g.attributes
    const col=new T.Color(c),colors=new T.BufferAttribute(new Float32Array(position.count*3),3)
    for(let i=0;i<position.count;i++){
      const k=.62+.38*T.MathUtils.smoothstep(position.getY(i)+sin(36*position.getX(i))*.009,-.024,.047)
      colors.setXYZ(i,col.r*k,col.g*k,col.b*k)
      uv.setXY(i,uv.getX(i)*.76,uv.getY(i)*.76)
    }
    g.setAttribute('color',colors)
    pieces.push(g)
  }
  function box(c,w,h,d,...args){add(new RoundedBoxGeometry(w,h,d,1,.003),c,...args)}
  function beam(a,b,ra,rb,c){
    const p=point(...a),q=point(...b),dir=q.clone().sub(p)
    const g=new T.CylinderGeometry(rb,ra,dir.length(),12)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(point(0,1,0),dir.normalize()))
    add(g,c,...p.lerp(q,.5).toArray())
  }
  const orange=0xe55519,white=0xe2dcca,rubber=0x2b2825
  if(kind==='cone'){
    box(rubber,.415,.047,.415,0,0,-.316,PI/2)
    box(orange,.366,.011,.366,0,0,-.288,PI/2)
    const end=[-.29,-.097,.015,.106,.168,.35]
    for(let j=1;j<end.length;j++){
        const a=end[j-1],b=end[j]
        add(new T.CylinderGeometry(.091-b*.18,.091-a*.18,b-a,40,1,true),j%2?orange:white,0,0,(a+b)/2,PI/2)
      }
    for(let i=0;i<4;i++){
      add(new T.TorusGeometry(.145-i*.0018,.0035,7,36),orange,0,0,-.278+i*.009)
    }
    add(new T.TorusGeometry(.025,.005,8,32),orange,0,0,.35)
    add(new T.CircleGeometry(.025,32),0x40200b,0,0,.347)
  }else if(kind==='ring'){
    add(new T.TorusGeometry(.31,.079,16,72),0xec4a0b,0,0,0,PI/2)
    for(let i=0;i<4;i++){
      const band=new T.TorusGeometry(.31,.081,15,12,.399)
      add(band,white,0,0,0,PI/2,i*PI/2+.2)
    }
    const loop=[]
    for(let j=0;j<32;j++){
      const a=tau*j/32,d=.416-.017*cos(a*4)
      loop.push(point(d*cos(a),.014*cos(a*4),d*sin(a)))
      if(j%8===0)beam([.353*cos(a),.009,.353*sin(a)],loop[j].toArray(),.013,.009,0xab3214)
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(loop,true),96,.006,6,true),0x9c7c4e)
  }else if(kind==='crate'){
    const stain=()=>r()<.55?0xa27649:0x8c5a32
    for(let j=0;j<6;j++)box(stain(),.089,.018,.398,(j-2.5)*.099,-.1,0)
    for(const s of [-1,1]){
      for(const t of [-1,1])box(stain(),.044,.283,.044,s*.26,.033,t*.17)
      for(let j=0;j<3;j++){
        const y=.083*j-.048
        box(stain(),.018,.07,.39,s*.29,y,0)
        const broken=s>0&&j===2
        box(stain(),broken?.328:.6,.07,.018,broken?-.136:0,y,s*.206,0,0,broken?-.084:0)
        for(const v of [-1,1])if(!broken||v<0)
          beam([.258*v,y,s*.21],[.258*v,y,s*.217],.005,.005,0x413a31)
      }
    }
    box(stain(),.06,.018,.412,-.21,.151,0,.02,.146,-.052)
  }else if(kind==='branch'){
    const p=[[-.65,.025,-.1],[-.15,0,.055],[.16,.029,.008],[.626,.062,-.044]]
    for(let i=1;i<4;i++)beam(p[i-1],p[i],.055-.009*i,.045-.009*i,0x483325)
    for(let j=0;j<5;j++){
      const x=r(-.21,.01),z=r(.116,.27)*(j%2===0?-1:1)
      const tip=[x+.31,r(.026,.156),z]
      beam([x,.024,.044],tip,.016,.007,0x57432f)
      beam(tip,[x+.51,tip[1]+.04,z*1.25],.007,.003,0x433526)
    }
  }else if(kind==='timber'){
    const w=r(.85,1.49),d=r(.105,.186)
    box(r()<.5?0xb8926b:0x806046,w,.069,d,0,0,0)
    for(const s of [-1,1])for(const t of [-1,1])
      beam([s*(w*.5-.05),.033,t*d*.27],[s*(w*.5-.05),.037,t*d*.27],.006,.006,0x493325)
    for(let j=0;j<13;j++)box(0x5e4029,r(.055,.19),.002,.003,r(-.35,.35),.034,r(-.044,.044))
  }else{
    const bottle=r()<.46?0x396f53:0x9fb6b9
    const profile=[[.001,-.141],[.04,-.141],[.047,-.128],[.047,.059],[.04,.086],[.018,.112],[.016,.155]]
    add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),bottle,0,0,0,PI/2)
    add(new T.CylinderGeometry(.048,.048,.077,20),r()<.5?0xc3be9f:0x883427,0,0,-.025,PI/2)
    add(new T.CylinderGeometry(.019,.019,.026,18),r()<.5?0x8e1b0c:0x24477e,0,0,.153,PI/2)
  }
  return mergeGeometries(pieces,false)
}

export function floodDrift(parent){
  const r=rng(Math.floor(Math.random()*4294967296)),bodies=[]
  const group=new T.Group()
  group.name='Surface drift'
  parent.add(group)
  const finish=new T.MeshStandardMaterial({
    vertexColors:true,map:tex('concrete-rough'),roughness:.36,
    normalMap:tex('concrete-normal'),normalScale:new T.Vector2(.103,.103)
  })
  finish.userData.groundCover=true
  finish.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float dirt = texture2D(map,vMapUv).r;
      diffuseColor.rgb *= clamp(.26 + 1.19*dirt,.29,1.08);
    `)
  }
  const barriers=vehicleObstacles.map(({x,z,w,l,yaw})=>({
    x,z,c:cos(yaw),s:sin(yaw),halfW:w/2+.17,halfL:l/2+.16
  }))
  for(const i of [-1,1])for(const j of [-1,1]){
    barriers.push({x:i*23.4,z:j*23.4,c:1,s:0,halfW:12,halfL:12})
    barriers.push({x:i*9.24,z:j*9.24,c:1,s:0,halfW:.38,halfL:.38})
  }
  // Disc against oriented vehicle footprints and against the other floats.
  function resolve(b,spawn=false){
    let hit=false
    function shove(dx,dz,target){
      const d=hypot(dx,dz)
      if(d>=target)return
      hit=true
      if(spawn||d<.0001)return
      dx/=d;dz/=d
      b.x+=dx*(target-d);b.z+=dz*(target-d)
      const impulse=min(0,b.vx*dx+b.vz*dz)*1.37
      b.vx-=dx*impulse;b.vz-=dz*impulse
      b.spin+=impulse*(b.vx*dz-b.vz*dx)
    }
    for(const o of barriers){
      const x=b.x-o.x,z=b.z-o.z
      if(abs(x)>o.halfW+o.halfL+b.radius||abs(z)>o.halfW+o.halfL+b.radius)continue
      const u=x*o.c-z*o.s,v=x*o.s+z*o.c
      const a=u-T.MathUtils.clamp(u,-o.halfW,o.halfW)
      const h=v-T.MathUtils.clamp(v,-o.halfL,o.halfL)
      shove(a*o.c+h*o.s,h*o.c-a*o.s,b.radius)
    }
    for(const o of bodies)if(o!==b)shove(b.x-o.x,b.z-o.z,b.radius+o.radius+.058)
    return hit
  }
  function put(kind,x,z,radius,lift,tilt=0){
    const b={radius,lift,tilt,vx:0,vz:0,spin:0,seed:r(0,tau),yaw:r(0,tau),pace:r(.72,1.24)}
    for(let i=0;i<55;i++){
      const spread=.32+i*.096
      b.x=x+r(-spread,spread);b.z=z+r(-spread,spread)
      if(resolve(b,true))continue
      b.mesh=new T.Mesh(salvage(kind,r),finish)
      b.mesh.receiveShadow=true
      b.mesh.name=kind
      group.add(b.mesh);bodies.push(b)
      break
    }
  }
  put('cone',1.1,12,.446,.018,-.12)
  put('ring',4.97,6.73,.44,.014,.109)
  put('crate',-.68,3.51,.403,.045,.203)
  put('branch',-3.8,11.66,.707,.018)
  put('crate',-8,.8,.399,.033,-.294)
  put('cone',9.17,-7.48,.446,.021,-.09)
  put('ring',-7.58,-4.63,.44,.004,-.091)
  for(const [x,z] of [[.46,16.05],[7.1,10.24],[-6.53,1.85],[-3,-4.74],[7.4,-9.85],[-2.83,-16.35],[.21,8.56]]){
    if(r()<.72)put('timber',x,z,.783,.011)
    else put('branch',x,z,.707,.012)
    for(let n=0;n<3;n++)put('bottle',x+r(-1.32,1.32),z+r(-1.32,1.32),.179,.018,-.16)
  }

  // A moving foam mask lets the water shader shade each little wake in the
  // same light as the car wakes, even when waves lift above the resting plane.
  const size=512,mask=new Uint8Array(size*size*2)
  const wakes=new T.DataTexture(mask,size,size,T.RGFormat)
  wakes.magFilter=wakes.minFilter=T.LinearFilter
  function wake(b,t){
    const x=(b.x+32)*8,z=(b.z+32)*8
    const speed=hypot(b.vx,b.vz),dir=Math.atan2(b.vz,b.vx)
    const w=b.radius*5
    for(let j=Math.floor(z-w*2);j<=z+w*2;j++)for(let i=Math.floor(x-w*2);i<=x+w*2;i++){
      const d=hypot(i+.5-x,j+.5-z)
      mask[(j*size+i)*2+1]=max(0,1-d/(w*2))*234
    }
    for(let j=0;j<8;j++){
      const a=(j+t*3+b.seed)%8
      for(const side of [-1,1]){
        const dx=w*.5-a, dz=side*(w*.57+.35*a)
        const i=Math.floor(x+dx*cos(dir)-dz*sin(dir)),k=Math.floor(z+dx*sin(dir)+dz*cos(dir))
        mask[(k*size+i)*2]=Math.floor(min(1,.21+speed*1.9)*(1-a/8)*250)
      }
    }
  }
  // Interpolate the same displaced triangle as the 400 m, 320-cell water grid.
  function wave(x,z,t){
    return sin(x*.83-z*1.2+t*1.8)*.036+cos(z*1.75+x*.23-t*2.4)*.026+
      cos(x*3.25-z*1.82-t*2.09)*.017
  }
  function surface(x,z,t){
    const step=1.25
    let a=Math.floor(x/step)*step,b=Math.floor(z/step)*step
    if(x-a+z-b>step){a+=step;b+=step}
    const u=(x-a)/step,v=(z-b)/step
    return wave(a,b,t)*(1-abs(u)-abs(v))+
      wave(a+Math.sign(u)*step,b,t)*abs(u)+wave(a,b+Math.sign(v)*step,t)*abs(v)
  }
  let last,foamTime=-1
  function update(t,gust=0){
    if(t===last)return
    const dt=min(.08,max(0,t-(last??t)))
    last=t
    const draw=t-foamTime>.067
    if(draw){mask.fill(0);foamTime=t}
    for(const b of bodies){
      const f=t*.354+b.seed
      const flow=b.pace*(.23+gust*.23)
      const targetX=flow*(sin(t*.22+b.z*.45)+.42*sin(f*2)-.065*b.x)
      const targetZ=flow*(.92*cos(t*.26+b.x*.35)+.59*sin(f)-.055*(b.z-4))
      b.vx+=(targetX-b.vx)*dt*1.16
      b.vz+=(targetZ-b.vz)*dt*1.16
      b.x+=b.vx*dt;b.z+=b.vz*dt
      for(let i=0;i<4&&resolve(b);i++){}
      const {x,z}=b
      b.spin+=dt*(.225*sin(f*1.47)+.14*cos(z*.9+t*.43)-.84*b.spin)
      b.yaw+=b.spin*dt
      b.mesh.position.set(x,b.lift+surface(x,z,t)+.003*sin(f*4),z)
      b.mesh.rotation.set(b.tilt+sin(f*3.82)*.033,b.yaw,cos(f*4.7+x)*.035,'YXZ')
      if(draw)wake(b,t)
    }
    if(draw)wakes.needsUpdate=true
  }
  update(0)
  return {group,wakes,update}
}
