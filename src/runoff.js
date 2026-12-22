import * as T from 'three'
import {rng} from './utils.js'

// Unwrap the 5.96 m front and 1.7 m return into one sheet in metres.
// Fixed beads belong to a sparse grid. A trickle only needs to visit the
// few cells along its swept path to collect water, leaving a cleared track.
const W=7.66,H=2.78,N=54500,cell=.031,nx=Math.ceil(W/cell),ny=Math.ceil(H/cell)
const runners=168,history=23
const {min,max,sin,cos}=Math

export function wetGlass(origin){
  const rand=rng(Math.random()*4294967296)
  const head=new Int32Array(nx*ny).fill(-1),next=new Int32Array(N)
  const beads=new Float32Array(N*4),regrow=new Float32Array(N)
  for(let i=0;i<N;i++){
    // Secondary drops from the same impact form little satellite clusters.
    const small=i%4===3
    const x=small?T.MathUtils.clamp(beads[4*i-4]+rand(-.018,.018),0,W):rand(0,W)
    const y=small?T.MathUtils.clamp(beads[4*i-3]+rand(-.021,.021),0,H):rand(0,H)
    const bin=Math.floor(x/cell)+Math.floor(y/cell)*nx
    next[i]=head[bin];head[bin]=i
    beads[4*i]=x;beads[4*i+1]=y
    beads[4*i+2]=small?rand(.00057,.00147):.001+.00386*rand()**2.03
    beads[4*i+3]=rand()
    regrow[i]=-10
  }
  const paths=[]
  function place(b,initial){
    b.x=rand(.011,W-.011)
    b.y=initial?rand(.08,H):rand(.11,H)
    b.side=b.x>5.96
    b.v=rand(.01,.15)
    b.r=rand(.0037,.0069)
    b.phase=rand(0,60)
    b.time=initial?rand(.19,2):0
    b.change=rand(.07,.87)
    b.flow=rand(.24,1.34)
    b.count=0
    b.xs.fill(b.x);b.ys.fill(b.y)
  }
  for(let i=0;i<runners;i++){
    const b={xs:new Float32Array(history),ys:new Float32Array(history)}
    place(b,true)
    paths.push(b)
  }
  let last=-1,t=0,wet=0
  function absorb(b,px,py){
    const xb=Math.floor(b.x/cell),yb=Math.floor(b.y/cell)
    const vx=px-b.x,vy=py-b.y,len=vx*vx+vy*vy
    for(let y=max(0,yb-1);y<=min(ny-1,yb+2);y++)
    for(let x=max(0,xb-1);x<=min(nx-1,xb+1);x++){
      for(let j=head[y*nx+x];j>=0;j=next[j]){
        if(regrow[j]>t||beads[j*4+3]>wet)continue
        const dx=beads[4*j]-b.x,dy=beads[4*j+1]-b.y,r=beads[4*j+2]
        const u=min(1,max(0,(dx*vx+dy*vy)/(len+.0000001)))
        if((dx-vx*u)**2+(dy-vy*u)**2>(r+b.r*1.4)**2)continue
        b.r=min(.0078,Math.cbrt(b.r**3+.63*r**3))
        b.v+=r*3.4
        b.x+=.11*(dx-vx*u)
        regrow[j]=t+rand(.9,6.1)
        birth.needsUpdate=true
      }
    }
  }
  const data=new Float32Array(runners*(history+1)*4)
  const moving=new T.InstancedBufferAttribute(data,4).setUsage(T.DynamicDrawUsage)
  const birth=new T.InstancedBufferAttribute(regrow,1).setUsage(T.DynamicDrawUsage)
  function advance(dt,wind){
    let n=0
    const count=Math.min(runners,Math.ceil(runners*wet))
    for(let i=0;i<count;i++){
      const b=paths[i]
      if(dt>0){
        b.time+=dt
        if(b.time>=b.change){
          b.change=b.time+rand(.14,1.07)
          b.flow=rand()<.28?.023:rand(.42,1.45)
        }
        const px=b.x,py=b.y
        const target=.004+max(0,b.r-.0031)*84*b.flow
        b.v+=(target-b.v)*(1-Math.exp(-8.4*dt))
        const dy=min(.047,dt*b.v)
        b.y-=dy
        b.x+=dy*(.091*wind+.14*sin(48*b.y+b.phase)+.204*cos(20*b.y+sin(b.time*6.1)+b.phase))
        if(b.y<.015||b.x<.006||b.x>W-.006||b.side!==(b.x>5.96)||b.time>15){
          place(b,false)
          continue
        }
        absorb(b,px,py)
        b.r=max(.00348,b.r-dy*.0064)
        if(b.ys[0]-b.y>.011){
          b.xs.copyWithin(1,0);b.ys.copyWithin(1,0)
          b.xs[0]=px;b.ys[0]=py
          b.count=min(history,b.count+1)
        }
      }
      const strength=min(1,(runners*wet-i)*.083)
      let x=b.x,y=b.y
      for(let j=0;j<b.count;j++){
        const endX=b.xs[j],endY=b.ys[j]
        const f=(1-j/history)
        const width=b.r*strength*(.39+.12*cos(endY*159+i))*(.41+.59*f)*f
        const k=4*n++
        data[k]=(x+endX)*.5;data[k+1]=(y+endY)*.5
        data[k+2]=-width
        // Segment direction is reconstructed from the actual history.
        data[k+3]=max(.0005,(endY-y)*.5+width)
        tilts.array[n-1]=(endX-x)/max(.0001,endY-y)
        x=endX;y=endY
      }
      const k=4*n++
      data[k]=b.x;data[k+1]=b.y
      data[k+2]=b.r*strength*min(1,b.time*4.8)
      data[k+3]=data[k+2]*(1.09+1.32*b.v)
      tilts.array[n-1]=.093*sin(33*b.y+b.phase)
    }
    streams.geometry.instanceCount=n
    moving.needsUpdate=tilts.needsUpdate=true
  }

  const uniforms={clock:{value:0},density:{value:0},origin:{value:origin},pixel:{value:0}}
  const tilts=new T.InstancedBufferAttribute(new Float32Array(data.length/4),1).setUsage(T.DynamicDrawUsage)
  const layer=new T.Scene()
  function batch(attr,flow=false){
    const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
    geo.setAttribute('drop',attr)
    geo.setAttribute('variation',flow?tilts:birth)
    geo.instanceCount=attr.count
    const mat=new T.ShaderMaterial({
      uniforms,defines:flow?{FLOW:1}:{},depthTest:false,depthWrite:false,
      transparent:true,premultipliedAlpha:true,
      vertexShader:`
        attribute vec4 drop;
        attribute float variation;
        uniform float clock,density,pixel;
        uniform vec3 origin;
        varying vec2 local;
        varying vec4 shape;
        void main(){
          gl_Position=vec4(2.,2.,2.,1.);
          bool side=drop.x>5.96;
          vec3 center=origin+vec3(side?2.989:drop.x-2.98,drop.y,side?drop.x-9.069:-3.109);
          vec3 eye=(viewMatrix*vec4(center,1.)).xyz;
          vec2 bound=abs(eye.xy)*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          if(eye.z>-.08||max(bound.x,bound.y)>-eye.z+.14)return;
          float r=abs(drop.z),h,tilt,seed;
          #ifdef FLOW
            tilt=variation;
            h=drop.w;
            seed=fract(float(gl_InstanceID)*.7623);
          #else
            seed=fract(drop.w*117.26);
            float f=smoothstep(0.,.064,density-drop.w)*smoothstep(0.,.53,clock-variation);
            float life=fract(clock*(.042+seed*.086)+fract(drop.y*243.7));
            f*=smoothstep(.0,.045,life)*(1.-smoothstep(.94,1.,life));
            if(f<.002)return;
            r*=sqrt(f)*(.73+.27*life);
            h=r*(.85+.49*seed);
            tilt=.23*(fract(seed*371.3)-.5);
          #endif
          float blur=-eye.z*pixel;
          vec2 ext=vec2(r,h)+vec2(blur*.61);
          vec2 p=position.xy*ext;
          vec2 offset=vec2(p.x+tilt*p.y,p.y);
          vec3 offset3=side?vec3(0.,offset.y,offset.x):vec3(offset,0.);
          gl_Position=projectionMatrix*vec4(eye+mat3(viewMatrix)*offset3,1.);
          local=position.xy;
          shape=vec4(r/ext.x,h/ext.y,seed,drop.z<0.?1.:0.);
        }`,
      fragmentShader:`
        varying vec2 local;
        varying vec4 shape;
        void main(){
          vec2 p=local;
          float tail=shape.w;
          float seed=shape.z*29.;
          p.x*=1.+(1.-tail)*(p.y*(.18+.14*sin(seed))+.13*sin(p.y*4.7+seed)+.062*sin(p.y*11.+seed));
          p.y*=mix(1.+.087*cos(5.*p.x+seed),.33,tail);
          float d=dot(p,p);
          float coverage=(1.-smoothstep(.48,1.,d))*min(1.,shape.x*shape.y*1.57);
          if(tail>.5)coverage*=.81*(1.-smoothstep(.78,1.,abs(local.y)));
          // Premultiplied, signed slopes stay neutral across subpixel edges.
          vec2 slope=p*(.92+.13*d);
          slope.x+=.097*(1.-tail)*sin(7.*p.y+seed);
          float height=max(0.,1.-d);
          gl_FragColor=vec4(.5+.5*slope,height,1.)*coverage;
        }`
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.renderOrder=+flow
    mesh.frustumCulled=false
    layer.add(mesh)
    return mesh
  }
  batch(new T.InstancedBufferAttribute(beads,4))
  const streams=batch(moving,true)
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const save=new T.Color()
  return function draw(renderer,camera,width,height,elapsed,rain,wind){
    const dt=last<0?0:min(.08,max(0,elapsed-last))
    if(last<0)wet=rain
    last=elapsed
    wet+=(rain-wet)*(1-Math.exp(-dt*(rain>wet?2.7:.96)))
    if(wet<.01)return null
    t+=dt
    const scale=min(1,Math.sqrt(2300000/(width*height)))
    target.setSize(Math.round(width*scale),Math.round(height*scale))
    uniforms.pixel.value=2/(target.height*camera.projectionMatrix.elements[5])
    uniforms.density.value=wet
    uniforms.clock.value=t
    advance(dt,wind)
    const clear=renderer.getClearAlpha(),prev=renderer.getRenderTarget()
    renderer.getClearColor(save)
    renderer.setRenderTarget(target)
    renderer.setClearColor(0,0)
    renderer.clear()
    renderer.render(layer,camera)
    renderer.setRenderTarget(prev)
    renderer.setClearColor(save,clear)
    return target.texture
  }
}
