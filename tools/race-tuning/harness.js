// Loads the pure race simulation straight out of index.html (optionally with tweaked constants) and measures race quality.
const fs=require('fs'),vm=require('vm');
const SRC=fs.readFileSync(require('path').join(__dirname,'..','..','index.html'),'utf8');
const a=SRC.indexOf('function mulberry32'), b=SRC.indexOf('/* =====================================================================\n   CAMERA');
const BASE=SRC.slice(a,b);
function load(tune,patches){
  let code=BASE;
  if(tune){const o=Object.assign({win:0.84,span:0.135,gap1:0,grow:0,gmin:0,evDur:1,slow:9,wslow:9,modeK:1,wobN:0,evN:0,convStart:.56,convEnd:.9,wob:1,ev:1,kick:0,kickA:.62,kickB:.97},tune);
    code=code.replace(/const RACE_TUNE=\{[^}]*\};/,'const RACE_TUNE='+JSON.stringify(o)+';');}
  for(const [re,rep] of (patches||[])){ if(!re.test(code)) throw new Error('patch not found '+re); code=code.replace(re,rep); }
  const ctx={Math,console};vm.createContext(ctx);
  vm.runInContext(code+';this.API={buildRace,progressAt,RACE_MODES,RACE_TUNE};',ctx);
  return ctx.API;
}
// replicate the runtime chase integration (60fps) and record crossings + live ranking
function playRace(API,seed,n,dur,mode){
  const desc=API.buildRace(seed,n,{duration:dur,mode,theme:'street',eventsOn:true});
  const dt=1/60, CHASE=0.28;
  const prog=new Array(n).fill(0), crossed=new Array(n).fill(false), crossT=new Array(n).fill(0); const slowRun=new Array(n).fill(0); let stops=0;
  let leader=-1, leadChanges=0, overtakes=0, rank=null, t=0;
  const leaderAt={}; const Wf=desc.racers[desc.order[0]].finishAt; const probes=[.6,.8,.92]; let lateLead=0,lateLeader=-1;
  const maxT=Math.max(dur*1.15,Math.max(...desc.racers.map(r=>r.finishAt))+1.5); let allDone=false;
  while(t<maxT&&!allDone){
    t+=dt; const frac=t/dur;
    for(let i=0;i<n;i++) if(!crossed[i]){
      const target=API.progressAt(desc,i,t);
      let v=(target-prog[i])/CHASE; if(v<0)v=0;
      prog[i]+=v*dt; if(prog[i]>=1){prog[i]=1;crossed[i]=true;crossT[i]=t;}
      {const Fi=desc.racers[i].finishAt;if(!crossed[i]&&t>0.3&&t<Fi-0.1){ if(v<0.25/Fi)slowRun[i]++; else {if(slowRun[i]>=12)stops++; slowRun[i]=0;} }}
    }
    const idx=[...Array(n).keys()].sort((x,y)=>{ if(crossed[x]&&crossed[y])return crossT[x]-crossT[y]; if(crossed[x])return -1; if(crossed[y])return 1; return prog[y]-prog[x];});
    const newRank=new Array(n); idx.forEach((r,p)=>newRank[r]=p+1);
    if(rank){ if(frac>.1&&frac<.95){ for(let i=0;i<n;i++) if(!crossed[i]&&newRank[i]<rank[i]) overtakes++; } }
    rank=newRank;
    if(frac>.15&&frac<.9){ if(leader!==idx[0]){ if(leader!==-1)leadChanges++; leader=idx[0]; } }
    for(const p of probes) if(leaderAt[p]===undefined&&t>=p*Wf) leaderAt[p]=idx[0];
    if(t>=.86*Wf&&t<=Wf){ if(lateLeader!==-1&&lateLeader!==idx[0])lateLead=1; lateLeader=idx[0]; } else if(t>.7*Wf&&t<.86*Wf) lateLeader=idx[0];
    allDone=crossed.every(Boolean);
  }
  const visualOrder=[...Array(n).keys()].sort((x,y)=>crossT[x]-crossT[y]);
  const orderOK=visualOrder.every((v,i)=>v===desc.order[i]);
  const winnerOK=visualOrder[0]===desc.order[0];
  const gap12=n>1?crossT[visualOrder[1]]-crossT[visualOrder[0]]:0;
  const span=crossT[visualOrder[n-1]]-crossT[visualOrder[0]];
  const winner=desc.order[0];
  let energy=0;for(const ev of desc.events)for(const tg of ev.targets)energy+=Math.abs(tg.mag)*ev.dur;energy/=n;
  return {stopsPer:stops/n,energy,orderOK,winnerOK,gap12,span,leadChanges,overtakesPer:overtakes/n,
    lead50:leaderAt[.6]===winner,lead75:leaderAt[.8]===winner,lead90:leaderAt[.92]===winner,lateLead,lastT:Math.max(...crossT)/dur};
}
function evaluate(API,cfg){
  cfg=cfg||{};const configs=cfg.configs||[[2,20],[3,20],[5,20],[8,20],[12,20],[20,20],[6,10],[6,60]];
  const modes=cfg.modes||['normal','chaos'],N=cfg.seeds||60,out={};
  for(const mode of modes)for(const [n,dur] of configs){
    const rs=[];for(let s=1;s<=N;s++)rs.push(playRace(API,s*7919+n*131+dur,n,dur,mode));
    const m=k=>rs.reduce((x,r)=>x+(+r[k]),0)/rs.length, med=k=>{const v=rs.map(r=>r[k]).sort((p,q)=>p-q);return v[v.length>>1];};
    out[mode+' n'+n+' '+dur+'s']={orderOK:m('orderOK'),winnerOK:m('winnerOK'),gap12med:+med('gap12').toFixed(2),spanMed:+med('span').toFixed(2),leadCh:+m('leadChanges').toFixed(2),ovt:+m('overtakesPer').toFixed(2),
      lead50:+m('lead50').toFixed(2),lead75:+m('lead75').toFixed(2),lead90:+m('lead90').toFixed(2),late:+m('lateLead').toFixed(2),lastT:+m('lastT').toFixed(3)};
  }
  return out;
}
module.exports={load,playRace,evaluate};
if(require.main===module){const API=load();const r=evaluate(API,{seeds:40});console.table(r);}

const SUS={2:.6,3:.55,5:.5,8:.42,12:.36,20:.3};
function score(API,opts){
  opts=opts||{};const seeds=opts.seeds||40,off=opts.off||0;
  const configs=[[2,20],[3,20],[5,20],[8,20],[12,20],[20,20],[6,10],[6,30],[6,60]],modes=['normal','chaos','insane'];
  let J=0;const parts={};
  for(const mode of modes)for(const [n,dur] of configs){
    const rs=[];for(let s=1;s<=seeds;s++)rs.push(playRace(API,(s+off)*7919+n*131+dur,n,dur,mode));
    const m=k=>rs.reduce((x,r)=>x+(+r[k]),0)/rs.length;
    const gaps=rs.map(r=>r.gap12).sort((a,b)=>a-b), gap=gaps[gaps.length>>1];
    const wt=(mode==='normal'?1.2:mode==='chaos'?1:.8)*((n===6&&dur!==20)?.6:1);
    let c=0;
    c-=2000*(1-m('orderOK'));c-=2000*(1-m('winnerOK'));
    c-=gap>0.55?(gap-0.55)*7*(n<=5?1.6:1):(gap<0.1?(0.1-gap)*25:0);
    const Lt=(1.6+1.1*Math.log(n))*Math.sqrt(dur/20), lc=m('leadChanges'); c-=2.2*Math.pow((lc-Lt)/Lt,2);
    const Ot=2.2*(1+0.3*Math.log(n/2))*Math.pow(dur/20,.6), ov=m('overtakesPer'); c-=2.2*Math.pow((ov-Ot)/Ot,2);
    const keys=Object.keys(SUS).map(Number),k=keys.reduce((p,q)=>Math.abs(q-n)<Math.abs(p-n)?q:p);
    c-=9*Math.pow(m('lead50')-Math.min(.75,SUS[k]+.2),2);c-=9*Math.pow(m('lead75')-SUS[k],2);
    c-=8*Math.pow(m('lateLead')-.5,2);
    J+=wt*c;parts[mode+n+'_'+dur]=+c.toFixed(2);
  }
  return {J,parts};
}
module.exports.score=score;

// v2: capped per-term penalties, heavier suspense terms, and distinct targets per mode
const MODE_X={normal:{lc:1,ov:1,late:.4,sus:0},chaos:{lc:1.3,ov:1.25,late:.55,sus:-.06},insane:{lc:1.65,ov:1.5,late:.7,sus:-.12}};
function score2(API,opts){
  opts=opts||{};const seeds=opts.seeds||40,off=opts.off||0;
  const configs=[[2,20],[3,20],[5,20],[8,20],[12,20],[20,20],[6,10],[6,30],[6,60]],modes=['normal','chaos','insane'];
  let J=0;const parts={};
  for(const mode of modes)for(const [n,dur] of configs){
    const X=MODE_X[mode];
    const rs=[];for(let s=1;s<=seeds;s++)rs.push(playRace(API,(s+off)*7919+n*131+dur,n,dur,mode));
    const m=k=>rs.reduce((x,r)=>x+(+r[k]),0)/rs.length;
    const gaps=rs.map(r=>r.gap12).sort((a,b)=>a-b), gap=gaps[gaps.length>>1];
    const wt=(mode==='normal'?1.2:1)*((n===6&&dur!==20)?.6:1);
    const cap=(e,mx)=>Math.min(e,mx);
    let c=0;
    c-=2000*(1-m('orderOK'));c-=2000*(1-m('winnerOK'));
    c-=gap>0.55?(gap-0.55)*7*(n<=5?1.6:1):(gap<0.1?(0.1-gap)*25:0);
    const Lt=(1.6+1.1*Math.log(n))*Math.sqrt(dur/20)*X.lc, lc=m('leadChanges'); c-=4*cap(Math.pow((lc-Lt)/Lt,2),1.5);
    const Ot=2.2*(1+0.3*Math.log(n/2))*Math.pow(dur/20,.6)*X.ov, ov=m('overtakesPer'); c-=4*cap(Math.pow((ov-Ot)/Ot,2),1.5);
    const keys=Object.keys(SUS).map(Number),k=keys.reduce((p,q)=>Math.abs(q-n)<Math.abs(p-n)?q:p);
    const s75=Math.max(.15,SUS[k]+X.sus);
    c-=25*Math.pow(m('lead50')-Math.min(.75,s75+.2),2);c-=25*Math.pow(m('lead75')-s75,2);
    c-=30*Math.pow(m('lateLead')-X.late,2);
    J+=wt*c;parts[mode+n+'_'+dur]=+c.toFixed(2);
  }
  return {J,parts};
}
module.exports.score2=score2;

// v3: score2 + explicit distinctness between modes (ratios to Normal measured on the same seeds)
function score3(API,opts){
  opts=opts||{};const seeds=opts.seeds||40,off=opts.off||0;
  const configs=[[2,20],[3,20],[5,20],[8,20],[12,20],[20,20],[6,10],[6,30],[6,60]];
  const RAT={chaos:{lc:1.25,ov:1.25,en:1.8},insane:{lc:1.55,ov:1.5,en:3.2}};
  let J=0;const parts={};
  for(const [n,dur] of configs){
    const M={};
    for(const mode of ['normal','chaos','insane']){
      const rs=[];for(let s=1;s<=seeds;s++)rs.push(playRace(API,(s+off)*7919+n*131+dur,n,dur,mode));
      const m=k=>rs.reduce((x,r)=>x+(+r[k]),0)/rs.length;
      M[mode]={rs,m,lc:m('leadChanges'),ov:m('overtakesPer'),en:m('energy')};
    }
    for(const mode of ['normal','chaos','insane']){
      const X=MODE_X[mode],{rs,m}=M[mode];
      const gaps=rs.map(r=>r.gap12).sort((a,b)=>a-b),gap=gaps[gaps.length>>1];
      const wt=(mode==='normal'?1.2:1)*((n===6&&dur!==20)?.6:1);const cap=(e,mx)=>Math.min(e,mx);
      let c=0;
      c-=2000*(1-m('orderOK'));c-=2000*(1-m('winnerOK'));
      c-=gap>0.55?(gap-0.55)*7*(n<=5?1.6:1):(gap<0.1?(0.1-gap)*25:0);
      const Lt=(1.6+1.1*Math.log(n))*Math.sqrt(dur/20)*X.lc;c-=3*cap(Math.pow((M[mode].lc-Lt)/Lt,2),1.5);
      const Ot=2.2*(1+0.3*Math.log(n/2))*Math.pow(dur/20,.6)*X.ov;c-=3*cap(Math.pow((M[mode].ov-Ot)/Ot,2),1.5);
      const keys=Object.keys(SUS).map(Number),k=keys.reduce((p,q)=>Math.abs(q-n)<Math.abs(p-n)?q:p);
      const s75=Math.max(.15,SUS[k]+X.sus);
      c-=25*Math.pow(m('lead50')-Math.min(.75,s75+.2),2);c-=25*Math.pow(m('lead75')-s75,2);c-=30*Math.pow(m('lateLead')-X.late,2);
      if(mode!=='normal'){const R=RAT[mode];
        c-=14*cap(Math.pow(M[mode].lc/M.normal.lc-R.lc,2),2)+14*cap(Math.pow(M[mode].ov/M.normal.ov-R.ov,2),2)+6*cap(Math.pow(M[mode].en/M.normal.en-R.en,2)/4,2);}
      J+=wt*c;parts[mode+n+'_'+dur]=+c.toFixed(2);
    }
  }
  return {J,parts};
}
module.exports.score3=score3;

// v4: score3 + "constant motion": penalise racers that stand still for >0.2 s
function score4(API,opts){
  const base=score3(API,opts);opts=opts||{};const seeds=Math.max(10,(opts.seeds||40)>>1),off=opts.off||0;
  let pen=0;const allow={normal:0,chaos:.06,insane:.12};
  for(const mode of ['normal','chaos','insane'])for(const [n,dur] of [[3,20],[6,20],[12,20],[6,10],[2,20]]){
    let st=0;for(let s=1;s<=seeds;s++)st+=playRace(API,(s+off)*7919+n*131+dur+77,n,dur,mode).stopsPer;st/=seeds;
    pen+=120*Math.pow(Math.max(0,st-allow[mode]),2)+ (mode==='normal'?30*st:0);
  }
  return {J:base.J-pen,parts:base.parts,pen};
}
module.exports.score4=score4;
