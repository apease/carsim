const src=require('fs').readFileSync(__dirname + '/../src/app.js','utf8');
const block=src.slice(src.indexOf('const PRESETS = ['),src.indexOf('// ---------- state'));
const {simulate}=require('../src/engine.js');
const PRESETS=eval(block.replace('const PRESETS =','(').replace(/;\s*$/,'')+')');
for(const pr of PRESETS){const r=simulate({...pr.p});const f=r.final;
console.log(pr.id.padEnd(11),r.kind.padEnd(13),r.rearEnd?'rear-end':'', r.impact?`Fit ${(r.impact.fitSpeed/0.44704).toFixed(1)} / truck ${(r.impact.trSpeed/0.44704).toFixed(1)} mph | dV Fit ${r.dvFitMph.toFixed(1)}, truck ${r.dvTrMph.toFixed(1)} | ${r.peakGFit.toFixed(0)} g | Fit: ${r.zoneFit}; truck: ${r.zoneTr} | Fit moves ${(r.fitThrowM*3.281).toFixed(0)} ft, turns ${r.fitRotDeg.toFixed(0)}°; truck ${(r.trThrowM*3.281).toFixed(0)} ft, ${r.trRotDeg.toFixed(0)}°`:'stopped short');}
