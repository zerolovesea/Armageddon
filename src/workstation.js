import * as T from 'three'
import {material,group,make,box,drum,bar,face,led,light,photo,monitor,walnut,topWood,black,brass,plastic} from './homeKit.js'
import {mat,pbr,tex} from './utils.js'

const steel=material(0x96938e,.31,.71),coal=material(0x14151a,.58,.25)
const enamel=material(0x234841,.29,.17),bone=material(0xd8cbb3,.54,.04)
const candle=led(0xffbd73,1.55),ice=led(0x91d3db,1.65)
const tau=2*Math.PI
function wire(p,points,r=.003,m=plastic){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  return make(p,new T.TubeGeometry(curve,points.length*4,r,6),m,0,0,0)
}
function disk(p,m,x,y,z,r,d){
  const q=drum(p,m,x,y,z,r,d,r,false,24)
  q.rotation.x=Math.PI/2
  return q
}
function ring(p,m,x,y,z,r,t){
  return make(p,new T.TorusGeometry(r,t,6,40),m,x,y,z)
}
function fan(g,x,y,m){
  const f=group(g,x,y,.196)
  disk(f,coal,0,0,0,.066,.009)
  ring(f,steel,0,0,.005,.059,.0023)
  ring(f,m,0,0,.009,.055,.0023)
  for(let i=0;i<9;i++){
    const rotor=group(f)
    rotor.rotation.z=i*tau/9
    const blade=box(rotor,0x4b5356,.008,.033,.006,.022,.038,.002)
    blade.rotation.set(.12,.36,-.58)
  }
  disk(f,black,0,0,.009,.018,.011)
  disk(f,steel,0,0,.015,.008,.001)
  for(const a of [-1,1]) for(const b of [-1,1])
    disk(f,steel,.057*a,.057*b,.005,.003,.002)
}

function tower(p){
  const c=group(p,1.242,0,.377,.71)
  const smoked=new T.MeshPhysicalMaterial({color:0x20262c,opacity:.30,transparent:true,
    roughness:.14,metalness:.16,clearcoat:1,depthWrite:false})
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      drum(c,black,s*.087,.011,t*.174,.019,.022)
      box(c,black,s*.114,.268,t*.217,.012,.456,.013)
    }
    box(c,black,0,.268+s*.231,0,.24,.03,.448,.003)
  }
  box(c,coal,.111,.27,0,.013,.436,.427)
  box(c,black,0,.095,-.028,.237,.091,.366,.004)
  box(c,black,0,.278,-.213,.236,.435,.013)
  face(c,smoked,0,.267,.219,.22,.436)
  for(let i=0;i<3;i++)fan(c,0,.124+i*.142,i===1?candle:ice)
  for(let i=0;i<29;i++)box(c,black,(i-14)*.0068,.267,.223,.0015,.422,.002)
  for(let i=0;i<34;i++)box(c,coal,0,.5156,-.193+i*.009,.164,.001,.005)
  drum(c,steel,0,.517,.177,.009,.003)
  drum(c,ice,0,.519,.177,.003,.001)
  for(const s of [-1,1])box(c,coal,.048*s,.516,.177,.018,.001,.007)
  // Motherboard faces the tempered side panel. The long axis is front to rear.
  const b=group(c,0,0,0,-Math.PI/2)
  face(b,smoked,0,.268,.12,.427,.432)
  box(b,coal,-.035,.302,-.08,.313,.313,.018)
  box(b,plastic,-.033,.188,.019,.33,.049,.147,.004)
  for(let i=0;i<40;i++)box(b,steel,-.174+i*.005,.189,.094,.002,.03,.002)
  box(b,candle,.078,.197,.094,.086,.0028,.002)
  for(let i=0;i<4;i++){
    box(b,black,.02+.02*i,.328,-.041,.013,.14,.058)
    box(b,ice,.02+.02*i,.328,-.01,.004,.118,.004)
  }
  for(let i=0;i<20;i++)box(b,plastic,-.172+i*.007,.424,-.043,.004,.04,.067)
  for(const s of [-1,1])for(const t of [-1,1])
    disk(b,steel,s*.196,.268+t*.2,.121,.005,.003)
  disk(b,black,-.076,.331,-.014,.046,.12)
  ring(b,candle,-.076,.331,.047,.037,.0024)
  disk(b,brass,-.076,.331,.048,.013,.003)
  for(let i=0;i<2;i++)wire(b,[[-.046,.317+i*.017,.031],[.016,.29+i*.028,.067],
    [.102+i*.015,.371,.065],[.104+i*.026,.482,0]],.007)
  for(let i=0;i<5;i++)wire(b,[[.092+i*.006,.168,.023],[.073+i*.006,.144,.081],[.085+i*.006,.125,.051]],.003)
  for(let i=0;i<14;i++)box(b,coal,-.181+i*.007,.092,.119,.003,.054,.001)
  wire(p,[[1.1,.087,.23],[.94,.043,.196],[.805,.005,.096],[.63,.004,.064],[.39,.004,.114],[.45,.024,.162],[.503,.123,.184]],.004)
}

function keys(p,x,y,z,silver=false){
  const k=group(p,x,y,z),unit=silver?.0168:.019
  const geometry=new T.CylinderGeometry(.58,.705,1,4,1,false,Math.PI/4)
  const rows=[
    ['esc','1','2','3','4','5','6','7','8','9','0','-','=','delete'],
    ['tab','Q','W','E','R','T','Y','U','I','O','P','[',']','\\'],
    ['caps','A','S','D','F','G','H','J','K','L',';',"'","return"],
    ['shift','Z','X','C','V','B','N','M',',','.','/','shift'],
    ['ctrl','alt','cmd',' ','cmd','alt','◀','▲','▼','▶']
  ]
  // The key legends share a single alpha atlas, even at close range.
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=320
  const ctx=canvas.getContext('2d')
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=silver?'#dbdbd5':'#413b35'
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const ink=mat({map,alphaTest:.23})
  box(k,silver?plastic:black,0,0,0,unit*15.14,.004,unit*5.17,.0019)
  rows.forEach((row,j)=>{
    const widths=row.map(t=>t===' '?5.8:t.length>1?1.38:1)
    widths[j===4?3:row.length-1]+=15-widths.reduce((a,b)=>a+b)
    let left=-7.5
    row.forEach((t,i)=>{
      const w=widths[i]*unit, X=left*unit+w*.5,Z=(j-2)*unit
      const h=silver?.002:.009
      const q=make(k,geometry,silver?coal:t==='esc'?0xcd7242:t.length>1?0xaba194:bone,X,.002+h/2,Z)
      q.scale.set(w-.001,h,unit-.001)
      left+=widths[i]
      if(t===' ')return
      ctx.font=t.length>1?'bold 16px Arial':'bold 25px Arial'
      ctx.fillText(t,32+64*i,32+64*j,59)
      const plane=new T.PlaneGeometry(unit*.84,unit*.84),uv=plane.attributes.uv
      for(let n=0;n<4;n++)uv.setXY(n,(i+uv.getX(n))/16,(4-j+uv.getY(n))/5)
      make(k,plane,ink,X,.00215+h,Z).rotation.x=-Math.PI/2
    })
  })
}

function electronics(p){
  const pad=pbr('rough_linen',{color:0x29403b,roughness:.92,normalScale:new T.Vector2(.24,.24)})
  box(p,pad,0,.002,.578,1.06,.004,.413,.002)
  const kb=group(p,-.137,.004,.573,.054)
  box(kb,walnut,0,.012,0,.32,.024,.128,.005)
  keys(kb,0,.024,0)
  const mouse=group(p,.198,.004,.583,-.16)
  const shell=make(mouse,new T.SphereGeometry(1,28,16,0,tau,0,Math.PI/2),bone,0,.004,0)
  shell.scale.set(.035,.036,.059)
  drum(mouse,black,0,.002,0,.035,.004).scale.z=1.65
  box(mouse,black,0,.039,-.011,.01,.007,.023,.003)
  bar(mouse,brass,[0,.039,-.019],[0,.039,-.005],.0046)
  const tablet=group(p,.668,.005,.591,-.21)
  box(tablet,steel,0,0,0,.186,.01,.259,.005)
  box(tablet,coal,0,.005,0,.184,.001,.257)
  face(tablet,new T.MeshBasicMaterial({map:tex('landscape5',true),color:0xc3bfba}),0,.006,0,.233,.161).rotation.set(-Math.PI/2,0,Math.PI/2)
  bar(tablet,bone,[-.101,.001,-.077],[-.101,.001,.078],.0048)
  bar(tablet,brass,[-.101,.001,.078],[-.101,.001,.087],.002)
  const lap=group(p,-.801,0,.552,.33)
  box(lap,steel,0,.007,0,.354,.014,.244,.005)
  box(lap,0x837e76,0,.014,.059,.141,.001,.094)
  keys(lap,0,.014,-.046,true)
  bar(lap,black,[-.153,.014,-.115],[.153,.014,-.115],.005)
  const lid=group(lap,0,.015,-.115)
  lid.rotation.x=-.31
  box(lid,steel,0,.115,0,.354,.23,.008,.004)
  face(lid,coal,0,.115,.0042,.352,.228)
  face(lid,new T.MeshBasicMaterial({map:tex('landscape8',true)}),0,.12,.0045,.339,.202)
  disk(lid,steel,0,.225,.0044,.0015,.0005)
  wire(p,[[-.989,.008,.528],[-1.044,.005,.51],[-1.039,.005,.331],[-.77,.005,.167],[-.395,.005,.161],[-.31,.004,.108],[-.18,.004,.108],[-.089,.026,.156]])
}

function screens(p){
  const stand=group(p,-.104,0,.218)
  box(stand,black,0,.011,0,.321,.022,.235,.005)
  box(stand,steel,0,.228,-.041,.088,.424,.044,.005)
  box(stand,black,0,.368,-.012,.122,.13,.071,.007)
  monitor(stand,2,0,.368,.029,.802,.45,.008)
  wire(stand,[[.084,.251,.022],[.054,.179,-.019],[0,.108,-.031],[-.018,.027,-.092],[-.19,.005,-.112],[-.38,.005,-.06],[-.495,.008,-.026]],.004)
  const side=group(p,.503,0,.184,-.245)
  box(side,black,0,.01,.03,.219,.02,.203,.005)
  bar(side,steel,[0,.014,0],[0,.407,0],.016)
  box(side,black,0,.352,.026,.103,.103,.05)
  monitor(side,7,0,.358,.051,.313,.524,.008)
  for(const s of [-1,1]){
    const g=group(p,s<0?-.668:.808,0,s<0?.221:.227,-s*.21)
    box(g,walnut,0,.128,0,.146,.256,.176,.009)
    box(g,black,0,.128,.086,.14,.25,.015,.005)
    for(const [y,r] of [[.084,.054],[.189,.024]]){
      ring(g,coal,0,y,.094,r,.005)
      drum(g,y<.15?bone:steel,0,y,.096,r-.003,.011,r*.41).rotation.x=-Math.PI/2
      disk(g,plastic,0,y,.098,r*.45,.011)
    }
    disk(g,candle,.044,.221,.094,.0016,.001)
  }
  const dac=group(p,-.118,.022,.277)
  box(dac,black,0,.024,0,.207,.048,.107,.004)
  box(dac,steel,0,.024,.054,.206,.045,.003)
  for(let i=0;i<2;i++)disk(dac,coal,-.078+i*.023,.024,.057,.006,.003)
  box(dac,coal,0,.024,.056,.054,.022,.002)
  for(let i=0;i<10;i++)box(dac,ice,-.02+i*.004,.023,.058,.002,.007,.001)
  disk(dac,black,.073,.024,.062,.018,.015)
  disk(dac,brass,.073,.024,.07,.016,.002)
}

function taskLamp(p){
  const g=group(p,-1.294,0,.303,-.12)
  drum(g,black,0,.008,0,.107,.016)
  drum(g,enamel,0,.024,0,.105,.023,.079)
  drum(g,brass,0,.053,0,.022,.04)
  const a=[0,.074,0],b=[-.129,.425,0],c=[.219,.641,0]
  for(const v of [a,b,c]){
    disk(g,enamel,...v,.025,.064)
    disk(g,brass,v[0],v[1],.035,.012,.011)
    disk(g,black,v[0],v[1],.042,.005,.003)
  }
  for(const s of [-1,1]){
    bar(g,brass,[a[0]+s*.016,a[1],0],[b[0]+s*.016,b[1],0],.006)
    bar(g,enamel,[b[0],b[1]+s*.016,0],[c[0],c[1]+s*.016,0],.007)
  }
  wire(g,[[0,.025,0],[-.149,.346,-.019],[-.133,.441,-.013],[.042,.521,0],[.218,.639,-.02]])
  const shade=group(g,...c)
  shade.rotation.z=.474
  drum(shade,brass,0,-.045,0,.046,.069,.035)
  drum(shade,enamel,0,-.112,0,.123,.11,.049,true).material.side=T.DoubleSide
  drum(shade,brass,0,-.166,0,.124,.006,.124,true)
  drum(shade,led(0xffd796,3.9),0,-.159,0,.117,.002).castShadow=false
  make(shade,new T.SphereGeometry(.033,24,14),led(0xffdbab,6),0,-.151,0)
  light(shade,0,-.215,0,.58,2.18,0xffc482)
}

function chair(p){
  const g=group(p,-.022,0,.982,-.221)
  const fabric=pbr('wool_boucle',{color:0x365046,roughness:1,normalScale:new T.Vector2(.66,.66)})
  for(let i=0;i<5;i++){
    const leg=group(g,0,0,0,i*tau/5)
    bar(leg,black,[0,.149,0],[.309,.078,0],.021)
    drum(leg,steel,.309,.067,0,.009,.04)
    box(leg,black,.297,.047,0,.055,.034,.035,.006)
    for(const s of [-1,1]){
      disk(leg,coal,.293,.033,s*.024,.033,.018)
      disk(leg,steel,.293,.033,s*.034,.013,.003)
    }
  }
  drum(g,black,0,.189,0,.048,.163,.04)
  drum(g,steel,0,.32,0,.023,.154)
  box(g,black,0,.39,0,.282,.055,.3,.012)
  box(g,walnut,0,.423,0,.534,.032,.486,.016)
  box(g,fabric,0,.463,0,.535,.085,.49,.042)
  bar(g,brass,[.083,.405,0],[.315,.36,.075],.006)
  bar(g,black,[.277,.367,.063],[.346,.354,.085],.012)
  for(const s of [-1,1]){
    const x=s*.269
    bar(g,black,[s*.157,.408,.021],[x,.44,.021],.018)
    bar(g,black,[x,.439,.021],[x,.647,.021],.016)
    box(g,walnut,x,.653,.016,.053,.024,.306,.011)
    box(g,fabric,x,.673,.016,.061,.03,.308,.015)
  }
  const back=group(g,0,.504,.216)
  back.rotation.x=.153
  // Shaped walnut shell follows the lumbar curve of the upholstered back.
  const shape=new T.Shape()
  shape.moveTo(-.212,-.292)
  shape.bezierCurveTo(-.236,-.292,-.261,-.28,-.257,-.221)
  shape.lineTo(-.237,.228)
  shape.bezierCurveTo(-.234,.278,-.209,.293,-.167,.293)
  shape.lineTo(.167,.293)
  shape.bezierCurveTo(.209,.293,.234,.278,.237,.228)
  shape.lineTo(.257,-.221)
  shape.bezierCurveTo(.261,-.28,.236,-.292,.212,-.292)
  shape.closePath()
  function shell(m,d,b,y,z){
    const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:4,curveSegments:7})
    const {position,uv}=geo.attributes
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),v=position.getY(i)
      position.setZ(i,position.getZ(i)-x*x*.59-.02*Math.cos(7.7*v))
      uv.setXY(i,x*1.73+.5,v*1.5+.5)
    }
    geo.computeVertexNormals()
    make(back,geo,m,0,y,z)
  }
  shell(walnut,.016,.005,.298,.023)
  shell(fabric,.034,.022,.297,-.036)
  box(back,fabric,0,.093,-.055,.478,.149,.067,.033)
  for(const x of [-.144,.144]){
    bar(g,black,[x,.438,.207],[x,.6,.265],.014)
    for(const y of [.046,.101])disk(back,brass,x,y,.033-.02*Math.cos(7.7*(y-.298)),.006,.002)
  }
}

export function workstation(parent,place){
  const p=group(parent)
  p.name='Walnut writing desk'
  box(p,topWood('desk'),0,.722,.43,3.1,.056,.78,.006)
  box(p,black,0,.684,.456,3.018,.024,.657,.003)
  for(const s of [-1,1]){
    const x=1.237*s
    box(p,black,x,.04,.418,.452,.08,.564,.006)
    box(p,walnut,x,.375,.415,.526,.594,.646,.005)
    box(p,coal,x,.375,.738,.498,.568,.006)
    for(const [y,h] of [[.214,.234],[.416,.16],[.578,.154]]){
      box(p,walnut,x,y,.749,.494,h,.022,.003)
      bar(p,brass,[x-.082,y+.017,.779],[x+.082,y+.017,.779],.005)
      for(const t of [-1,1])bar(p,brass,[x+t*.067,y+.017,.76],[x+t*.067,y+.017,.779],.005)
    }
  }
  box(p,walnut,0,.567,.139,1.97,.237,.031)
  const top=group(p,0,.75)
  screens(top);tower(top);electronics(top);taskLamp(top)
  place(top,'potted_plant_04',-1.38,0,.611,.24,1.04)
  chair(p)
  box(p,walnut,-.12,1.603,.135,2.779,.045,.27,.005)
  for(const x of [-1.188,-.091,.997]){
    box(p,brass,x,1.516,.012,.029,.198,.021,.002)
    bar(p,brass,[x,1.421,.019],[x,1.581,.219],.007)
  }
  photo(p,3,-.182,1.941,.026,.921,.63)
  photo(p,6,.594,1.873,.026,.514,.494)
  place(p,'book_encyclopedia_set_01',-.973,1.626,.139,-.033,1)
  place(p,'potted_plant_04',1.072,1.626,.139,-.887,1.09)
  return p
}
