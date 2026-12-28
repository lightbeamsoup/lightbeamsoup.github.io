// Run from a clean release worktree after fetching origin/main. This never
// pushes, touches the Worker or needs production data.
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trimEnd();
function stop(reason){
  console.error(reason);
  process.exit(1);
}

const base=git('rev-parse','--verify','origin/main');
const head=git('rev-parse','HEAD');
if(base===head)stop('No new commits to publish.');
if(git('merge-base',base,head)!==base)stop('The release is missing updates from main.');
if(git('status','--porcelain'))stop('Check the uncommitted changes in the release worktree.');

// Check individual commits too, including changes later reverted and both
// sides of moves. A net diff alone can miss unrelated work in the range.
for(const commit of git('rev-list',base+'..'+head).split('\n')){
  const paths=git('diff-tree','--root','-m','-r','--no-commit-id','--no-renames','--name-only','-z',commit);
  const other=paths.split('\0').filter(name=>name&&!name.startsWith('bellwater/'));
  if(other.length)stop('Outside Bellwater in '+commit+'\n'+other.join('\n'));
}
console.log(git('diff','--stat',base,head));
execFileSync('git',['diff','--check',base,head],{cwd,stdio:'inherit'});
const tests=readdirSync(cwd+'bellwater').filter(name=>name.endsWith('.test.js')).sort();
if(!tests.length)stop('No Bellwater tests found.');
execFileSync(process.execPath,['--test','--test-isolation=none',...tests],{cwd:cwd+'bellwater',stdio:'inherit'});
console.log('Checked Bellwater release '+head+' against '+base+'.');
