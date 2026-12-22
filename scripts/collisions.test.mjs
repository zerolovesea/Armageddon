import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {ApartmentBounds} from '../src/collisions.js'

function expectPosition(actual,x,z){
  assert.ok(Math.hypot(actual.x-x,actual.z-z)<1e-6,
    `Expected (${x}, ${z}), got (${actual.x}, ${actual.z})`)
}

test('room limits include the walking radius and support sliding into corners',()=>{
  const room=new ApartmentBounds(3,2,.25)
  expectPosition(room.move(1,0,5,1),2.75,1)
  expectPosition(room.move(1,0,-55,-22),-2.75,-1.75)
  assert.ok(room.valid(-2.75,-1.75))
  assert.ok(!room.valid(-2.751,-1.75))
})

test('a broad swipe cannot skip thin furniture or cylindrical supports',()=>{
  const room=new ApartmentBounds(12,12).box(0,0,.01,4).circle(3,2,.05)
  expectPosition(room.move(-3,0,13,0),-.205,0)
  expectPosition(room.move(-3,0,6,1),-.205,1)
  expectPosition(room.move(3,-10,0,20),3,1.75)
  expectPosition(room.move(3.25,0,0,4),3.25,4)
  expectPosition(room.move(3.25,2,-2,0),3.25,2)
})

test('round box corners and rotated edges match THREE rotation.y',()=>{
  for(const yaw of [0,.21,-1.32,Math.PI/2,Math.PI,4.73]){
    const room=new ApartmentBounds(8,8).box(1,-2,2,1,yaw)
    const rotate=(x,z)=>new Vector3(x,0,z).applyAxisAngle(new Vector3(0,1,0),yaw)
    const point=(x,z)=>rotate(x,z).add(new Vector3(1,0,-2))
    function check(x,z,dx,dz,endX,endZ){
      const a=point(x,z),v=rotate(dx,dz),b=point(endX,endZ)
      const result=room.move(a.x,a.z,v.x,v.z)
      expectPosition(result,b.x,b.z)
      assert.ok(room.valid(result.x,result.z))
    }
    check(-2,-.4,4,.8,-1.2,.4)
    check(.3,1.2,.44,-3,.74,.7)
    const r=.2/Math.sqrt(2)
    check(2,1.5,-4,-4,1+r,.5+r)
    const outside=point(1.15,.65)
    assert.ok(room.valid(outside.x,outside.z))
  }
})

test('a seated preset can leave its sofa but cannot re-enter or cross the table',()=>{
  const room=new ApartmentBounds(4,4).box(0,1,2.4,1).circle(0,-.6,.4)
  assert.ok(!room.valid(0,1))
  expectPosition(room.move(0,1,0,0),0,1)
  expectPosition(room.move(0,1,0,-3),0,0)
  let eye={x:0,z:1}
  for(let i=0;i<8;i++)eye=room.move(eye.x,eye.z,0,-.1)
  expectPosition(eye,0,.2)
  assert.ok(room.valid(eye.x,eye.z))
  expectPosition(room.move(eye.x,eye.z,0,2),0,.3)
})

test('repeated diagonal drags stay outside every footprint',()=>{
  const room=new ApartmentBounds(3,3)
    .box(-1,0,.87,3,-.39).box(.79,1.12,2.6,.47,.4)
    .circle(1,-.65,.64).box(1.3,-2.45,2.8,.8).circle(-1.9,1.43,.33)
  let point={x:0,z:0},seed=18
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  for(let i=0;i<10000;i++){
    const scale=i%11?.26:19,dx=random()*scale,dz=random()*scale
    const result=room.move(point.x,point.z,dx,dz)
    assert.ok(room.valid(result.x,result.z))
    assert.ok(Math.hypot(result.x-point.x,result.z-point.z)<=Math.hypot(dx,dz)+1e-6)
    point=result
  }
})
