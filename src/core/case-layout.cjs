// Canonical DVD wrap: back | spine | front, no bleed.
const CASE_LAYOUT = Object.freeze({ width:2730, height:1830, panel:1295, spine:140 });
const CASE_RATIO = CASE_LAYOUT.width / CASE_LAYOUT.height;
const CASE_TOLERANCE = 0.01;
const CASE_FACES = Object.freeze({
  back: Object.freeze({ offset:0, width:CASE_LAYOUT.panel/CASE_LAYOUT.width }),
  spine: Object.freeze({ offset:CASE_LAYOUT.panel/CASE_LAYOUT.width, width:CASE_LAYOUT.spine/CASE_LAYOUT.width }),
  front: Object.freeze({ offset:(CASE_LAYOUT.panel+CASE_LAYOUT.spine)/CASE_LAYOUT.width, width:CASE_LAYOUT.panel/CASE_LAYOUT.width })
});
function isCaseRatio(width,height) {
  return Number.isFinite(width) && Number.isFinite(height) && width>0 && height>0 &&
    Math.abs(width/height/CASE_RATIO-1)<=CASE_TOLERANCE;
}
module.exports={ CASE_LAYOUT, CASE_RATIO, CASE_FACES, isCaseRatio };
