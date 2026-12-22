import * as T from 'three'
import {mat,pbr,tex,rng} from './utils.js'

// Rectified atlas cuts. Rectangles are measured in each source's own aspect,
// so the patterned wall outside a window never doubles as the window opening.
const rowPixels=[
  [[30,163],[218,354],[407,527],[570,676],[715,791]],
  [[39,152],[213,316],[378,484],[545,646],[706,790]]
]
const colPixels=[
  [[45,116],[183,249],[316,379],[445,509],[576,642],[705,773]],
  [[44,130],[209,295],[366,451],[517,607],[664,754]]
]
const unit=[0,0,1,1]
const iron=0x393b38
const lightIcon=0xf1dbc5
const cartouche=new T.LatheGeometry([[.5,0],[.418,.68],[.333,.36],[.303,.63],[0,1]]
  .map(([r,h])=>new T.Vector2(r,h)),16)

// At a few metres from the camera the glass needs detail beyond the reflected
// skyline. R, G and B store specks, fractured glass, and dried run-off. Each
// opening samples at a different scale and orientation.
function glazingWear(){
  const c=document.createElement('canvas'),g=c.getContext('2d'),r=rng(971)
  c.width=768;c.height=1024
  g.fillStyle='#000';g.fillRect(0,0,768,1024)
  g.globalCompositeOperation='lighter'
  for(let i=0;i<9800;i++){
    g.fillStyle=i%17?'#f0000033':'#f30000ac'
    g.fillRect(r(0,768),r(0,1024),r(.2,1.4),r(.7,3))
  }
  for(let i=0;i<430;i++){
    const x=r(0,768),y=r(-72,883),w=r(.3,2.7)
    g.fillStyle='#0000ed34'
    g.fillRect(x,y,w,r(18,313))
    g.fillRect(x-w*.7,y,w*2.5,r(2,29))
  }
  const trace=(a,b,k)=>{
    g.lineWidth=k;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()
  }
  g.strokeStyle='#00fa00'
  const base=[353,478],count=17,rays=[]
  for(let i=0;i<count;i++){
    const points=[base],dir=(i+r(-.28,.28))*2*Math.PI/count
    let angle=dir
    for(let d=5;d<800;d*=1.34){
      const turn=angle+r(-.24,.24),step=d*r(.22,.54)
      const p=points.at(-1),next=[p[0]+Math.cos(turn)*step,p[1]+Math.sin(turn)*step]
      trace(p,next,r(.63,2.05)*Math.min(1,167/d))
      points.push(next)
      angle+=(dir-angle)*.33+r(-.17,.17)
      if(d>100&&r()<.21)break
    }
    rays.push(points)
  }
  for(let i=0;i<count;i++){
    const a=rays[i],b=rays[(i+1)%count]
    for(let k=1;k<Math.min(a.length,b.length,14);k++){
      if(r()<.79-k*.047)trace(a[k],b[k],r(.51,1.85))
    }
  }
  const t=new T.CanvasTexture(c)
  t.anisotropy=4
  return t
}

// Keep light inside the actual non-uniform window rectangles of the distant
// facades. Quads on these blocks span many repeats of a single photograph.
function openings(tower){
  const type=tower===5?1:0
  const inside=(ranges,axis)=>ranges.map(([a,b],i)=>
    `${i+1}.*(step(${a}.,px.${axis})-step(${b}.,px.${axis}))`).join('+')
  return `
    vec2 tile=vMapUv*vec2(1.,-1.);
    vec2 px=fract(tile)*800.;
    vec2 bay=vec2(${inside(colPixels[type],'x')},${inside(rowPixels[type],'y')});
    float silhouette=step(.5,bay.x*bay.y);
    vec2 id=floor(tile)*vec2(${tower}.,5.)+bay+floor(vColor.rb*vec2(92.,134.));
    float lit=step(.92,fract(52.982*fract(dot(id,vec2(.06711056,.00583715)))))*silhouette;
  `
}

// Map beams and trim in world metres. Every face of a sill gets a continuous
// portion of a tile rather than a stretched copy of the entire square scan.
function finish(m,level,{pitch=1,atlas=false,glass=false,tower=0,castIron=false,sign=false,wear}={}){
  const weather=tex('concrete-albedo',true)
  m.userData.cityGlass=glass
  m.customProgramCacheKey=()=>['district',pitch,atlas,glass,tower,castIron,sign].join('-')
  const v='varying vec2 wallUV;\n'+(glass?'varying vec2 paneUV;\n':'')
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{surfaceDirt:{value:weather},windowLevel:level})
    if(glass)shader.uniforms.glazingWear={value:wear}
    shader.vertexShader=v+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 facadePoint=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;
      vec3 N=abs(inverseTransformDirection(transformedNormal,viewMatrix));
      wallUV=N.y>max(N.x,N.z)?facadePoint.xz:(N.x>N.z?facadePoint.zy:facadePoint.xy);
      ${glass?`
        // Each quad in Sheets is indexed bottom-left to top-left.
        int corner=gl_VertexID%4;
        paneUV=vec2(float(corner==1||corner==2),float(corner>1));
      `:''}
      ${atlas?'':`
        vMapUv=wallUV / ${pitch.toFixed(3)};
        vNormalMapUv=vMapUv;
        vRoughnessMapUv=vMapUv;
      `}
    `)
    shader.fragmentShader=v+`
      uniform sampler2D surfaceDirt;
      uniform vec4 windowLevel;
      ${glass?'uniform sampler2D glazingWear;':''}
    `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec3 stain=texture2D(surfaceDirt,wallUV*vec2(.267,.106)).rgb;
      float soil=smoothstep(.025,.453,stain.g);
      float mineral=texture2D(surfaceDirt,wallUV*.87).r;
      ${castIron?`
        float oxide=smoothstep(.012,.144,diffuseColor.r-diffuseColor.b);
        diffuseColor.rgb*=mix(4.4,5.8,oxide);
      `:''}
      ${glass?`
        vec2 id=floor(vec2(vColor.r*194.,vColor.b*271.));
        vec2 shift=fract(id.yx*vec2(.31459,.57997));
        vec2 wearUV=mix(paneUV,1.-paneUV,step(.5,fract(id*.39)));
        vec3 wear=texture2D(glazingWear,wearUV*.74+shift*.26).rgb;
        float edge=1.-smoothstep(.035,.17,min(min(paneUV.x,1.-paneUV.x),min(paneUV.y,1.-paneUV.y)));
        float deposits=.43*wear.r+wear.b*(.48+edge)+edge*(1.-soil)*.32;
        float fractured=.57*wear.g*step(.862,shift.x);
        float exposure=mix(.98,2.36,shift.y);
        roughnessFactor=clamp(.071+.072*(1.-soil)+.23*deposits+.26*fractured,.081,.57);
        diffuseColor.rgb*=exposure*(.85+mineral*.58);
        diffuseColor.rgb+=vec3(.171,.153,.139)*deposits+vec3(.72,.82,.85)*fractured;
      `:`
        diffuseColor.rgb*=(.61+soil*.44)*(.84+.47*mineral);
        roughnessFactor=clamp(roughnessFactor+.14*(1.-mineral),.23,.99);
      `}
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      ${glass||tower||sign?`
        vec2 cityXZ=cameraPosition.xz-(vec4(vViewPosition,0.)*viewMatrix).xz;
        float district=cityXZ.x>0.?(cityXZ.y>0.?windowLevel.x:windowLevel.y)
                                  :(cityXZ.y>0.?windowLevel.w:windowLevel.z);
        float supply=mix(district,max(max(windowLevel.x,windowLevel.y),max(windowLevel.z,windowLevel.w)),
                         step(52.,max(abs(cityXZ.x),abs(cityXZ.y))));
      `:''}
      ${glass||tower?`
        // Window identifiers derive from the geometry's UVs; moving the
        // camera, rotating around an elevation, or switching hazards keeps
        // the same occupants. Nearby bays encode a flat pair of identifiers.
        ${tower?openings(tower):'float lit=mod(floor(vColor.g*128.+.5),2.);'}
        vec3 bulb=mix(vec3(1.,.375,.108),vec3(1.,.81,.49),fract(id.y*.2349+id.x*.882));
        float shade=clamp(dot(diffuseColor.rgb,vec3(2.25,3.,.67)),.047,.97);
        float power=.54+fract(id.x*.17+id.y*.68)*1.31;
        totalEmissiveRadiance+=supply*bulb*shade*lit*power;
      `:''}
      ${sign?'totalEmissiveRadiance+=supply*diffuseColor.rgb*vec3(1.65,.87,.39);':''}
    `)
  }
  return m
}

export function cladding(level){
  const build=(name,scale,options={})=>pbr(name,{normalScale:new T.Vector2(scale,scale),...options})
  const brick=finish(build('brick_wall_006',.91),level,{pitch:2.91})
  const stone=finish(build('large_sandstone_blocks',.56),level,{pitch:3.15})
  const steel=finish(build('rusty_metal_04',.56,{metalness:.42,roughness:.9}),level,{pitch:1.5,castIron:true})
  const trim=finish(pbr('concrete',{color:new T.Color(1.72,1.61,1.48),normalScale:new T.Vector2(.49,.49)}),level,{pitch:1.48})
  const old=finish(pbr('concrete',{normalScale:new T.Vector2(.31,.31),roughness:.58,metalness:.22}),level,{pitch:1.1})
  const printed=(name,features)=>finish(mat({map:tex(name,true),bumpMap:tex(name),bumpScale:.037}),level,{atlas:true,...features})
  const wear=glazingWear()
  const pane=name=>finish(mat({map:tex(name,true),roughness:.143,metalness:.17,envMapIntensity:2.17}),level,{glass:true,atlas:true,wear})
  const canvas=finish(pbr('concrete',{normalScale:new T.Vector2(.24,.24)}),level,{pitch:.83})
  return {brick,stone,steel,trim,old,canvas,
    plaster:printed('stone'),shop:printed('shops'),shingle:printed('shops',{sign:true}),
    tower:[printed('brick',{tower:6}),printed('stone',{tower:5})],
    pane:[pane('brick'),pane('stone'),pane('shops')]
  }
}

// Atlas coordinates are normalized from the top left.
function rect(x,y,w,h,width=800,height=800){
  return [x/width,1-(y+h)/height,(x+w)/width,1-y/height]
}
function tint(c,a,b){
  return new T.Color(c).multiplyScalar(a).lerp(new T.Color(0x544636),b)
}

export function populateFront({b,sheets,at,face,A,len,type,n,fh,ground,shopIndex,seed,near}){
  const random=rng(seed)
  const night=rng(seed+2793)
  const bays=Math.round(len/(type?3.53:2.65)), pitch=len/bays
  const wall=type?A.stone:A.brick
  const wallTone=type?new T.Color(0xfff4db).multiplyScalar(random(1.4,2.08)):new T.Color(0xe5cbc1).multiplyScalar(random(.64,1.07))
  const casing=type?0x786453:0x654231
  const cutStone=type?0xf2dfc8:0xceb8a3
  const raised=(u,y,d,w,h,z,c,m=A.trim)=>b.box(u,y,d,w,h,z,c,0,0,0,m)
  const cross=(u,y,v,w,h,material,color)=>{
    sheets.face(material,at(u,y,v),atVector(w,0,0),atVector(0,h,0),unit,color)
  }
  const origin=new T.Vector3(...at(0,0,0))
  const atVector=(u,y,v)=>new T.Vector3(...at(u,y,v)).sub(origin).toArray()

  // Jambs and returns are opaque faces all the way down to the inset finish.
  function returns(x,y,w,h,depth,material,color,base=0){
    const edge=atVector(0,0,depth), e=atVector(w,0,0),up=[0,h,0]
    const neg=edge.map(v=>-v)
    sheets.face(material,at(x,y,base),neg,up,unit,color)
    sheets.face(material,at(x+w,y,base-depth),edge,up,unit,color)
    sheets.face(material,at(x,y,base),e,neg,unit,color)
    sheets.face(material,at(x,y+h,base-depth),e,edge,unit,color)
  }

  function glass(material,x,y,z,w,h,uv,strength=1,occupied=night()<.19){
    // Independent glazing, a little warm or blue depending on the room behind it.
    // Quantizing the green channel to seven bits leaves a stable light switch
    // per quad without a second batch or another geometry attribute.
    const intensity=random(.51,.96)*strength
    const green=(Math.round(intensity*64)*2+Number(occupied))/128
    const color=new T.Color().setRGB(intensity*random(.85,1.12),green,intensity*random(.93,1.2))
    face(material,x,y,z,w,h,uv,color)
  }
  for(let i=0;i<n;i++){
    const y=ground+i*fh
    const w=pitch*(type?.591:.554)
    const h=fh*(type?.676:.724)
    const y0=y+(type?.19:.43)
    const y1=y0+h
    const depth=type?.314:.244
    const full=near&&i<8
    const skirt=(pitch-w)*.5
    cross(-len/2,y,0,len,y0-y,wall,wallTone)
    cross(-len/2,y1,0,len,y+fh-y1,wall,wallTone)
    const col=type?5:6
    const firstLight=Math.floor(night(0,bays))
    const extraLight=night()<.39?(firstLight+Math.floor(night(2,bays-1)))%bays:-1
    let last=-1
    for(let k=0;k<bays;k++){
      const mid=(k+.5)*pitch-len/2
      const left=mid-w*.5,right=left+w
      cross(left-skirt,y0,0,skirt,h,wall,wallTone)
      cross(right,y0,0,skirt,h,wall,wallTone)
      returns(left,y0,w,h,depth,wall,tint(wallTone,.69,.04))
      // There are 25/30 different panes with blinds, curtains or broken glass.
      const row=Math.floor(random(0,5))
      let bay=Math.floor(random(0,col))
      if(bay===last)bay=(bay+1)%col
      last=bay
      const [lx,rx]=colPixels[type][bay], [ty,by]=rowPixels[type][row]
      const uv=rect(lx,ty,rx-lx,by-ty)
      glass(A.pane[type],left,y0,-depth,w,h,uv,1,k===firstLight||k===extraLight)
      const frame=-depth+.039
      for(const x of [left+.032,right-.032])raised(x,y0+h*.5,frame,.069,h,.091,casing,A.steel)
      for(const yy of [y0+.04,y1-.04])raised(mid,yy,frame,w-.064,.078,.087,casing,A.steel)
      const first=y0+h*(type?.754:.497)
      raised(mid,first,frame+.009,w,.053,.091,casing,A.steel)
      if(type)raised(mid,y0+h*.5,frame+.011,.068,h,.092,casing,A.steel)
      if(full){
        // Thin glazing bars, offset upper sash and weep ledge.
        if(type)raised(mid,y0+h*.38,frame+.016,w,.036,.04,casing,A.steel)
        else{
          for(const a of [-1,1])raised(mid+w*a/6,y0+h*.5,frame+.008,.016,h,.033,iron,A.steel)
          for(const t of [.252,.749])raised(mid,y0+t*h,frame,w,.018,.038,iron,A.steel)
        }
        raised(mid,first-.042,frame+.011,w-.014,.032,.15,casing,A.steel)
      }
      raised(mid,y0-.078,.013,w+.26,.155,.396,cutStone)
      if(full)raised(mid,y0-.171,.017,w+.18,.039,.346,cutStone)
      if(type){
        // Ornamental cast stone panels and fascia sit proud of their backing
        // and retain the original relief imagery in between the mouldings.
        const pw=pitch*.745
        raised(mid,y1+(fh-h)*.43,.069,pw,fh-h-.195,.16,cutStone)
        face(A.plaster,mid-pw/2,y1,.152,pw,fh-h-.19,rect(193,320,119,51),0xffeed9)
        if(full&&i<5)b.box(mid,y1+.642,.151,pw*.128,.107,.483,cutStone,Math.PI/2,0,0,A.trim,cartouche)
        for(const [dy,z,height] of full?[[.02,.145,.08],[.292,.157,.047],[.333,.152,.035]]:[[.02,.145,.08]]){
          raised(mid,y1+dy,z,pw+.03,height,.151,cutStone)
        }
        for(const a of [-1,1]){
          const u=mid+a*(w*.5+.085)
          raised(u,y0+h*.5,.042,.15,h,.19,cutStone)
          if(full){
            raised(u,y1-.166,.108,.194,.318,.246,cutStone)
            face(A.plaster,u-.097,y1-.336,.233,.194,.32,rect(195,371,15,33),0xf6ecdc)
          }
        }
      }else{
        raised(mid,y1+.121,.036,w+.381,.242,.29,cutStone)
        raised(mid,y1+.022,.069,w+.28,.066,.32,0xa99580)
        if(full){
          raised(mid,y1+.137,.093,.21,.303,.247,cutStone)
          if(random()<.26){
            for(const side of [-1,1])raised(mid+side*(w*.5+.097),y1+.069,.187,.058,.063,.024,0x474237,A.steel)
          }
        }
      }
      if(random()<.094){
        const u=mid+random(-.15,.15)
        const aged=random()<.7?0xe4dbc6:0xbcb7a0
        raised(u,y0+.252,.185,.83,.505,.577,aged,A.old)
        raised(u,y0+.25,.477,.718,.39,.026,0x252321,A.steel)
        for(let j=0;j<9;j++)raised(u,y0+.093+j*.037,.508,.703,.013,.042,aged,A.old)
        for(const a of [-1,1]){
          raised(u+a*.352,y0+.25,.502,.021,.41,.042,aged,A.old)
          b.beam(u+a*.308,y0-.44,.075,u+a*.308,y0,.45,.041,iron)
        }
        raised(u,y0+.518,.18,.873,.032,.673,aged,A.old)
      }
    }
    for(let k=type?0:1;k<=(type?bays:bays-1);k+=type?1:3){
      const u=k*pitch-len*.5
      if(type){
        const w=pitch*.211
        const x=Math.max(-len/2+w*.5,Math.min(len/2-w*.5,u))
        const width=k===0||k===bays?w*.62:w
        const mid=(k===0||k===bays)?u*.974:x
        const count=full?5:1,hh=fh/count
        for(let j=0;j<count;j++)raised(mid,y+hh*(j+.5),.041,width,hh-.015,.227,cutStone)
        raised(mid,y+fh-.207,.092,width+.085,.133,.36,cutStone)
        raised(mid,y+fh-.329,.115,width+.052,.082,.271,cutStone)
        raised(mid,y+fh-.59,.17,width*.73,.436,.081,cutStone)
        face(A.plaster,mid-width*.365,y+fh-.808,.214,width*.73,.436,rect(151,333,36,38),0xe7dccb)
      }else{
        b.beam(u,y,.127,u,y+fh,.127,.109,0x575047)
        b.beam(u,y+.72,.127,u,y+.813,.127,.155,0x775645)
        raised(u,y+.773,.073,.196,.047,.171,0x80624c,A.steel)
      }
    }
  }
  storefront({b,face,A,returns,raised,glass,len,shopIndex,ground,near})
}

// Pixel-aligned masks pick out the signboard, glass, and entry of each shop.
// Different depth per opening gives a real return even at pavement height.
const stores=[
  {y:0,end:278,split:688,head:87,
    bays:[[1,314,221],[314,398,278,1],[398,688,221],[688,901,242],[901,985,278,1],[985,1199,242,2]]},
  {y:279,end:546,split:628,head:354,
    bays:[[1,95,546,3],[95,195,504],[195,221,546,3],[221,407,546,1],[407,438,546,3],[438,534,504],[534,628,546,3],[628,836,512],[836,948,546,1],[948,1199,512]]},
  {y:547,end:799,split:642,head:567,
    bays:[[1,371,799,2],[371,415,799,3],[415,492,799,1],[492,620,757],[620,670,799,3],[670,930,799,4],[930,980,799,3],[980,1199,799,4]]}
]
function storefront({b,face,A,returns,raised,glass,len,shopIndex,ground,near}){
  const spec=stores[shopIndex], {y:top,end,head,bays,split}=spec
  const x=k=>len*(k/1200-.5)
  const y=k=>.158+(ground-.158)*(end-k)/(end-top)
  const cut=(l,t,r,bt)=>rect(l,t,r-l,bt-t,1200,800)
  const rail=shopIndex===1?0xb49469:0x8c7b66
  for(const [l,r] of [[1,split],[split,1199]]){
    const h=ground-y(head),w=x(r)-x(l),center=(x(l)+x(r))*.5
    const enamel=(shopIndex===1&&l===1)||shopIndex===2?A.shop:A.shingle
    raised(center,ground-h/2,.072,w,h,.265,0x614e3c,A.steel)
    face(enamel,x(l),y(head),.207,w,h,cut(l,top+1,r,head))
    for(const yy of [y(head),ground-.03])raised(center,yy,.191,w,.063,.148,0xad926e,A.steel)
    if(near&&enamel===A.shingle){
      for(let i=0;i<Math.floor(w/3);i++){
        const u=x(l)+(i+.5)*w/Math.floor(w/3)
        b.beam(u,ground-.094,.208,u,ground+.077,.613,.033,iron)
        b.beam(u,ground+.077,.613,u,ground-.082,.724,.034,iron)
        raised(u,ground-.119,.731,.253,.079,.256,0x574a3b,A.steel)
        raised(u,ground-.171,.731,.175,.045,.188,lightIcon,A.old)
      }
    }
  }
  for(const [l,r,sill,kind=0] of bays){
    const w=x(r)-x(l),h=y(head)-y(sill),center=(x(l)+x(r))*.5
    const depth=[.163,.452,.138,-.112,.174][kind]
    const y0=y(sill),uv=cut(l,head,r,sill)
    if(kind===3){
      raised(center,y0+h/2,.012,w,h,.24,rail)
      face(A.shop,x(l),y0,.135,w,h,uv)
      if(shopIndex===1){
        // Built up plinth and capital for the bank pilasters.
        for(const [dy,k] of [[.19,1.15],[.49,1.12],[h-.33,1.15],[h-.12,1.28]]){
          raised(center,y0+dy,.036,w*k,.111,.49,0xe7d2b1)
        }
      }
      continue
    }
    returns(x(l),y0,w,h,depth,A.old,rail)
    if(kind===1||kind===0)glass(A.pane[2],x(l),y0,-depth,w,h,uv,1.11)
    else face(A.shop,x(l),y0,-depth,w,h,uv)
    for(const side of [-1,1]){
      const u=center+side*(w/2-.054)
      raised(u,y0+h/2,-.01,.101,h,.244,rail,A.steel)
      raised(u,y0+h/2,.109,.07,h,.069,0xbda57d,A.old)
    }
    if(sill<end){
      raised(center,(y0+.158)/2,-.069,w,y0-.158,.136,rail,A.steel)
      face(A.shop,x(l),.158,.018,w,y0-.158,cut(l,sill,r,end))
      raised(center,y0,.024,w,.087,.34,rail,A.old)
    }
    raised(center,.171,.028,w,.111,.55,rail,A.trim)
    if(kind===1){
      const d=-depth+.07,brass=0xc6a96f
      raised(center,.24,-.188,w,.148,.638,0xbfb19b)
      for(const side of [-1,1])raised(center+(w/2-.08)*side,y0+h*.5,d,.133,h,.12,rail,A.old)
      const paired=shopIndex===1&&l<split
      if(paired)raised(center,y0+h*.5,d,.085,h,.101,brass,A.old)
      for(const xx of paired?[center-.151,center+.151]:[center-w*.38]){
        b.beam(xx,1.04,d+.119,xx,1.58,d+.119,.043,brass)
        for(const yy of [1.04,1.58])b.beam(xx,yy,d,xx,yy,d+.126,.034,brass)
      }
      raised(center,y0+1.23,d,w,.046,.089,brass,A.old)
      raised(center,y0+h*.8,d,w,.102,.19,rail,A.old)
    }
    if(kind===0){
      if(w>2.6)raised(center,y0+h*.5,-depth+.02,.044,h,.061,rail,A.old)
      raised(center,y0+h*.708,-depth+.033,w,.039,.065,rail,A.old)
    }
    if(kind===2){
      const count=Math.ceil(w/.2)
      for(let i=0;i<count;i++)raised(x(l)+(i+.5)*w/count,y0+h*.5,-.069,.022,h,.024,rail,A.steel)
      for(const yy of [.37,.98,y0+h-.68])raised(center,yy,-.045,w,.04,.035,rail,A.steel)
    }
    if(kind===4){
      const count=Math.floor(h/.181)
      for(let i=0;i<count;i++)raised(center,y0+h/count*(i+.5),-depth+.019,w,.014,.036,0x4c4741,A.steel)
    }
  }
  for(const u of [-1,1])raised((len-.196)*u/2,2.39,.02,.211,4.52,.29,0xb8a791)
  for(const [yy,depth,h,c] of [[4.57,.32,.13,0xb19d89],[4.77,.41,.144,0xd3c2ab],[4.864,.318,.057,0x57483f],[4.94,.459,.078,0xd8c4b2]]){
    raised(0,yy,0,len+depth,h,depth*2,c)
  }
  if(shopIndex===1)return
  const left=shopIndex===0?x(split)+.13:x(12)
  const width=shopIndex===0?x(1199)-left-.119:x(370)-left
  const n=Math.ceil(width/.76)
  const palette=shopIndex===0?[0x3c665a,0x426d62,0xd5c1a7]:[0x8b3d2e,0x9b4436,0xdbc49f]
  const bottom=shopIndex===0?2.69:2.58
  // Sewn canvas seams over a steel frame; slotted front and two piping seams.
  for(let i=0;i<n;i++){
    const w=width/n,u=left+(i+.5)*w,shade=palette[i%2]
    b.box(u,bottom+.346,.878,w,.038,1.649,shade,.422,0,0,A.canvas)
    raised(u,bottom-.106,1.622,w,.233,.042,shade,A.canvas)
    raised(u-w/2,bottom-.106,1.651,.011,.224,.012,palette[2],A.canvas)
    b.box(u-w/2,bottom+.361,.882,.017,.026,1.649,palette[2],.422,0,0,A.canvas)
    if(i%2===0){
      b.beam(u-w/2,bottom-.317,.051,u-w/2,bottom,1.6,.043,iron)
      b.beam(u-w/2,bottom+.63,.023,u-w/2,bottom,1.6,.04,iron)
    }
  }
  raised(left+width/2,bottom-.181,1.649,width,.031,.016,palette[2],A.canvas)
  b.beam(left,bottom-.056,1.574,left+width,bottom-.056,1.574,.061,iron)
}
