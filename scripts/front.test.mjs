import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createFront} from '../src/front.js'

const storm={w:'storm',storm:true}
const clear={w:'clear',storm:false}
const fps=30

test('a seed reproduces the changing wind, showers and cloud cover',()=>{
  const front=createFront(42),replay=createFront(42),other=createFront(53)
  const gusts=[],showers=[],clouds=[]
  let travel=0,diverged=false
  for(let i=0;i<40*fps;i++){
    const t=i/fps
    const frame=front(t,storm,'flood')
    assert.deepEqual(frame,replay(t,storm,'flood'))
    if(other(t,storm,'flood').gust!==frame.gust)diverged=true
    assert.ok(frame.gust>=0&&frame.gust<=1)
    if(i)assert.ok(frame.travel>travel&&frame.travel-travel<.5)
    travel=frame.travel
    gusts.push(frame.gust)
    showers.push(frame.shower)
    clouds.push(frame.cover)
  }
  assert.ok(diverged)
  for(const series of [gusts,showers,clouds]){
    assert.ok(Math.max(...series)-Math.min(...series)>.1)
  }
})

test('irregular lightning positions and intervals each trigger one delayed thunderclap',()=>{
  const front=createFront(1000)
  let pending=null
  const intervals=new Set(),positions=new Set()
  let last=0,claps=0
  for(let i=0;i<=120*fps;i++){
    const frame=front(i/fps,storm,'tornado')
    if(frame.strike){
      assert.equal(pending,null)
      assert.ok(frame.flash>.36)
      positions.add([frame.strikeX,frame.strikeZ].join(','))
      if(last){
        assert.ok(i-last>=5.3*fps&&i-last<=16.7*fps+1)
        intervals.add(i-last)
      }
      pending=last=i
    }
    if(frame.thunder){
      assert.notEqual(pending,null)
      assert.ok(i-pending>=.42*fps&&i-pending<=1.95*fps+1)
      pending=null
      claps++
    }
    if(pending!==null)assert.ok(i-pending<=1.95*fps+1)
  }
  assert.ok(claps>=7&&intervals.size>=3&&positions.size>=3)
})

test('short circuits temporarily dim street power and then restore it',()=>{
  const front=createFront(413)
  let outages=0,restored=0,dimming=false
  for(let i=0;i<90*fps;i++){
    const {power,discharge,pole}=front(i/fps,storm,'tornado')
    assert.ok(power>0&&power<=1)
    if(discharge===0){
      assert.ok(Number.isInteger(pole)&&pole>=0&&pole<4)
      outages++
    }
    if(discharge>=.2&&discharge<=1){
      assert.ok(power<.1)
      dimming=true
    }
    if(discharge>5.5)assert.equal(power,1)
    if(dimming&&power===1){
      restored++
      dimming=false
    }
  }
  assert.ok(outages>=3&&restored>=2)
})

test('reduced motion suppresses flashes and outages without muting weather',()=>{
  const normal=createFront(901),reduced=createFront(901)
  let heard=false
  for(let i=0;i<30*fps;i++){
    const expected=normal(i/fps,storm,'flood')
    const frame=reduced(i/fps,storm,'flood',true)
    assert.equal(frame.flash,0)
    assert.equal(frame.power,1)
    assert.equal(frame.thunder,expected.thunder)
    assert.equal(frame.travel,expected.travel)
    if(frame.thunder)heard=true
  }
  assert.ok(heard)
})

test('paused redraws neither advance weather nor replay events on resume',()=>{
  const front=createFront(7),control=createFront(7)
  let pauses=0
  for(let i=0;i<20*fps;i++){
    const t=i/fps
    const expected=control(t,storm,'flood')
    assert.deepEqual(front(t,storm,'flood'),expected)
    if(!expected.strike&&!expected.thunder)continue
    for(let j=0;j<10;j++){
      assert.deepEqual(front(t,storm,'flood'),{...expected,strike:false,thunder:false})
    }
    pauses++
  }
  assert.ok(pauses>=2)
})

test('changing weather cancels outstanding thunder and starts a fresh storm later',()=>{
  const front=createFront(388)
  let i=0
  while(i<6*fps&&!front(i/fps,storm,'flood').strike)i++
  assert.ok(i<6*fps)
  const travel=front(i/fps,storm,'flood').travel
  for(let j=0;j<10*fps;j++){
    const frame=front((i+j)/fps,clear,'flood')
    assert.ok(!frame.strike&&!frame.thunder)
    assert.equal(frame.flash,0)
    if(!j)assert.equal(frame.travel,travel)
  }
  let resumed=false
  for(let j=0;j<6*fps;j++){
    if(front((i+j)/fps+10,storm,'flood').strike){
      assert.ok(j>=2.4*fps)
      resumed=true
    }
  }
  assert.ok(resumed)
})
