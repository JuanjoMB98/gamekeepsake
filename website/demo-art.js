const themes=[
  {title:'Deep Signal',sub:'A JOURNEY BELOW',colors:['#081923','#123b49','#6dbbb3'],kind:'ocean'},
  {title:'Afterlight',sub:'THE CITY AT THE EDGE',colors:['#301c2c','#a33c50','#ffbd75'],kind:'city'},
  {title:'Solstice',sub:'THE LONG WAY HOME',colors:['#111b36','#377889','#f0c684'],kind:'planet'},
  {title:'Wild Atlas',sub:'BEYOND THE HORIZON',colors:['#102a23','#426954','#e0bc79'],kind:'mountain'},
  {title:'Phase Shift',sub:'EVERYTHING IN MOTION',colors:['#201936','#633f8c','#dbb8f5'],kind:'abstract'}
];
const W=650,H=918,S=70;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function prng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function cover(theme,index){
  const c=canvas(W,H),ctx=c.getContext('2d'),rand=prng(index+31),[dark,mid,light]=theme.colors;
  const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,dark);g.addColorStop(.58,mid);g.addColorStop(1,dark);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // Original editorial artwork, drawn as layered shapes and subtle grain.
  for(let i=0;i<1200;i++){ctx.globalAlpha=.05+rand()*.16;ctx.fillStyle=rand()>.5?'#fff':'#000';let x=rand()*W,y=rand()*H;ctx.fillRect(x,y,1+rand()*2,1+rand()*2);}
  ctx.globalAlpha=1;
  if(theme.kind==='planet'){
    const sun=ctx.createRadialGradient(330,370,15,330,370,245);sun.addColorStop(0,'#fff0c1');sun.addColorStop(.78,light);sun.addColorStop(1,'#e29c68');ctx.fillStyle=sun;ctx.beginPath();ctx.arc(330,370,230,0,Math.PI*2);ctx.fill();
    for(let i=0;i<7;i++){ctx.fillStyle=['#427a84','#346772','#2d576b','#24465b','#18374c','#152a42','#111d32'][i];ctx.beginPath();ctx.moveTo(0,520+i*43);for(let x=0;x<=W;x+=40)ctx.lineTo(x,520+i*43+Math.sin(x*.008+i)*40+rand()*40);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();}
    ctx.fillStyle='#efe2b8';ctx.fillRect(320,624,10,49);ctx.beginPath();ctx.arc(325,616,8,0,Math.PI*2);ctx.fill();
  }else if(theme.kind==='city'){
    ctx.fillStyle=light;ctx.beginPath();ctx.arc(320,395,195,0,Math.PI*2);ctx.fill();
    for(let i=0;i<30;i++){const x=i*24-20,h=130+rand()*380;ctx.fillStyle=i%2?'#241b32':'#402539';ctx.fillRect(x,750-h,21,h+170);ctx.fillStyle='#f9b37a';for(let j=0;j<h/25;j++)if(rand()>.45)ctx.fillRect(x+5,760-h+j*25,4,7);}
    ctx.strokeStyle='#f6bd86';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,833);ctx.lineTo(330,620);ctx.lineTo(W,833);ctx.stroke();
  }else if(theme.kind==='mountain'){
    ctx.fillStyle=light;ctx.beginPath();ctx.arc(425,310,105,0,Math.PI*2);ctx.fill();
    for(let j=0;j<5;j++){ctx.fillStyle=['#9b9b69','#718566','#456a57','#2f5147','#172e28'][j];ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,490+j*68);for(let x=0;x<=W;x+=72)ctx.lineTo(x,440+j*68+rand()*105);ctx.lineTo(W,H);ctx.fill();}
    for(let i=0;i<30;i++){const x=rand()*W,y=650+rand()*240,r=14+rand()*27;ctx.fillStyle='#142d26';ctx.beginPath();ctx.moveTo(x,y-r*2);ctx.lineTo(x-r,y+r);ctx.lineTo(x+r,y+r);ctx.fill();}
  }else if(theme.kind==='ocean'){
    for(let i=0;i<12;i++){ctx.strokeStyle='rgba(146,221,212,'+(.09+i*.025)+')';ctx.lineWidth=1+i*.7;ctx.beginPath();ctx.ellipse(325,420,70+i*21,40+i*18,-.25,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle=light;ctx.beginPath();ctx.arc(325,420,37,0,Math.PI*2);ctx.fill();ctx.fillStyle=dark;ctx.beginPath();ctx.arc(332,420,29,0,Math.PI*2);ctx.fill();
    for(let i=0;i<120;i++){ctx.fillStyle='rgba(175,235,222,.35)';ctx.beginPath();ctx.arc(rand()*W,rand()*H,rand()*2,0,Math.PI*2);ctx.fill();}
  }else{
    for(let i=0;i<13;i++){ctx.save();ctx.translate(325,445);ctx.rotate(i*.3+Math.PI/8);ctx.strokeStyle=i%3===0?light:'#a982cf';ctx.lineWidth=2+i*.9;ctx.strokeRect(-155-i*5,-155-i*5,310+i*10,310+i*10);ctx.restore();}
    ctx.fillStyle=light;ctx.beginPath();ctx.arc(325,445,58,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 18px system-ui';ctx.letterSpacing='5px';ctx.fillText('G A M E   C O L L E C T I O N',W/2,75);
  ctx.letterSpacing='0px';ctx.font='800 '+(theme.title.length>12?68:86)+'px system-ui';ctx.fillText(theme.title.toUpperCase(),W/2,168,W-48);
  ctx.font='600 17px system-ui';ctx.fillText(theme.sub,W/2,235);
  ctx.font='600 15px system-ui';ctx.fillText('A FICTIONAL GAME · PC',W/2,H-42);
  return c;
}
export function demoGames(){
  return themes.map((theme,i)=>{
    const front=cover(theme,i),back=canvas(W,H),b=back.getContext('2d');
    b.fillStyle=theme.colors[0];b.fillRect(0,0,W,H);b.fillStyle=theme.colors[2];b.font='750 47px system-ui';b.fillText(theme.title.toUpperCase(),45,84,W-90);
    b.drawImage(front,0,270,W,480,45,140,W-90,370);
    b.fillStyle='#eee';b.font='500 23px system-ui';['DISCOVER A NEW WORLD.','Explore, discover and collect.','An original fictional game concept.'].forEach((line,j)=>b.fillText(line,45,585+j*40,W-90));
    b.fillStyle='#dfdfdf';b.fillRect(45,770,W-90,2);b.font='600 17px system-ui';b.fillText('GAMEKEEPSAKE · DEMO COLLECTION',45,823,W-90);
    const wrap=canvas(W*2+S,H),ctx=wrap.getContext('2d');ctx.drawImage(back,0,0);ctx.fillStyle=theme.colors[0];ctx.fillRect(W,0,S,H);ctx.drawImage(front,W+S,0);ctx.save();ctx.translate(W+S/2,H/2);ctx.rotate(Math.PI/2);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 30px system-ui';ctx.fillStyle='#fff';ctx.fillText(theme.title.toUpperCase(),0,0);ctx.restore();
    const disk=canvas(W,W),d=disk.getContext('2d');d.drawImage(front,0,(H-W)/2,W,W,0,0,W,W);
    const frontUrl=front.toDataURL(),backUrl=back.toDataURL(),discUrl=disk.toDataURL();
    return {id:'demo:'+i,title:theme.title,frontUrl,backUrl,discUrl,artwork:{case:wrap.toDataURL(),disc:discUrl}};
  });
}
