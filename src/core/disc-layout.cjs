// Square PNG. The physical geometry masks the printed annulus.
const DISC_LAYOUT=Object.freeze({
  size:2048, radius:1, hole:.14, frost:.174, matrix:.214, hub:.24, printOuter:.974
});
function isDiscRatio(width,height){
  return Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0&&Math.abs(width/height-1)<=.01;
}
module.exports={DISC_LAYOUT,isDiscRatio};
