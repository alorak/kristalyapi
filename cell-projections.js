/* Orthographic projections of one unit cell along a, b and c, drawn as SVG.
 * Plain data in, text out; no DOM, no WebGL. The screen frame comes from
 * crystallographicView, so each panel matches the 3D "view along a/b/c"
 * buttons: the axis points out of the screen, towards the viewer.
 *
 * basis: [a,b,c] Cartesian Å (editor convention). sites: every atom of the
 * cell with fractional x,y,z (symmetry already expanded). */
import {crystallographicView} from './view-settings.js';

const AXES=['a','b','c'];
const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const cart=(basis,f)=>[0,1,2].map(k=>f[0]*basis[0][k]+f[1]*basis[1][k]+f[2]*basis[2][k]);
const wrap=v=>{const w=v-Math.floor(v);return w>1-1e-9?0:w;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/** Atoms of one cell wrapped into [0,1), plus their images on the faces,
 * edges and corners (a coordinate within tol of 0 is repeated at 1), as a
 * unit-cell figure usually shows them. */
export function unitCellImages(sites,{tol=1e-4,limit=4000}={}){
 const out=[];
 for(const site of sites){
  const f=[site.x,site.y,site.z].map(v=>wrap(+v));
  if(!f.every(Number.isFinite))throw Error('Atom koordinatı sonlu olmalı: '+(site.label||site.symbol));
  const choices=f.map(v=>v<tol?[v,v+1]:[v]);
  for(const x of choices[0])for(const y of choices[1])for(const z of choices[2]){
   out.push({symbol:site.symbol,label:site.label||site.symbol,frac:[x,y,z],image:x>=1||y>=1||z>=1});
   if(out.length>limit)throw Error('İzdüşüm en çok '+limit+' atom içindir.');
  }
 }
 return out;
}

/** 2D projection of the cell along lattice axis 0/1/2 (a/b/c). Screen x is to
 * the right, screen y upward; depth grows towards the viewer. */
export function axisProjection(basis,axis,atoms,{radius=()=>.5}={}){
 if(![0,1,2].includes(axis))throw Error('Eksen a, b veya c olmalı.');
 const indices=[0,0,0];indices[axis]=1;
 const {direction,up,upAxis}=crystallographicView(basis,indices,'direct');
 const right=cross(up,direction); // camera looks along -direction
 const screen=p=>[dot(p,right),dot(p,up),dot(p,direction)];
 const corners=[];for(const i of [0,1])for(const j of [0,1])for(const k of [0,1])corners.push([i,j,k]);
 const edges=[];
 for(const c of corners)for(let d=0;d<3;d++)if(c[d]===0){
  const e=c.slice();e[d]=1;
  const [x1,y1]=screen(cart(basis,c)),[x2,y2]=screen(cart(basis,e));
  edges.push({x1,y1,x2,y2,axis:d});
 }
 const projected=atoms.map(atom=>{const [x,y,depth]=screen(cart(basis,atom.frac));return {...atom,x,y,depth,r:radius(atom.symbol)};});
 projected.sort((p,q)=>p.depth-q.depth); // painter's order: far atoms first
 // In-plane axes: the other two lattice vectors from the origin corner.
 const inPlane=[0,1,2].filter(d=>d!==axis).map(d=>{const [x,y]=screen(basis[d]);return {name:AXES[d],x,y};});
 const pts=[...edges.flatMap(e=>[[e.x1,e.y1],[e.x2,e.y2]]),...projected.map(p=>[p.x-p.r,p.y-p.r]),...projected.map(p=>[p.x+p.r,p.y+p.r])];
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 return {axis:AXES[axis],upAxis,edges,atoms:projected,inPlane,
  bounds:{minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)}};
}

/** Self-contained SVG of one projection. color(symbol) gives the fill. */
export function projectionSvg(projection,{size=220,color=()=>'#95a5b6',title='',labels=false,background='#ffffff'}={}){
 const {bounds:b}=projection,pad=22,span=Math.max(b.maxX-b.minX,b.maxY-b.minY,1e-6),k=(size-2*pad)/span;
 const ox=pad+((size-2*pad)-(b.maxX-b.minX)*k)/2,oy=pad+((size-2*pad)-(b.maxY-b.minY)*k)/2;
 const X=x=>(ox+(x-b.minX)*k).toFixed(2),Y=y=>(size-oy-(y-b.minY)*k).toFixed(2);
 const axisColor={a:'#d0453c',b:'#2f9a46',c:'#2f66c9'};
 const out=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(title||projection.axis+' boyunca izdüşüm')}">`,
  `<rect width="${size}" height="${size}" fill="${esc(background)}"/>`];
 if(title)out.push(`<title>${esc(title)}</title>`);
 out.push('<g fill="none" stroke="#546a7c" stroke-width="1">');
 for(const e of projection.edges)out.push(`<line x1="${X(e.x1)}" y1="${Y(e.y1)}" x2="${X(e.x2)}" y2="${Y(e.y2)}"/>`);
 out.push('</g><g stroke="#33475b" stroke-width=".6">');
 for(const a of projection.atoms){
  out.push(`<circle cx="${X(a.x)}" cy="${Y(a.y)}" r="${Math.max(1.5,a.r*k).toFixed(2)}" fill="${esc(color(a.symbol))}"${a.image?' fill-opacity=".72"':''}><title>${esc(a.label)} (${a.frac.map(v=>v.toFixed(4)).join(', ')})</title></circle>`);
 }
 out.push('</g>');
 if(labels){
  out.push('<g font-family="system-ui,sans-serif" font-size="9" fill="#1f3a52" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="2.5">');
  for(const a of projection.atoms)if(!a.image)out.push(`<text x="${X(a.x)}" y="${(+Y(a.y)+3).toFixed(2)}">${esc(a.label)}</text>`);
  out.push('</g>');
 }
 // Axis key in the lower-left corner: the two in-plane axes, the viewing axis as ⊙.
 const kx=14,ky=size-14,len=22;
 out.push('<g font-family="system-ui,sans-serif" font-size="11" font-weight="700" stroke-linecap="round">');
 for(const v of projection.inPlane){
  const n=Math.hypot(v.x,v.y);if(n<1e-9)continue;
  const ex=kx+v.x/n*len,ey=ky-v.y/n*len,c=axisColor[v.name];
  out.push(`<line x1="${kx}" y1="${ky}" x2="${ex.toFixed(2)}" y2="${ey.toFixed(2)}" stroke="${c}" stroke-width="1.8"/>`,
   `<text x="${(kx+v.x/n*(len+8)).toFixed(2)}" y="${(ky-v.y/n*(len+8)+4).toFixed(2)}" fill="${c}" text-anchor="middle">${v.name}</text>`);
 }
 const c=axisColor[projection.axis];
 out.push(`<circle cx="${kx}" cy="${ky}" r="4" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="${kx}" cy="${ky}" r="1.3" fill="${c}"/>`,
  `<text x="${size-8}" y="16" fill="${c}" text-anchor="end">${projection.axis} ⊙</text></g></svg>`);
 return out.join('');
}

/** Fractional coordinate layers along one axis: atoms whose coordinate
 * differs by less than tol share a layer. Returns layers sorted by value. */
export function fractionalLayers(sites,axis,{tol=1e-3}={}){
 if(![0,1,2].includes(axis))throw Error('Eksen a, b veya c olmalı.');
 const values=sites.map((s,i)=>({i,v:wrap(+[s.x,s.y,s.z][axis])})).sort((p,q)=>p.v-q.v||p.i-q.i);
 const layers=[];
 for(const item of values){
  const last=layers[layers.length-1];
  if(last&&item.v-last.value<tol)last.indices.push(item.i);
  else layers.push({value:item.v,indices:[item.i]});
 }
 // 0.9999 and 0.0001 are one layer across the periodic boundary.
 if(layers.length>1&&layers[0].value+1-layers[layers.length-1].value<tol){
  const tail=layers.pop();layers[0].indices.unshift(...tail.indices);
 }
 return layers;
}
