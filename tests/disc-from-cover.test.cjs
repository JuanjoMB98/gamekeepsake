const test=require('node:test');
const assert=require('node:assert/strict');
const {discCrop,discFromCover}=require('../src/artwork/disc-from-cover.cjs');

test('DVD artwork extracts only the front and crops a square without distortion',()=>{
  assert.deepEqual(discCrop(2730,1830,true),{x:1435,y:267,width:1295,height:1295});
  const smaller=discCrop(2048,1372,true);
  assert.equal(smaller.x+smaller.width,2048);
  assert.equal(smaller.width,smaller.height);
  assert.deepEqual(discCrop(600,900,false),{x:0,y:150,width:600,height:600});
  assert.equal(discCrop(0,0,false),null);
});

test('derived artwork is a square PNG from the cropped front, with an output size cap',()=>{
  const crops=[],sizes=[];
  const image={isEmpty:()=>false,getSize:()=>({width:2730,height:1830}),crop:region=>{
    crops.push(region);
    return {isEmpty:()=>false,resize:options=>{sizes.push(options);return {toPNG:()=>Buffer.from('test')};}};
  }};
  const result=discFromCover('data:image/png;base64,dGVzdA==',()=>image);
  assert.equal(result.type,'derived-disc');
  assert.equal(result.dataUrl,'data:image/png;base64,dGVzdA==');
  assert.equal(crops[0].x,1435);assert.equal(sizes[0].width,1024);assert.equal(sizes[0].height,1024);
  assert.equal(discFromCover(null,()=>image),null);
});
