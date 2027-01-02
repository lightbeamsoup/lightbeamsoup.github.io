// Run with Node 24: node --test emberbell/tests/backend.mjs
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../worker.js";

function fixture() {
  const sql = new DatabaseSync(":memory:");
  const schema = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
  sql.exec(schema);
  sql.exec(schema);
  // D1 subset using SQLite, including atomic batches and row change counts.
  const DB = {
    prepare(statement) {
      const query = sql.prepare(statement);
      return {
        bind: (...args) => ({
          first: () => query.get(...args),
          run: () => ({meta:{changes:query.run(...args).changes}}),
        }),
      };
    },
    batch(ops) {
      sql.exec("BEGIN");
      try {
        const result = ops.map(op => op.run());
        sql.exec("COMMIT");
        return result;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    }
  };

  async function call(path, body = {}, token, headers = {}) {
    const req = new Request("https://example.test/" + path, {
      method:"POST", body:JSON.stringify(body), headers:{
        Origin:"https://www.joshcodes.ai", "Content-Type":"application/json",
        ...(token && {Authorization:"Bearer " + token}), ...headers,
      },
    });
    const response = await worker.fetch(req, {DB});
    assert.equal(response.headers.get("Cache-Control"),"no-store");
    return {status:response.status, ...await response.json()};
  }
  return {DB, sql, call};
}

const login = {name:"Moon-Bell_17", password:"Strawberry scones"};
const buy = revision => ({revision, requestId:crypto.randomUUID(), action:{type:"buy",mat:"iron"}});

test("origin, preflight, bounded requests, missing and bogus sessions", async () => {
  const {DB, call} = fixture();
  const origin = "https://www.joshcodes.ai";
  const res = await worker.fetch(new Request("https://example.test/state", {
    method:"OPTIONS", headers:{origin}
  }), {DB});
  assert.equal(res.status,204);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"),origin);
  assert.match(res.headers.get("Access-Control-Allow-Headers"), /Authorization/);
  assert.equal((await call("guest",{},null,{Origin:"https://other.test"})).status,403);
  assert.equal((await call("guest",{},null,{"Content-Type":"text/plain"})).status,415);
  assert.equal((await call("guest",{foo:"a".repeat(9000)})).status,413);
  assert.equal((await call("state")).status,401);
  assert.equal((await call("state",{},"a".repeat(44))).status,401);
});

test("guests are isolated, upgrade retains progress, multi-device login, names unique, passwords private", async () => {
  const {call, sql} = fixture();
  const a = await call("guest");
  const b = await call("guest");
  assert.equal(a.name,null);
  assert.notEqual(a.token,b.token);
  const advanced = await call("act",buy(0),a.token);
  assert.equal(advanced.status,200);
  assert.equal(advanced.state.mats.iron,a.state.mats.iron+1);
  assert.equal((await call("state",{player:a.token},b.token)).state.mats.iron,b.state.mats.iron);
  const account = await call("register",login,a.token);
  assert.equal(account.status,200);
  assert.deepEqual(account.state, advanced.state);
  assert.equal(account.name,login.name);
  assert.notEqual(account.token,a.token);
  assert.equal((await call("state",{},a.token)).status,401);
  assert.equal((await call("register",login,b.token)).status,409);
  assert.equal((await call("state",{},b.token)).name,null);
  assert.equal((await call("login",{...login,password:"wrong password"})).status,401);
  const otherDevice = await call("login",{...login,name:login.name.toUpperCase()});
  assert.equal(otherDevice.status,200);
  assert.equal(otherDevice.name,account.name);
  assert.notEqual(otherDevice.token,account.token);
  assert.deepEqual(otherDevice.state,advanced.state);
  assert(!JSON.stringify(sql.prepare("SELECT * FROM players").all()).includes(login.password));
  assert(!JSON.stringify(sql.prepare("SELECT * FROM sessions").all()).includes(otherDevice.token));
  assert.deepEqual(Object.keys(otherDevice).sort(),["name","state","token","revision","status","now","message"].sort());
  await call("logout",{},account.token);
  assert.equal((await call("state",{},account.token)).status,401);
  assert.equal((await call("state",{},otherDevice.token)).status,200);
  sql.exec("UPDATE sessions SET expires=0");
  assert.equal((await call("state",{},otherDevice.token)).status,401);
});

test("stale tabs, repeat requests and rejected actions cannot duplicate or corrupt a save", async () => {
  const {call,sql}=fixture();
  const a=await call("guest");
  const body=buy(0);
  const one=await call("act",body,a.token);
  const retry=await call("act",body,a.token);
  assert.deepEqual(retry.state,one.state);
  assert.equal(retry.revision,1);
  assert.equal((await call("act",buy(0),a.token)).status,409);
  assert.equal((await call("act",{...buy(1),action:{type:"nope"}},a.token)).status,400);
  const races=await Promise.all([call("act",buy(1),a.token),call("act",buy(1),a.token)]);
  assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
  assert.equal((await call("state",{},a.token)).state.mats.iron, a.state.mats.iron+2);
  assert.deepEqual(JSON.parse(sql.prepare("SELECT previous_save FROM players").get().previous_save),one.state);
});

test("settle a missed dawn exactly once, retain backup and reject stale action", async t => {
  const {call,sql}=fixture();
  t.mock.timers.enable({apis:["Date"],now:Date.UTC(2026,4,6,23,59)});
  const a=await call("guest");
  const rest=await call("act",{...buy(0),action:{type:"close",trips:[]}},a.token);
  assert.equal(rest.status,200);
  assert.equal(rest.state.closed,true);
  assert.equal(rest.state.dawn,Date.UTC(2026,4,7));
  t.mock.timers.tick(7*86400000);
  assert.equal((await call("act",buy(1),a.token)).status,409);
  const after=await call("state",{},a.token);
  assert.equal(after.state.closed,false);
  assert.equal(after.state.day,2);
  assert.equal(after.state.banked,2);
  assert.equal(after.state.work,6);
  assert.equal(after.revision,2);
  assert.deepEqual((await call("state",{},a.token)).state,after.state);
  assert.deepEqual(JSON.parse(sql.prepare("SELECT last_dawn_save FROM players").get().last_dawn_save),rest.state);
});

test("credential and guest rate limits", async () => {
  const {call,sql}=fixture();
  for (let i=0;i<18;i++) assert.equal((await call("guest")).status,200);
  assert.equal((await call("guest")).status,429);
  for (let i=0;i<12;i++) assert.equal((await call("login",login)).status,401);
  assert.equal((await call("login",login,null,{"CF-Connecting-IP":"127.0.0.2"})).status,429);
  sql.exec("UPDATE limits SET expires=0");
  assert.equal((await call("guest")).status,200);
});

test("large item chronicles survive compression and restore", async () => {
  const {call,sql}=fixture();
  const a=await call("guest");
  const save={...a.state,archive:Array.from({length:1200},(_,i) => ({
    id:i+1, name:crypto.randomUUID(), history:["鍛冶屋 · A blade from the orchard", "Reforged at dawn"]
  }))};
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(save));
  const before=await call("act",buy(0),a.token);
  assert.equal(before.status,200);
  assert.match(sql.prepare("SELECT save FROM players").get().save,/^gzip:/);
  const after=await call("state",{},a.token);
  assert.deepEqual(after.state,before.state);
});

test("a named forge and equipped reforge each use one save revision, including retries", async () => {
  const {call,sql}=fixture();
  const {state,token}=await call("guest");
  state.cleared=2;
  state.mats.cinder=2;
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(state));
  async function once(revision,action) {
    const body={revision,requestId:crypto.randomUUID(),action};
    const result=await call("act",body,token);
    assert.equal(result.status,200,result.error);
    assert.equal(result.revision,revision+1);
    const replay=await call("act",body,token);
    assert.equal(replay.revision,result.revision);
    assert.deepEqual(replay.state,result.state);
    return result.state;
  }
  const blade=await once(0,{type:"craft",rid:0,name:"  Mist "});
  const {id}=blade.items[0];
  assert.equal(blade.items[0].name,"Mist");
  const equipped=await once(1,{type:"equip",hero:0,id});
  const reforge={type:"craft",rid:8,from:id};
  const invalid=await call("act",{...buy(2),action:{...reforge,name:"<invalid>"}},token);
  assert.equal(invalid.status,400);
  assert.deepEqual((await call("state",{},token)).state,equipped);
  const final=await once(2,{...reforge,name:"  Ember Mist "});
  assert.equal(final.items.length,1);
  assert.equal(final.items[0].name,"Ember Mist");
  assert.equal(final.items[0].id,id);
  assert.equal(final.heroes[0].gear.weapon,id);
  assert.equal(final.items[0].history.length,3);
  assert.equal(final.work,state.work-2);
  assert.equal(final.skills.Smithing,2);
  assert.deepEqual((await call("state",{},token)).state,final);
});

test("a guest's named weapon survives the bridge, account upgrade, reforging and dismantling", async t => {
  const {call}=fixture();
  t.mock.timers.enable({apis:["Date"],now:Date.UTC(2026,4,6,23,59)});
  t.mock.method(Math,"random",()=>.4);
  let player=await call("guest");
  async function send(action) {
    const result=await call("act",{action,revision:player.revision,requestId:crypto.randomUUID()},player.token);
    assert.equal(result.status,200,result.error);
    player={...player,...result};
  }
  await send({type:"craft",rid:0,careful:true});
  const {id,q}=player.state.items[0];
  await send({type:"name",id,name:"June's Promise"});
  await send({type:"equip",hero:0,id});
  await send({type:"tutorial"});
  await send({type:"craft",rid:1});
  await send({type:"equip",hero:1,id:player.state.items[1].id});
  await send({type:"close",trips:[{route:1,heroes:[0,1]}]});
  const account=await call("register",login,player.token);
  assert.equal(account.status,200);
  t.mock.timers.tick(59999);
  assert.equal((await call("state",{},account.token)).state.day,1);
  t.mock.timers.tick(1);
  player=await call("login",login);
  assert.equal(player.state.day,2);
  assert.equal(player.state.cleared,2);
  await send({type:"craft",rid:8,from:id});
  const saber=player.state.items.find(i=>i.id===id);
  assert.equal(saber.name,"June's Promise");
  assert(saber.q>=q+4);
  assert.equal(saber.rid,8);
  assert.equal(saber.wins,2);
  assert.equal(saber.firstWearer,"Asa");
  await send({type:"unequip",hero:0,slot:"weapon"});
  await send({type:"dismantle",id});
  const {state}=await call("state",{},account.token);
  assert.equal(state.skills.Dismantling,1);
  assert(!state.items.some(i=>i.id===id));
  const story=state.archive.find(i=>i.id===id);
  assert.equal(story.name,saber.name);
  assert.match(story.history.join(" "),/Orchard Lane.*Toll Bridge.*Reforged.*Dismantled/);
});

test("legacy 05:00 saves settle once at the following midnight across visits", async t => {
  const {call,sql}=fixture();
  const midnight=Date.UTC(2026,4,7);
  t.mock.timers.enable({apis:["Date"],now:midnight-1});
  const a=await call("guest");
  const rest=await call("act",{...buy(0),action:{type:"close",trips:[]}},a.token);
  const old={...rest.state,dawn:midnight+5*3600000};
  delete old.workbench;
  delete old.banked;
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(old));
  const before=await call("state",{},a.token);
  assert.equal(before.state.day,1);
  assert.equal(before.state.dawn,midnight+86400000);
  assert.equal(before.state.workbench,false);
  assert.equal(before.state.banked,0);
  assert.equal(before.state.closed,true);
  assert.deepEqual(before.state.mats,old.mats);
  t.mock.timers.tick(1);
  assert.deepEqual((await call("state",{},a.token)).state,before.state);
  t.mock.timers.tick(86400000-1);
  assert.deepEqual((await call("state",{},a.token)).state,before.state);
  t.mock.timers.tick(1);
  const after=await call("state",{},a.token);
  assert.equal(after.state.day,2);
  assert.equal(after.state.closed,false);
  assert.equal(after.state.mats.iron,old.mats.iron+2);
  assert.equal(after.state.banked,2);
  assert.equal(after.state.work,6);
  t.mock.timers.tick(5*3600000);
  const later=await call("state",{},a.token);
  assert.equal(later.revision,after.revision);
  assert.deepEqual(later.state,after.state);
});

test("a retry preserves the server's exact quality roll even when the client requests a reroll", async t => {
  const {call}=fixture();
  const guest=await call("guest");
  const request={...buy(0),action:{type:"craft",rid:0,q:100,crit:100,luck:999}};
  const rng=t.mock.method(Math,"random",()=>0);
  const first=await call("act",request,guest.token);
  assert.equal(first.status,200);
  assert.equal(first.state.items[0].q,25);
  rng.mock.mockImplementation(()=>.999);
  const retry=await call("act",request,guest.token);
  assert.equal(retry.revision,first.revision);
  assert.deepEqual(retry.state,first.state);
  assert.deepEqual((await call("state",{},guest.token)).state,first.state);
});

test("upgrading an old D1 save is idempotent across requests, restores and missed days", async t => {
  const {call,sql}=fixture();
  t.mock.timers.enable({apis:["Date"],now:Date.UTC(2026,4,6,23,59)});
  const player=await call("guest");
  const old={...player.state,gold:350,work:1,cleared:2};
  delete old.workbench;
  delete old.banked;
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(old));
  const request={...buy(0),action:{type:"upgrade"}};
  const first=await call("act",request,player.token);
  assert.equal(first.status,200);
  assert.equal(first.state.workbench,true);
  assert.equal(first.state.work,2);
  assert.equal(first.state.gold,200);
  const retry=await call("act",request,player.token);
  assert.deepEqual(retry.state,first.state);
  assert.equal(retry.revision,1);
  const again=await call("act",{...buy(1),action:{type:"upgrade"}},player.token);
  assert.equal(again.status,400);
  assert.deepEqual(JSON.parse(sql.prepare("SELECT save FROM players").get().save),first.state);
  const rest=await call("act",{...buy(1),action:{type:"close",trips:[]}},player.token);
  assert.equal(rest.status,200);
  t.mock.timers.tick(8*86400000);
  const after=await call("state",{},player.token);
  assert.equal(after.revision,3);
  assert.equal(after.state.day,2);
  assert.equal(after.state.banked,2);
  assert.equal(after.state.work,7);
  assert.equal(after.state.workbench,true);
  assert.equal(after.state.gold,200);
  assert.deepEqual((await call("state",{},player.token)).state,after.state);
  assert.deepEqual(JSON.parse(sql.prepare("SELECT last_dawn_save FROM players").get().last_dawn_save),rest.state);
});

// Synthetic dispatch generated through ordinary player actions by the pre-coast
// game in e785f4d. Includes a shelf sale, a named heirloom and a pending tower trip.
const towerSave = () => JSON.parse(readFileSync(new URL("legacy-tower.json",import.meta.url),"utf8"));

test("saved coastal dispatch earns the fourth point at dawn and never auto-spends banked XP", async t => {
  const {call,sql}=fixture();
  // A synthetic pre-forest save. No new material keys, highlights or new route prep entries.
  const pending=towerSave();
  pending.cleared=8;
  pending.prep=Array(9).fill(0);
  pending.shelf=[];
  pending.trips=[{route:8,heroes:[0,1],pick:"iron",fallback:"stormglass"}];
  pending.mats.copper=1;
  pending.mats.thread=2;
  for(const [id,rid,enchant] of [[1,16,8],[3,18,9],[8,22,11],[7,29,14]]){
    Object.assign(pending.items.find(it=>it.id===id),{rid,learned:[enchant],enchant,formWins:0});
  }
  Object.assign(pending.heroes[0],{xp:30,points:[3,0]});
  Object.assign(pending.heroes[1],{xp:29,points:[2,1]});
  t.mock.timers.enable({apis:["Date"],now:pending.dawn-1});
  const {token}=await call("guest");
  const raw=JSON.stringify(pending);
  sql.prepare("UPDATE players SET revision=32,save=?").run(raw);
  const read=()=>sql.prepare("SELECT * FROM players").get();
  const row=read();
  const rng=t.mock.method(Math,"random",()=>.7);
  const train=(points,revision)=>call("act",{
    revision,requestId:crypto.randomUUID(),action:{type:"train",hero:0,points}
  },token);
  assert.deepEqual((await call("state",{},token)).state,pending);
  assert.equal((await train([4,0],32)).status,400);
  assert.deepEqual(read(),row);
  assert.equal(rng.mock.callCount(),0);
  t.mock.timers.tick(1);
  const {revision,state}=await call("state",{},token);
  assert.equal(revision,33);
  assert.equal(state.day,pending.day+1);
  assert.equal(state.cleared,9);
  assert.equal(state.closed,false);
  assert.deepEqual(state.heroes.map(h=>h.xp),[32,31]);
  assert.deepEqual(state.heroes.map(h=>h.points),[[3,0],[2,1]]);
  assert.equal(state.report.filter(line=>line.includes("earned a new skill point")).length,2);
  assert.equal(state.mats.stormglass,2);
  assert.equal(state.mats.copper,3);
  assert.equal(state.mats.thread,4);
  assert.equal(state.items[0].name,pending.items[0].name);
  assert.equal(state.items[0].enchant,8);
  assert.equal(read().last_dawn_save,raw);
  t.mock.timers.tick(10*86400000);
  assert.equal((await train([5,0],revision)).status,400);
  assert.deepEqual((await call("state",{},token)).state,state);
  const trained=await train([4,0],revision);
  assert.equal(trained.status,200);
  assert.equal(trained.revision,34);
  assert.deepEqual(trained.state.heroes[0].points,[4,0]);
  assert.equal(trained.state.day,state.day);
  assert.equal(read().last_dawn_save,raw);
  assert.equal(rng.mock.callCount(),1);
});

test("a pre-coast open shop stays byte-for-byte unchanged on read even across missed days", async t => {
  const {call,sql}=fixture();
  const open={...towerSave(),dawn:0,trips:[],closed:false};
  t.mock.timers.enable({apis:["Date"],now:open.created});
  const a=await call("guest");
  const user=await call("register",login,a.token);
  sql.prepare("UPDATE players SET revision=47,save=?,previous_save=?").run(JSON.stringify(open),JSON.stringify(a.state));
  const read=()=>sql.prepare("SELECT * FROM players").get();
  const original=read();
  t.mock.timers.tick(28*86400000);
  const rng=t.mock.method(Math,"random",()=>{throw new Error("Reading a shop must never roll dice")});
  for (const result of [await call("state",{},user.token),await call("login",login)]) {
    assert.equal(result.status,200);
    assert.equal(result.revision,47);
    assert.deepEqual(result.state,open);
  }
  assert.equal(rng.mock.callCount(),0);
  assert.deepEqual(read(),original);
});

test("pending pre-coast tower run and shelf stay frozen until midnight and settle once across devices", async t => {
  const {call,sql}=fixture();
  const pending=towerSave();
  t.mock.timers.enable({apis:["Date"],now:pending.dawn-1});
  const a=await call("guest");
  const user=await call("register",login,a.token);
  const raw=JSON.stringify(pending);
  sql.prepare("UPDATE players SET revision=16,save=?").run(raw);
  const read=()=>sql.prepare("SELECT * FROM players").get();
  const original=read();
  const rng=t.mock.method(Math,"random",()=>.4);
  const other=await call("login",login);
  for (const result of [other,await call("state",{},user.token)]) {
    assert.equal(result.revision,16);
    assert.deepEqual(result.state,pending);
  }
  assert.equal((await call("act",buy(16),user.token)).status,400);
  assert.deepEqual(read(),original);
  assert.equal(rng.mock.callCount(),0);
  t.mock.timers.tick(1);
  // One transaction must win, even if the two requests race.
  const attempts=await Promise.all([user,other].map(p=>call("state",{},p.token)));
  assert.ok(attempts.some(a=>a.status===200));
  assert.ok(attempts.every(a=>[200,409].includes(a.status)));
  const first=await call("state",{},other.token);
  assert.equal(first.revision,17);
  assert.equal(read().last_dawn_save,raw);
  assert.equal(read().previous_save,raw);
  const after=first.state;
  assert.partialDeepStrictEqual(after,{
    day:5,cleared:5,closed:false,dawn:0,work:6,banked:2,gold:57,nextId:11,
    mats:{iron:9,ashwood:8,linen:6,herb:3,cinder:3,silk:4,dew:4,stormglass:1}
  });
  assert.deepEqual(after.trips,[]);
  assert.deepEqual(after.shelf,[]);
  assert.deepEqual(after.heroes.map(h=>h.xp),[10,8]);
  assert.deepEqual(after.heroes.map(h=>h.gear),pending.heroes.map(h=>h.gear));
  assert.deepEqual(after.archive[0],pending.archive[0]);
  assert.equal(after.archive.length,2);
  assert.equal(after.archive[1].id,pending.shelf[0].id);
  const blade=after.items.find(it=>it.id===1);
  assert.partialDeepStrictEqual(blade,{name:"First Star",rid:8,q:49,wins:5,runs:5,firstWearer:"Asa"});
  assert.deepEqual(blade.history.slice(0,-1),pending.items[0].history);
  assert.match(blade.history.at(-1),/Bell Tower · Cleared/);
  t.mock.timers.tick(86400000*3);
  assert.equal((await call("act",buy(16),user.token)).status,409);
  const same=await call("state",{},user.token);
  assert.deepEqual(same.state,after);
  assert.equal(same.revision,17);
  assert.equal(read().last_dawn_save,raw);
});

test("server enforces coastal inheritance, quality consent and idempotence on old gear", async t => {
  const {call,sql}=fixture();
  t.mock.timers.enable({apis:["Date"],now:Date.UTC(2027,0,1,1)});
  t.mock.method(Math,"random",()=>.4);
  const {token}=await call("guest");
  const old=towerSave();
  old.items[0].q=100;
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(old));
  let player=await call("state",{},token);
  const send=(action,revision=player.revision)=>call("act",{action,revision,requestId:crypto.randomUUID()},token);
  const upgrade={type:"craft",rid:16,from:1,confirmLoss:true};
  assert.equal((await send(upgrade)).status,400);
  player=await send({type:"close",trips:[{route:5,heroes:[0,1]}]});
  assert.equal(player.status,200);
  t.mock.timers.tick(86400000);
  player=await call("state",{},token);
  assert.equal(player.state.cleared,6);
  for (const forged of [{confirmLoss:false},{confirmLoss:"true"},{enchant:9},{enchant:[8,9]}]) {
    assert.equal((await send({...upgrade,...forged})).status,400);
  }
  assert.deepEqual((await call("state",{},token)).state,player.state);
  const body={action:{...upgrade,q:100,luck:100,perfect:true},revision:player.revision,requestId:crypto.randomUUID()};
  const fresh=await call("act",body,token);
  assert.equal(fresh.status,200,fresh.error);
  assert.equal(fresh.revision,player.revision+1);
  const blade=fresh.state.items.find(it=>it.id===1);
  assert.equal(blade.rid,16);
  assert.equal(blade.enchant,null);
  assert.deepEqual(blade.learned,[]);
  assert.deepEqual(blade.progress,{0:4,8:2,16:0});
  assert.equal(fresh.state.heroes[0].gear.weapon,blade.id);
  assert.equal(blade.q,84); // Q100 × 80% + four wins since the prior reforge
  assert.equal(fresh.state.work,player.state.work-1);
  assert.equal(fresh.state.mats.stormglass,0);
  assert.deepEqual((await call("act",body,token)).state,fresh.state);
  assert.equal((await send({...upgrade,rid:17})).status,409);
  assert.equal((await send({type:"enchant",id:1,enchant:8},fresh.revision)).status,400);
  const off=await send({type:"focusImprint",id:1,rid:8},fresh.revision);
  assert.equal(off.status,200);
  assert.equal(off.state.items[0].enchant,null);
  assert.equal(off.state.items[0].focus,8);
  assert.equal(off.state.work,fresh.state.work);
  assert.deepEqual((await call("state",{},token)).state,off.state);
});

test("an existing shop can recruit in either order, retry safely and settle two parties once", async t=>{
  const {call,sql}=fixture();
  const midnight=Date.UTC(2027,0,2);
  t.mock.timers.enable({apis:["Date"],now:midnight-1});
  const {token}=await call("guest");
  // A synthetic open, post-Abbey shop in the pre-companion format.
  const old={...towerSave(),cleared:17,closed:false,dawn:0,shelf:[],trips:[]};
  old.items.find(i=>i.id===9).rid=42; // Starlit Veil on Neri for Lune's quest
  Object.assign(old.mats,{moonlace:1,briar:1});
  const raw=JSON.stringify(old);
  sql.prepare("UPDATE players SET revision=42, save=?").run(raw);
  const read=()=>sql.prepare("SELECT * FROM players").get();
  const original=read();
  const state=()=>call("state",{},token);
  const send=(action,revision)=>call("act",{revision,action,requestId:crypto.randomUUID()},token);
  assert.deepEqual((await state()).state,old);
  assert.deepEqual(read(),original);
  const forged={type:"recruit",name:"Sylva",cost:{},xp:99};
  assert.equal((await send({...forged,name:"Asa"},42)).status,400);
  assert.deepEqual(read(),original);
  const once={revision:42,requestId:crypto.randomUUID(),action:{type:"recruit",name:"Lune"}};
  const first=await call("act",once,token);
  assert.equal(first.status,200,first.error);
  assert.equal(first.state.heroes.at(-1).name,"Lune");
  assert.equal(first.state.mats.moonlace,0);
  assert.deepEqual((await call("act",once,token)).state,first.state);
  assert.equal(read().previous_save,raw);
  assert.equal((await send(forged,42)).status,409);
  assert.equal((await send(once.action,43)).status,400);
  const second=await send(forged,43);
  assert.equal(second.status,200,second.error);
  assert.deepEqual(second.state.heroes.map(h=>h.name),["Asa","Neri","Lune","Sylva"]);
  assert.equal(second.state.heroes[3].xp,10);
  assert.equal(second.state.mats.briar,0);
  assert.equal(second.state.mats.herb,0);
  assert.equal(second.state.work,old.work);
  assert.equal(second.state.day,old.day);
  assert.deepEqual(second.state.items,old.items);
  assert.equal((await send({type:"close",trips:[{route:0,heroes:[0,1,2,3]}]},44)).status,400);
  assert.deepEqual((await state()).state,second.state);
  const dispatch=await send({type:"close",trips:[{route:1,heroes:[0,1]},{route:0,heroes:[2,3]}]},44);
  assert.equal(dispatch.status,200,dispatch.error);
  assert.equal(dispatch.state.dawn,midnight);
  assert.equal(dispatch.state.trips.length,2);
  assert.equal((await send(forged,45)).status,400);
  assert.deepEqual((await state()).state,dispatch.state);
  const pending=read();
  const rng=t.mock.method(Math,"random",()=>.4);
  t.mock.timers.tick(1);
  const after=await state();
  assert.equal(rng.mock.callCount(),2);
  assert.equal(after.status,200,after.error);
  assert.equal(after.revision,46);
  assert.equal(after.state.day,old.day+1);
  assert.equal(after.state.closed,false);
  assert.equal(after.state.mats.iron,old.mats.iron+2+3);
  assert.equal(after.state.mats.cinder,old.mats.cinder+2);
  assert.deepEqual(after.state.heroes.map(h=>h.xp),[10,8,12,12]);
  assert.equal(read().last_dawn_save,pending.save);
  assert.deepEqual((await state()).state,after.state);
  assert.equal(rng.mock.callCount(),2);
});

test("Pins sync across devices and a retry cannot charge twice for gilding or supplies", async () => {
  const {call,sql}=fixture();
  const guest=await call("guest");
  const shop=guest.state;
  shop.cleared=3;
  shop.gold=150;
  Object.assign(shop.mats,{iron:0,silk:1,dew:1});
  shop.mastery[6]=1;
  // A prior pin whose current form has five recorded victories.
  shop.items.push({id:shop.nextId++,rid:6,q:40,name:"Wren",history:[],wins:5,formWins:5,runs:5});
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(shop));
  const first=await call("register",login,guest.token);
  const second=await call("login",login);
  const other=await call("guest");
  const send=async (revision,action,token=first.token) => {
    const body={revision,requestId:crypto.randomUUID(),action};
    const reply=await call("act",body,token);
    assert.equal(reply.status,200,reply.error);
    assert.equal(reply.revision,revision+1);
    const retry=await call("act",body,token);
    assert.deepEqual(retry.state,reply.state);
    assert.equal(retry.revision,reply.revision);
    return reply.state;
  };
  const pinned=await send(0,{type:"pin",rid:0});
  assert.deepEqual((await call("state",{},second.token)).state,pinned);
  assert.deepEqual((await call("state",{},other.token)).state,other.state);
  const supplies={type:"supplies",rid:0,cost:6};
  assert.equal((await call("act",{...buy(0),action:supplies},second.token)).status,409);
  const bought=await send(1,supplies,second.token);
  assert.equal(bought.mats.iron,2);
  assert.equal(bought.gold,144);
  assert.equal(bought.work,shop.work);
  const made=await send(2,{type:"craft",rid:14});
  assert.equal((await call("act",{...buy(3),action:{type:"gild",id:made.items[1].id,rid:6}},second.token)).status,400);
  const gilded=await send(3,{type:"gildImprint",id:made.items[0].id,rid:6},second.token);
  assert.equal(gilded.work,shop.work-1);
  assert.equal(gilded.gold,24);
  assert.deepEqual(gilded.items[0].learned,[6]);
  assert.equal(gilded.items[0].enchant,null);
  assert.deepEqual(gilded.items[0].gilded,[6]);
  assert.deepEqual(gilded.pins,[{rid:0}]);
  assert.equal(gilded.day,shop.day);
  assert.deepEqual((await call("state",{},first.token)).state,gilded);
  assert.deepEqual((await call("state",{},other.token)).state,other.state);
});


test("an exchange moves the right gilding and debits once across retries and stale tabs", async () => {
  const {call,sql}=fixture();
  const {token,state}=await call("guest");
  Object.assign(state,{cleared:17,gold:500,nextId:3});
  // Prior-version learned effects. Each gets one free gild which travels with it.
  state.items=[{id:1,rid:38,learned:[0],enchant:0},{id:2,rid:39,learned:[19],enchant:19}]
    .map(x=>({...x,history:[],q:60,formWins:0,wins:0,runs:0}));
  sql.prepare("UPDATE players SET save=?").run(JSON.stringify(state));
  const act=(revision,action)=>({revision,action,requestId:crypto.randomUUID()});
  const gild=await call("act",act(0,{type:"gildImprint",id:2,rid:19}),token);
  assert.equal(gild.status,200);
  assert.equal(gild.state.gold,500);
  const swap={type:"transferImprint",id:1,to:2,rid:0,swap:19,active:19,otherActive:0};
  assert.equal((await call("act",act(1,{...swap,otherActive:undefined}),token)).status,400);
  assert.deepEqual((await call("state",{},token)).state,gild.state);
  const body=act(1,swap);
  const result=await call("act",body,token);
  assert.equal(result.status,200,result.error);
  assert.deepEqual(result.state.items.map(x=>[x.learned,x.enchant,x.gilded,x.freeGild]),
    [[[19],19,[19],[]],[[0],0,[],[0]]]);
  assert.equal(result.state.gold,260);
  assert.equal(result.state.day,state.day);
  assert.equal(result.state.work,state.work);
  assert.deepEqual((await call("act",body,token)).state,result.state);
  assert.equal((await call("act",act(1,swap),token)).status,409);
  const row=sql.prepare("SELECT save,previous_save,revision FROM players").get();
  assert.deepEqual(JSON.parse(row.save),result.state);
  assert.deepEqual(JSON.parse(row.previous_save),gild.state);
  assert.equal(row.revision,2);
});
