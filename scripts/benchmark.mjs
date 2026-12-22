import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
const channel=process.env.BROWSER_CHANNEL||(existsSync('/Applications/Google Chrome.app')?'chrome':undefined)
const br=await chromium.launch({channel,headless:true})
const width=+(process.env.W||1440),height=+(process.env.H||900)
try{
  const page=await br.newPage({viewport:{width,height},deviceScaleFactor:Number(process.env.DPR||2)})
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,500))})
  page.on('pageerror',console.error)
  await page.addInitScript(()=>{
    let seed=9991
    Math.random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  })
  await page.goto(process.env.LOFT_URL||'http://127.0.0.1:5173/')
  await page.waitForFunction(()=>window.preview)
  if(process.argv.includes('--detail'))await page.evaluate(()=>document.querySelector('#quality').click())
  const profile=async(name,action,motion=false)=>{
    console.log(name,await page.evaluate(async ([action,motion])=>{
      const {renderer:r,loft,controls,camera}=preview
      r.info.autoReset=false
      Function(action)()
      const times=[],stats=[]
      let frames=0,start,last,duration
      return new Promise(resolve=>{
        function sample(t){
          if(motion){
            if(loft.enabled)camera.rotateY(.002)
            else {controls.autoRotate=true;controls.autoRotateSpeed=1.01}
          }
          if(!start)start=t
          const age=t-start
          if(age>=1400&&frames>=8){
            times.push(t-last)
            stats.push([r.info.render.calls,r.info.render.triangles])
            if(!duration)duration=t
          }
          frames++;last=t;r.info.reset()
          if(t-duration>=2600&&times.length>=22){
            controls.autoRotate=false
            times.sort((a,b)=>a-b)
            const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length
            const percentile=p=>times[Math.floor(times.length*p)].toFixed(1)
            resolve({fps:+(1000/mean(times)).toFixed(1),ms50:+percentile(.5),ms95:+percentile(.95),
              calls:Math.round(mean(stats.map(s=>s[0]))),triangles:Math.round(mean(stats.map(s=>s[1]))),
              textures:r.info.memory.textures,buffer:r.domElement.width+'x'+r.domElement.height,samples:times.length})
          }else requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
    },[action,motion]))
  }
  await profile('flood','downpour.click()')
  await profile('orbit','reset.click()',true)
  await profile('room','reset.click();apartment.click()')
  await profile('sofa','view.click()')
  await profile('look','preview.loft.view(1)',true)
  await profile('desk','preview.loft.view(2)')
  await profile('snow','apartment.click();reset.click();auto.click();snow.click()')
}finally{await br.close()}
