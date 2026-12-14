import {mkdir,copyFile,readdir} from 'node:fs/promises'
const files={'web/board.html':'index.html','LICENSE':'LICENSE.txt','THIRD-PARTY.txt':'THIRD-PARTY.txt'}
await mkdir('_site',{recursive:true})
for(const [src,dst] of Object.entries(files))await copyFile(src,'_site/'+dst)
if((await readdir('_site')).some(f=>!Object.values(files).includes(f)))throw Error('Unexpected file in _site')
