// Hill climbing on the race tuning: mutate a few parameters, keep the change only if the measured score improves.
const h=require('./harness'),fs=require('fs');
const B={evDur:[1,4],slow:[.3,1.2],wslow:[.2,1.2],modeK:[.5,2.5],wobN:[0,1.2],evN:[0,1.2],win:[.82,.9],span:[.06,.16],gap1:[.004,.04],grow:[0,1.5],convStart:[.1,.75],convEnd:[.72,1.0],wob:[.5,1.3],ev:[.6,1.6],kick:[0,.1],kickA:[.35,.8],kickB:[.85,1.0]};
const START=Object.assign({},require('./current.json'),{evDur:2.5,slow:.6,wslow:.6,ev:1.5});
const seedArg=+process.argv[2]||1, iters=+process.argv[3]||150;
let rs=seedArg*99991>>>0;const rnd=()=>{rs=(Math.imul(rs,1664525)+1013904223)>>>0;return rs/4294967296;};
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=rnd();return (u-3)/Math.sqrt(.5);};
const clampP=(k,v)=>!B[k]?v:Math.max(B[k][0],Math.min(B[k][1],v));
let cur=Object.assign({},START);
if(seedArg>1)for(const k in B)cur[k]=clampP(k,START[k]+gauss()*(B[k][1]-B[k][0])*.12);
const SEEDS=14;
let curJ=h.score4(h.load(cur),{seeds:SEEDS}).J;const log=[];
console.log('start',curJ.toFixed(1));
for(let it=1;it<=iters;it++){
  const cand=Object.assign({},cur),keys=Object.keys(B),m=1+(rnd()*2|0),step=Math.max(.04,.25*(1-it/iters));
  for(let j=0;j<m;j++){const k=keys[(rnd()*keys.length)|0];cand[k]=clampP(k,cand[k]+gauss()*(B[k][1]-B[k][0])*step);}
  if(cand.kickB<=cand.kickA+.15)continue;
  const J=h.score4(h.load(cand),{seeds:SEEDS}).J;
  if(J>curJ){cur=cand;curJ=J;log.push([it,+J.toFixed(1)]);if(it%1===0)console.log('it',it,'J',J.toFixed(1),JSON.stringify(Object.fromEntries(Object.entries(cur).map(([k,v])=>[k,+v.toFixed(3)]))));}
}
fs.writeFileSync('result_'+seedArg+'.json',JSON.stringify({J:curJ,tune:cur,log}));
console.log('done',curJ.toFixed(1));
