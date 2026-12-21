// Shipped code, many races: on-screen crossing order must equal the official result order.
const h=require('./harness');const API=h.load();let bad=0,tot=0,worst=1e9;
for(const mode of['normal','chaos','insane'])for(const [n,d] of [[2,10],[2,20],[2,60],[3,10],[3,20],[4,10],[6,20],[8,10],[12,30],[20,10],[20,20],[20,60],[35,10],[35,20]])for(let s=1;s<=120;s++){
 const r=h.playRace(API,s*104729+n*17+d,n,d,mode);tot++;if(!r.orderOK)bad++;worst=Math.min(worst,r.gap12);}
console.log('visual order mismatches:',bad,'/',tot,' smallest first-to-second gap (s):',worst.toFixed(3));
