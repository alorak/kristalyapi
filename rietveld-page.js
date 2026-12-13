export function mountRietveldP0(anchor,getInput){
 const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
 const panel=el('details');panel.id='rietveldP0';panel.className='xrd-match-panel';
 const hint=el('p','Deneysel / experimental: yalnız ölçek ve sabit arka plan fit edilir. Hücre, atomlar ve pik genişliği sabittir. CrysFML08 WASM henüz bağlı değil. / Fixed structure; WASM not installed.');hint.className='hint';
 const actions=el('div');actions.className='actionrow';
 const run=el('button','Profil uyumu / Fit'),stop=el('button','Durdur / Stop'),save=el('button','CSV');
 run.type=stop.type=save.type='button';stop.disabled=save.disabled=true;actions.append(run,stop,save);
 const status=el('p','Ölçüm CSV yükleyin ve dalga boyu uyumunu doğrulayın.');status.className='hint';status.setAttribute('role','status');
 const canvas=el('canvas');canvas.width=640;canvas.height=250;canvas.style.width='100%';canvas.hidden=true;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Observed, calculated and difference profiles');
 const legend=el('p','Mavi / blue: observed · kırmızı / red: calculated · gri / gray: difference (independent scale)');legend.className='hint';legend.hidden=true;
 panel.append(el('summary','Rietveld P0 · Sabit profil uyumu / Fixed-profile fit'),hint,actions,status,canvas,legend);anchor.after(panel);
 let worker=null,snapshot=null,result=null;
 function finish(){worker?.terminate();worker=null;run.disabled=false;stop.disabled=true;}
 function clear(){snapshot=result=null;save.disabled=true;canvas.hidden=legend.hidden=true;}
 function plot(){
  const ctx=canvas.getContext('2d');if(!ctx)return;
  canvas.hidden=legend.hidden=false;
  const rows=snapshot.observed,lo=rows[0].angle,hi=rows.at(-1).angle;
  let max=1,dmax=1;rows.forEach((r,i)=>{max=Math.max(max,r.intensity,result.calculated[i]);dmax=Math.max(dmax,Math.abs(result.difference[i]));});
  ctx.fillStyle='#fff';ctx.fillRect(0,0,640,250);
  function line(color,fn,y0,amp,norm){
   ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();
   for(let i=0;i<rows.length;i++){
    const x=12+(rows[i].angle-lo)/(hi-lo)*616,y=y0-amp*fn(i)/norm;
    if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }ctx.stroke();
  }
  line('#2563eb',i=>rows[i].intensity,174,160,max);
  line('#dc2626',i=>result.calculated[i],174,160,max);
  line('#64748b',i=>result.difference[i],216,27,dmax);
 }
 run.onclick=()=>{
  clear();
  try{
   snapshot=getInput();status.textContent='Hesaplanıyor / Fitting local snapshot…';
   worker=new Worker(new URL('./rietveld-worker.js',import.meta.url),{type:'module'});
   run.disabled=true;stop.disabled=false;
   worker.onmessage=({data})=>{
    finish();if(!data.ok){status.textContent=data.error;clear();return;}
    result=data.result;
    status.textContent='Rwp '+result.rwp.toFixed(3)+'% · Rp '+result.rp.toFixed(3)+'% · scale '+result.scale.toPrecision(5)+' · background '+result.background.toPrecision(5)+' · '+result.points+' points · fixed-profile snapshot'+(result.atBoundary?' · parameter at boundary':'');
    save.disabled=false;plot();
   };
   worker.onerror=()=>{finish();clear();status.textContent='Worker error / Hesaplama hatası.';};
   worker.postMessage({observed:snapshot.observed,model:snapshot.model});
  }catch(error){finish();clear();status.textContent=String(error.message||error);}
 };
 stop.onclick=()=>{finish();clear();status.textContent='İptal edildi / Cancelled.';};
 save.onclick=()=>{
  if(!result||!snapshot)return;
  const lines=['# P0 fixed-profile only; not full Rietveld refinement','# weights=1/max(1,observed); scale='+result.scale+'; background='+result.background+'; Rwp='+result.rwp+'; Rp='+result.rp,'# observed_sha256='+snapshot.sha256,'2theta_deg,observed,calculated,difference'];
  snapshot.observed.forEach((r,i)=>lines.push([r.angle,r.intensity,result.calculated[i],result.difference[i]].join(',')));
  const url=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv'}));
  const a=el('a');a.href=url;a.download='rietveld-p0-profile.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
}
