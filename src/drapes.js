import * as T from 'three'
import {pbr} from './utils.js'
import {group,make,box,oak} from './homeKit.js'

const {cos,sin,exp,PI}=Math
const bell=x=>exp(-x*x)

export function curtain(p,x,z,w,angle=0){
  const rail=group(p,x,0,z,angle)
  const side=angle!==0
  if(side)box(rail,oak,-.008,2.76,.048,w+.028,.04,.134,.002)
  const height=side?2.719:2.575
  const folds=side?5:4
  const seed=side?1.68:.28
  const cols=folds*32
  // Concentrate rows around the double-turned hem and the gathering tape.
  const rows=[0,.004,.011,.022,.038,.055,.059,.061,.064,.073]
  for(let y=.09;y<height-.134;y+=.039)rows.push(y)
  for(const dy of [.119,.104,.097,.094,.091,.086,.068,.044,.03,.016,.006,.002,0])rows.push(height-dy)
  const geo=new T.PlaneGeometry(1,1,cols,rows.length-1)
  const {position,uv}=geo.attributes
  const colors=[],length=new Float32Array(cols+1)
  for(const [j,y] of rows.entries()){
    const t=y/height,splay=t*t
    const hem=bell((height-y-.094)/.0028)+bell((y-.061)/.0028)
    for(let i=0;i<=cols;i++){
      const k=j*(cols+1)+i,u=i/cols
      const a=2*PI*folds*u
      const phase=a+seed+.28*sin(9*u+3*t)+.51*t*sin(11*u+4*t+seed)
      const wave=cos(phase)-.16*cos(2*phase+.32)
      const bend=.007*sin(7*t+9*u+seed)*t+.005*sin(17*u+seed)*splay
      const ripple=.0032*sin(a*3+7*t)*bell(t*11)+.0025*sin(2*a+t*22)*splay
      const width=w*(1+(side?.065:.14)*splay)
      const px=(u-.5)*width+(side?-.011:.013)*splay+.002*sin(phase)+bend
      const py=height+.024-y+.008*sin(a+seed)*t**9+.004*cos(u*14)*splay
      const pz=.047+(.052-.006*splay+.005*cos(u*12+seed))*wave+ripple+.006*sin(t*5+u*14)-hem*.0008
      position.setXYZ(k,px,py,pz)
      if(i)length[i]+=Math.hypot(px-position.getX(k-1),pz-position.getZ(k-1))/rows.length
      const folded=y<.061||height-y<.094||i<4||i>cols-4
      const shade=(.84+.18*wave)*(folded?.89:1)*(1-.17*hem)
        *(1-.36*bell(py/.066)-.3*bell(y/.084))
      colors.push(shade,shade,shade)
    }
  }
  // Accumulate fabric distance, so the weave keeps its scale on steep folds.
  for(let i=1;i<=cols;i++)length[i]+=length[i-1]
  for(const [j,y] of rows.entries())for(let i=0;i<=cols;i++)
    uv.setXY(j*(cols+1)+i,length[i]*2.47+seed,(height-y)*2.47)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const linen=pbr('rough_linen',{color:0xfff3da,vertexColors:true,roughness:1,
    side:T.DoubleSide,normalScale:new T.Vector2(.39,.39)})
  linen.onBeforeCompile=shader=>{
    // Retain the scan's thread detail without its blue dye. Broad transmission
    // through the yarn follows the actual daylight and preserves opaque depth.
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float yarn=texture2D(map,vMapUv).g;
      diffuseColor.rgb*=clamp(.86+1.24*(yarn-.41),.53,1.04);
    `).replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
        outgoingLight+=diffuseColor.rgb*.113*directionalLights[0].color;
      #endif
      #include <opaque_fragment>
    `)
  }
  const cloth=make(rail,geo,linen,0,0,0)
  cloth.name='Gathered flax linen'
  return cloth
}
