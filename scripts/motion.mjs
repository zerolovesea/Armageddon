// Capture the live WebGL canvas on a fixed clock. Requires npm run dev and ffmpeg.
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
const channel=process.env.BROWSER_CHANNEL||(existsSync('/Applications/Google Chrome.app')?'chrome':undefined)
const browser=await chromium.launch({headless:true,channel})
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2/3,reducedMotion:'no-preference'})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const rainy=process.argv.includes('--rain')
const fps=rainy?30:24
const file=fileURLToPath(new URL(rainy?'../output/RainStudy.mp4':'../output/ApartmentTour.mp4',import.meta.url))
const encode=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','-','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','fast','-crf',rainy?'18':'16','-colorspace','bt709','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']})
const end=once(encode,'exit')
try{
  await page.addInitScript(()=>{
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>{
      if(cb.name==='tick'){window.renderFrame=cb;return 0}
      return raf(cb)
    }
  })
  await page.goto(process.env.LOFT_URL||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.preview&&window.renderFrame)
  await page.evaluate(rainy=>{
    const {loft,camera}=window.preview
    const press=id=>document.getElementById(id).click()
    press('quality')
    window.clockTime=performance.now()
    if(rainy){
      press('downpour')
      window.shot=(n,u)=>{
        if(n===0){
          if(!u)window.preview.chooseCamera(1)
          camera.fov=48-3*u
        }else if(n===1){
          if(!u)press('apartment')
          loft.aim([-.712+.31*u,1.34,1.56-.39*u],[-.14,1.,-1.76],67-4*u)
        }else if(n===2){
          if(!u)loft.view(1)
          camera.fov=72-6*u
        }else if(n===3){
          loft.aim([-.36+.087*u,1.41,-2.646-.166*u],[.2,1.19,-4.3],64)
        }else if(n===4){
          if(!u){press('night');press('storm')}
          loft.aim([-.27-.34*u,1.4,-2.8+.4*u],[.15,1.10,-4.29],61)
        }else if(n===5){
          if(!u)loft.view(1)
          camera.fov=68+5*u
        }
        camera.updateProjectionMatrix()
      }
      return
    }
    press('apartment')
    window.shot=(n,u)=>{
      if(n===0){
        if(!u)loft.enter()
        loft.aim([-.83+.52*u,1.334,1.713-.47*u],[-.25+.46*u,1.06,-1.8],68-3*u)
      }else if(n===1){
        if(!u)loft.view(1)
        camera.fov=73-7*u
      }else if(n===2){
        if(!u){press('night');press('storm');loft.view(1)}
        camera.fov=67+6*u
      }else if(n===3){
        if(!u){press('original');press('auto');press('tornado');loft.view(1)}
        camera.fov=73-12*u
      }else if(n===4){
        if(!u){press('impact');loft.enter()}
        loft.aim([-.22-.47*u,1.343,1.65-.77*u],[-.03,1.054,-1.80],68-6*u)
      }else if(n===5){
        if(!u)loft.view(1)
        camera.fov=65+6*u
      }
      camera.updateProjectionMatrix()
    }
  },rainy)
  const segments=rainy?[2.5,2,2.5,4,3,3]:[3,2.5,5.75,2.75,4,2.75]
  for(const [scene,seconds] of segments.entries()){
    console.log('Filming',scene+1)
    const count=Math.round(fps*seconds)
    for(let i=0;i<count;i++){
      const jpg=await page.evaluate(([n,u,h,rainy])=>{
        window.shot(n,u)
        // Jump ahead in the terminal descent between two cuts.
        if(!rainy&&n===5&&!u)for(let i=0;i<65;i++)window.renderFrame(window.clockTime+=75)
        window.renderFrame(window.clockTime+=h)
        return window.preview.renderer.domElement.toDataURL('image/jpeg',.952).split(',')[1]
      },[scene,i/count,1000/fps,rainy])
      if(errors.length)throw Error(errors.join('\n'))
      if(!encode.stdin.write(Buffer.from(jpg,'base64')))await once(encode.stdin,'drain')
    }
  }
}finally{
  encode.stdin.end()
  await browser.close()
}
if((await end)[0])throw Error('MP4 encoding failed')
console.log(file)
