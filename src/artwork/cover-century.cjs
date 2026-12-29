const {isCaseRatio}=require('../core/case-layout.cjs');
const ORIGIN='https://www.covercentury.com';
const AGENT='GameLauncher';
const MAX_HTML=2*1024*1024;
const MAX_PAGES=6;
const MAX_CANDIDATES=5;
const DAY=24*60*60*1000;
const wrapRatio=(w,h)=>w>=1000&&h>=650&&isCaseRatio(w,h);

function entities(value){
  return value.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[0-9a-f]+);/gi,m=>{
    const names={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '};
    if(names[m.toLowerCase()])return names[m.toLowerCase()];
    const n=m.toLowerCase().startsWith('&#x')?parseInt(m.slice(3,-1),16):parseInt(m.slice(2,-1),10);
    return n>0&&n<=0x10ffff?String.fromCodePoint(n):m;
  });
}
function anchors(html){
  return [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>/gi)].map(m=>entities(m[1]??m[2]??m[3]));
}
function sameSite(value,base=ORIGIN){
  try{
    const u=new URL(value,base);
    return u.origin===ORIGIN&&!u.username&&!u.password?u:null;
  }catch{return null;}
}
function matchTitle(filename,title,normalized){
  const wanted=normalized(title);
  const name=normalized(filename.replace(/\.(jpe?g|png)$/i,''));
  if(!wanted)return 0;
  if(name===wanted)return 3;
  if(!name.startsWith(wanted+' '))return 0;
  // Only allow technical cover suffixes, never sequel numbers or edition names.
  const suffix=name.slice(wanted.length+1).split(' ');
  const known=new Set(['pc','games','game','dvd','cover','retail','pal','ntsc','custom','english','spanish','es','uk','us','f','d']);
  return suffix.every(t=>known.has(t))?2:0;
}
function listing(html,base,title,normalized){
  const entries=new Map();let next=null;
  const current=new URL(base);
  const letter=current.searchParams.get('l');
  const currentPage=Number(current.searchParams.get('currentpage')||1);
  for(const href of anchors(html)){
    const u=sameSite(href,base);
    if(!u||u.pathname!=='/index.php'||u.searchParams.get('p')!=='pc'||u.searchParams.get('l')!==letter)continue;
    const filename=u.searchParams.get('f');
    if(filename&&/^[^/\\]+\.(?:png|jpe?g)$/i.test(filename)){
      const score=matchTitle(filename,title,normalized);
      if(score)entries.set(u.href,{url:u.href,filename,score});
    }else if(!filename&&Number(u.searchParams.get('currentpage'))===currentPage+1)next=u.href;
  }
  return {entries:[...entries.values()].sort((a,b)=>b.score-a.score),next};
}
function detailImage(html,page,filename){
  const flat=entities(html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' '));
  const size=flat.match(/\bSize\s*:?\s*(\d+)\s*[x×]\s*(\d+)/i);
  if(!size||!wrapRatio(Number(size[1]),Number(size[2])))return null;
  const letter=new URL(page).searchParams.get('l');
  for(const href of anchors(html)){
    const u=sameSite(href,page);if(!u)continue;
    let decoded;try{decoded=decodeURIComponent(u.pathname);}catch{continue;}
    if(decoded==='/covers/pc/'+letter+'/'+filename&&!u.search&&!u.hash)return u.href;
  }
  return null;
}
// Honor applicable robots.txt rules before making any requests.
function robotsRules(body){
  const groups=[];let group=null;let startedRules=false;
  for(const raw of body.split(/\r?\n/)){
    const line=raw.split('#')[0].trim();
    const m=line.match(/^([^:]+):\s*(.*)$/);if(!m)continue;
    const key=m[1].trim().toLowerCase(),value=m[2].trim();
    if(key==='user-agent'){
      if(!group||startedRules){group={agents:[],rules:[]};groups.push(group);startedRules=false;}
      group.agents.push(value.toLowerCase());
    }else if(group&&(key==='allow'||key==='disallow')){
      startedRules=true;if(value)group.rules.push({allow:key==='allow',pattern:value});
    }
  }
  const exact=groups.filter(g=>g.agents.includes(AGENT.toLowerCase()));
  const rules=(exact.length?exact:groups.filter(g=>g.agents.includes('*'))).flatMap(g=>g.rules);
  return url=>{
    const u=new URL(url),target=u.pathname+u.search;
    const matched=rules.filter(r=>{
      const end=r.pattern.endsWith('$'),p=end?r.pattern.slice(0,-1):r.pattern;
      const regex=p.split('*').map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*');
      return new RegExp('^'+regex+(end?'$':'')).test(target);
    }).sort((a,b)=>b.pattern.length-a.pattern.length||Number(b.allow)-Number(a.allow));
    return matched[0]?.allow??true;
  };
}

class CoverCentury {
  constructor({fetcher,readBody,normalized,download}){
    this.fetcher=fetcher;this.readBody=readBody;this.normalized=normalized;this.download=download;
    this.pages=new Map();this.blockedUntil=0;this.robots=null;
  }
  async request(url,limit,signal){
    const res=await this.fetcher(url,{headers:{'User-Agent':AGENT},signal,redirect:'error'});
    if(res.status===401||res.status===403||res.status===429||res.status===503)throw Error('Source unavailable');
    return {res,body:await this.readBody(res,limit)};
  }
  async rules(signal){
    if(this.robots&&this.robots.expires>Date.now())return this.robots.allows;
    const {res,body}=await this.request(ORIGIN+'/robots.txt',128*1024,signal);
    if(res.status!==404&&(!res.ok||!body||!/^text\/plain/i.test(res.headers.get('content-type')||'')))throw Error('Robots unavailable');
    const allows=res.status===404?()=>true:robotsRules(body.toString('utf8'));
    this.robots={allows,expires:Date.now()+DAY};return allows;
  }
  async page(url,signal,allows){
    if(!allows(url))throw Error('Source excludes automated access');
    const cached=this.pages.get(url);if(cached&&cached.expires>Date.now())return cached.html;
    const {res,body}=await this.request(url,MAX_HTML,signal);
    if(!res.ok||!body||!/^text\/html/i.test(res.headers.get('content-type')||''))throw Error('Catalog unavailable');
    const html=body.toString('utf8');
    if(!/Cover Century/i.test(html)||/just a moment|verify (?:that )?you are human|cf-chl-/i.test(html))throw Error('Catalog unavailable');
    if(this.pages.size>=64)this.pages.delete(this.pages.keys().next().value);
    this.pages.set(url,{html,expires:Date.now()+DAY});
    return html;
  }
  async find(game){
    if(this.blockedUntil>Date.now())throw Error('Source cooling down');
    const title=this.normalized(game.title);
    if(!title)return null;
    const letter=/^[a-z]/.test(title)?title[0]:/^\d/.test(title)?'1':null;
    if(!letter)return null;
    const signal=AbortSignal.timeout(9000);
    try{
      const allows=await this.rules(signal);
      let url=ORIGIN+'/index.php?'+new URLSearchParams({l:letter,p:'pc'});
      let tried=0;
      for(let page=0;url&&page<MAX_PAGES&&tried<MAX_CANDIDATES;page++){
        const html=await this.page(url,signal,allows);
        if(!/PC Covers/i.test(html))throw Error('Unexpected catalog');
        const {entries,next}=listing(html,url,game.title,this.normalized);
        for(const entry of entries){
          if(tried++>=MAX_CANDIDATES)break;
          const detail=await this.page(entry.url,signal,allows);
          const image=detailImage(detail,entry.url,entry.filename);
          if(!image||!allows(image))continue;
          const png=await this.download(image,signal);
          if(png)return png;
        }
        url=next;
      }
      return null;
    }catch(error){this.blockedUntil=Date.now()+15*60*1000;throw error;}
  }
}
module.exports={CoverCentury,wrapRatio,matchTitle,listing,detailImage,robotsRules};
