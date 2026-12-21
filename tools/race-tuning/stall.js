// How much of the time does a racer effectively stand still? (speed under 25% of its average speed, before it crosses)
const h=require('./harness');
function stall(API,seeds=40){
  const out={};
  for(const mode of ['normal','chaos','insane'])for(const [n,dur] of [[6,20],[12,20]]){
    let frames=0,slow=0,stops=0,racers=0;
    for(let s=1;s<=seeds;s++){
      const desc=API.buildRace(s*7919+n+dur,n,{duration:dur,mode,theme:'street',eventsOn:true});
      const dt=1/60,CHASE=.28,prog=new Array(n).fill(0),done=new Array(n).fill(false),slowRun=new Array(n).fill(0);
      for(let t=dt;t<dur*1.1;t+=dt){
        for(let i=0;i<n;i++)if(!done[i]){
          const target=API.progressAt(desc,i,t);let v=(target-prog[i])/CHASE;if(v<0)v=0;prog[i]+=v*dt;if(prog[i]>=1){prog[i]=1;done[i]=true;}
          const mean=1/desc.racers[i].finishAt;frames++;
          if(t>1.2&&t<desc.racers[i].finishAt-0.5){ if(v<0.25*mean){slow++;slowRun[i]++; } else { if(slowRun[i]>=12)stops++; slowRun[i]=0;} }
        }
      }
      racers+=n;
    }
    out[mode+' n'+n]={'% time standing still':+(100*slow/frames).toFixed(1),'stops (>0.2s) per racer':+(stops/racers).toFixed(2)};
  }
  return out;
}
module.exports={stall};
if(require.main===module){
  const f=require('./current.json');
  console.log('shipped');console.table(stall(h.load(f)));
  console.log('events off (ev=0 kick=0)');console.table(stall(h.load(Object.assign({},f,{ev:0,kick:0}))));
  console.log('wobble off');console.table(stall(h.load(Object.assign({},f,{wob:0}))));
}
