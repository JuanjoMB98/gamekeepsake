const {CASE_FACES}=require('../core/case-layout.cjs');

// The front is extracted before the square crop: spine and back must never
// appear on the disc. Use the same normalized UV partition as the DVD case.
function discCrop(width,height,wrap){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)return null;
  const left=wrap?Math.round(width*CASE_FACES.front.offset):0;
  const panelWidth=width-left;
  const size=Math.min(panelWidth,height);
  if(size<1)return null;
  return {x:left+Math.floor((panelWidth-size)/2),y:Math.floor((height-size)/2),width:size,height:size};
}

function discFromCover(cover,createImage){
  if(!cover)return null;
  const dataUrl=typeof cover==='string'?cover:cover.dataUrl;
  if(typeof dataUrl!=='string'||!dataUrl.startsWith('data:image/png;base64,'))return null;
  try{
    const image=createImage(dataUrl);
    if(image.isEmpty())return null;
    const {width,height}=image.getSize();
    if(width>8192||height>8192)return null;
    const region=discCrop(width,height,typeof cover==='string'||cover.type==='wrap');
    if(!region)return null;
    let cropped=image.crop(region);
    if(cropped.isEmpty())return null;
    if(region.width>1024)cropped=cropped.resize({width:1024,height:1024,quality:'best'});
    const png=cropped.toPNG();
    return {type:'derived-disc',provider:'Carátula',dataUrl:'data:image/png;base64,'+png.toString('base64')};
  }catch{return null;}
}
module.exports={discCrop,discFromCover};
