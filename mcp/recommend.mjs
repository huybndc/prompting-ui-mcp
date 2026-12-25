import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
import {normalize,scoreSpecimens} from './search.mjs';import {rankCandidates,ageWeight} from './recommend-score.mjs';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const QUERY_LINK_MS=5*60000,REPORT_MIN_OPENS=3,REPORT_APPROVAL_RATIO=.2;
const aliases=[['phong to',['zoom','fullscreen','drag']],['ban do',['map','drag','zoom']],['mat mang',['offline','retry']],['dang tai',['loading','skeleton']],['giu vi tri',['autosave','tree']],['chuot phai',['context menu']],['dan anh',['file','dropzone']]];
export function candidatesFor(query,list){const q=normalize(query);if(!q)return [];const zoom=/phong to|zoom/.test(q),terms=[q,...aliases.filter(([phrase])=>q.includes(phrase)).flatMap(([,terms])=>terms)];const scores=new Map();for(const term of terms)for(const c of scoreSpecimens(term,list))scores.set(c.item.id,Math.max(scores.get(c.item.id)||0,c.score));const max=Math.max(1,...scores.values());return list.filter(i=>scores.has(i.id)).map(item=>{const hay=normalize([item.name,item.nameVi,item.description,...item.keywords].join(' '));let relevance=scores.get(item.id)/max;if(zoom){if(/ban do|map/.test(q)&&item.category==='navigation')return null;if(!/zoom|phong to|phong lon|so do tu duy|quan tinh|keo qua da/.test(hay))return null;relevance=/zoom|phong to|phong lon/.test(hay)?1:/so do tu duy/.test(hay)?.85:.65}return {item,relevance}}).filter(Boolean)}

export function usageEvents(text){const events=[],queries=new Map();for(const line of text.split('\n'))try{const e=JSON.parse(line);if(['ui_search','ui_recommend'].includes(e.tool)&&e.ok!==false&&e.query)queries.set(e.by,{query:e.query,at:Date.parse(e.at)});if(e.tool==='ui_get'&&e.ok!==false&&typeof e.id==='string'){const last=queries.get(e.by);events.push({id:e.id,type:'opened',at:e.at,query:last&&Date.parse(e.at)-last.at>=0&&Date.parse(e.at)-last.at<=QUERY_LINK_MS?last.query:undefined})}}catch{}return events}
function reviewRows(state){
 const merged=new Map();
 // Request supplies scope/fileName; the audit row supplies the same event's action/authorship.
 for(const request of state.requests||[])merged.set(request.id,{...request});
 for(const log of state.log||[]){const request=merged.get(log.id)||{};merged.set(log.id,{...request,...log,fileName:request.fileName??log.fileName,scope:request.scope??log.scope})}
 return [...merged.values()];
}
function isHuman(e,humanLogins){
 if(e.via==='remote')return typeof e.login==='string'&&humanLogins.has(e.login.trim().toLowerCase());
 return e.who==='User'&&(!e.via||e.via==='loopback');
}
const plainName=s=>s.normalize('NFC').replace(/^_Selected-/, '');
const deviceCode=s=>{const m=s.match(/(?:^|\b)(laptop|phone|ipad)-(\d+)(?!\d)/i);return m?m[1].toLowerCase()+'-'+Number(m[2]):null};
export function humanEvents(reviews,files,ids,{humanLogins=[]}={}){
 const allowed=new Set(humanLogins.map(s=>s.trim().toLowerCase())),events=[],seen=new Set(),unlinkedEvents=[];
 for(const [task,state]of Object.entries(reviews.tasks||{}))for(const e of reviewRows(state)){
  if(!isHuman(e,allowed)||!e.at||!e.id||seen.has(e.id))continue;seen.add(e.id);
  const what=e.what||'yêu cầu sửa',type=/bỏ duyệt|từ chối/.test(what)?'rejected':/yêu cầu sửa/.test(what)?'change':/^duyệt/.test(what)?'approved':null;if(!type)continue;
  const code=deviceCode(what),taskWide=e.scope==='task'||/cả việc|cả thư mục|tất cả/.test(what);
  const related=files.filter(f=>f.task===task&&(e.fileName?plainName(f.name)===plainName(e.fileName):code?deviceCode(plainName(f.name))===code:taskWide));
  // Ids stored with the review win: the folder may have changed since.
  const linked=[...new Set([...(e.specimenIds?.length?e.specimenIds:related.filter(f=>type!=='approved'||f.selected).flatMap(f=>f.ids))])].filter(id=>ids.has(id));
  if(!linked.length){unlinkedEvents.push(e);continue}for(const id of linked)events.push({id,type,at:e.at,evidence:e.id});
 }
 return {events,unlinked:unlinkedEvents.length,unlinkedEvents};
}
async function text(file,fallback=''){try{return await fs.readFile(file,'utf8')}catch(e){if(e.code==='ENOENT')return fallback;throw e}}
export async function resolveStudioDir({explicit=process.env.STUDIO_DIR,home=os.homedir(),repoRoot=ROOT}={}){
 if(explicit)return explicit;
 for(const dir of [path.join(repoRoot,'.studio'),path.join(home,'.local/state/prompting')])try{if((await fs.stat(dir)).isDirectory())return dir}catch(e){if(e.code!=='ENOENT')throw e}
 return path.join(repoRoot,'.studio');
}
// Cache only tiny extracted id arrays, never HTML. File stat invalidates edits; bounded for long-lived MCP.
const metadataCache=new Map(),MAX_METADATA_CACHE=512;
async function labFiles(root,known,activeTasks){
 const out=[];if(!activeTasks.size)return out;
 async function walk(dir){
  let entries;try{entries=await fs.readdir(dir,{withFileTypes:true})}catch(e){if(e.code==='ENOENT')return;throw e}
  const rel=path.relative(root,dir).split(path.sep).join('/'),task=createHash('sha256').update(rel).digest('hex').slice(0,16);
  for(const entry of entries){const file=path.join(dir,entry.name);if(entry.isDirectory()){await walk(file);continue}
   if(!activeTasks.has(task)||!entry.isFile()||!entry.name.endsWith('.html'))continue;
   const st=await fs.stat(file),signature=[st.ino,st.size,st.mtimeMs].join(':'),cached=metadataCache.get(file);let explicit;
   if(cached?.signature===signature)explicit=cached.ids;else{
    const html=await fs.readFile(file,'utf8'),meta=html.match(/<meta\s+name=["']prompting-specimens["']\s+content=["']([^"']+)["']/i)?.[1]||'';
    explicit=[...new Set([...meta.split(/[,\s]+/),...[...html.matchAll(/data-specimen-id=["']([^"']+)["']/g)].map(m=>m[1])])];
    metadataCache.set(file,{signature,ids:explicit});if(metadataCache.size>MAX_METADATA_CACHE)metadataCache.delete(metadataCache.keys().next().value);
   }
   // User approves an entire _Selected- folder; a substring or an ancestor above UI Lab is not approval.
   const selected=path.relative(root,file).split(path.sep).some(segment=>segment.startsWith('_Selected-'));
   out.push({task,name:entry.name,selected,ids:explicit.filter(id=>known.has(id))});
  }
 }
 await walk(root);return out;
}
export async function loadEvidence({studioDir,uiLab=process.env.UI_LAB_DIR||path.join(os.homedir(),'Desktop/UI Lab'),catalog,now=Date.now()}={}){
 studioDir=await resolveStudioDir({explicit:studioDir||process.env.STUDIO_DIR});
 const ids=new Set(['specimens','kits','layouts','templates','uiResources'].flatMap(k=>(catalog[k]||[]).map(i=>i.id))),reviews=JSON.parse(await text(path.join(studioDir,'reviews.json'),'{}'));
 // Same human allowlist used by the app's remote write guard; display name may vary by device.
 const auth=JSON.parse(await text(path.join(studioDir,'mockup-auth.json'),'{}')),humanLogins=auth.approvers||auth.proxyLogins||[],allowed=new Set(humanLogins.map(s=>s.trim().toLowerCase()));
 const active=new Set(Object.entries(reviews.tasks||{}).filter(([,state])=>reviewRows(state).some(e=>isHuman(e,allowed)&&ageWeight(e.at,now)>0)).map(([task])=>task));
 const files=await labFiles(uiLab,ids,active),human=humanEvents(reviews,files,ids,{humanLogins});
 return {events:[...usageEvents(await text(path.join(studioDir,'log.jsonl'))),...human.events],unlinked:human.unlinkedEvents.filter(e=>ageWeight(e.at,now)>0).length};
}
/** id -> approvals minus rejections and half of the change requests, fading over the same window as the scores. */
export async function reviewWeights(catalog,opts={}){
 const now=opts.now??Date.now(),{events}=await loadEvidence({...opts,catalog,now}),sign={approved:1,rejected:-1,change:-.5},out=new Map();
 for(const e of events)if(e.type in sign)out.set(e.id,(out.get(e.id)||0)+sign[e.type]*ageWeight(e.at,now));
 return out;
}
export async function recommend(query,opts={}){const catalog=opts.catalog||JSON.parse(await fs.readFile(path.join(ROOT,'mcp/catalog.json'),'utf8')),evidence=opts.events?{events:opts.events,unlinked:0}:await loadEvidence({...opts,catalog}),now=opts.now??Date.now();return {query,trial:true,components:rankCandidates(candidatesFor(query,catalog.specimens),evidence.events,now),unlinkedApprovals:evidence.unlinked,events:evidence.events}}
export function monthlyReport(catalog,events,now,unlinked=0,previousIds=null){const known=new Set(catalog.specimens.map(i=>i.id)),recent=events.filter(e=>known.has(e.id)&&ageWeight(e.at,now)>0),opened=new Map(),approved=new Map(),queries=new Map();for(const e of recent){if(e.type==='opened'){opened.set(e.id,(opened.get(e.id)||0)+1);if(e.query){const q=normalize(e.query);if(!queries.has(q))queries.set(q,[]);queries.get(q).push(e.id)}}if(e.type==='approved')approved.set(e.id,(approved.get(e.id)||0)+1)}const heavy=[...opened].filter(([id,n])=>n>=REPORT_MIN_OPENS&&(approved.get(id)||0)/n<REPORT_APPROVAL_RATIO).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,n])=>id+' '+n+'/'+(approved.get(id)||0));const unseen=catalog.specimens.filter(s=>!opened.has(s.id)&&(!previousIds||!previousIds.includes(s.id))).slice(0,3).map(s=>s.id);const mono=[...queries].filter(([,ids])=>ids.length>=REPORT_MIN_OPENS&&new Set(ids).size===1).slice(0,2).map(([q])=>q);return ['[ui-get ĐANG THỬ] cửa sổ 30 ngày, không gọi AI','Mở nhiều/duyệt ít: '+(heavy.join(', ')||'chưa có'), (previousIds?'Mẫu mới so với báo cáo trước, chưa ai thử: ':'Chưa ai thử (chưa có mốc mới thêm): ')+(unseen.join(', ')||'không có'),'Tương tác chỉ dùng 1 mẫu: '+(mono.join(', ')||'chưa đủ liên kết query'),'Duyệt/sửa chưa nối được component: '+unlinked].join('\n')}

export async function report(opts={}){const catalog=opts.catalog||JSON.parse(await fs.readFile(path.join(ROOT,'mcp/catalog.json'),'utf8')),evidence=await loadEvidence({...opts,catalog}),stateFile=opts.stateFile;const previous=stateFile?JSON.parse(await text(stateFile,'null')):null;const output=monthlyReport(catalog,evidence.events,opts.now??Date.now(),evidence.unlinked,previous?.ids||null);if(stateFile){await fs.mkdir(path.dirname(stateFile),{recursive:true});const tmp=stateFile+'.tmp';await fs.writeFile(tmp,JSON.stringify({ids:catalog.specimens.map(s=>s.id),at:new Date(opts.now??Date.now()).toISOString()}));await fs.rename(tmp,stateFile)}return output}
