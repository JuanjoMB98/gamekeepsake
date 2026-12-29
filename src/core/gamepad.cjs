// Controller actions are independent from Electron, WebGL and the DOM.
const BUTTONS={0:'confirm',1:'back',2:'flip',3:'view',4:'info',5:'next',6:'info-refresh',8:'menu',9:'menu',11:'flip',12:'up',13:'down',14:'previous',15:'next'};
const REPEAT=new Set(['previous','next','up','down']);
function readActions(pad){
  const actions=new Set();
  if(!pad||pad.mapping!=='standard')return actions;
  for(const [index,action] of Object.entries(BUTTONS)){
    const button=pad.buttons?.[index];
    if(button?.pressed||button?.value>.5)actions.add(action);
  }
  const x=pad.axes?.[0]||0,y=pad.axes?.[1]||0;
  if(Math.abs(x)>=Math.abs(y)&&Math.abs(x)>.55)actions.add(x<0?'previous':'next');
  else if(Math.abs(y)>.55)actions.add(y<0?'up':'down');
  return actions;
}

function readInspection(pad,deadZone=.18){
  if(!pad||pad.mapping!=='standard')return {x:0,y:0};
  const x=Number(pad.axes?.[2])||0,y=Number(pad.axes?.[3])||0;
  const length=Math.hypot(x,y);
  if(length<=deadZone)return {x:0,y:0};
  const strength=Math.min(1,(length-deadZone)/(1-deadZone));
  return {x:x/length*strength,y:y/length*strength};
}

class GamepadInput {
  constructor({initialDelay=350,repeatInterval=130}={}){
    this.initialDelay=initialDelay;this.repeatInterval=repeatInterval;this.reset();
  }
  reset(){this.held=new Map();this.armed=false;this.index=null;}
  poll(pad,now){
    if(!pad){this.reset();return [];}
    if(this.index!==pad.index){this.reset();this.index=pad.index;}
    const current=readActions(pad),output=[];
    // Require neutral controls after connection/focus; a held confirm must never relaunch.
    if(!this.armed){if(!current.size)this.armed=true;return output;}
    for(const action of this.held.keys())if(!current.has(action))this.held.delete(action);
    for(const action of current){
      if(!this.held.has(action)){
        this.held.set(action,now+this.initialDelay);output.push(action);
      }else if(REPEAT.has(action)&&now>=this.held.get(action)){
        this.held.set(action,now+this.repeatInterval);output.push(action);
      }
    }
    return output;
  }
}
module.exports={GamepadInput,readActions,readInspection};
