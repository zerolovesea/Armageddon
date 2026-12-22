// Start npm run dev, then run node scripts/bake/build.mjs. Requires a C++17
// compiler, ImageMagick and the same Playwright browser as scripts/verify.mjs.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {planes} from './planes.js'

const root=fileURLToPath(new URL('../..',import.meta.url))
const work=await mkdtemp(join(tmpdir(),'loft-bake-'))
const bin=join(work,'trace'),mesh=join(work,'scene.bin')
const shell=process.argv.includes('--shell')
const out=join(root,shell?'public/preview':'public/bake')
const start=Date.now()

async function exportMesh(){
  const channel=process.env.BROWSER_CHANNEL||(existsSync('/Applications/Google Chrome.app')?'chrome':undefined)
  const browser=await chromium.launch({headless:true,channel})
  try{
    const page=await browser.newPage({viewport:{width:320,height:240}})
    page.on('pageerror',console.error)
    page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
    // Allow a clean rebuild even if none of the previous maps exist.
    await page.route('**/src/roomOcclusion.js*',route=>route.fulfill({
      contentType:'text/javascript',body:'export async function applyOcclusion(){}'
    }))
    if(shell)await page.addInitScript(()=>{window.__bakeShell=true})
    await page.goto(process.env.LOFT_URL||'http://127.0.0.1:5173/')
    await page.waitForFunction(()=>window.preview?.loft?.scene)
    // Local binary upload via an intercepted request avoids large arrays of
    // serialised JS numbers. No mesh data is sent to an external server.
    await page.route('**/__bake__',async route=>{
      await writeFile(mesh,route.request().postDataBuffer())
      await route.fulfill({status:204})
    })
    const stats=await page.evaluate(async()=>{
      const scene=window.preview.loft.scene
      window.preview.loft.roll?.(0,false)
      const root=scene.children.find(o=>o.isGroup)
      root.updateWorldMatrix(true,true)
      const inv=root.matrixWorld.clone().invert(), shapes=[]
      const receivers=new Set()
      let count=0
      root.traverseVisible(o=>{
        if(!o.isMesh||o.material.transparent||o.material.opacity<.99)return
        if(o.material.userData?.aoPlane)receivers.add(o.material.userData.aoPlane)
        const geometry=o.geometry, attr=geometry.attributes.position
        const n=geometry.index?.count??attr.count
        const frame=inv.clone().multiply(o.matrixWorld)
        if(o.isInstancedMesh)throw Error('Expand instanced meshes before baking')
        shapes.push({frame,n,attr,index:geometry.index})
        count+=n
      })
      const packed=new Float32Array(count*3),point=root.position.clone()
      let cursor=0
      for(const {frame,n,attr,index} of shapes){
        for(let i=0;i<n;i++){
          point.fromBufferAttribute(attr,index?index.getX(i):i).applyMatrix4(frame)
          point.toArray(packed,cursor)
          cursor+=3
        }
      }
      await fetch('/__bake__',{method:'POST',body:packed})
      return {triangles:count/3,receivers:[...receivers],origin:root.position.toArray()}
    })
    console.log(stats)
  }finally{await browser.close()}
}

try{
  execFileSync(process.env.CXX||'clang++',['-std=c++17','-pthread','-O3','-march=native',
    join(root,'scripts/bake/trace.cpp'),'-o',bin],{stdio:'inherit'})
  await exportMesh()
  const samples=Number(process.env.BAKE_SAMPLES||96)
  const scale=Number(process.env.BAKE_SCALE||(shell?.56:1.35))
  const frames=Object.entries(planes).map(([name,{origin,u,v,n}])=>{
    const px=({desk:400,coffee:400,floor:126,rug:126}[name]??97)*scale
    return [name,Math.round(px*Math.hypot(...u)),Math.round(px*Math.hypot(...v)),...origin,...u,...v,...n].join(' ')
  })
  execFileSync(bin,[mesh,String(samples)],{cwd:work,input:frames.join('\n'),stdio:['pipe','inherit','inherit']})
  await mkdir(out,{recursive:true})
  const shadows={}
  for(const key of Object.keys(planes))for(const name of [key,key+'-sky']){
    const args=[join(work,name+'.pgm'),'-quality']
    if(shell){
      const bytes=execFileSync('magick',[...args,'88','jpg:-'])
      shadows['/bake/'+name+'.jpg']='data:image/jpeg;base64,'+bytes.toString('base64')
    }else execFileSync('magick',[...args,'96',join(out,name+'.jpg')])
  }
  if(shell)await writeFile(join(out,'shadows.json'),JSON.stringify(shadows))
  console.log('Visibility baked in',((Date.now()-start)/1000).toFixed(1),'s')
}finally{
  await rm(work,{recursive:true,force:true})
}
