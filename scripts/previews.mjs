// Regenerate the small, first-frame mip levels with ImageMagick 7 (HDRI).
// One request per view avoids dozens of round trips before the first paint.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'

const surface=name=>['albedo','normal','rough'].map(kind=>'maps/'+name+'-'+kind+'.jpg')
const street=[
  'maps/sky.hdr', ...['brick','shops','stone','wave'].map(name=>'maps/'+name+'.jpg'),
  ...['rusty_metal_03','nor_gl','Rough'].map(name=>'vehicles/'+name+'.jpg'),
  ...['brick_wall_006','large_sandstone_blocks','rusty_metal_04','road','concrete','mud','snow','sand'].flatMap(surface)
]
const apartment=[
  ...['albedo','normal','rough'].map(kind=>'timber/oak-'+kind+'.jpg'),
  ...['rough_linen','wool_boucle'].flatMap(surface),
  'maps/white_plaster_rough_02-normal.jpg','maps/white_plaster_rough_02-rough.jpg',
  ...[2,3,5,6,7,8].map(i=>'maps/landscape'+i+'.jpg')
]

mkdirSync('public/preview',{recursive:true})
for(const [name,files] of Object.entries({street,apartment})){
  const pack={}
  for(const file of files){
    const hdr=file.endsWith('.hdr')
    const size=hdr?384:/\/(brick|shops|stone)\./.test(file)?704:
      file.includes('oak-albedo')?640:file.includes('wave')?384:224
    const bytes=execFileSync('magick',['public/'+file,'-strip','-resize',size+'x'+size+'>',
      ...(hdr?['hdr:-']:['-quality','82','jpg:-'])])
    pack['/'+file]='data:'+(hdr?'application/octet-stream':'image/jpeg')+';base64,'+bytes.toString('base64')
  }
  const json=JSON.stringify(pack)
  writeFileSync('public/preview/'+name+'.json',json)
  console.log(name,Math.round(json.length/1024),'KiB')
}
