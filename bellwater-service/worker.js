import {DurableObject} from 'cloudflare:workers';

const origins = new Set(['https://www.joshcodes.ai', 'https://joshcodes.ai']);
const loginURL = 'https://wine-rack.joshcodes-ai.workers.dev/api/login';
const sessionName = '__Host-bellwater';
const cookie = (value,seconds) => sessionName+'='+value+'; Path=/; Max-Age='+seconds+'; Secure; HttpOnly; SameSite=None; Partitioned';
const encoder = new TextEncoder();
const hex = bytes => Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const digest = async token => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(token))));
const validToken = token => /^[a-f0-9]{64}$/.test(token);
const object = value => value && typeof value==='object' && !Array.isArray(value);

// The durable object represents one player's entire campaign, including both
// towns. Only a digest of a random Bellwater session ever reaches its storage.
export class BellwaterVault extends DurableObject {
  constructor(ctx, env){
    super(ctx,env);
    this.sql=ctx.storage.sql;
    ctx.blockConcurrencyWhile(async()=>{
      this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
      this.sql.exec('CREATE TABLE IF NOT EXISTS campaign (id INTEGER PRIMARY KEY, revision INTEGER, stamp TEXT, savedAt INTEGER, data TEXT)');
    });
  }
  login(id,expires){
    this.sql.exec('DELETE FROM sessions WHERE expires <= ?',Date.now());
    this.sql.exec('INSERT INTO sessions VALUES (?, ?)',id,expires);
    return this.read(id);
  }
  logout(id){
    this.sql.exec('DELETE FROM sessions WHERE id=?',id);
  }
  authorized(id){
    return !!this.sql.exec('SELECT 1 FROM sessions WHERE id=? AND expires>?',id,Date.now()).toArray().length;
  }
  read(id){
    if(!this.authorized(id))return null;
    const [row]=this.sql.exec('SELECT revision,stamp,savedAt,data FROM campaign WHERE id=1');
    return row?{...row,data:JSON.parse(row.data)}:{revision:0,stamp:'',savedAt:0,data:null};
  }
  checkpoint(id,base,stamp,data){
    if(!this.authorized(id))return null;
    // No network await between checking the revision and replacing the row.
    // A client retrying a lost response can acknowledge the original write.
    const [row]=this.sql.exec('SELECT revision,stamp,savedAt,data FROM campaign WHERE id=1');
    if(row?.data===data)return {revision:row.revision,stamp:row.stamp,savedAt:row.savedAt};
    if((row?.revision??0)!==base)return {conflict:true};
    const savedAt=Date.now(),revision=base+1;
    this.sql.exec('INSERT OR REPLACE INTO campaign VALUES (1,?,?,?,?)',revision,stamp,savedAt,data);
    return {revision,stamp,savedAt};
  }
}

class BadRequest extends Error {
  constructor(status){super();this.status=status}
}
async function read(request,max){
  if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')throw new BadRequest(415);
  if(Number(request.headers.get('Content-Length'))>max)throw new BadRequest(413);
  const reader=request.body?.getReader();
  if(!reader)throw new BadRequest(400);
  const decoder=new TextDecoder();
  let size=0,input='';
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    size+=value.byteLength;
    if(size>max){await reader.cancel();throw new BadRequest(413)}
    input+=decoder.decode(value,{stream:true});
  }
  try{return JSON.parse(input+decoder.decode())}
  catch{throw new BadRequest(400)}
}
function validate(data){
  if(!object(data)||!Object.keys(data).some(k=>/^bellwater\.age1\.1(\.second)?$/.test(k)))return false;
  return Object.entries(data).every(([key,value])=>{
    if(key==='bellwater.profile')return value==='1'||value==='2';
    if(!/^bellwater\.(age1\.1|belfry\.4|powerhouse\.(story\.)?1)(\.second)?$/.test(key)||typeof value!=='string')return false;
    try{
      const v=JSON.parse(value);
      return object(v)&&(!key.startsWith('bellwater.age1.')||Number.isInteger(v.seed)&&object(v.age?.results));
    }catch{return false}
  });
}

async function api(request,env){
  const origin=request.headers.get('Origin'),path=new URL(request.url).pathname;
  const headers=new Headers({'Vary':'Origin','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  const send=(data,status=200)=>Response.json(data,{status,headers});
  const error=(status)=>send({error:status},status);
  if(!origins.has(origin))return error(403);
  headers.set('Access-Control-Allow-Origin',origin);
  headers.set('Access-Control-Allow-Credentials','true');
  const save=path==='/api/save';
  if(!save&&path!=='/api/login'&&path!=='/api/logout')return error(404);
  if(request.method==='OPTIONS'){
    headers.set('Access-Control-Allow-Methods',save?'GET, POST':'POST');
    headers.set('Access-Control-Allow-Headers','Content-Type, Authorization');
    headers.set('Access-Control-Max-Age','7200');
    return new Response(null,{status:204,headers});
  }
  if(request.method!=='POST'&&!(save&&request.method==='GET'))return error(405);
  const vault=env.VAULT.getByName('bellwater');
  const value=request.headers.get('Cookie')?.split(/;\s*/).find(s=>s.startsWith(sessionName+'='))?.slice(sessionName.length+1);
  const unauthorized=()=>{
    // Detect browsers which cannot store a partitioned, cross-site cookie.
    headers.set('Set-Cookie',cookie('probe',1800));
    return error(401);
  };
  try{
    if(path==='/api/login'){
      const password=(await read(request,4096))?.password;
      if(typeof password!=='string'||!password.length||password.length>1024)return error(400);
      // Only the existing, rate-limited login route. Never request a sheet,
      // propagate a cellar cookie, or share the game's storage with the cellar.
      const upstreamHeaders=new Headers({'Content-Type':'application/json',Origin:origin});
      const ip=request.headers.get('CF-Connecting-IP');
      if(ip)upstreamHeaders.set('CF-Connecting-IP',ip);
      const auth=await env.CELLAR.fetch(new Request(loginURL,{
        method:'POST',headers:upstreamHeaders,body:JSON.stringify({password}),
        redirect:'manual',signal:AbortSignal.timeout(12000)
      }));
      if(auth.status===401||auth.status===429)return error(auth.status);
      if(auth.status!==200||!auth.headers.get('Set-Cookie')||(await auth.json()).ok!==true)return error(502);
      const token=hex(crypto.getRandomValues(new Uint8Array(32)));
      const tabOnly=value!=='probe'&&!validToken(value);
      const seconds=tabOnly?8*3600:14*86400;
      const record=await vault.login(await digest(token),Date.now()+seconds*1000);
      if(tabOnly)return send({...record,token});
      headers.set('Set-Cookie',cookie(token,seconds));
      return send(record);
    }
    const token=request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]||value;
    if(path==='/api/logout'){
      if(validToken(token))await vault.logout(await digest(token));
      headers.set('Set-Cookie',cookie('',0));
      return send({ok:true});
    }
    if(!validToken(token))return unauthorized();
    const id=await digest(token);
    if(request.method==='GET'){
      const record=await vault.read(id);
      return record?send(record):unauthorized();
    }
    const {revision,stamp='',data}=await read(request,1536*1024)??{};
    if(!Number.isSafeInteger(revision)||revision<0||typeof stamp!=='string'||stamp.length>64||!validate(data))return error(400);
    const ack=await vault.checkpoint(id,revision,stamp,JSON.stringify(data));
    if(!ack)return unauthorized();
    return ack.conflict?error(409):send(ack);
  }catch(e){return error(e instanceof BadRequest?e.status:503)}
}

export default {fetch:api};
