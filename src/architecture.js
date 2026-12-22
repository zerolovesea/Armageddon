import * as T from 'three'
import {rng,mat,pbr,Parts,Sheets} from './utils.js'
import {cladding,populateFront} from './facades.js'
// The four corner circuits follow the same Y-axis rotation as the signal masts.
const windowLevel={value:new T.Vector4()}
export function setWindowLight(level,power=1,pole=0){
  windowLevel.value.setScalar(level).setComponent(pole,level*power)
}

const dark=0x373431, iron=0x403d38, trim=0x938778
const cone=new T.ConeGeometry(.5,1,20), tank=new T.CylinderGeometry(.5,.5,1,28)
const r=rng(133)
function signage() {
  const c=document.createElement('canvas')
  c.width=512;c.height=2048
  const ctx=c.getContext('2d')
  ctx.fillStyle='#6e1c14'
  ctx.fillRect(0,0,512,2048)
  ctx.strokeStyle='#ebb178';ctx.lineWidth=14
  ctx.strokeRect(18,18,476,2012)
  ctx.font='900 342px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
  for(const [i,ch] of [...'HOTEL'].entries()){
    ctx.fillStyle='#381510'
    ctx.fillText(ch,261,234+396*i)
    ctx.fillStyle='#ffe2b4'
    ctx.fillText(ch,256,224+396*i)
  }
  for(let i=0;i<36000;i++){
    ctx.fillStyle=r()>.55?'#2319004a':'#94867638'
    ctx.fillRect(r(0,512),r(0,2048),r(1,5),r(2,13))
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const material=mat({map,emissiveMap:map,emissive:0xff7948,emissiveIntensity:.28})
  material.onBeforeCompile=shader=>{
    shader.uniforms.windowLevel=windowLevel
    shader.fragmentShader='uniform vec4 windowLevel;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=1.+windowLevel.z*8.;
    `)
  }
  return material
}

function escape(b,y,n,w,h){
  for(let i=0;i<n;i++){
    let base=y+h*i+.22
    const side=i%2?1:-1
    b.box(0,base,1,w,.09,1.45,dark)
    b.box(0,base,1.69,w,.2,.09,iron)
    for(let j=0;j<=20;j++){
      const x=w*(j/20-.5)
      b.box(x,base+.5,1.68,.026,1,.029,iron)
    }
    for(const dh of [.15,.94,1]){
      b.box(0,base+dh,1.68,w,.047,.05,iron)
      for(const sign of [-1,1])b.box(w*sign*.5,base+dh,.88,.05,.045,1.6,iron)
    }
    for(const sign of [-1,1]){
      b.beam(w*sign*.45,base-.93,.09,w*sign*.45,base,1.65,.085,dark)
      for(let j=1;j<7;j++)b.box(w*sign*.5,base+.5,.25+.2*j,.025,1,.025,iron)
    }
    if(i===n-1)continue
    for(const dz of [.65,1.34]){
      for(const dy of [0,.85])b.beam(-1.53*side,base+dy,dz,1.53*side,base+dy+h,dz,.065,dark)
    }
    for(let j=0;j<15;j++){
      let x=(j/15-.5)*3.06*side
      b.box(x,base+h*j/15,.98,.218,.05,.71,dark)
      b.box(x,base+h*j/15+.42,1.34,.024,.85,.025,dark)
    }
  }
  for(const x of [-.37,.37])b.box(x,3.65,1.74,.052,4.15,.05,dark)
  for(let i=0;i<13;i++)b.box(0,1.83+i*.32,1.74,.75,.033,.033,dark)
}
function roof(b,A,x,z,w,d,y,tower,near){
  b.orient(x,z)
  const slab=(x,y,z,w,h,d,color,material=A.trim)=>b.box(x,y,z,w,h,d,color,0,0,0,material)
  slab(0,y-.08,0,w,.16,d,0x46423e)
  // Capped parapets and a separate lift/stair enclosure.
  const wall=0xb7a890
  for(const s of [-1,1]){
    slab(s*(w/2-.1),y+.32,0,.22,.65,d,wall)
    slab(0,y+.32,s*(d/2-.1),w-.42,.65,.22,wall)
    slab(s*(w/2-.1),y+.682,0,.355,.083,d+.12,0xcec6af,A.old)
    slab(0,y+.682,s*(d/2-.1),w-.552,.083,.355,0xcec6af,A.old)
  }
  const x0=-w*.2,z0=d*.17
  slab(x0,y+1.42,z0,4,2.84,5,0xad9e87)
  slab(x0,y+2.96,z0,4.4,.27,5.4,0x948274,A.old)
  slab(x0,y+1.1,z0+2.51,1.35,2.2,.1,0x777775,A.old)
  if(near){
    for(const sign of [-1,1])b.box(x0+sign*.692,y+1.102,z0+2.62,.095,2.19,.118,trim)
    b.box(x0,y+2.215,z0+2.62,1.48,.136,.118,trim)
    b.box(x0+.48,y+1.011,z0+2.613,.155,.047,.123,trim)
    for(let k=0;k<9;k++)slab(x0,y+.19+k*.051,z0+2.57,.72,.027,.051,0x332f2b,A.old)
    for(let k=0;k<13;k++)slab(x0+2.026,y+.86+k*.102,z0,.113,.062,1.55,0x555755,A.old)
    slab(x0,y+2.51,z0+2.732,1.85,.12,.695,0xc2b4a3)
    for(const u of [-1.4,1.45])b.beam(x0+u,y+.12,z0+2.572,x0+u,y+2.88,z0+2.572,.094,0xd1b495)
  }
  // Mechanical plant with stacked louvers, ringed fans and intake covers.
  for(let i=0;i<3;i++){
    const u=-4+i*3
    slab(u,y+.5,-3,2.25,1,1.68,0xb7b3a9,A.old)
    for(let j=0;j<5;j++)b.box(u,y+.23+j*.132,-2.14,1.91,.067,.05,dark)
    b.box(u,y+1.05,-3,1.25,.13,1.25,dark,0,0,0,b.material,tank)
    if(near){
      b.box(u,y+1.11,-3,1.123,.031,1.123,0x29282a,0,0,0,A.old,tank)
      for(let k=-5;k<=5;k++){
        const len=Math.sqrt(1.26-k*k*.042)
        slab(u+k*.101,y+1.145,-3,.016,.014,len,0xa7a49f,A.old)
      }
      for(const sign of [-1,1])slab(u,y+1.156,-3+.251*sign,1.01,.024,.022,0xc4beb3,A.old)
      slab(u,y+.13,-3,2.47,.25,1.86,0x8f887d)
    }
  }
  for(const p of [-.18,.18]){
    b.beam(-4,y+.22,-3+p,5,y+.22,-3+p,.24,trim)
    if(near){
      b.beam(5,y+.22,-3+p,5,y+1.15,-3+p,.24,trim)
      b.beam(5,y+1.03,-3+p,5,y+1.22,-3+p,.325,iron)
      for(const u of [3.43,4.13,4.8])b.beam(u,y+.22,-3+p,u+.073,y+.22,-3+p,.289,dark)
    }
  }
  for(let i=0;i<2;i++){
    let v=r(-w*.42,w*.42)
    b.beam(v,y,-d*.46,v,y+5+i*3,-d*.46,.09,dark)
    for(let j=0;j<3;j++)b.box(v,y+4.2+i*3+.3*j,-d*.46,2-j*.4,.04,.04,iron)
  }
  if(!tower)return
  b.orient(x+w*.23,z+d*.21)
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      slab(s*1.38,y+.097,f*1.38,.52,.18,.52,wall)
      b.box(s*1.38,y+1.8,f*1.38,.16,3.65,.16,iron)
      b.beam(s*1.38,y,f*1.38,-s*1.38,y+3.5,f*1.38,.09,iron)
    }
  }
  b.box(0,y+5.92,0,4.7,4.84,4.7,0x815e45,0,0,0,b.material,tank)
  b.beam(0,y,0,0,y+3.55,0,.28,trim)
  b.beam(0,y+.48,0,0,y+.64,0,.42,iron)
  for(const s of [-1,1])b.box(0,y+3.39,s*1.38,3.62,.24,.22,iron)
  if(near)for(let j=0;j<20;j++){
    const a=j*Math.PI/10
    b.beam(0,y+10.024,0,2.507*Math.sin(a),y+8.306,2.507*Math.cos(a),.037,trim)
  }
  b.box(0,y+10.02,0,.437,.13,.437,trim,0,0,0,b.material,tank)
  b.box(0,y+9.16,0,5.04,1.73,5.04,0x51483e,0,0,0,b.material,cone)
  for(let i=0;i<8;i++)b.box(0,y+3.61+i*.65,0,4.82,.068,4.82,dark,0,0,0,b.material,tank)
  for(const s of [-1,1])b.box(2.44,y+4.3,s*.26,.06,8.6,.06,iron)
  for(let i=0;i<25;i++)b.box(2.44,y+.1+i*.336,0,.05,.05,.58,iron)
}

export function city(scene){
  const A=cladding(windowLevel)
  const [brick,stone]=A.tower
  const metal=A.steel
  const sign=signage()
  const tar=pbr('concrete',{color:0x807f7d})
  const blocks=[]
  function building(x,z,w,d,n,type,detail,hotel=false,shopId=0){
    const group=new T.Group()
    const b=new Parts(metal), sheets=new Sheets()
    const near=Math.abs(x)<28&&Math.abs(z)<28
    const ground=4.75, fh=type?3.92:3.51, top=ground+n*fh
    const tint=new T.Color().setHSL(r(.039,.107),r(.03,.24),r(.68,.97))
    const material=type?stone:brick
    const border=type?0x9d9283:0x6b6053
    // Texture-backed window bays with projected spandrels and reveals.
    function facade(cx,cz,angle,len,front){
      const dx=Math.cos(angle),dz=-Math.sin(angle)
      const at=(u,y,v)=>[cx+dx*u-dz*v,y,cz+dz*u+dx*v]
      const face=(m,l,y,a,w,h,uv,color)=>sheets.face(m,at(l,y,a),[dx*w,0,dz*w],[0,h,0],uv,color)
      b.orient(cx,cz,angle)
      const bays=Math.round(len/(type?3.53:2.65)),cols=type?5:6
      const hasDetail=detail&&front
      const shopIndex=hotel&&(angle===0||angle===Math.PI)?0:shopId
      if(!hasDetail)face(material,-len/2,0,0,len,top,[0,0,bays/cols,n/5+1],tint)
      else{
        populateFront({b,sheets,at,face,A,len,type,n,fh,ground,shopIndex,near,seed:Math.floor(57*cx+123*cz+813*angle)})
        if(!type){
          const [px,,pz]=at(0,0,.003)
          b.orient(px,pz,angle)
          escape(b,ground,Math.min(n,8),4.54,fh)
        }
        if(hotel && Math.abs(angle)>1.4){
          let u=-len/2+1.32
          for(const y of [6.5,13])b.box(u,y,.94,.15,.14,2,iron)
          b.box(u,9.7,1.87,.53,8.18,2.06,0x6c3e2e)
          for(const s of [-1,1]){
            sheets.face(sign,at(u+s*.273,5.66,1.87+s),[2*s*dz,0,-2*s*dx],[0,8.08,0])
            for(let k=0;k<19;k++)b.box(u+s*.23,5.88+k*.426,2.928,.076,.076,.071,0xc59358)
          }
        }
      }
      b.box(0,top-.32,0,len+.32,.28,.5,border,0,0,0,A.trim)
      b.box(0,top-.06,0,len+.55,.26,.73,trim,0,0,0,A.trim)
      if(hasDetail)for(let i=0;i<len/.52;i++)b.box(-len/2+i*.52,top-.59,.13,.23,.29,.27,border)
    }
    const sx=Math.sign(x),sz=Math.sign(z)
    facade(x,z-sz*d/2,sz<0?0:Math.PI,w,Math.abs(z)-d/2<13)
    facade(x-sx*w/2,z,-sx*Math.PI/2,d,Math.abs(x)-w/2<13)
    facade(x,z+sz*d/2,sz<0?Math.PI:0,w,false)
    facade(x+sx*w/2,z,sx*Math.PI/2,d,false)
    roof(b,A,x,z,w,d,top,n<8&&r()>.32,near)
    sheets.face(tar,[x-w/2,top+.009,z+d/2],[w,0,0],[0,0,-d],[0,0,w*.13,d*.13])
    b.flush(group);sheets.flush(group)
    group.matrixAutoUpdate=false
    scene.add(group)
    blocks.push({group,box:new T.Box3(new T.Vector3(x-w/2-.36,0,z-d/2-.36),new T.Vector3(x+w/2+.36,top+1,z+d/2+.36))})
    group.userData.bounds=blocks[blocks.length-1].box
  }
  const heights=[5,10,7,4]
  let i=0
  for(const a of [-1,1])for(const b of [-1,1]){
    const west=a<0, north=b<0
    const w=west?19:21,d=north?20:18
    building(a*(12+w/2),b*(12+d/2),w,d,heights[i++],west===north?0:1,true,west&&north,west?(north?0:1):(north?1:2))
    building(a*21,b*(22.53+d),18,21,west?8:5,west?1:0,true,false,2)
    building(a*(23.6+w),b*22,23,20,north?10:6,west?1:0,true,false,2)
    building(a*42.6,b*43.4,21.5,19.7,Math.floor(r(5,15)),1,false)
  }

  // Dense layered skyline, with stepped roof setbacks, curtain glass and water towers.
  const s=new Sheets(), b=new Parts(A.old)
  for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
    if(!i||!j||Math.max(Math.abs(i),Math.abs(j))<3)continue
    const x=i*23+Math.sign(i)*.5,z=j*23+Math.sign(j)*.5
    const radius=Math.hypot(i,j), w=r(17,22.7), d=r(18,22.4)
    const high=r()<.14&&radius>5.5, fh=high?4:3.55, stories=Math.floor(high?r(20,39):r(4,16))
    const h=stories*fh, shade=new T.Color().setHSL(r(.04,.13),r(.01,.16),r(.55,.97))
    const m=r()<.55?brick:stone
    for(let a=0;a<4;a++){
      const dx=Math.round(Math.cos(a*Math.PI/2)),dz=Math.round(Math.sin(a*Math.PI/2))
      const l=dx?w:d, width=dx?d:w
      s.face(m,[x-dz*width/2-dx*l/2,0,z+dx*width/2-dz*l/2],[dx*l,0,dz*l],[0,h,0],[0,0,l/15,stories/5],shade)
      if(high||radius<6){
        b.orient(x-dz*width/2,z+dx*width/2,-a*Math.PI/2)
        for(let k=3;k<stories;k+=high?2:4)b.box(0,k*fh,0,l,.22,.49,trim)
        if(high)for(let k=0;k<l;k+=3.05)b.box(k-l/2,h/2,.1,.24,h,.24,0x978d7e)
      }
    }
    b.orient(x,z)
    b.box(0,h,0,w+.45,.61,d+.45,0x655f55)
    b.box(0,h+1.76,0,6,3,7,0x786e61)
    if(high){
      b.box(0,h+4,0,w*.76,8,d*.76,0x736c61)
      b.box(0,h+10,0,w*.5,4,d*.5,0x696961)
      b.beam(0,h+12,0,0,h+31,0,.37,dark)
    }
  }
  // Offset the distant cross streets to terminate the four view corridors.
  for(let i=0;i<4;i++){
    b.orient(0,0,i*Math.PI/2)
    for(const [cx,cz,h] of [[-11,-143,19],[11,-172,12],[6,-212,18]]){
      b.box(cx,h/2,cz,16,h,18,0x474d4c)
      b.box(cx,h+2,cz,11,4,12,0x484440)
      b.box(cx,h+6,cz,7,4,7,0x484440)
      b.beam(cx,h+6,cz,cx,h+17,cz,.45,dark)
      for(let j=0;j<h-1;j+=4)b.box(cx,j,cz+9,16,.68,.55,0x999790)
    }
  }
  s.flush(scene,false);b.flush(scene,false)
  const ray=new T.Ray(),hit=new T.Vector3()
  for(const block of blocks)block.buffer=block.box.clone().expandByScalar(1.35)
  return (camera,target)=>{
    ray.origin.copy(camera.position);ray.direction.subVectors(target,ray.origin).normalize()
    const dist=ray.origin.distanceTo(target)
    for(const {group,box,buffer} of blocks){
      group.visible=!(buffer.containsPoint(ray.origin)||ray.intersectBox(box,hit)&&hit.distanceTo(ray.origin)<dist-1.1)
    }
  }
}
