// From bellwater, run node design/build-town-study.mjs /path/to/visit.html
import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const output=process.argv[2];
if(!output?.endsWith('.html'))throw new Error('Choose an HTML destination.');
const entry=fileURLToPath(new URL('town-study.js',import.meta.url));
const bundle=await build({entryPoints:[entry],bundle:true,write:false,format:'iife',
  target:'es2022',minify:true,legalComments:'none'});
const html=readFileSync(new URL('town-study.html.in',import.meta.url),'utf8');
writeFileSync(output,html.replace('/* BUNDLE */',()=>bundle.outputFiles[0].text));
