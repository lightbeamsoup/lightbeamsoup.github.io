import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from './campaign.js';
import {prepareBoard,readBoard} from './board.js';
import {companyPages} from './company-ui.js';
import {commandPages} from './command-ui.js';
import {reportPages} from './report-ui.js';
import {serviceReport} from './service-ui.js';
import {readCompany,crewIds} from './company.js';
import {houseIds} from './guild-charters.js';
import {dutyBadge,dutyLink} from './duty-status-ui.js';
import {squadStatus,chapterStatus,operationsSummary} from './operation-status.js';
import {standingOrders,standingQueue} from './standing.js';
import {route} from './industry.js';
import {connectionIds} from './connection.js';

const none=()=>'';
const ui={btn:(id,t,v)=>'<button data-do="'+id+'">'+t+' '+v+'</button>',cols:(a,b)=>a+b,
  heading:(a,b)=>a+b,tag:String,para:String,small:String,esc:String,done:String,training:()=>false,
  stash:none,landscape:'',light:()=>({phase:'morning',season:'spring',weather:'sun'})};
const report=reportPages(ui,{age:none,waiting:none,discovery:none,projectLabel:none,dailyLabel:none,log:none,haulLabel:none});
function town(n){
  const now=Date.UTC(2026,4,12,7);
  const s=Object.assign(fresh(now,57),{wheel:'oak',orin:true,ending:'keeper',machine:'saw',landing:'mill',second:true,
    power:true,board:readBoard()});
  if(n>1)s.car='people';
  for(const k of ['reedbank','forge','survey',...(n>1?route:[]),...(n>2?connectionIds:[])])s.age.results[k]={};
  if(n===2)delete s.age.results.exchange;
  s.company=readCompany({enlisted:['rue','noll','jo','ida','sol','fen','ivo','vela'],
    teams:{crewRiver:['rue','noll'],...(n>=2?{crewRail:['ida','jo'],crewWatch:['mara','tess']}:{}),
      ...(n===3?{crewPost:['ivo','vela'],crewRidge:['sol','fen'],crewSky:['orin','pip']}:{})}});
  prepareBoard(s,now);
  return s;
}

test('Every assignment state has its own glyph and a readable text equivalent',()=>{
  const seen=new Set();
  for(const state of ['working','available','waiting','decision','done','routine']){
    const icon=dutyBadge({state,label:state});
    assert.ok(icon.includes('data-duty="'+state+'"'));
    assert.ok(icon.endsWith(state+'</span>'));
    seen.add(icon.match(/aria-hidden="true">([^<]+)</)[1]);
  }
  assert.equal(seen.size,6);
  const safe=dutyLink('ops-squad-crewRail','Duty',{state:'working',label:'<label>',detail:'<job> & friends'});
  assert.match(safe,/&lt;label&gt;/);
  assert.match(safe,/&lt;job&gt; &amp; friends/);
});

test('The office, roster, squad and chapter show the same jobs without starting any work',()=>{
  for(const age of [1,2,3]){
    const s=town(age),before=structuredClone(s);
    const commands=commandPages(ui),roster=companyPages(ui),office=commands.views.command(s),squads=roster.views.company(s);
    assert.match(office,/data-do="operations"/);
    assert.match(office,/data-do="routes"/);
    assert.match(squads,/Squads & captain orders/);
    assert.equal(office.split('data-do="cmd-team-').length-1,crewIds(s).length);
    for(const id of crewIds(s)){
      const badge=dutyBadge(squadStatus(s,id)),link='data-do="ops-squad-'+id+'"';
      for(const html of [office,squads])assert.ok(html.includes(badge));
      const view=commands.select(s,'cmd-team-'+id),card=roster.select(s,'co-crew-'+id);
      for(const html of [commands.views[view](s),roster.views[card](s)]){
        assert.ok(html.includes(link));
        assert.ok(html.includes(badge));
      }
    }
    if(age===3){
      for(const id of houseIds(s)){
        const action='data-do="ops-house-'+id+'"',banner=commands.select(s,'cmd-house-'+id);
        for(const html of [office,commands.views[banner](s)]){
          assert.ok(html.includes(action));
          assert.ok(html.includes(dutyBadge(chapterStatus(s,id))));
        }
      }
    }else assert.doesNotMatch(office,/cmd-house-/);
    assert.deepEqual(s,before);
  }
});

test('A posting that would overfill a chapter names the paused order before the move',()=>{
  const s=town(3),commands=commandPages(ui);
  s.board.routine={hero:'crewRiver',kind:'flour'};
  s.board.assignments=[{hero:'crewRail',kind:'ore'},{hero:'crewPost',kind:'rescue'}];
  const orders=structuredClone(standingOrders(s));
  const view=commands.select(s,'cmd-team-crewPost');
  assert.match(commands.views[view](s),/Move to Bellwater[^<]+Pauses Rescue for Post Runners/);
  assert.ok(standingQueue(s).every(o=>!o.parked));
  commands.select(s,'cmd-post-home');
  assert.ok(standingQueue(s).find(o=>o.hero==='crewPost').parked);
  assert.deepEqual(standingOrders(s),orders);
});

test('Returning towns get one compact report and the same folded service record',()=>{
  const s=town(3),summary=operationsSummary(s),before=structuredClone(s);
  const html=report.views.report(s,s.board);
  assert.equal(html.includes('class="gmBrief"'),summary.enabled||summary.decisions.length>0);
  assert.equal(html.split('Handled by the guild').length,2);
  assert.doesNotMatch(html,/data-do="ops-squad-/);
  const record=serviceReport(s,ui,true,['High Road · Lesson for Rue','Reedbank · Neighbor exchange']);
  assert.match(record,/<details[^>]*><summary>Handled by the guild.*2 operations<\/summary>High Road · Lesson for RueReedbank · Neighbor exchange/);
  assert.deepEqual(s,before);
});
