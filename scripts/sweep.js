const {simulate,PARKED}=require('../src/engine.js');
const base={fitMph:25,truckMph:5,truckAccel:1.6,truckMode:'continue',stopDeg:45,fitBrakes:false,prt:1.5,payload:0,startBack:4};
const vary=JSON.parse(process.argv[2]||'{}'); const [a,b,st]=JSON.parse(process.argv[3]||'[0,10,0.5]');
for (let ts=a; ts<=b+1e-9; ts+=st){
  const r=simulate({...base,...vary,truckStart:ts}); const f=r.final;
  const sec=r.secondary.filter(s=>s.a!=='parked').map(s=>`${s.a}>${PARKED[s.b].type.kind}@${s.speedMph.toFixed(0)}`).join(',');
  console.log(ts.toFixed(2),r.kind.padEnd(13),r.rearEnd?'RE':'  ', r.impact?`vF=${(r.impact.fitSpeed/0.447).toFixed(0)} vT=${(r.impact.trSpeed/0.447).toFixed(1)} dvF=${r.dvFitMph.toFixed(1)} dvT=${r.dvTrMph.toFixed(1)} | ${r.zoneFit} | ${r.zoneTr} | Fit ${(r.fitThrowM*3.28).toFixed(0)}ft ${r.fitRotDeg.toFixed(0)}° tr ${(r.trThrowM*3.28).toFixed(0)}ft ${r.trRotDeg.toFixed(0)}° | ${sec}`:`fitx=${f.fit.x.toFixed(1)} ${sec}`);
}
