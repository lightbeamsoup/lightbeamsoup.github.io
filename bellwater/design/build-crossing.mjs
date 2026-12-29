// Combine the trial into one offline document, independent of the game.
// From bellwater run node design/build-crossing.mjs /path/to/reedbank.html
import {readFileSync,writeFileSync} from 'node:fs';
const source=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const target=process.argv[2];
if(!target?.endsWith('.html'))throw new Error('Choose a separate .html output file');
const html=source('crossing.html.in')
  .replace('/* ART */',()=>source('bridge.js').replace(/^export /gm,''))
  .replace('/* RULES */',()=>source('../connection-crossing.js').replace(/^export .*$/m,''));
writeFileSync(target,html);
