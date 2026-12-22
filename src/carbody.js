// Stamped passenger bodies measured in metres. The wheel opening, wheel lip,
// shut lines and rocker all follow the same section as the sheet metal.
const black=0x141618, rubber=0x272828, silver=0xc8cac8, ivory=0xeee8d7, red=0x9e110c
const mix=(a,b,t)=>a+(b-a)*t
const interp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
const clip=x=>Math.min(1,Math.max(0,x))
const pi=Math.PI

export function saloon({box,q,grid,wheels,line,label,lamp,regions,side:S,half:L,paint,detailed,hero,lit,damage,type,i}){
  const suv=type==='suv',cab=type==='taxi'
  const r=suv?.385:.34, rise=suv?.113:0
  const rear=-L+(cab?1.16:.94),front=L-(cab?1.08:.948)
  const lower=.21+rise, waist=.954+rise
  const roof=suv?1.774:cab?1.505:1.443
  const glassZ=[suv?-L+.103:cab?-1.718:-1.633,suv?.999:cab?.982:1.01]
  const browZ=[suv?-L+.317:cab?-1.11:-1.04,suv?.382:cab?.166:.162]
  const baseWidth=S-(suv?.072:.09), browWidth=S-(suv?.18:.256)
  const colorGlass=0x343532
  const N=hero?16:detailed?9:4
  const arch=r+.049
  const fraction=z=>clip((z-glassZ[1])/(L-glassZ[1]))
  const width=z=>S-.023*(z/L)**2-.159*(z/L)**12
  const belt=z=>waist-.132*fraction(z)**1.52+.02*clip((glassZ[0]-z)/.51)-.014*(z/L)**10
  const under=(z,edge)=>{
    const d=Math.min(Math.abs(z-front),Math.abs(z-rear))
    return d<=arch ? r+Math.sqrt(Math.max(0,arch*arch-d*d)) : edge
  }
  const belly=z=>lower+.045*Math.pow(z/L,8)
  function flank(z,y){
    const a=clip((belt(z)-y)/(belt(z)-lower))
    return width(z)-.062*(1-clip(a*7.4))**2-.083*a**5-.012*clip((a-.32)*5)
  }
  const cowl=(z,t)=>[width(z)*t-.062*t,belt(z)+.034*(1-t*t)+.012*Math.exp(-(((Math.abs(t)-.755)*14)**2)),z]
  const cutZ=(z,t)=>Math.abs(z)===L?z-Math.sign(z)*.033*t*t:z
  const carriage=[-L,-L+.053,-L+.182]
  const edges=[]
  let last=-L+.182
  for(const z of [rear,front]){
    const m=hero?14:detailed?9:6
    const k=z===front&&detailed?8:2
    for(let j=1;j<k;j++)carriage.push(mix(last,z-arch-.006,j/k))
    carriage.push(z-arch-.006)
    const idx=carriage.length
    for(let j=0;j<=m;j++)carriage.push(z-arch*Math.cos(pi*j/m))
    edges.push([idx,m])
    last=z+arch+.006
    carriage.push(last)
    wheels(z,r)
  }
  for(const z of [L-.444,L-.36,L-.198,L-.071,L])if(z>last)carriage.push(z)
  carriage.sort((a,b)=>a-b)
  const sections=hero?[0,.024,.064,.116,.159,.27,.5,.69,.84,.938,1]:[0,.047,.15,.55,.87,1]
  function flankUV(s,z,y){return [s*flank(z,y),y,cutZ(z,1)]}
  for(const s of [-1,1]){
    grid('paint',paint,carriage.length-1,sections.length-1,(u,v,i,j)=>{
      const z=carriage[i], lo=under(z,belly(z))
      const y=Math.max(lo,mix(belt(z),belly(z),sections[j]))
      return flankUV(s,z,y)
    })
    grid('trim',black,carriage.length-1,1,(u,v,i)=>{
      const z=carriage[i],y=under(z,belly(z))
      return [s*(flank(z,y)-.27*v),y,z]
    })
    for(const [start,n] of edges){
      const center=carriage[start]+arch
      const lip=(t,off,x)=>{
        const a=pi*t,z=center-(arch+off)*Math.cos(a),y=r+(arch+off)*Math.sin(a)
        return [s*(flank(z,y)+x),y,z]
      }
      grid(suv?'trim':'paint',suv?rubber:paint,n,3,(u,v,i,j)=>{
        const h=suv?.049:.026
        return lip(u,[0,.002,h-.005,h][j],[0,.016,.013,.001][j])
      })
      if(hero)grid('trim',black,n,1,(u,v)=>lip(u,-.002,-.012-v*.24))
    }
    const z0=rear+arch,z1=front-arch
    // The impact strip and bumper covers return around both quarter panels.
    for(const f of [-1,1]){
      const stop=f>0?front+arch:rear-arch
      const strip=(u,v,k,j)=>{
        const z=mix(f*L,stop,u)
        const offset=[.011,.026,.034,.038,.041,.045,.044,.036,.016,.003]
        const yy=[.063,.085,.115,.141,.164,.177,.204,.221,.253,.272]
        const y=lower+yy[j]
        const a=flankUV(s,z,y)
        a[0]+=s*offset[j]*(1-u**5)
        a[2]+=f*.045*(1-u)**3
        return a
      }
      grid('paint',paint,hero?8:3,9,strip)
      if(detailed)for(let j=0;j<6;j++)line('trim',0x37312b,strip(j/6,0,0,9),strip((j+1)/6,0,0,9),.006)
    }
    for(const [y,h,d,col] of [[lower+.033,.072,.032,suv?black:paint],[lower+.255,.053,.016,paint]]){
      grid('paint',col,5,4,(u,v,i,j)=>{
        const z=mix(z0,z1,u), yy=y+(v-.5)*h
        return [s*(flank(z,yy)+[.002,d,d,d,.002][j]),yy,z]
      })
    }
    const seam=(a,b,n=5)=>{
      for(let j=0;j<n;j++){
        const pt=t=>{
          const [z,y]=interp(a,b,t)
          return flankUV(s,z,y)
        }
        line('trim',black,pt(j/n),pt((j+1)/n),.009)
      }
    }
    if(detailed){
      for(let z of [glassZ[1]-.096,-.161]){
        seam([z,belt(z)],[z+.009,lower+.11],10)
        seam([z+.009,lower+.11],[z-.006,lower+.028],2)
      }
      const end=rear+(suv?.29:.217)
      seam([end,belt(end)],[end+.071,waist-.209],6)
      seam([end+.071,waist-.209],[rear+arch+.041,r+.167])
      seam([rear+arch+.041,r+.167],[rear+arch+.057,lower+.031])
      for(const z of [-.991,-.044]){
        const x=s*(flank(z,waist-.109)+.01)
        box('trim',0x282523,x,waist-.109,z,.026,.06,.186)
        box(cab?'trim':'chrome',cab?black:silver,x+s*.023,waist-.098,z,.032,.033,.171)
        box('chrome',0xbebfb6,x+s*.041,waist-.104,z-.048,.006,.019,.016)
      }
      if(cab){
        // Labels follow the curvature of the door rather than hovering in space.
        for(const [id,z,y,w,h] of [['door',.37,waist-.284,.721,.254],['fare',-.602,waist-.303,.496,.203]]){
          grid('decal',0xffffff,5,4,(u,v)=>{
            const zz=z+s*w*(.5-u), yy=y+h*(v-.5)
            return [s*(flank(zz,yy)+.003),yy,zz]
          },regions[id])
        }
      }
    }
  }
  // Hood, windshield tray and trunk. The raised crease runs along the bonnet.
  for(const f of [-1,1]){
    const z0=glassZ[(f+1)/2],z1=f*L
    const crown=(u,v)=>{
      const z=mix(z0,z1,v),t=(u-.5)*2
      const [x,y]=cowl(z,t)
      return [x,y,z-f*.033*t*t*v**11]
    }
    grid('paint',paint,N*2,N,crown)
    if(detailed){
      for(const s of [-1,1]){
        for(let j=0;j<N;j++){
          const seam=t=>crown(.5+s*(.396-.014*t),t)
          line('trim',black,seam(j/N),seam((j+1)/N),.011)
        }
      }
    }
  }
  box('trim',black,0,lower+.105,0,S*1.37,.217,L*1.9)
  box('trim',0x242527,0,waist-.263,-.264,S*1.69,.36,2*L-1.753)
  if(damage===2){
    for(const z of [rear,front])box('trim',0x343635,0,r*.75,z,1.72,.157,.185)
    box('chrome',0x838584,.28,lower,0,.089,.095,L*1.95)
    box('trim',0x494946,.28,lower,-1.06,.328,.143,.727)
    box('trim',0x313435,0,lower,1.43,.852,.281,.711)
  }

  // Sculpted roof and glass openings. A double-curved windshield keeps city
  // reflections bending continuously over the entire front and rear panes.
  const roofPoint=(x,t)=>{
    const crown=(suv?.046:.068)*x*x+.024*x**8
    return [x*browWidth,roof-crown-.04*(t*2-1)**2,mix(browZ[0],browZ[1],t)]
  }
  grid('paint',paint,N,hero?10:4,(u,v)=>roofPoint(2*u-1,v))
  const skin=(s,t,v)=>{
    const x=mix(baseWidth,browWidth,v)+Math.sin(pi*v)*.026
    const y=mix(waist,roofPoint(s,t)[1],v)
    return [s*x,y,mix(mix(glassZ[0],glassZ[1],t),mix(browZ[0],browZ[1],t),v)]
  }
  function glazing(f,x,v){
    const top=roofPoint(x,(f+1)/2)
    const z=glassZ[(f+1)/2]
    const bottom=[x*baseWidth,waist+.034*(1-x*x),z+f*.124*(1-x*x)]
    const out=interp(bottom,top,v)
    out[0]+=x*.026*Math.sin(pi*v)
    out[1]+=.022*Math.sin(pi*v)*(1-x*x)
    out[2]+=f*.043*Math.sin(pi*v)*(1-x*x)
    return out
  }
  for(const s of [-1,1]){
    // Seal the top of each quarter panel up to the window base.
    grid('paint',paint,N,1,(u,v)=>{
      const y=skin(s,u,0)
      return interp(y,cowl(y[2],s),v)
    })
    const P=(lo,hi,t0,t1,kind,tint)=>{
      grid(kind,tint,detailed?6:2,hero?7:3,(u,v)=>{
        const t=mix(t0,t1,v)
        const a=mix(lo[0],lo[1],t),b=mix(hi[0],hi[1],t)
        return skin(s,mix(a,b,u),t)
      })
    }
    const pillar=suv?.045:.101
    const cuts=suv?[[0,0],[.069,.064],[.281,.289],[.306,.318],[.568,.662],[.605,.699],[.963,.942],[1,1]] :
      [[0,0],[pillar,.112],[.246,.218],[.258,.235],[.55,.568],[.573,.614],[.961,.927],[1,1]]
    const edging=(lo,hi,w,col)=>{
      const n=hero?10:5
      for(let j=0;j<n;j++){
        const p=u=>{
          const v=mix(lo[1],hi[1],u)
          const a=skin(s,mix(lo[0],hi[0],u),v)
          a[0]+=s*.003
          return a
        }
        line(col===silver?'chrome':'trim',col,p(j/n),p((j+1)/n),w)
      }
    }
    for(let j=1;j<cuts.length;j++){
      const a=cuts[j-1],b=cuts[j]
      if(j%2){
        P(a,b,0,1,(j===3||j===5)?'trim':'paint',(j===3||j===5)?black:paint)
        if(detailed&&j===5){
          grid('paint',paint,2,6,(u,v)=>{
            const l=mix(a[0],a[1],v)+.013, h=mix(b[0],b[1],v)-.003
            const p=skin(s,mix(l,h,u),v)
            p[0]+=s*.004
            return p
          })
        }
      }else{
        const broken=damage===1&&j===4&&s<0&&i%3===0
        P(a,b,0,.046,'trim',rubber)
        if(!broken)P(a,b,.046,.912,'screen',j===2?0x252826:colorGlass)
        P(a,b,.912,.954,'trim',black)
        P(a,b,.954,1,'paint',paint)
        if(hero){
          for(const edge of [a,b])edging([edge[0],.021],[edge[1],.942],.018,black)
          // Window run channels with moulded corners, wider toward the rake.
          for(const end of [0,1])for(const high of [0,1]){
            const profile=(u,v)=>{
              const radius=high?.053:.026
              const t=(high?.912:.046)+(high?-1:1)*radius*v
              const edge=end?b:a
              const z=mix(edge[0],edge[1],t)+(end?-1:1)*u*radius*.4*(1-v)**2
              const point=skin(s,z,t)
              point[0]+=s*.006
              return point
            }
            grid('trim',black,1,4,profile)
          }
        }
      }
    }
    edging([0,.014],[1,.014],.029,silver)
    edging([0,.937],[1,.937],.021,suv?black:silver)
    if(detailed){
      const x=S+.047
      box('trim',black,s*(baseWidth+.04),waist+.076,.746,.205,.053,.104)
      const profile=[[0,.68],[.012,.92],[.037,1],[.104,.97],[.128,.83],[.139,.59]]
      grid('trim',rubber,10,5,(u,v,j,k)=>{
        const a=2*pi*u
        return [s*(x+.109*Math.cos(a)*profile[k][1]),waist+.122+.068*Math.sin(a)*profile[k][1],.671+profile[k][0]]
      })
      grid('glass',0x99a9b0,12,1,(u,v)=>[s*(x+.094*v*Math.cos(u*2*pi)),waist+.122+.055*v*Math.sin(u*2*pi),.666])
      grid('trim',black,12,1,(u,v)=>[s*(x+(.094+.012*v)*Math.cos(u*2*pi)),waist+.122+(.055+.009*v)*Math.sin(u*2*pi),.665+v*.017])
      grid('trim',black,12,1,(u,v)=>[s*(x+.067*v*Math.cos(u*2*pi)),waist+.122+.042*v*Math.sin(u*2*pi),.813])
      if(!cab)grid('paint',paint,6,1,(u,v)=>[s*(x+.103*Math.cos(u*pi)),waist+.122+.070*Math.sin(u*pi),.741+v*.03])
    }
    if(suv){
      const xx=s*(browWidth-.057)
      box('trim',black,xx,roof+.023,-.855,.055,.047,2.307)
      for(const z of [-1.83,-.81,.13])box('trim',black,xx,roof-.017,z,.074,.104,.145)
      box('trim',black,s*(S-.018),lower+.008,-.09,.092,.109,2.046)
    }
  }
  for(const f of [-1,1]){
    const Z=f>0?1:0
    const glass=(u,v)=>glazing(f,u*2-1,v)
    const cracked=damage===1&&f>0&&detailed
    grid(cracked?'crack':'screen',cracked?0xeceae4:colorGlass,N,hero?9:4,glass,cracked?regions.crack:null)
    grid('trim',black,N,1,(u,v)=>{
      const p=glass(u,0)
      return interp(p,[p[0],waist-.025,glassZ[Z]],v)
    })
    for(let j=0;j<N;j++){
      for(const [v,r] of [[0,.041],[1,.023]]){
        line('trim',black,glass(j/N,v),glass((j+1)/N,v),r)
      }
    }
    if(cab&&hero&&f===1){
      const permit=(x0,y0,w,h,d)=>{
        const p=(x,y)=>{
          const a=glazing(1,x0+w*x,y0+h*y)
          a[2]-=.011
          return a
        }
        q('decal',d,p(0,0),p(1,0),p(1,1),p(0,1),regions['plate'+i])
      }
      permit(.708,.142,.181,.118,0x73baba)
      permit(.537,.143,.149,.118,0xe1a488)
    }
    if(detailed&&f===1){
      for(const x of [-.44,.41]){
        const blade=t=>{
          const a=glazing(f,x-.348+.731*t,.092+t*.061)
          a[2]+=.014
          return a
        }
        for(let j=0;j<5;j++)line('trim',black,blade(j/5),blade((j+1)/5),.019)
        line('trim',black,glazing(f,x+.162,.023),blade(.54),.026)
        line('trim',0x444745,blade(.19),blade(.82),.023)
      }
    }
    if(hero&&f===-1)for(let j=1;j<=8;j++){
      const t=j/10
      for(let k=0;k<6;k++)line('trim',0x593f31,glazing(f,k*.31-.93,t),glazing(f,(k+1)*.31-.93,t),.0022)
    }
  }
  // Cockpit visible under the tinted glass.
  const seatColor=cab?0x3e3830:suv?0x4b4134:0x3e4145
  box('cabin',0x18191b,0,waist-.041,.692,1.579,.14,.442)
  box('cabin',0x222327,0,waist-.026,-1.422,1.405,.069,.612)
  for(const side of [-1,1]){
    for(const z of [-.155,-1.052]){
      const x=.404*side
      if(!hero){
        box('cabin',seatColor,x,waist-.022,z,.506,.482,.142)
        box('cabin',seatColor,x,waist+.26,z-.026,.273,.148,.142)
      }else{
        // Stitched fabric follows a receding seat back, with a separate
        // adjustable headrest and a firmer roll on either side of the cushion.
        const pad=(y,w,h,d,tilt,soft)=>{
          const shape=a=>Math.sign(a)*Math.abs(a)**.56
          grid('cabin',seatColor,12,7,(u,v,j,k)=>{
            const r=[.12,.85,1,1,.982,.943,.768,.06][k]
            const f=[0,.025,.135,.51,.816,.937,.981,1][k]
            const dx=shape(Math.cos(u*2*pi))
            const dz=shape(Math.sin(u*2*pi))
            return [x+w*dx*r*(soft?1:1-.172*f),waist+y+f*h,z-tilt*f+r*(d*dz+(soft?-.033:.027*dx*dx))]
          })
        }
        pad(-.272,.254,.444,.077,.058,false)
        pad(.212,.137,.168,.072,.012,true)

        for(const s of [-1,1]){
          box('chrome',0x6e7170,x+.076*s,waist+.195,z-.049,.015,.109,.015)
          box('cabin',0x343438,x+s*.199,waist-.003,z+.051,.062,.241,.051)
        }
        box('cabin',0x181818,x,waist+.029,z+.044,.323,.008,.011)
      }
    }
  }
  if(detailed){
    box('cabin',black,0,roof-.145,.326,.239,.071,.061)
    box('cabin',black,0,roof-.095,.347,.023,.086,.029)
    const wheel=t=>[.423+.18*Math.cos(t),waist+.051+.153*Math.sin(t),.437+.063*Math.sin(t)]
    for(let j=0;j<15;j++)line('cabin',black,wheel(2*pi*j/15),wheel(2*pi*(j+1)/15),.031)
    box('cabin',black,.423,waist+.038,.426,.189,.112,.138)
  }
  // Nose and bumper planes share the lateral corners of the hood.
  for(const f of [-1,1]){
    const h=belt(f*L), end=f*L
    const front=f>0, chrome=front?silver:paint
    const surface=(t,y,d=0)=>[t*flank(end,y),y,end+f*(d-.033*t*t)]
    grid('paint',paint,N,5,(u,v)=>{
      const t=u*2-1
      const y=mix(belly(end),h,v)
      const p=surface(t,y)
      p[1]+=v**6*(cowl(end,t)[1]-h)
      return p
    })
    const fascia=(u,v,j,k)=>{
      const offsets=[[-.061,.008],[-.024,.049],[-.008,.063],[.041,.07],[.048,.061],[.057,.069],[.165,.075],[.181,.058],[.184,.009]]
      const [dy,d]=offsets[k],t=2*u-1
      return surface(t,lower+.101+dy,d*(1-.52*Math.abs(t)**6))
    }
    grid('paint',paint,N,8,fascia)
    if(front){
      box('trim',black,0,h-.097,end+.013,.785,.198,.069)
      label('grille',0,h-.096,end+.052,.739,.158)
      box('chrome',chrome,0,h-.002,end+.047,.77,.013,.013)
      box('chrome',chrome,0,h-.187,end+.047,.77,.012,.015)
      box('trim',black,0,lower+.105,end+.079,.849,.058,.01)
      for(let j=-4;j<=4;j++)box('trim',rubber,j*.091,lower+.105,end+.092,.018,.055,.017)
      if(suv){
        for(let k=-6;k<=6;k++){
          box('chrome',silver,k*.055,h-.093,end+.064,.014,.164,.019)
        }
        line('chrome',silver,[-.365,h-.173,end+.079],[.365,h-.018,end+.079],.026)
        box('chrome',0xa7a9a7,0,h-.188,end+.045,.77,.029,.016)
        for(const x of [-.379,.379])box('chrome',silver,x,h-.094,end+.059,.019,.179,.018)
        box('chrome',0x979a98,0,h-.094,end+.089,.126,.099,.01)
        box('glass',0x1b2534,0,h-.094,end+.101,.094,.042,.011)
        for(const s of [-1,1]){
          box('trim',rubber,s*.583,lower+.221,end+.077,.191,.075,.032)
          box('glass',0xe1d8cb,s*.583,lower+.221,end+.095,.146,.052,.011)
        }
        box('trim',black,0,lower+.083,end+.075,1.272,.084,.041)
        box('chrome',0x8c8983,0,lower+.047,end+.079,.875,.055,.053)
      }else if(hero){
        for(let k=-15;k<=15;k++){
          box('trim',0x44484b,k*.023,h-.093,end+.059,.004,.151,.009)
        }
        for(let k=0;k<6;k++){
          box('chrome',0x666963,0,h-.160+k*.024,end+.065,.73,.005,.005)
        }
        for(const x of [-.379,.379])box('chrome',silver,x,h-.094,end+.059,.013,.177,.018)
        grid('chrome',silver,16,1,(u,v)=>[.071*v*Math.cos(2*pi*u),h-.09+.032*v*Math.sin(2*pi*u),end+.076])
        grid('glass',0x1e3853,16,1,(u,v)=>[.059*v*Math.cos(2*pi*u),h-.09+.022*v*Math.sin(2*pi*u),end+.081])
        box('chrome',0x8f9493,0,h-.093,end+.084,.058,.007,.008)
      }
    }else{
      box('chrome',silver,0,h-.194,end-.019,1.112,.024,.035)
      box('trim',rubber,0,h-.102,end-.043,.426,.164,.084)
      if(hero){
        for(const s of [-1,1]){
          for(const z of [.265,.278,.291,.304]){
            box('chrome',0x979892,z*s,h-.062,end-.006,.009,.014,.014)
          }
          for(let k=0;k<8;k++){
            const a=.398+k*.044
            line('trim',black,[s*a,h-.179,end-.029],[s*(a+.044),h-.179,end-.03],.007)
          }
        }
      }
      if(suv){
        box('paint',paint,0,roof-.053,browZ[0]-.036,1.494,.069,.135)
        box('glass',red,0,roof-.061,browZ[0]-.106,.563,.023,.021)
      }
    }
    if(!front&&hero){
      const tailpipe=(u,d,r)=>[.548+.043*r*Math.cos(u*2*pi),lower+.024+.038*r*Math.sin(u*2*pi),end-d]
      grid('chrome',0x999690,16,1,(u,v)=>tailpipe(u,.055*v,1))
      grid('chrome',silver,16,1,(u,v)=>tailpipe(u,.055,.88+.12*v))
      grid('trim',black,16,1,(u,v)=>tailpipe(u,.054,.88*v))
      box('chrome',silver,0,h-.018,end-.081,.404,.026,.023)
    }
    const plateY=front?lower+.257:h-.106
    box('trim',black,0,plateY,end+f*.091,.347,.169,.031)
    label('plate',0,plateY,end+f*.109,f*.327,.153)
    if(hero)for(const x of [-.116,.116]){
      for(const t of [-1,1])box('chrome',silver,x,plateY+t*.063,end+f*.111,.009,.009,.007)
    }
    for(const s of [-1,1]){
      const lensY=h-.091
      const lensX=s*.583
      box('trim',black,lensX,lensY,end+f*.006,.373,.162,.043)
      box('glass',front?0x959ea1:red,lensX,lensY,end+f*.027,.347,.139,.016)
      if(detailed){
        for(const dx of [-.079,.026]){
          const cx=lensX+s*dx
          const R=front?.057:.04
          grid('chrome',front?0xe1e4da:0xb81209,12,2,(u,v)=>[cx+R*v*Math.cos(2*pi*u),lensY+R*v*Math.sin(2*pi*u),end+f*(.036+.01*v)])
          box('glass',front?0xdce7e3:0xce2613,cx,lensY,end+f*.04,.057,.028,.021)
        }
        box('glass',front?0xcc6417:0xd73913,lensX+s*.132,lensY,end+f*.041,.074,.127,.013)
        for(let k=0;k<4;k++)box('chrome',front?0x919187:0x982920,lensX,lensY-.056+k*.038,end+f*.051,.324,.003,.002)
      }
      if(lit){
        if(hero&&front){
          for(const dx of [-.079,.026])lamp(0xffd28e,lensX+s*dx,lensY,end+f*.054,.083,.074,f,true)
        }else lamp(front?0xffd28e:0xeb180a,lensX,lensY,end+f*.054,.213,.087,f)
      }
      const band=(u,v,offset=0)=>{
        const z=end-f*.352*u
        const y=belt(z)-.169+(.145-.047*u**5)*v
        const d=clip(u*7)
        return [s*(mix(.769,flank(z,y)+.018,d)+.012+offset),y,z+f*(.029*(1-u)**4)]
      }
      grid('glass',front?0xc4bcab:red,10,3,(u,v)=>band(u,v))
      if(hero){
        for(const t of [0,1]){
          for(let k=0;k<10;k++)line('trim',rubber,band(k/10,t),band((k+1)/10,t),.011)
        }
        if(front)grid('glass',0xe87916,5,2,(u,v)=>band(.45+.53*u,.12+.73*v,.005))
      }
      if(suv&&!front){
        // The rear combination lamp curves around the hatch corner. Wrap it
        // onto the D-pillar so that the lens closes flush against the window.
        const lampHull=(u,v,bias)=>{
          const p=glazing(-1,s*(1-.089*(1-u)),v)
          const q=skin(s,u*(.032+.024*v),v)
          p[2]-=.017+bias
          q[0]+=s*(.009+bias)
          const m=interp(p,q,u)
          m[0]+=s*.026*Math.sin(pi*u)
          m[2]-=.042*Math.sin(pi*u)
          return m
        }
        grid('trim',black,6,7,(u,v)=>lampHull(u,v*.944,0))
        for(const [y0,y1,col] of [[.007,.231,red],[.236,.338,0xb4afac],[.342,.68,0xb71c13],[.687,.921,0x86150e]]){
          grid('glass',col,6,4,(u,v)=>lampHull(.037+.907*u,mix(y0,y1,v),.005))
        }
        if(hero)for(let k=0;k<9;k++)line('trim',0x650e06,lampHull(.06,.376+k*.031,.011),lampHull(.93,.376+k*.031,.011),.003)

      }
    }
  }
  if(suv){
    for(const z of [-1.784,.133])box('trim',black,0,roof+.069,z,browWidth*2,.048,.068)
    if(detailed){
      for(let k=-2;k<=2;k++){
        grid('paint',paint,4,10,(u,v,j)=>{
          const p=roofPoint(k*.243+.068*(u-.5),.078+.566*v)
          p[1]+=[0,.009,.011,.009,0][j]*Math.min(1,8*v,8*(1-v))
          return p
        })
      }
      grid('glass',0x272d33,10,6,(u,v)=>{
        const p=roofPoint((u-.5)*1.286,.672+.209*v)
        p[1]+=.004
        return p
      })
      const post=roofPoint(0,.109)
      box('trim',black,0,post[1]+.011,post[2],.064,.028,.112)
      line('trim',black,post,[0,roof+.164,post[2]-.253],.009)
    }
  }else if(cab){
    const mid=-.296
    box('trim',black,0,roof+.008,mid,.357,.032,.581)
    box('paint',ivory,0,roof+.158,mid,.239,.025,.511)
    for(const s of [-1,1]){
      const a=[s*.17,roof+.015,mid+s*.277],b=[s*.17,roof+.015,mid-s*.277]
      const c=[s*.112,roof+.158,mid-s*.25],d=[s*.112,roof+.158,mid+s*.25]
      q('decal',0xffffff,a,b,c,d,regions.cab)
      q('decal',0xffffff,[-a[0],a[1],a[2]],a,d,[-d[0],d[1],d[2]],regions.cabEnd)
      line('trim',black,a,d,.013)
      line('trim',black,b,c,.013)
      line('chrome',silver,c,d,.012)
    }
  }else if(hero){
    grid('glass',0x222d39,6,6,(u,v)=>{
      const p=roofPoint((u-.5)*1.21,.336+v*.52)
      p[1]+=.005
      return p
    })
  }
}
