import {cp, mkdir, rename, rm, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {build} from 'rolldown';

const root=resolve(import.meta.dirname,'..');
const output=resolve(root,'pages-dist');
await rm(output,{recursive:true,force:true});
await rm(resolve(root,'.wrangler/deploy'),{recursive:true,force:true});
await mkdir(output,{recursive:true});
await cp(resolve(root,'dist/server'),output,{recursive:true});
// Wrap the worker so static assets are served from ASSETS binding directly.
// The vinext Hn() function only matches /_next/image, not /_next/static/*, so
// CSS/JS files would 404. This wrapper intercepts static paths first.
const workerEntry = `
import appWorker from './index.js';

const STATIC_PREFIXES = [
  '/_next/static/',
  '/products/',
  '/favicon.',
  '/og.png',
  '/twins-hero',
  '/twins-logo',
  '/manifest.webmanifest',
];

function isStaticAsset(pathname) {
  return STATIC_PREFIXES.some(prefix => pathname.startsWith(prefix));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (isStaticAsset(url.pathname) && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return appWorker.fetch(request, env, ctx);
  }
};
`;
await writeFile(resolve(output,'_worker.js'), workerEntry);
await rm(resolve(output,'wrangler.json'),{force:true});
await cp(resolve(root,'dist/client'),output,{recursive:true,force:true});
await build({
  input:resolve(output,'_worker.js'),
  external:/^(cloudflare:|node:)/,
  output:{file:resolve(output,'_worker.bundle.js'),format:'esm',codeSplitting:false},
});
await rm(resolve(output,'_worker.js'));
await rename(resolve(output,'_worker.bundle.js'),resolve(output,'_worker.js'));
