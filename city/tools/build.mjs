// Build an offline distribution without runtime imports, fetch, a dev server or an API key.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=f=>readFileSync(f,'utf8')
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
   const js=read(file).replace(/<\/script/gi,'<\\/script')
   new vm.Script(js,{filename:file})
   return '<script>\n'+js+'\n</script>'
 })
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',html)
console.log('Static release written to dist/index.html')
