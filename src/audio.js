// Give each atmosphere independently moving layers. Continuous sounds use a
// shared white-noise recording and filtered resonances. The sparse foreground
// sounds are synthesized once, on demand, at a different loop period.
function makeNoise(context) {
  const noise = context.createBuffer(1, 11 * context.sampleRate, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
  return noise
}

function makeDetails(context, mode) {
  const rate = 16000
  const period = mode==='strike' ? 8 : mode==='thunder' ? 39.4 : mode==='window' ? 13.29 : 23.7
  const buffer = context.createBuffer(2, Math.round(rate * period), rate)
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
  const rand = (a,b) => a + (b-a) * Math.random()
  const tau = Math.PI * 2
  function sound(start, length, amplitude, value) {
    const offset = Math.round(start * rate)
    const pan = rand(.23,1.34)
    const l = amplitude * Math.cos(pan), r = amplitude * Math.sin(pan)
    for (let i = 0; i < rate * length; i++) {
      const index = (offset+i) % left.length
      const v = value(i/rate)
      left[index] += v*l
      right[index] += v*r
    }
  }
  function ring(start, f, amp, decay, sweep=0) {
    sound(start, decay * 7, amp, t => {
      const env = Math.min(t*640,1) * Math.exp(-t/decay)
      return env * Math.sin(tau * f * t * (1 + sweep*t))
    })
  }
  function roll(start, amp, decay) {
    let low=0, body=0
    sound(start,decay*6,amp,t=>{
      low += .034 * (rand(-1,1)-low)
      body += .039 * (low-body)
      return Math.min(1,t*45)*Math.exp(-t/decay)*body*(.85+.15*Math.cos(13*t))
    })
    ring(start,64,amp*.061,.38,-.21)
    ring(start+.12,41,amp*.047,.65,-.093)
  }
  switch(mode) {
    case 'flood':
      // Small air bubbles over the slower water.
      for(let i=0;i<360;i++)ring(rand(0,period),rand(415,1800),rand(.006,.041),rand(.006,.022),rand(.6,2.3))
      break
    case 'strike':
      roll(.01,.76,.95)
      roll(rand(.12,.36),.59,1.22)
      roll(rand(.67,1.15),.37,1.12)
      break
    case 'thunder':
      // Two distant strikes. Late arrivals from the street canyon lose energy.
      for (const start of [rand(3.3,6),rand(22,25)]) {
        roll(start,.69,1.33)
        roll(start+rand(.18,.42),.44,1.69)
        roll(start+rand(.9,1.35),.29,1.43)
        roll(start+rand(1.63,2.35),.2,1.16)
      }
      break
    case 'window':
      // Soft impacts on the glazing. Mix each short noise burst into the
      // flex of the pane and the higher resonance of the surrounding frame.
      for (let i=0;i<674;i++) {
        const start=rand(0,period), decay=rand(.005,.017), f=rand(386,1240)
        const amp=.012+.106*Math.random()**4
        let tap=0
        sound(start,decay*6,amp,t=>{
          tap+=.72*(rand(-1,1)-tap)
          const body=.47*Math.sin(tau*f*t)+.21*Math.sin(tau*f*2.27*t)
          return Math.min(1,t*940)*Math.exp(-t/decay)*(body+tap)
        })
      }
      break
    case 'snow':
      for (const t of [2,11.1,17.73]) {
        ring(t,rand(870,1050),.016,.12,-.018)
        ring(t+.037,rand(460,514),.024,.21)
        ring(t+.32,255,.022,.32)
      }
      break
    case 'zombie':
      // A distant rotating siren with a reflected tail.
      for (const start of [3.4,3.57,12.1]) {
        sound(start,6.25,start===3.57?.009:.024,t=>{
          const phase = tau*(522*t-64*Math.sin(t*2.71))
          return Math.sin(.16*Math.PI*t)**2 * (Math.sin(phase)+.18*Math.sin(2*phase))
        })
      }
      for (const t of [1.05,8.87,16.71,19.42]) {
        const f=rand(87,119)
        sound(t,2,.051,t=>{
          const phase=tau*(f*t+3*Math.sin(t*3)+.085*Math.sin(t*27))
          return Math.sin(Math.PI*t*.5)**2 * (.8*Math.sin(phase)+.55*Math.sin(2*phase)+.23*Math.sin(4*phase))
        })
      }
      break
    case 'heat':
      // Cicadas in intermittent groups on opposite sides of the street.
      for(let i=0;i<17;i++) {
        const f=rand(2650,3750), pulse=rand(32,63)
        sound(rand(0,period),2,.017,t=>{
          const flutter=.5+.5*Math.sin(tau*pulse*t)
          return Math.sin(Math.PI*t*.5)**2 * flutter**3 * Math.sin(tau*f*t+.42*Math.sin(37*t))
        })
      }
      break
    case 'gas':
      for (const start of [2,11,20]) for(const dt of [0,.55]) {
        sound(start+dt,.32,.019,t=>Math.sin(Math.PI*t/.32)**.55 * Math.sin(476*tau*t))
        ring(start+dt+.29,476,.005,.23)
      }
      break
    case 'drought':
    case 'tornado':
      for(let i=0;i<(mode==='drought'?8:22);i++) {
        const start=rand(0,period), freq=rand(210,950)
        for(let j=0;j<5;j++) {
          const t=start+j*.086+rand(0,.043)
          ring(t,freq,.036/(j+1),.065)
          ring(t,freq*2.71,.02/(j+1),.033)
          ring(t,freq*.64,.029/(j+1),.032)
        }
      }
      if(mode==='tornado')for(const t of [1,9,15,18])roll(t,.66,.75)
      break
    case 'impact':
      for(const t of [1.78,2.3,8,14.8,15.1,20])roll(t,rand(.72,1.2),rand(.63,1.42))
      for(let i=0;i<190;i++) {
        const start=rand(0,period)
        ring(start,rand(540,2400),rand(.015,.057),.004)
        ring(start+.005,rand(190,490),.024,.014)
      }
      break
  }
  return buffer
}

function layers(context, output, noise) {
  const now = context.currentTime
  const bus = context.createGain()
  bus.gain.value = 0
  bus.gain.setTargetAtTime(1, now, .29)
  bus.connect(output)
  const sources=[]
  function loop(buffer, dest, offset=0) {
    const source=context.createBufferSource()
    source.buffer=buffer
    source.loop=true
    source.connect(dest)
    source.start(now,offset)
    sources.push(source)
  }
  function modulate(param, rate, amount) {
    const wave=context.createOscillator()
    wave.frequency.value=rate
    const level=context.createGain()
    level.gain.value=amount
    wave.connect(level).connect(param)
    wave.start(now)
    sources.push(wave)
  }
  function band(freq, q, volume, rate, pan=0, sweep=.22) {
    const filter=context.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=freq
    filter.Q.value=q
    modulate(filter.frequency,rate*.71,freq*sweep)
    const level=context.createGain()
    // Match approximate RMS levels across very different passband widths.
    const gain=volume*Math.sqrt(3*context.sampleRate*q/(Math.PI*freq))
    level.gain.value=gain
    modulate(level.gain,rate,gain*.37)
    modulate(level.gain,rate*2.51,gain*.15)
    const stereo=context.createStereoPanner()
    stereo.pan.value=pan
    filter.connect(level).connect(stereo).connect(bus)
    loop(noise,filter,Math.random()*noise.duration)
  }
  function release() {
    const t=context.currentTime
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(0,t,.18)
    for(const source of sources)source.stop(t+1.1)
    sources[0].onended=()=>bus.disconnect()
  }
  return {band,release,details:mode=>loop(makeDetails(context,mode),bus)}
}

function atmosphere(context,output,noise,mode) {
  const {band,details,release}=layers(context,output,noise)
  switch(mode) {
    case 'flood':
      band(106,.72,.033,.141,-.16)
      band(328,.89,.018,.203,.31)
      band(1380,.69,.011,.301,-.48)
      band(3370,1.1,.007,.243,.63)
      break
    case 'snow':
      band(132,1.4,.024,.092,-.38,.44)
      band(530,6,.013,.17,.29,.4)
      band(990,1.7,.011,.24,-.44)
      band(4420,.97,.006,.097,.48)
      break
    case 'zombie':
      band(75,2.1,.035,.071)
      band(250,3.3,.012,.163,-.55)
      band(725,.9,.007,.11,.46)
      break
    case 'heat':
      band(118,13,.013,.08,.12,.035)
      band(280,.91,.009,.176,-.31)
      band(2700,5,.004,.14,.6)
      break
    case 'drought':
      band(169,1.9,.02,.097,.24,.44)
      band(710,.95,.009,.238,-.52)
      band(2730,1.8,.007,.152,.37,.45)
      break
    case 'gas':
      band(69,13,.028,.061,0,.027)
      band(175,4.3,.012,.093,-.34,.08)
      band(1820,1.46,.011,.185,.53)
      band(3710,.71,.007,.28,-.3)
      break
    case 'tornado':
      band(58,1.77,.042,.21,-.19,.39)
      band(128,.8,.024,.119,.47,.34)
      band(425,2,.019,.33,-.47,.56)
      band(1400,.7,.013,.26,.23,.43)
      break
    case 'impact':
      band(63,1.82,.032,.091)
      band(149,1.22,.024,.36,.23)
      band(570,.8,.009,.51,-.4)
      break
  }
  details(mode)
  return release
}

// Weather is independent of the disaster. Keep the noise phases and the
// thunder timeline running through view changes, fading only the relevant buses.
function weatherMix(context,output,noise) {
  const street=context.createGain(), glass=context.createBiquadFilter()
  glass.type='lowpass'
  glass.frequency.value=19000
  glass.Q.value=-2
  street.connect(glass).connect(output)
  function track(dest,build) {
    const level=context.createGain()
    level.gain.value=0
    level.connect(dest)
    let playing=false
    return amount=>{
      if(amount&&!playing) {
        build(layers(context,level,noise))
        playing=true
      }
      level.gain.setTargetAtTime(amount,context.currentTime,.17)
    }
  }
  const wind=track(street,({band})=>{
    band(112,.97,.018,.087,-.42,.47)
    band(438,4,.009,.148,.41,.44)
    band(1270,.84,.008,.19,.21,.52)
  })
  const rain=track(street,({band})=>{
    band(714,.65,.014,.125,-.19)
    band(1980,.87,.011,.116,-.7)
    band(3260,.82,.01,.149,.7)
  })
  const thunder=track(street,({details})=>details('thunder'))
  // Impacts are heard on the listener's side of the low-pass filter.
  const pane=track(output,({details,band})=>{
    band(796,.66,.007,.132,.16)
    band(2100,.89,.004,.186,-.49)
    details('window')
  })
  const levels={
    // Gusts, continuous rain, thunder, raindrops on the window.
    clear:[0,0,0,0],cloud:[.28,0,0,0],fog:[.12,0,0,0],
    rain:[.18,.41,.19,.37],downpour:[.54,.95,.51,.93],
    storm:[1,1,.14,1],blizzard:[1.16,0,0,0],dust:[.85,0,0,0]
  }
  function update(mode,weather,inside) {
    const auto={flood:'rain',snow:'blizzard',tornado:'storm'}
    const w=weather==='auto' ? auto[mode]||'clear' : weather
    const [air,rainfall,rumble,drops]=levels[w]||levels.clear
    wind(air)
    rain(rainfall)
    thunder(rumble)
    pane(inside?drops:0)
    const t=context.currentTime
    street.gain.setTargetAtTime(inside?.43:1,t,.11)
    glass.frequency.setTargetAtTime(inside?780:w==='fog'?3400:19000,t,.089)
  }
  return {street,update}
}

export function createAudio() {
  let context, output, noise, release, mix, suspendTimer
  let enabled=false, mode='flood', weather='auto', inside=false
  function setWeather(next) {
    weather=next
    if(enabled)mix.update(mode,weather,inside)
  }
  function setInside(on) {
    inside=on
    if(enabled)mix.update(mode,weather,inside)
  }
  function setMode(next) {
    if (next===mode) return
    mode=next
    if (!enabled) return
    release?.()
    mix.update(mode,weather,inside)
    release=atmosphere(context,mix.street,noise,mode)
  }
  function visibility() {
    if (!enabled) return
    if (document.hidden) context.suspend().catch(()=>{})
    else context.resume().catch(()=>{})
  }
  async function toggle() {
    clearTimeout(suspendTimer)
    if (enabled) {
      enabled=false
      document.removeEventListener('visibilitychange',visibility)
      output.gain.setTargetAtTime(0,context.currentTime,.036)
      release?.()
      release=null
      suspendTimer=setTimeout(()=>{ if(!enabled)context.suspend().catch(()=>{}) },250)
      return false
    }
    try {
      if(!context) {
        context=new AudioContext()
        output=context.createGain()
        output.gain.value=0
        output.connect(context.destination)
        noise=makeNoise(context)
        mix=weatherMix(context,output,noise)
      }
      await context.resume()
      if(enabled)return true
      mix.update(mode,weather,inside)
      release=atmosphere(context,mix.street,noise,mode)
      output.gain.setTargetAtTime(.76,context.currentTime,.078)
      enabled=true
      document.addEventListener('visibilitychange',visibility)
      return true
    } catch {
      return false
    }
  }
  let boom
  function strike(){
    if(!enabled)return
    const thunder=context.createBufferSource()
    thunder.buffer=boom??=makeDetails(context,'strike')
    thunder.playbackRate.value=.86+Math.random()*.28
    thunder.connect(mix.street)
    thunder.start()
    thunder.onended=()=>thunder.disconnect()
  }
  return {toggle,setMode,setWeather,setInside,strike}
}
