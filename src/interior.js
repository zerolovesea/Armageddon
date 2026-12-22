import {curtain} from './drapes.js'
import * as T from 'three'
import {flooring} from './timber.js'
import {rng,pbr,tex,mat} from './utils.js'
import {group,box,make,bar,face,photo,led,light,material,drum,bookStack,walnut,topWood,oak,plaster,black,brass} from './homeKit.js'
import {workstation} from './workstation.js'

const pi=Math.PI,random=rng(452)
const lathe=(p,m,profile,x=0,y=0,z=0,steps=64)=>make(p,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),steps),m,x,y,z)
const teaClay=mat({color:0x66574a,roughness:.36,bumpMap:tex('rough_linen-rough'),bumpScale:.0016})
const glaze=mat({color:0xf4e8c8,roughness:.35,bumpMap:tex('rough_linen-rough'),bumpScale:.0008})

// Paper lanterns with a curved bamboo armature and individually embossed ribs.
function washi(p,x,y,z,r,h,pendant=false){
  const lamp=group(p,x,y,z),rows=pendant?33:23
  const paper=mat({color:0xb29b76,emissive:0xffb361,emissiveIntensity:6.85,emissiveMap:tex('rough_linen-albedo',true),vertexColors:true,
    roughness:.96,side:T.DoubleSide,bumpMap:tex('rough_linen-rough'),bumpScale:.00062})
  const path=[],tones=[]
  for(let i=0;i<=rows*5;i++){
    const t=i/(rows*5),v=t*2-1,ring=i%5
    const rad=r*Math.sqrt(1-v*v*.972)*(pendant?1+.09*v:1-.08*v)
    path.push([rad+(ring===0?-.0015:Math.sin(pi*ring/5)*.00165),v*h*.5])
    const s=(ring===0?.44:1)*(.94-.745*v*v)*random(.94,1.05)
    tones.push([s,s*(1-.22*v*v),s*(1-.37*v*v)])
  }
  const shade=lathe(lamp,paper,path)
  const colors=[]
  for(let i=0;i<shade.geometry.attributes.position.count;i++)colors.push(...tones[i%path.length])
  shade.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  // Vary transmission over the shade even at the center of a strong lamp.
  paper.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance *= vColor.rgb;
      diffuseColor.rgb *= .12;`)
  }
  shade.castShadow=false
  for(const s of [-1,1])drum(lamp,black,0,s*h/2,0,r*.176,.012)
  if(pendant){
    bar(lamp,black,[0,h/2,0],[0,2.78-y,0],.0036)
    drum(lamp,black,0,2.761-y,0,.049,.038)
  }else{
    for(let i=0;i<3;i++){
      const a=i*pi*2/3
      bar(lamp,black,[Math.cos(a)*r*.65,-.72*h,Math.sin(a)*r*.65],[Math.cos(a)*.027,-h*.49,Math.sin(a)*.027],.0034)
    }
  }
  const glow=light(lamp,0,0,0,pendant?5.8:1.09,pendant?5.8:2.45,0xffb76c)
  return glow
}

function rug(p){
  // Unbleached wool and linen with a narrow selvedge and hand-tied ends.
  const wool=pbr('wool_boucle',{color:0xf7e5c6,roughness:1,normalScale:new T.Vector2(.54,.54)})
  wool.userData.aoPlane='rug'
  wool.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 wool=texture2D(map,vMapUv*vec2(5.2,5.1)).rgb;
      float u=min(vMapUv.x,1.-vMapUv.x);
      float v=min(vMapUv.y,1.-vMapUv.y);
      float selvedge=min(u,v);
      float thread=1.-smoothstep(.002,.0035,abs(selvedge-.014));
      float band=1.-smoothstep(.008,.01,abs(v-.046));
      float line=1.-smoothstep(.001,.0023,abs(v-.064));
      float fleck=texture2D(map,vMapUv*vec2(.8,2.6)).g;
      vec3 cotton=vec3(.64,.61,.56)+wool*.69+fleck*.12;
      diffuseColor.rgb*=cotton*(1.-.49*thread-.32*band-.36*line);
    `)
  }
  const g=group(p,-1.023,0,-1.338)
  const plane=face(g,wool,0,.013,0,2.85,2.48)
  plane.rotation.x=-pi/2;plane.castShadow=false
  box(g,0xb8a580,0,.006,0,2.85,.012,2.48,.004)
  for(const s of [-1,1])for(let i=0;i<158;i++){
    const x=-1.41+i*.018
    bar(g,i%3?0xd7c4a6:0xc8b9a1,[x,.01,1.233*s],[x+random(-.012,.012),.004,s*random(1.263,1.294)],.0038)
  }
}

export function envelope(p,glass){
  const floor=flooring(p,5.96,6.20)
  floor.material.userData.aoPlane='floor'
  const surface=(tag,color)=>{
    const m=plaster.clone()
    m.color.set(color)
    m.roughnessMap=null;m.roughness=.97
    m.userData.aoPlane=tag
    return m
  }
  box(p,surface('ceiling',0xf2e8d7),0,2.865,0,6.24,.17,6.46)
  box(p,surface('left',0xeadfc8),-3.07,1.39,0,.18,2.78,6.24)
  box(p,surface('back',0xede6d7),0,1.39,3.19,6.25,2.78,.18)
  box(p,surface('right',0xeee2cf),3.07,1.39,.832,.18,2.78,4.536)
  const alu=material(0x392f25,.37,.52)
  function panes(parent,span,joins){
    face(parent,glass,0,1.389,-.009,span,2.78)
    for(const y of [.023,2.747]){
      box(parent,alu,0,y,0,span,.046,.09)
      box(parent,walnut,0,y,.053,span,.038,.022)
    }
    for(const x of joins){
      box(parent,alu,x,1.389,0,.038,2.773,.061,.002)
      box(parent,0x534941,x,1.389,.032,.018,2.735,.005)
    }
  }
  // Corner seam is structural silicone. The view has no horizontal crossbar.
  panes(group(p,0,0,-3.10),5.98,[-2.94,-.81,1.35])
  panes(group(p,2.98,0,-2.26,-pi/2),1.701,[.791])
  box(p,alu,2.972,1.391,-3.094,.027,2.78,.035)
  for(const [sx,x,z,w,a] of [[1,-2.98,0,6.2,pi/2],[-1,2.98,.832,4.54,-pi/2],[1,0,3.1,5.96,pi]]){
    const g=group(p,x,0,z,a)
    box(g,oak,0,.041,.011,w,.082,.022,.002)
    box(g,walnut,0,2.764,.011,w,.031,.025)
    box(g,oak,0,2.728,.024,w,.048,.049)
  }
  box(p,oak,0,2.687,-2.918,5.97,.18,.124)
  box(p,led(0xffbf78,1.9),0,2.638,-2.98,5.89,.013,.01)
  curtain(p,-2.774,-2.99,.31)
  curtain(p,2.86,-1.65,.392,-pi/2)
  for(const [x,z] of [[-1.81,1.04],[.29,1.04],[1.48,2.22],[2.11,-.94]]){
    drum(p,black,x,2.774,z,.048,.018)
    drum(p,led(0xffdb9a,2.1),x,2.763,z,.039,.006)
  }
  rug(p)
}

// An eggshell vase with sparse, tapered and individually bent olive sprigs.
function arrangement(p,x,y,z,scale=1){
  const g=group(p,x,y,z)
  g.scale.setScalar(scale)
  lathe(g,teaClay,[[0,0],[.068,0],[.074,.011],[.093,.091],[.089,.154],[.065,.211],[.03,.228],[.027,.29],[.021,.29],[.02,.20]])
  const leafGeo=new T.PlaneGeometry(.041,.109,6,8),v=leafGeo.attributes.position
  for(let i=0;i<v.count;i++){
    const t=v.getY(i)/.109+.5
    v.setXYZ(i,v.getX(i)*Math.sin(pi*t)**.68,.109*t,Math.abs(v.getX(i))*.26+.021*t*t)
  }
  leafGeo.computeVertexNormals()
  const leaves=[0x566238,0x797b4c,0x495833,0x9f985c].map(color=>mat({color,roughness:.57,side:T.DoubleSide}))
  for(let i=0;i<6;i++){
    const branch=group(g,0,.258,0,2.4*i)
    branch.rotation.z=-(.17+i*.126)
    const dy=random(.035,.061)
    let a=[0,0,0]
    for(let j=0;j<9;j++){
      const b=[random(-.014,.014)+.00086*j*j,dy*(j+1),random(-.022,.022)]
      bar(branch,0x574629,a,b,.0029-j*.00024)
      if(j>1)for(let side of [-1,1]){
        const q=make(branch,leafGeo,leaves[Math.floor(random(0,4))],...b)
        q.rotation.set(random(-.72,.72),random(-.72,.72),side*random(.54,1.59))
        q.scale.setScalar(random(.52,1.17))
      }
      a=b
    }
  }
}

function table(p,place,bounds){
  const g=group(p,-.965,.014,-1.395,-.054)
  bounds.box(-.965,-1.395,.746,1.426,-.054)
  // Two inset trestles in quarter-sawn oak supporting a softened rectangular top.
  box(g,topWood('coffee'),0,.313,0,.75,.053,1.434,.017)
  box(g,oak,0,.281,0,.663,.022,1.341,.008)
  box(g,oak,0,.099,0,.582,.022,1.16,.007)
  for(const s of [-1,1]){
    for(const a of [-1,1]){
      const foot=drum(g,walnut,s*.289,.137,a*.558,.022,.276,.033)
      foot.rotation.set(a*.095,0,-s*.09)
    }
    box(g,oak,0,.234,s*.534,.553,.067,.039)
  }
  bookStack(g,.045,.112,.284,3)
  place(g,'chess_set',.011,.3396,.355,-.08,.81)
  place(g,'tea_set_01',.045,.3396,-.28,.067,.87)
  bookStack(g,-.171,.34,-.522,2)
  lathe(g,glaze,[[0,0],[.063,0],[.073,.048],[.074,.112],[.062,.115],[.055,.104],[.058,.032],[0,.023]],.207,.34,-.539)
  drum(g,material(0x3d2513,.22,.08),.207,.421,-.539,.059,.002)
}

function shelving(p,place,bounds){
  const wall=group(p,-2.979,0,0,pi/2)
  const doors=group(wall,-1.902,0,0)
  // Recessed shoji storage and a back-lit display recess.
  box(doors,oak,0,1.381,.027,2.29,2.76,.073)
  const paper=mat({map:tex('rough_linen-albedo',true),emissiveMap:tex('rough_linen-albedo'),emissive:0xffc77b,emissiveIntensity:.41,color:0xfff8ed})
  for(let s of [-1,1]){
    const d=group(doors,s*.555,0,.092+s*.024)
    box(d,paper,0,1.34,0,1.089,2.6,.02)
    for(let j=-3;j<=3;j++)box(d,oak,j*.179,1.356,.015,Math.abs(j)===3?.038:.011,2.65,.029)
    for(let j=0;j<=11;j++)box(d,oak,0,.075+j*.233,.015,1.09,j%11?.013:.05,.03)
    box(d,black,-s*.526,1.08,.03,.016,.139,.005,.002)
  }
  const b=group(wall,-.212,0,0)
  box(b,walnut,0,1.369,.021,1.11,2.74,.057)
  for(const s of [-1,1])box(b,oak,s*.534,1.369,.182,.039,2.736,.36)
  for(let i=0;i<6;i++){
    const y=.583+i*.423
    box(b,oak,0,y,.185,1.082,.034,.356)
    box(b,led(0xffb762,1.26),0,y-.018,.289,1.042,.006,.019)
    if(i===1)place(b,'book_encyclopedia_set_01',-.16,y+.018,.2,0,1.18)
    if(i===0||i===3){
      bookStack(b,i?.203:-.23,y+.018,.2,i?4:3)
      place(b,i?'carved_wooden_elephant':'ceramic_vase_04',i?-.204:.209,y+.018,.203,.35,i?1.74:1.01)
    }
    if(i===4)place(b,'wicker_basket_01',.08,y+.018,.173,.16,1.07)
    if(i===2){
      place(b,'potted_plant_04',-.3,y+.018,.186,0,1.22)
      for(let j=0;j<13;j++){
        const m=[0xb0967f,0x968866,0xd6cbb6,0x616749,0x584630][j%5]
        const h=random(.2,.315),q=.045*j-.12
        box(b,m,q,y+.019+h*.5,.224,.042,h,.205)
        for(const t of [.055,.161,.198])box(b,0xdec393,q,y+t,.327,.038,.004,.001)
      }
    }
  }
  for(let j=0;j<2;j++){
    box(b,oak,0,.147+.277*j,.17,1.042,.272,.332,.003)
    box(b,walnut,0,.241+.277*j,.339,.294,.012,.026,.003)
  }
  bounds.box(-2.89,1.902,.186,2.31).box(-2.783,.212,.389,1.11)
  // Slim picture light with a rolled brass hood and adjustable pivots.
  photo(wall,3,1.54,1.66,.031,1.62,.91)
  const task=group(wall,1.54,2.246,.005)
  const brushed=material(0xb79a62,.34,.81)
  box(task,brushed,0,0,.009,.216,.052,.023,.005)
  for(const s of [-1,1]){
    bar(task,brushed,[s*.067,0,.016],[s*.067,.048,.169],.006)
    bar(task,brushed,[s*.067,.048,.169],[s*.067,.024,.253],.006)
    drum(task,brass,s*.067,.048,.169,.009,.018).rotation.z=pi/2
    drum(task,brass,s*.463,.021,.26,.023,.008).rotation.z=pi/2
  }
  drum(task,brushed,0,.021,.26,.022,.922,.022,false,32).rotation.z=pi/2
  const diffuser=box(task,led(0xffd595,3.7),0,.002,.248,.903,.005,.023)
  diffuser.rotation.x=.48
  const wash=new T.RectAreaLight(0xffd69e,11.45,.895,.034)
  wash.position.set(0,-.004,.245)
  wash.rotation.x=-1.04
  task.add(wash)
  const entry=group(p,-2.11,0,3.097,pi)
  box(entry,walnut,0,1.15,.017,1.09,2.3,.033)
  box(entry,oak,0,1.118,.049,.999,2.237,.042)
  box(entry,brass,.408,.976,.079,.044,.185,.024)
  bar(entry,brass,[.408,1.017,.075],[.408,1.017,.137],.012)
  bar(entry,brass,[.408,1.017,.137],[.29,1.017,.137],.011)
}

export function furnish(p,place,bounds){
  table(p,place,bounds)
  shelving(p,place,bounds)
  const stand=group(p,-2.161,0,-2.878)
  box(stand,oak,0,.396,0,.722,.033,.343,.008)
  for(const s of [-1,1])box(stand,walnut,s*.315,.19,0,.029,.38,.3,.003)
  box(stand,oak,0,.122,0,.644,.022,.30)
  bookStack(stand,.032,.133,.006,2)
  washi(stand,-.152,.6,0,.118,.26)
  place(stand,'potted_plant_04',.165,.413,0,.27,.91)
  bounds.box(-2.161,-2.878,.724,.346)
  const pendant=washi(p,-.965,2.086,-1.48,.368,.501,true)
  place(p,'mid_century_lounge_chair',1.043,0,-2.187,-1.12,.864)
  bounds.circle(1.043,-2.187,.445)
  place(p,'potted_plant_01',2.476,0,-2.568,.07,1.5)
  bounds.circle(2.476,-2.568,.335)
  const side=group(p,2.527,0,2.427)
  box(side,walnut,0,.369,0,.747,.738,.811,.008)
  box(side,oak,0,.763,0,.782,.05,.838,.011)
  for(let i=0;i<3;i++){
    box(side,oak,-.379,.161+i*.22,0,.024,.209,.746,.004)
    bar(side,brass,[-.397,.161+i*.22,-.082],[-.397,.161+i*.22,.082],.008)
  }
  washi(side,.054,1.06,.103,.169,.377)
  arrangement(side,-.134,.79,-.178,.7)
  bounds.box(2.527,2.427,.79,.84)
  const desk=group(p,.361,0,3.069,pi)
  workstation(desk,place)
  bounds.box(.361,2.639,3.1,.797).circle(.383,2.087,.369)
  place(p,'potted_plant_02',-1.666,0,2.715,.25,.94)
  bounds.circle(-1.666,2.715,.238)
  place(p,'wicker_basket_01',-2.258,0,.158,.19,1.18)
  bounds.circle(-2.258,.158,.229)
  return pendant
}
