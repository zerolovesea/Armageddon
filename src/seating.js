import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tex,rng} from './utils.js'
import {make,group,box,drum,oak,walnut} from './homeKit.js'

const {abs,sin,cos,PI,exp,max,sign}=Math
const bell=x=>exp(-x*x),v=(...p)=>new T.Vector3(...p)

// The loops in the wool pile and the weave in the undercloth are in metres,
// so close-up stitching retains its scale on both big panels and small pillows.
function upholstery(wool){
  const mat=new T.MeshPhysicalMaterial({
    map:tex('rough_linen-albedo',true),
    normalMap:tex(wool?'wool_boucle-normal':'rough_linen-normal'),
    roughnessMap:tex(wool?'wool_boucle-rough':'rough_linen-rough'),
    normalScale:new T.Vector2(1,1).multiplyScalar(wool ? .52 : 1.28),
    roughness:1,metalness:0,vertexColors:true,sheen:.37,sheenColor:0xd3c4af,sheenRoughness:.85,
    side:T.DoubleSide
  })
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      float thread = texture2D(map,vMapUv).g;
      float pile = texture2D(roughnessMap,vRoughnessMapUv).r;
      diffuseColor.rgb *= clamp(1.+(thread-.48)*1.95+(pile-.69)*1.41,.52,1.38);`)
      .replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=clamp(.57+pile*.41,.64,.98);`)
  }
  mat.customProgramCacheKey=()=>'woven-sofa'
  return mat
}

export function sofa(parent){
  const root=group(parent),rand=rng(7242)
  const wool=upholstery(true),linen=upholstery(false)
  const pieces=new Map([[wool,[]],[linen,[]]])
  // Collect upholstery in two draws without losing the baked seam occlusion.
  function panel(g,m,tint,x=0,y=0,z=0,rot=new T.Euler()){
    if(!g.attributes.color){
      const a=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
      const c=new T.Color(tint)
      for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b)
      g.setAttribute('color',a)
    }
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(rot).setPosition(x,y,z))
    pieces.get(m).push(g)
  }

  const oatmeal=0xd8c8af,cord=0xb9a588
  // A fabric box cushion is cut from two crowned faces and a side band.
  // Pinching the band near the seam leaves a shallow valley below the cord.
  function cushion(kind,x,y,z,w,h,d,rot,tint=oatmeal){
    const pillow=kind==='pillow',seat=kind==='seat',back=kind==='back',arm=kind==='arm'
    const cloth=pillow?linen:wool
    const seed=rand(0,40),a=w*.5,b=h*.5,c=d*.5
    const rail=kind==='rail'
    const r=pillow ? .019 : back ? .048 : seat ? .032 : rail ? .014 : .024
    const puff=pillow ? .087 : back ? .024 : seat ? .017 : arm ? .006 : .004
    function point(u,vv,s){
      const U=abs(u),V=abs(vv)
      const ex=a*(1-U),ey=b*(1-V),ez=c*(1-abs(s))
      const dx=max(0,r-ex),dy=max(0,r-ey),dz=max(0,r-ez)
      const edge=r/max(r,Math.hypot(dx,dy,dz))-1
      let X=u*a+sign(u)*dx*edge
      let Y=vv*b+sign(vv)*dy*edge
      let Z=s*c+sign(s)*dz*edge
      const shape=(1-u*u)*(1-vv*vv)
      const fullness=Math.pow(max(shape,0),pillow ? .5 : .76)
      const t=seed+1.7*u-.6*vv
      const left=sin(91*Y+t+sin(t*4)+24*ex)*.4+sin(177*Y-t-33*ex)*.26+cos(55*Y+27*ex+seed)*.55
      const top=sin(91*X+t+sin(t)+32*ey)*.48+cos(194*X-t-48*ey)*.24+sin(55*X-16*ey-seed)*.48
      const folds=left*bell((ex-.028)/.049)*(.45+.55*sin(Y*18+t))+
        top*bell((ey-.031)/.059)*(.56+.44*sin(X*22+seed))
      const crease=(pillow ? .0125 : back ? .006 : seat ? .0041 : .0017)*folds
      Z+=s*(fullness*puff+crease)
      const pinch=(1-s*s)*.003-.0017*bell((ez-.018)/.006)
      X+=u*pinch*(1-vv*vv)
      Y+=vv*pinch*(1-u*u)
      if(pillow){
        // Dog ears, a compressed bottom seam and a creased center.
        X-=.019*u*(1-vv*vv)+.007*vv
        Y-=.017*vv*(1-u*u)+.023*bell((u+.23)/.22)*max(0,vv)
        Z+=.026*vv*vv-.019*s*bell((u+.115+.17*vv)/.097)*bell((vv-.6)/.47)
        Z+=.0066*sin(X*29+24*Y+seed)
        Z+=.0046*s*sin(Y*95+X*34+seed+sin(X*17+Y*8))*bell((U-.8)/.235)*(.53+.47*cos(Y*16+X*13+seed))
        Z+=.009*s*(sin(Y*13-X*20+seed)+sin(X*24+seed))*fullness
      }else if(back){
        Z+=.015*s*bell((vv+.46)/.4)*(1-u*u)
        Y-=.008*bell((u-.18)/.58)*max(0,vv)
        X+=.004*sin(t*3+vv)
        Y+=.002*sin(19*X+seed)
      }else if(seat){
        Z-=.012*bell(u*1.8)*bell((vv-.23)*1.9)*max(0,s)
      }
      return [X,Y,Z]
    }
    const col=new T.Color(tint)
    const g=new T.BoxGeometry(w,h,d,
      pillow?38:arm?8:rail?24:47,
      pillow?34:seat?33:back?27:rail?6:11,
      arm?27:8)
    const {position:pos,normal:n,uv}=g.attributes
    const color=new T.BufferAttribute(new Float32Array(pos.count*3),3)
    const fit=x=>sin(1.37*T.MathUtils.clamp(x,-1,1))/sin(1.37)
    for(let i=0;i<pos.count;i++){
      const u=fit(pos.getX(i)/a),vv=fit(pos.getY(i)/b),s=fit(pos.getZ(i)/c)
      const [X,Y,Z]=point(u,vv,s)
      pos.setXYZ(i,X,Y,Z)
      const side=abs(n.getX(i)),end=abs(n.getY(i))
      uv.setXY(i,(side?Z:X)*2.72+seed,(end?Z:Y)*2.72)
      const edgeX=bell((1-abs(u))*a/.045)
      let shade=1-.24*edgeX*(seat||back ? .85 : .22)-.08*end
      if(back||pillow||arm)shade*=1-.43*bell((vv+1)*3.77)
      if(seat){
        shade*=1-.5*bell((Y-.24)/.105)
        shade*=1-.51*bell((s+1)*4.6)
        if(x>0)shade*=1-.57*bell((X-.133)/.26)*bell((Y+.29)/.221)
        shade*=1-.6*bell((X*sign(x)-.26)/.18)*bell((Y-.05)/.15)
      }
      if(back)shade*=1-.58*bell((X*sign(x)-.289)/.181)*bell((Y+.038)/.183)
      if(arm)shade*=1-.5*bell((Y+.063)/.094)*max(0,-u*sign(x))
      color.setXYZ(i,col.r*shade,col.g*shade,col.b*shade)
    }
    g.setAttribute('color',color)
    g.computeVertexNormals()
    panel(g,cloth,tint,x,y,z,rot)
    if(rail)return
    for(const depth of pillow?[0]:seat?[.73,-.73]:arm?[.81,-.81]:[.77]){
      const ring=[]
      for(let k=0;k<4;k++)for(let j=0;j<40;j++){
        const t=fit(j/20-1)
        const u=[t,1,-t,-1][k],vv=[-1,t,1,-t][k]
        const [xx,yy,zz]=arm?point(depth,vv,u):point(u,vv,depth)
        ring.push(v(xx+.0006*u,yy+.0006*vv,zz))
      }
      const curve=new T.CatmullRomCurve3(ring,true)
      panel(new T.TubeGeometry(curve,pillow?118:142,pillow ? .00195 : .00265,6,true),
        cloth,pillow?col.clone().multiplyScalar(.65):cord,x,y,z,rot)
    }
  }

  // Oak sill, visible tapered legs and small inset feet.
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const joint=group(root,sx*1.077,.0724,sz*.364)
    joint.rotation.z=sx*.087
    joint.rotation.x=-sz*.077
    drum(joint,oak,0,0,0,.028,.133,.043,false,24)
    drum(joint,walnut,0,-.066,0,.025,.008,.025,false,24)
  }
  for(const s of [-1,1]){
    box(root,oak,0,.155,.434*s,2.347,.061,.065,.004)
    box(root,oak,1.141*s,.155,0,.065,.061,.807,.004)
  }
  box(root,walnut,0,.164,0,2.28,.044,.823,.005)
  const e=(x=0,y=0,z=0)=>new T.Euler(x,y,z,'YXZ')
  cushion('rail',0,.214,-.002,2.355,.067,.918,e(),0xb7a48a)
  cushion('rail',0,.438,-.428,2.09,.435,.122,e())
  for(const s of [-1,1]){
    cushion('arm',s*1.121,.396,-.004,.152,.423,.94,e())
    cushion('seat',s*.525,.318,.058,1.041,.852,.151,e(-PI/2))
    cushion('back',s*.522,.578,-.249,1.03,.462,.199,e(-.195,.008*s,.009*s))
  }
  cushion('pillow',-.78,.577,-.022,.431,.443,.046,e(-.29,.32,.088),0x74724f)
  cushion('pillow',.81,.554,-.043,.42,.368,.047,e(-.336,-.39,-.104),0xb88150)

  // Draped woven throw. The warp follows the seat and turns over its front
  // lip. The flutes deepen as the yarn loses the support of the foam.
  const path=new T.CatmullRomCurve3([
    v(0,.405,.09),v(0,.412,.21),v(0,.413,.317),v(0,.405,.424),
    v(0,.388,.476),v(0,.355,.494),v(0,.266,.499),v(0,.188,.509),v(0,.121,.507)
  ])
  function fabric(u,t){
    const p=path.getPoint(t),hanging=T.MathUtils.smoothstep(t,.34,.73)
    const phase=26*u+2.1*sin(7*u+t)+2*t
    const wrinkle=.021*sin(phase)+.012*sin(47*u-4*t)+.007*cos(72*u+5*t)
    const bulge=.029*bell((u-.63)/.32)*sin(8*t+5*u)
    const wave=wrinkle+bulge+.017
    const slack=(.5*(wave+Math.hypot(wave,.013)))*(.48+.93*hanging)
    const weight=T.MathUtils.smoothstep(t,0,.22)*T.MathUtils.smoothstep(u,0,.14)*T.MathUtils.smoothstep(1-u,0,.09)
    p.x=.349+.562*u+.085*sin(t*3.15-1.73)+.016*cos(12*u+t*3)
    p.y+=(1-hanging)*(.005+slack*weight)+.033*sin(9*u+1.6)*t**4
    p.z+=hanging*(slack+.004)+.067*cos(8*u)*((1-t)**4)
    return p
  }
  const throwMesh=new T.PlaneGeometry(1,1,96,50)
  const {position:pos,uv}=throwMesh.attributes
  const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const cream=new T.Color(0xceb58e),brown=new T.Color(0x896948)
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),t=1-uv.getY(i)
    const p=fabric(u,t)
    pos.setXYZ(i,p.x,p.y,p.z)
    uv.setXY(i,1.7*u,2.45*t)
    const c=abs(t-.89)<.02||abs(t-.81)<.013||abs(t-.75)<.011?brown:cream
    const shade=t<.55?1-.16*bell((p.y-.404)/.017):1-.24*bell((p.z-.508)/.028)
    colors.setXYZ(i,c.r*shade,c.g*shade,c.b*shade)
  }
  throwMesh.setAttribute('color',colors)
  throwMesh.computeVertexNormals()
  panel(throwMesh,wool)
  for(const side of [0,1]){
    for(const across of [false,true]){
      const trace=Array.from({length:81},(_,i)=>across?fabric(i/80,side):fabric(side,i/80))
      panel(new T.TubeGeometry(new T.CatmullRomCurve3(trace),100,.0028,5),wool,cream)
    }
  }
  for(let i=0;i<65;i++){
    const p=fabric(i/64,1)
    const q=p.clone().add(v(rand(-.011,.011),rand(-.068,-.049),rand(.002,.024)))
    const mid=p.clone().lerp(q,.33);mid.z+=.003
    panel(new T.TubeGeometry(new T.CatmullRomCurve3([p,mid,q]),4,.00254,5),wool,cream)
  }
  for(const [m,geos] of pieces){
    const geometry=mergeGeometries(geos)
    make(root,geometry,m,0,0,0).userData.dynamic=true
    geos.forEach(g=>g.dispose())
  }
  root.name='Oatmeal bouclé sofa'
  return root
}
