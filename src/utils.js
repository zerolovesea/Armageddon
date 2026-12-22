import {asset} from './asset.js'
import * as T from 'three'

export function rng(seed) {
  return (a=0,b=1) => {
    seed = (Math.imul(seed, 1664525)+1013904223) >>> 0
    return a+(b-a)*(seed/4294967296)
  }
}
const cache = new Map(), loader = new T.TextureLoader()
export function tex(name,color=false) {
  if (!cache.has(name)) {
    const t = loader.load(asset('/maps/'+name+'.jpg'))
    t.wrapS = t.wrapT = T.RepeatWrapping
    if (color) t.colorSpace = T.SRGBColorSpace
    t.anisotropy=8
    cache.set(name,t)
  }
  return cache.get(name)
}
export const mat=(options={})=>new T.MeshStandardMaterial({roughness:.85,...options})
export function pbr(name,options={}) {
  return mat({map:tex(name+'-albedo',true),normalMap:tex(name+'-normal'),roughnessMap:tex(name+'-rough'),...options})
}
export function mesh(parent,geo,material,cast=true) {
  const m = new T.Mesh(geo,material)
  m.castShadow=cast
  m.receiveShadow=true
  parent.add(m)
  return m
}
const unitCube = new T.BoxGeometry(), unitCylinder=new T.CylinderGeometry(.5,.5,1,10)
const M=new T.Matrix4(), V=new T.Vector3(), Q=new T.Quaternion(), S=new T.Vector3(), E=new T.Euler()
const up=new T.Vector3(0,1,0)
const shade=new T.Color()
// Repeated parts are batched per block. Dimensions, offsets and endpoints are metres.
export class Parts {
  batches=new Map()
  constructor(material=mat()){ this.material=material; this.anchor=new T.Matrix4() }
  orient(x=0,z=0,yaw=0) {this.anchor.makeRotationY(yaw).setPosition(x,0,z)}
  add(geom,material,color){
    if(!this.batches.has(material))this.batches.set(material,new Map())
    const group=this.batches.get(material)
    if(!group.has(geom))group.set(geom,[])
    group.get(geom).push({m:M.clone().premultiply(this.anchor),c:shade.set(color).clone()})
  }
  box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0,material=this.material,geom=unitCube){
    M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(w,h,d))
    this.add(geom,material,col)
  }
  beam(x1,y1,z1,x2,y2,z2,r,color,geom=unitCylinder){
    V.set(x2-x1,y2-y1,z2-z1)
    S.set(r,V.length(),r)
    Q.setFromUnitVectors(up,V.normalize())
    M.compose(V.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2),Q,S)
    this.add(geom,this.material,color)
  }
  flush(parent,cast=true){
    for(const [mat,b] of this.batches) for(const [geo,items] of b){
      const inst=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(({m,c},i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,c)})
      inst.castShadow=cast; inst.receiveShadow=true
      parent.add(inst)
    }
    this.batches.clear()
  }
}
// Surface quads with independent UVs. u and v are local tangent vectors.
export class Sheets {
  groups=new Map()
  face(material,origin,u,v,uv=[0,0,1,1],color=0xffffff){
    if(!this.groups.has(material))this.groups.set(material,{pos:[],uv:[],col:[],ix:[]})
    const g=this.groups.get(material),n=g.pos.length/3
    const [s,t,e,f]=uv
    shade.set(color)
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      for(let i=0;i<3;i++)g.pos.push(origin[i]+u[i]*a+v[i]*b)
      g.uv.push(a?e:s,b?f:t)
      g.col.push(shade.r,shade.g,shade.b)
    }
    g.ix.push(n,n+1,n+2,n,n+2,n+3)
  }
  flush(parent,cast=true){
    for(const [m,b] of this.groups){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
      geo.setAttribute('color',new T.Float32BufferAttribute(b.col,3))
      geo.setIndex(b.ix)
      geo.computeVertexNormals()
      m.vertexColors=true
      mesh(parent,geo,m,cast)
    }
    this.groups.clear()
  }
}
