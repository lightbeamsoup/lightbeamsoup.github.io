import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {readBoard,prepareBoard} from './board.js';
import {hire,readCompany,seats} from './company.js';
import {commandPages} from './command-ui.js';
import {companyPages} from './company-ui.js';
import {guildRank,chapterOf} from './guild-command.js';
import {patron} from './mastery.js';
import {staffing,predictSquad} from './squad-management.js';
import {route} from './industry.js';
import {connectionIds} from './connection.js';

const join=(...args)=>args.join(' ');
const ui={btn:(id,t,u='',c='',d=false)=>join(d?'disabled':'button',id,t,u,c),
  heading:join,cols:join,tag:join,para:join,small:join,esc:String};
function town(late=true){
  const s=Object.assign(fresh(0,15),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',second:true,
    power:true,car:'people',board:readBoard()});
  for(const key of ['reedbank','forge','survey',...route,...(late?connectionIds:[])])s.age.results[key]={};
  if(!late)delete s.age.results.exchange;
  else Object.assign(s.age.results,{cSignature:{captain:'Jo',deputy:'Vela',authority:true},
    cDesk:{host:'larkspur'},cStation:{dedication:'passage'},cCouncilWatch:{councilHost:'Wren',councilOther:'Leni'}});
  prepareBoard(s,0);
  return s;
}
test('Office notices are earned once. A late Industry save opens the new crew with no automatic controls',()=>{
  const s=town(false),page=commandPages(ui);
  const first=page.views.command(s);
  assert.ok(guildRank(s).unread);
  assert.match(first,/Guildmaster of Bellwater/);
  assert.match(first,/cmd-team-crewWatch/);
  assert.doesNotMatch(first,/cmd-house-|cmd-team-crewPost/);
  assert.equal(page.select(s,'command'),'command');
  assert.ok(!guildRank(s).unread);
  assert.equal(page.select(s,'cmd-team-crewWatch'),'commandSquad');
  assert.doesNotMatch(page.views.commandSquad(s),/cmd-mode-/);
  assert.equal(page.select(s,'cmd-mode-auto'),null);
  s.age.results.exchange={};
  assert.ok(guildRank(s).unread);
  assert.match(page.views.command(s),/High Guildmaster/);
});
test('Back preserves a draft. Apply stores the preview, locks and current seats, and Personal releases control',()=>{
  const s=town(),page=commandPages(ui),id='crewRiver';
  for(const h of ['rue','jo','ida','ivo','vela','sol','fen','noll'])assert.ok(hire(s,h));
  s.company.teams[id]=['rue','jo','ivo'];
  const before=structuredClone(s);
  for(const cmd of ['team-crewRiver','mode-assisted','lock-ivo'])page.select(s,'cmd-'+cmd);
  const restore=page.snapshot();
  page.select(s,'cmd-team-crewSky');
  restore();
  assert.match(page.views.commandSquad(s),/✓ Keep Ivo/);
  const expected=predictSquad(s,id,'assisted',['ivo']);
  assert.deepEqual(s,before);
  page.select(s,'cmd-apply');
  s.company=readCompany(s.company);
  assert.deepEqual(seats(s,id),expected);
  assert.deepEqual(staffing(s,id),{mode:'assisted',locks:['ivo']});
  page.select(s,'cmd-mode-auto');
  page.select(s,'cmd-reset');
  assert.match(page.views.commandSquad(s),/✓ Assisted/);
  page.select(s,'cmd-mode-personal');
  page.select(s,'cmd-apply');
  assert.equal(staffing(s,id).mode,'personal');
  assert.deepEqual(seats(s,id),expected);
});
test('Chapter controls carry forward officers and defaults. A malformed locked posting still uses the home teacher',()=>{
  const page=commandPages(ui),s=town();
  s.company.masters={mara:'storm'};
  s.board.xp.mara=['survey'];
  s.company.fields.mara=16;
  page.select(s,'cmd-house-crossing');
  assert.match(page.views.commandChapter(s),/Wren and Leni/);
  page.select(s,'cmd-house-high');
  assert.match(page.views.commandChapter(s),/Jo and Vela/);
  assert.match(page.views.commandChapter(s),/High Road · Larkspur/);
  for(const key of ['master-mara','focus-timber','team-crewRiver','post-high'])page.select(s,'cmd-'+key);
  assert.equal(chapterOf(s,'crewRiver'),'high');
  assert.equal(patron(s,'crewRiver'),'mara');
  assert.match(page.views.commandSquad(s),/Woodcutting/);
  page.select(s,'cmd-house-high');
  page.select(s,'cmd-focus-none');
  assert.match(page.views.commandChapter(s),/Town priority · Rescue/);
  delete s.age.results.cStation;
  delete s.age.results.cSignature;
  s.company.chapters={home:{master:'mara'}};
  assert.equal(chapterOf(s,'crewRiver'),'home');
  assert.equal(patron(s,'crewRiver'),'mara');
});
test('Welcoming volunteers fills a waiting Auto crew through the Registry. No free cargo or practice',()=>{
  const page=commandPages(ui),roster=companyPages(ui),s=town();
  const stock=[s.flour,s.wood,s.ore,s.board.xp];
  page.select(s,'cmd-team-crewWatch');
  page.select(s,'cmd-mode-auto');
  page.select(s,'cmd-apply');
  roster.select(s,'co-hire-rue');
  assert.deepEqual(seats(s,'crewWatch'),[]);
  roster.select(s,'co-hire-noll');
  assert.deepEqual(seats(s,'crewWatch').sort(),['noll','rue']);
  assert.deepEqual(s.company.fields,{});
  assert.deepEqual([s.flour,s.wood,s.ore,s.board.xp],stock);
  assert.match(s.board.log[0],/Guild roster · Pass Watch/);
});
