// Run after a production web build. Hold large files back to prove that each
// view is interactive before its full-resolution resources have downloaded.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'

const remote=process.env.LOFT_URL
const base=process.env.SITE_BASE||'/'
const channel=process.env.BROWSER_CHANNEL||(existsSync('/Applications/Google Chrome.app')?'chrome':undefined)
const browser=await chromium.launch({channel})
let server
try{
  if(!remote)server=await preview({base,preview:{host:'127.0.0.1',port:4178,strictPort:true}})
  const url=remote||'http://127.0.0.1:4178'+base
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{
    if(m.type()==='error'||/GL_INVALID|WebGL:|Keeping preview/.test(m.text()))errors.push(m.text().slice(0,200))
  })
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url().slice(url.length))})
  const captures=process.argv.includes('--stills')
  if(captures)mkdirSync('output/web',{recursive:true})
  const capture=async name=>{
    if(captures)await page.screenshot({path:'output/web/'+name+'.jpg',quality:94})
  }
  const press=key=>page.keyboard.press(key)
  const wait=ms=>page.waitForTimeout(ms)
  const settled=async(...files)=>{
    await page.waitForFunction(files=>files.every(file=>
      performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/'+file))),files,{timeout:120000})
    await wait(850)
    assert.deepEqual(errors,[])
  }
  const street=Promise.withResolvers(),room=Promise.withResolvers()
  await page.route(/\.(jpg|hdr|glb)$/,async route=>{
    const path=route.request().url()
    if(path.endsWith('.glb'))await room.promise
    else await street.promise
    await route.continue()
  })
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
  await page.waitForSelector('body.ready',{timeout:60000})
  await wait(600)
  await capture('preview')
  assert.ok(requests.includes('preview/street.json'))
  assert.ok(!requests.some(path=>/\.glb|apartment|loft|horde|^sky\/|maps\/(snow|sand|mud)/.test(path)))
  const first=await page.evaluate(()=>performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0))
  console.log('Initial subresources',first,'bytes')
  assert.ok(first<3_000_000)
  await press('i')
  await press('v')
  await page.waitForSelector('body.ready:not(.entering)')
  assert.equal(await page.getAttribute('#apartment','aria-pressed'),'true')
  assert.equal(await page.getAttribute('#view','aria-label'),'电脑工作区 (V)')
  await wait(450)
  await capture('seat')
  await press('i')
  await press('i')
  await wait(400)
  await capture('shell')
  street.resolve()
  room.resolve()
  await settled('maps/road-normal.jpg','bake/desk-sky.jpg','maps/brick.jpg','maps/wave.jpg','timber/oak-albedo.jpg','loft/potted_plant_01.glb','maps/sky.hdr')
  assert.ok(requests.includes('loft/chess_set.glb')&&requests.includes('timber/oak-albedo.jpg'))
  assert.ok(requests.includes('maps/brick.jpg')&&requests.includes('maps/sky.hdr'))
  await capture('furnished')
  await press('i')
  await capture('full')
  await press('3')
  await settled('horde/infected.glb')
  assert.ok(requests.includes('horde/infected.glb'))
  await capture('horde')
  await press('2')
  await settled('maps/snow-normal.jpg')
  await press('5')
  await settled('maps/sand-normal.jpg')
  assert.ok(requests.includes('maps/snow-normal.jpg')&&requests.includes('maps/sand-normal.jpg'))
  await press('1')
  await page.evaluate(()=>{document.getElementById('night').click();document.getElementById('sunset').click()})
  await settled('sky/qwantani_sunset_puresky.hdr')
  assert.ok(requests.some(path=>path.includes('sunset_puresky')))
  await page.setViewportSize({width:390,height:844})
  await press('i')
  await wait(500)
  await capture('portrait')
  assert.deepEqual(errors,[])
  console.log('First frame, room, texture upgrades, crowd, ground, sky and portrait checks passed.')
}finally{
  await browser.close()
  await server?.close()
}
