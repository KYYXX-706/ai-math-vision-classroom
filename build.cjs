const fs = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const asset = name => fs.readFileSync(path.join(__dirname, 'node_modules', name))
const pack = require('fflate').zipSync({
  lang: asset('@tesseract.js-data/chi_sim/4.0.0_best_int/chi_sim.traineddata.gz'),
  worker: asset('tesseract.js/dist/worker.min.js'),
  core: asset('tesseract.js-core/tesseract-core-lstm.wasm.js')
})
const data = Buffer.from(pack).toString('base64')
const licenses = ['tesseract.js/LICENSE.md','tesseract.js-core/LICENSE',
  'tesseract.js/dist/worker.min.js.LICENSE.txt','fflate/LICENSE','qrcode/license']
for (const dir of ['web','desktop','tablet']) {
  const js = esbuild.buildSync({
    entryPoints: [dir+'/app.js'], bundle: true, write: false, minify: true, legalComments: 'inline'
  }).outputFiles[0].text
  const html = fs.readFileSync(dir+'/index.html','utf8')
  if (!html.includes('<!--BUNDLE-->')) throw Error('Missing bundle marker in '+dir)
  const insert = '<script id="pack" type="text/plain">'+data+'</script><script>'+
    js.replaceAll('</script','<\\/script')+'</script>'
  fs.writeFileSync(dir+'/board.html',html.replace('<!--BUNDLE-->',()=>insert))
}
esbuild.buildSync({entryPoints:[require.resolve('qrcode')],bundle:true,platform:'node',
  outfile:'tablet/qr.cjs',minify:true,legalComments:'inline'})
fs.writeFileSync('THIRD-PARTY.txt', licenses.map(f=>f+'\n'+asset(f)).join('\n\n'))
