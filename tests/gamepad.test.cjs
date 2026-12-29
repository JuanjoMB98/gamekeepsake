const test=require('node:test');
const assert=require('node:assert/strict');
const {GamepadInput,readActions,readInspection}=require('../src/core/gamepad.cjs');
const pad=(pressed=[],axes=[0,0],index=0)=>({index,mapping:'standard',axes,buttons:Array.from({length:17},(_,index)=>({pressed:pressed.includes(index),value:pressed.includes(index)?1:0}))});
test('Standard controller buttons map to catalog controls',()=>{
  assert.deepEqual([...readActions(pad([0,2,3,4,9,13]))],['confirm','flip','view','previous','menu','down']);
  assert.deepEqual([...readActions(pad([],[-.8,0]))],['previous']);
  assert.deepEqual([...readActions(pad([],[.2,.3]))],[]);
});
test('Direction repeats after delay; confirmation fires only once per press',()=>{
  const input=new GamepadInput();
  assert.deepEqual(input.poll(pad(),0),[]);
  assert.deepEqual(input.poll(pad([0,15]),10),['confirm','next']);
  assert.deepEqual(input.poll(pad([0,15]),100),[]);
  assert.deepEqual(input.poll(pad([0,15]),360),['next']);
  assert.deepEqual(input.poll(pad([0,15]),490),['next']);
  assert.deepEqual(input.poll(pad(),500),[]);
  assert.deepEqual(input.poll(pad([0]),510),['confirm']);
});
test('Focus reset and reconnect ignore held buttons until neutral',()=>{
  const input=new GamepadInput();
  assert.deepEqual(input.poll(pad([0]),0),[]);
  assert.deepEqual(input.poll(pad(),10),[]);
  assert.deepEqual(input.poll(pad([0]),20),['confirm']);
  input.reset();
  assert.deepEqual(input.poll(pad([0]),30),[]);
  assert.deepEqual(input.poll(pad(),40),[]);
  assert.deepEqual(input.poll(pad([0]),50),['confirm']);
  assert.deepEqual(input.poll(pad([0],[],1),60),[]);
});

test('Right stick inspection is independent from navigation and applies a dead zone',()=>{
  const centered=pad([],[0,0,.1,.1]);
  assert.deepEqual(readInspection(centered),{x:0,y:0});
  assert.deepEqual([...readActions(pad([],[0,0,1,-1]))],[]);
  assert.deepEqual(readInspection(pad([],[0,0,1,0])),{x:1,y:0});
  const diagonal=readInspection(pad([],[0,0,.8,-.8]));
  assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-10);
  assert.ok(diagonal.x>0&&diagonal.y<0);
  assert.deepEqual([...readActions(pad([11]))],['flip']);
});
