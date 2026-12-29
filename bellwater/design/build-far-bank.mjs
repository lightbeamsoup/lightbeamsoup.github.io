// Run from bellwater with node design/build-far-bank.mjs /path/to/far-bank.html
import {readFileSync,writeFileSync} from 'node:fs';
const get=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const output=process.argv[2];
if(!output?.endsWith('.html'))throw new Error('Choose an HTML destination.');
const scripts=['approach-art.js','platform-art.js','relay-art.js','far-bank.mjs','far-bank-ui.js'];
const html=get('far-bank.html.in').replace('/* BUNDLE */',()=>scripts.map(name=>get(name).replace(/^export .*$/m,'')).join('\n'));
writeFileSync(output,html);
