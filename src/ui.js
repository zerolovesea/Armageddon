import {createElement,Pause,Play,Volume2,VolumeX,Maximize,Minimize,Ellipsis,RotateCcw,Camera,
  Focus,Waves,Snowflake,Skull,Sun,Biohazard,Tornado,EyeOff,Orbit,View,SunMedium,SlidersVertical,
  Gauge,Check,ScanEye,PlaneTakeoff,House,Projector,Sunrise,Sunset,Clock3,CloudSun,Monitor,Sofa,PanelsTopLeft,Tv,
  Cloudy,CloudDrizzle,CloudRainWind,CloudLightning,CloudFog,CloudSnow,Wind,Moon} from 'lucide'
import {scenarios} from './scenarios.js'
import {createAudio} from './audio.js'

const get=id=>document.getElementById(id)
const icon=i=>createElement(i,{width:21,height:21,'stroke-width':1.75,'aria-hidden':'true'}).outerHTML
const button=(id,i,label)=>`<button id="${id}" aria-label="${label}" title="${label}">${icon(i)}</button>`
const drought=[
  ['path',{d:'M3 13h18M7 13a5 5 0 0 1 10 0M12 3v1.5m-7.1.9 1.3 1.3m12.9-1.3-1.3 1.3M2 9l1.7.6M22 9l-1.7.6M9 13l2 3-3 2 1.5 3M11 16l4 1 2 3'}]
]
const meteor=[
  ['path',{d:'M5 10.5 13.5 2l-1.9 6.1 10-5.6-5.5 9.8 5.9-1.9-8.5 8.5A6 6 0 0 1 5 10.5Z'}],
  ['circle',{cx:9.2,cy:14.7,r:2.6}]
]
const symbols=[Waves,Snowflake,Skull,Sun,drought,Biohazard,Tornado,meteor]

const periods=[
  ['original',RotateCcw,'跟随场景时间'],['dawn',Sunrise,'清晨'],['morning',CloudSun,'白天'],
  ['noon',Sun,'中午'],['pm',SunMedium,'下午'],['sunset',Sunset,'傍晚'],['night',Moon,'深夜']
]
const weatherOptions=[
  ['auto',RotateCcw,'跟随场景天气'],['clear',Sun,'晴天'],['cloud',Cloudy,'阴天'],
  ['rain',CloudDrizzle,'阵雨'],['downpour',CloudRainWind,'大暴雨'],['storm',CloudLightning,'雷暴'],
  ['blizzard',CloudSnow,'暴风雪'],['fog',CloudFog,'浓雾'],['dust',Wind,'沙尘暴']
]
export function mount(actions){
  const sound=createAudio(), hud=get('hud')
  actions.connectThunder(sound.strike)
  hud.innerHTML=`
    <div id="tools" role="toolbar" aria-label="观察工具">
      ${button('reset',RotateCcw,'复位视角 (R)')}
      ${button('audio',VolumeX,'开启环境音')}
      ${button('expand',Maximize,'全屏')}
      ${button('settings',Ellipsis,'更多工具')}
    </div>
    <div id="more" hidden>
      <div class="glass" role="toolbar" aria-label="更多工具">
        ${button('pause',Pause,'暂停动态效果')}
        ${button('spin',Orbit,'自动环绕')}
        ${button('view',View,'街道视角')}
        ${button('apartment',House,'高层公寓 (I)')}
        ${button('projector',Projector,'投影仪 (P)')}
        ${button('clock',Clock3,'时段')}
        ${button('weather',CloudSun,'天气')}
        ${button('quality',Gauge,'画质 · 高清')}
        ${button('exposure',SunMedium,'曝光')}
        ${button('water',SlidersVertical,'水位')}
        ${button('capture',Camera,'保存画面')}
        ${button('hide',EyeOff,'隐藏界面 (H)')}
      </div>
      <div class="glass choices" role="group" aria-label="时段" id="periods" hidden>${periods.map(x=>button(...x)).join('')}</div>
      <div class="glass choices" role="group" aria-label="天气" id="conditions" hidden>${weatherOptions.map(x=>button(...x)).join('')}</div>
      <div id="adjust" class="glass" hidden>
        <input type="range" hidden aria-label="曝光" id="light" min="-1.5" max="1.5" step=".1" value="0">
        <input type="range" hidden aria-label="水位" id="level" min="0.35" max="3.5" step=".01" value="1.02">
      </div>
    </div>
    <nav class="glass" aria-label="切换灾难场景">
      ${scenarios.map((s,i)=>button(s.id,symbols[i],s.title)).join('')}
    </nav>`
  let current=0,paused=false,spin=false,quality=1,view=0,activeSlider
  const tabs=[...hud.querySelectorAll('nav button')]
  function select(i){
    current=(i+scenarios.length)%scenarios.length
    const s=scenarios[current]
    if(actions.active()!==current)actions.scene(current)
    sound.setMode(s.id)
    tabs.forEach((el,j)=>el.setAttribute('aria-pressed',j===current))
    get('water').hidden=current!==0
    if(current!==0&&activeSlider==='level')slider(null)
  }
  function change(id,i,label){
    const el=get(id)
    el.innerHTML=icon(i)
    el.title=label
    el.setAttribute('aria-label',label)
  }
  let inside=false,roomView=0,entering=false
  function viewLabel(){
    if(inside){
      change('view',[PanelsTopLeft,Monitor,Tv,Sofa,View][roomView],
        ['沙发观景','电脑工作区','影音墙','阅读区','客厅全景'][roomView]+' (V)')
    }else change('view',[View,PlaneTakeoff,ScanEye][view],['街道视角','俯瞰视角','全景视角'][view]+' (V)')
  }
  function setInside(on){
    inside=on
    auto(false)
    if(on)settings(false)
    get('apartment').setAttribute('aria-pressed',on)
    change('apartment',House,on?'返回室外 (I)':'高层公寓 (I)')
    roomView=0
    viewLabel()
    const task=on&&actions.prepareRoom()
    entering=!!task
    document.body.classList.toggle('entering',entering)
    get('projector').hidden=!on||entering
    if(!task){
      actions.room(on)
      sound.setInside(on)
      return
    }
    // Keep the city interactive. I or Reset cancels the transition, while
    // V can already select a seat before the apartment module is ready.
    task.then(()=>{
      if(!inside||!entering)return
      entering=false
      document.body.classList.remove('entering')
      get('projector').hidden=false
      actions.room(true)
      if(roomView)actions.look(roomView)
      sound.setInside(true)
    }).catch(error=>{
      console.warn('Apartment unavailable',error)
      if(inside)setInside(false)
    })
  }
  get('apartment').onclick=()=>setInside(!inside)
  get('projector').hidden=true
  get('projector').onclick=()=>{
    if(inside&&!entering)get('projector').setAttribute('aria-pressed',actions.project())
  }
  function options(row){
    for(const [id,key] of [['periods','clock'],['conditions','weather']]){
      get(id).hidden=row!==id
      get(key).setAttribute('aria-expanded',row===id)
    }
  }
  for(const [id,key] of [['periods','clock'],['conditions','weather']]){
    get(key).onclick=()=>{
      const open=get(id).hidden
      slider(null);options(open?id:null)
    }
    const list=[...get(id).children]
    list.forEach((el,i)=>{
      el.setAttribute('aria-pressed',!i)
      el.onclick=()=>{
        list.forEach(b=>b.setAttribute('aria-pressed',b===el))
        actions[key](key==='clock'?i-1:el.id)
        if(key==='weather')sound.setWeather(el.id)
      }
    })
  }
  function slider(id){
    options(null)
    activeSlider=activeSlider===id?null:id
    get('adjust').hidden=!activeSlider
    get('light').hidden=activeSlider!=='light'
    get('level').hidden=activeSlider!=='level'
    get('exposure').setAttribute('aria-expanded',activeSlider==='light')
    get('water').setAttribute('aria-expanded',activeSlider==='level')
  }
  function settings(open){
    get('more').hidden=!open
    get('settings').setAttribute('aria-expanded',open)
    if(!open)slider(null)
  }
  function auto(on){
    spin=on
    get('spin').setAttribute('aria-pressed',on)
    actions.rotate(on)
  }
  function camera(n){
    auto(false)
    if(inside)setInside(false)
    view=n
    actions.camera(n)
    viewLabel()
  }
  get('reset').onclick=()=>camera(0)
  get('settings').onclick=()=>settings(get('more').hidden)
  get('spin').onclick=()=>auto(!spin)
  get('view').onclick=()=>inside?indoorView((roomView+1)%5):camera((view+1)%3)
  function indoorView(n){
    auto(false)
    roomView=n
    if(!entering)actions.look(roomView)
    viewLabel()
  }
  get('quality').onclick=()=>{
    quality=(quality+1)%3
    change('quality',Gauge,'画质 · '+['流畅','高清','精细'][quality])
    get('quality').dataset.quality=quality
    actions.quality(quality)
  }
  get('exposure').onclick=()=>slider('light')
  get('water').onclick=()=>slider('level')
  get('light').oninput=e=>actions.exposure(+e.target.value)
  get('level').oninput=e=>actions.water(+e.target.value)
  get('pause').onclick=()=>{
    paused=!paused
    change('pause',paused?Play:Pause,paused?'播放动态效果':'暂停动态效果')
    actions.pause(paused)
  }
  get('audio').onclick=async()=>{
    const on=await sound.toggle()
    change('audio',on?Volume2:VolumeX,on?'关闭环境音':'开启环境音')
  }
  get('expand').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{hide()}
  }
  document.addEventListener('fullscreenchange',()=>{
    change('expand',document.fullscreenElement?Minimize:Maximize,document.fullscreenElement?'退出全屏':'全屏')
  })
  get('capture').onclick=()=>{
    actions.capture(scenarios[current].title)
    change('capture',Check,'保存画面')
    setTimeout(()=>change('capture',Camera,'保存画面'),950)
  }
  const reveal=document.createElement('button')
  reveal.id='reveal';reveal.innerHTML=icon(Focus);reveal.ariaLabel='显示界面'
  document.body.appendChild(reveal)
  function hide(){
    settings(false)
    hud.hidden=!hud.hidden
    reveal.hidden=!hud.hidden
  }
  reveal.hidden=true
  reveal.onclick=get('hide').onclick=hide
  tabs.forEach((t,i)=>{t.onclick=()=>select(i)})
  get('world').addEventListener('dblclick',e=>{
    if(hud.hidden){e.stopImmediatePropagation();hide();return}
    if(inside&&!entering&&actions.seatHit(e))indoorView(1)
  })
  document.addEventListener('pointerdown',e=>{
    if(!get('more').contains(e.target)&&!get('settings').contains(e.target))settings(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const key=e.key.toLowerCase()
    if(key==='escape'){if(hud.hidden)hide();else settings(false)}
    if(e.target.matches('input')&&key.startsWith('arrow'))return
    if(key==='arrowright'||key==='arrowleft'){
      e.preventDefault()
      select(current+(key==='arrowright'?1:-1))
    }
    if(/^[1-8]$/.test(key))select(+key-1)
    if(key==='r')camera(0)
    if(key==='i'&&!e.repeat)setInside(!inside)
    if(key==='p'&&inside&&!e.repeat)get('projector').click()
    if(key==='v'&&!e.repeat)get('view').click()
    if(key==='h')hide()
    if(key===' '&&!e.target.closest('button')){e.preventDefault();get('pause').click()}
  })
  select(0);settings(false);viewLabel()
  return ()=>auto(false)
}
