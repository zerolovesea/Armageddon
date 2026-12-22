// Dimensions are metres in apartment-local XZ. A point swept against each
// footprint expanded by the walking radius is equivalent to moving a disc.
const EPS=1e-8

function local(body,x,z){
  const dx=x-body.x,dz=z-body.z
  return [body.c*dx-body.s*dz,body.s*dx+body.c*dz]
}

function clearance(body,x,z){
  const u=Math.abs(x)-body.w,v=Math.abs(z)-body.d
  return Math.hypot(Math.max(0,u),Math.max(0,v))+Math.min(0,Math.max(u,v))-body.r
}

export class ApartmentBounds {
  constructor(halfWidth,halfDepth,radius=.2){
    this.limitX=halfWidth-radius
    this.limitZ=halfDepth-radius
    this.radius=radius
    this.bodies=[]
  }
  box(x,z,width,depth,yaw=0){
    this.bodies.push({x,z,w:width/2,d:depth/2,c:Math.cos(yaw),s:Math.sin(yaw),r:this.radius})
    return this
  }
  circle(x,z,r){
    this.bodies.push({x,z,w:0,d:0,c:1,s:0,r:r+this.radius})
    return this
  }
  valid(x,z){
    return Math.abs(x)<=this.limitX+EPS && Math.abs(z)<=this.limitZ+EPS &&
      this.bodies.every(b=>clearance(b,...local(b,x,z))>=-EPS)
  }

  move(x,z,dx,dz){
    if(!dx&&!dz)return {x,z}
    x=Math.max(-this.limitX,Math.min(this.limitX,x))
    z=Math.max(-this.limitZ,Math.min(this.limitZ,z))
    // Stop on the first contact, then sweep the remaining displacement
    // along its tangent. A tight corner may produce several contacts.
    for(let pass=0;pass<6;pass++){
      const length=Math.hypot(dx,dz)
      if(length<EPS)break
      const ux=dx/length,uz=dz/length
      let distance=length,nx=0,nz=0
      function hit(t,a,b){
        if(t>=-EPS&&t<distance&&ux*a+uz*b< -EPS){
          distance=Math.max(0,t)
          nx=a;nz=b
        }
      }
      if(ux)hit((Math.sign(ux)*this.limitX-x)/ux,-Math.sign(ux),0)
      if(uz)hit((Math.sign(uz)*this.limitZ-z)/uz,0,-Math.sign(uz))

      for(const body of this.bodies){
        const [p,q]=local(body,x,z)
        const gap=clearance(body,p,q)
        // A seated preset can begin inside the sofa. It may leave the
        // occupied footprint, but cannot walk back in after clearing it.
        if(gap< -EPS||gap>distance)continue
        const {w,d,r,c,s}=body
        const u=c*ux-s*uz,v=s*ux+c*uz
        // Intersect the straight parts and circular corners separately.
        // Projecting onto a unit ray avoids cancellation in long swipes.
        function arc(a,b){
          const cross=a*v-b*u
          if(Math.abs(cross)>=r)return
          const t=-a*u-b*v-Math.sqrt(r*r-cross*cross)
          const i=(a+t*u)/r,j=(b+t*v)/r
          hit(t,c*i+s*j,-s*i+c*j)
        }
        if(!w&&!d){arc(p,q);continue}
        if(u){
          const sign=-Math.sign(u),t=(sign*(w+r)-p)/u
          if(Math.abs(q+t*v)<=d)hit(t,sign*c,-sign*s)
        }
        if(v){
          const sign=-Math.sign(v),t=(sign*(d+r)-q)/v
          if(Math.abs(p+t*u)<=w)hit(t,sign*s,sign*c)
        }
        arc(p-w,q-d);arc(p-w,q+d);arc(p+w,q-d);arc(p+w,q+d)
      }
      if(distance===length)return {x:x+dx,z:z+dz}
      const travel=Math.max(0,distance-EPS)
      x+=ux*travel;z+=uz*travel
      const normal=ux*nx+uz*nz
      dx=(ux-normal*nx)*(length-distance)
      dz=(uz-normal*nz)*(length-distance)
    }
    return {x,z}
  }
}
