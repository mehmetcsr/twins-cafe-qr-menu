import {cp, mkdir, rename, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'rolldown';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'pages-dist');
await rm(output,{recursive:true,force:true});
await rm(resolve(root,'.wrangler/deploy'),{recursive:true,force:true});
await mkdir(output,{recursive:true});
await cp(resolve(root,'dist/server'),output,{recursive:true});
await writeFile(resolve(output,'_worker.js'),"export {default} from './index.js';\n");
await rm(resolve(output,'wrangler.json'),{force:true});
await cp(resolve(root,'dist/client'),output,{recursive:true,force:true});
await build({
  input:resolve(output,'_worker.js'),
  external:/^(cloudflare:|node:)/,
  output:{file:resolve(output,'_worker.bundle.js'),format:'esm',codeSplitting:false},
});
await rm(resolve(output,'_worker.js'));
await rename(resolve(output,'_worker.bundle.js'),resolve(output,'_worker.js'));
