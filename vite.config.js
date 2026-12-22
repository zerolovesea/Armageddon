import {defineConfig} from 'vite'

export default defineConfig(({mode})=>{
  // The file exporter embeds a single script, including the optional views.
  if(mode==='offline')return {build:{rollupOptions:{output:{inlineDynamicImports:true}}}}
  let base
  return {plugins:[{
    name:'preload-street',
    apply:'build',
    configResolved(config){base=config.base},
    transformIndexHtml(){
      return [{tag:'link',attrs:{rel:'preload',as:'fetch',crossorigin:'anonymous',
        href:base+'preview/street.json'}}]
    }
  }]}
})
