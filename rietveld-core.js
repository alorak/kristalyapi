/* P0 fixed-structure full-profile scale/background fit; not full Rietveld. */
export function fitFixedProfile({observed,model}){
 const valid=Number.isFinite, x=model?.angles,y=model?.intensity;
 if(!Array.isArray(observed)||observed.length<4||observed.length>50000||!x||!y||x.length!==y.length||x.length<2||x.length>30001)throw Error('Invalid profile dimensions.');
 for(let i=0;i<x.length;i++)if(!valid(x[i])||!valid(y[i])||y[i]<0||(i&&x[i]<=x[i-1]))throw Error('Invalid model grid.');
 const n=observed.length,p=new Float64Array(n),w=new Float64Array(n);
 let j=0,max=0;
 for(let i=0;i<n;i++){
  const {angle,intensity}=observed[i]??{};
  if(!valid(angle)||!valid(intensity)||intensity<0||intensity>1e15||angle<x[0]||angle>x[x.length-1]||(i&&angle<=observed[i-1].angle))throw Error('Observed data must be sorted, nonnegative, and within model range.');
  while(j+1<x.length-1&&x[j+1]<angle)j++;
  const t=(angle-x[j])/(x[j+1]-x[j]);
  p[i]=(1-t)*y[j]+t*y[j+1];max=Math.max(max,p[i]);w[i]=1/Math.max(1,intensity);
 }
 if(!(max>0))throw Error('No positive model intensity.');
 let aa=0,ab=0,bb=0,ay=0,by=0,den=0,sum=0;
 for(let i=0;i<n;i++){
  p[i]/=max;const a=p[i],o=observed[i].intensity,v=w[i];
  aa+=v*a*a;ab+=v*a;bb+=v;ay+=v*a*o;by+=v*o;den+=v*o*o;sum+=o;
 }
 const det=aa*bb-ab*ab;
 if(!(det>1e-12*aa*bb&&den>0))throw Error('Scale/background not identifiable or empty scan.');
 const choices=[[Math.max(0,ay/aa),0],[0,Math.max(0,by/bb)],[0,0]];
 const a=(ay*bb-by*ab)/det,b=(by*aa-ay*ab)/det;
 if(a>=0&&b>=0)choices.push([a,b]);
 const rss=([s,c])=>observed.reduce((acc,r,i)=>acc+w[i]*(r.intensity-s*p[i]-c)**2,0);
 let best=choices[0],sse=rss(best);
 for(const pair of choices.slice(1)){const q=rss(pair);if(q<sse){best=pair;sse=q;}}
 const [s,background]=best,scale=s/max;
 if(!valid(scale)||!valid(sse))throw Error('Numerical range exceeded.');
 const calculated=Array.from(p,v=>s*v+background),difference=observed.map((r,i)=>r.intensity-calculated[i]);
 return {schema:'kristalyapi.rietveld-fixed-profile.v1',scope:'fixed-profile-only',scale,background,points:n,
  weights:'1/max(1,observed); approximate counts weights',rwp:100*Math.sqrt(sse/den),
  rp:100*difference.reduce((v,r)=>v+Math.abs(r),0)/sum,weightedSse:sse,
  atBoundary:s===0||background===0,calculated,difference};
}
