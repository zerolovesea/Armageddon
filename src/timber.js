import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {asset} from './asset.js'
import {rng} from './utils.js'

const loader=new T.TextureLoader()
function scan(channel){
  const texture=loader.load(asset('/timber/oak-'+channel+'.jpg'))
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=8
  if(channel==='albedo')texture.colorSpace=T.SRGBColorSpace
  return texture
}

const maps={map:scan('albedo'),normalMap:scan('normal'),roughnessMap:scan('rough')}
function oil(tint,roughness,seal,vertexColors=false){
  const m=new T.MeshPhysicalMaterial({
    ...maps,vertexColors,roughness,metalness:0,ior:1.46,specularIntensity:.79,
    color:new T.Color(...tint),normalScale:new T.Vector2(.62,.62),
    clearcoat:seal,clearcoatRoughness:.52
  })
  // In the scan, the open pores are much rougher than they are on a sanded,
  // oiled board. Keep the same grain relief beneath the thin satin finish.
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float satin=texture2D(roughnessMap,vRoughnessMapUv).g;
      float roughnessFactor=clamp(roughness*(.64+.66*satin),.34,.82);
    `)
    if(!vertexColors)return
    // Preserve soft joint occlusion under a shallow viewing angle. Integrate
    // the width inside the pixel footprint so narrow seams don't flicker.
    shader.vertexShader='attribute vec4 toEdge; varying vec4 joint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      joint=toEdge;
    `)
    shader.fragmentShader='varying vec4 joint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 nearCut=min(joint.xy,joint.zw);
      vec2 width=max(fwidth(joint.xy),vec2(.0003));
      vec2 halfPixel=width*.5;
      vec2 cover=clamp((.001-nearCut+halfPixel)/width,0.,1.)
                -clamp((-.001-nearCut+halfPixel)/width,0.,1.);
      diffuseColor.rgb*=1.-.43*max(cover.x,cover.y);
    `)
  }
  return m
}
export const oak=oil([1.39,1.78,2.55],.54,.075)
export const walnut=oil([.84,.77,.75],.48,.105)

const mill=rng(22258)
// Vertices retain the direction and scale of their board after static batching.
// Each of the six groups on RoundedBoxGeometry is a tangent-plane projection.
export function timberBox(w,h,d,bevel=0){
  const size=[w,h,d]
  const radius=bevel||Math.min(.00155,Math.min(w,h,d)*.055)
  const geometry=new RoundedBoxGeometry(w,h,d,radius>.003?2:1,radius)
  const {uv,position}=geometry.attributes
  const start=mill(),offset=mill(),sign=mill()<.5?1:-1
  const span=Math.max(...size)
  const along=sign/Math.max(span,1.38)*mill(.89,.99)
  const across=1/mill(1.19,1.44)
  for(let side=0;side<6;side++){
    const axis=Math.floor(side/2),u=(axis+1)%3,v=(axis+2)%3
    const grain=size[u]>size[v]?u:v,other=grain===v?u:v
    // End edges have edge banding aligned along the wider dimension.
    const edgeShift=size[axis]===span?.373:0
    for(let i=side*uv.count/6;i<(side+1)*uv.count/6;i++){
      const point=i*3
      uv.setXY(i,start+position.array[point+other]*across,
        offset+edgeShift+position.array[point+grain]*along)
    }
  }
  return geometry
}

// 175 mm engineered planks. Each joint is a shallow bevel meeting the next
// board without a hole in the floor. Colour at its base models joint occlusion.
export function flooring(parent,width,depth){
  const random=rng(12648),points=[],normals=[],uv=[],colors=[],indices=[],joints=[]
  const count=Math.max(1,Math.round(width/.175)),pitch=width/count
  for(let c=0;c<count;c++){
    const x0=-width/2+c*pitch
    let z0=-depth/2
    while(z0<depth/2-.00001){
      const remain=depth/2-z0
      let length=z0===-depth/2?random(.4,1.84):random(1.26,2.09)
      if(remain<length+.35)length=remain
      const u0=random(),v0=random()
      const across=(random()<.5?-1:1)/random(1.6,2.08)
      const along=(random()<.5?-1:1)/Math.max(length,random(1.84,2.31))
      const lightness=random(.84,1.12),warmth=random(-.031,.031)
      const base=points.length/3
      const cut=.00125
      for(let row=0;row<4;row++){
        const z=[0,cut,length-cut,length][row]
        for(let col=0;col<4;col++){
          const x=[0,cut,pitch-cut,pitch][col]
          const nx=[-.38,0,0,.38][col],nz=[-.38,0,0,.38][row]
          const edge=nx!==0||nz!==0
          points.push(x0+x,edge?-.0007:0,z0+z)
          joints.push(x,z,pitch-x,length-z)
          const k=1/Math.hypot(nx,1,nz)
          normals.push(k*nx,k,k*nz)
          uv.push(u0+across*x,v0+along*z)
          const tone=lightness*(edge?.78:1)
          colors.push(tone*(1+warmth),tone,tone*(1-1.4*warmth))
          if(row&&col){
            const i=base+row*4+col
            indices.push(i-5,i-1,i,i-5,i,i-4)
          }
        }
      }
      z0+=length
    }
  }
  // A continuous underlay prevents bright sub-pixel gaps at staggered T-joints.
  const base=points.length/3
  for(const x of [-width/2,width/2])for(const z of [-depth/2,depth/2]){
    points.push(x,-.003,z)
    normals.push(0,1,0)
    joints.push(1,1,1,1)
    colors.push(.32,.28,.24)
    uv.push(x*.56,z*.56)
  }
  indices.push(base,base+1,base+3,base,base+3,base+2)
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('toEdge',new T.Float32BufferAttribute(joints,4))
  for(const [name,data,dim] of [['position',points,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,dim))
  const floor=new T.Mesh(g,oil([1.23,1.47,1.89],.455,.14,true))
  floor.name='Oiled oak flooring'
  floor.receiveShadow=true
  parent.add(floor)
  return floor
}
