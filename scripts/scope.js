const {simulate,PARKED}=require('../src/engine.js');
const q=JSON.parse(process.argv[2]);
const base={fitMph:25,truckMph:5,truckAccel:1.6,truckMode:'continue',stopInto:3.0,fitBrakes:false,prt:1.5,payload:0,startBack:4,...q};
const [a,b,st]=q.win||[0,10,0.1];
for (let ts=a; ts<=b+1e-9; ts+=st){
  const r=simulate({...base,truckStart:+ts.toFixed(2)});
  if(!r.impact) continue;
  const sec=r.secondary.filter(s=>s.a!=='parked').map(s=>`${s.a}>${PARKED[s.b].type.kind}@${s.speedMph.toFixed(0)}`).join(',');
  console.log(r.inScope?'IN ':'out', JSON.stringify(q), 'ts', ts.toFixed(2), r.kind, `vF=${(r.impact.fitSpeed/0.447).toFixed(1)} vT=${(r.impact.trSpeed/0.447).toFixed(1)} dvF=${r.dvFitMph.toFixed(1)} dvT=${r.dvTrMph.toFixed(1)} fuv=${r.fitLocal.map(x=>x.toFixed(2))} | ${r.zoneFit} | ${r.zoneTr} | Fit ${(r.fitThrowM*3.28).toFixed(0)}ft ${r.fitRotDeg.toFixed(0)}° tr ${(r.trThrowM*3.28).toFixed(0)}ft ${r.trRotDeg.toFixed(0)}° | ${sec}`);
}
