// IGDB application credentials are kept in the main process. No secret is sent
// to the image CDN or renderer. Only exact, non-ambiguous Windows titles match.
class IGDB {
  constructor({fetcher,readBody,normalized,download,credentials}){
    Object.assign(this,{fetcher,readBody,normalized,download,credentials});
    this.token=null;
  }
  async json(url,options){
    const response=await this.fetcher(url,{...options,signal:AbortSignal.timeout(6000),redirect:'error'});
    const bytes=await this.readBody(response,2*1024*1024);
    if(!bytes)throw Error('IGDB no disponible.');
    return JSON.parse(bytes.toString('utf8'));
  }
  async access(clientId,secret){
    if(this.token?.clientId===clientId&&this.token.secret===secret&&this.token.expiry>Date.now())return this.token.value;
    const token=await this.json('https://id.twitch.tv/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:secret,grant_type:'client_credentials'})});
    if(!token.access_token)throw Error('Credenciales IGDB inválidas.');
    this.token={clientId,secret,value:token.access_token,expiry:Date.now()+Math.max(0,Number(token.expires_in)-60)*1000};
    return token.access_token;
  }
  async find(game){
    const {clientId,secret}=this.credentials();
    if(!clientId||!secret)return null;
    const title=String(game.title||'').trim();
    if(!title||title.length>240)return null;
    try{
      const token=await this.access(clientId,secret);
      // JSON quoting prevents title text from injecting Apicalypse expressions.
      const query='search '+JSON.stringify(title)+'; fields name,cover.image_id,platforms; where platforms = (6) & cover != null; limit 30;';
      const games=await this.json('https://api.igdb.com/v4/games',{method:'POST',headers:{'Client-ID':clientId,Authorization:'Bearer '+token,'Content-Type':'text/plain'},body:query});
      if(!Array.isArray(games))return null;
      const matches=games.filter(g=>g.platforms?.includes(6)&&this.normalized(g.name)===this.normalized(title));
      if(matches.length!==1||! /^[a-zA-Z0-9_-]+$/.test(matches[0].cover?.image_id||''))return null;
      return this.download('https://images.igdb.com/igdb/image/upload/t_cover_big_2x/'+matches[0].cover.image_id+'.jpg');
    }catch{return null;}
  }
}
module.exports={IGDB};
