import test from 'node:test';
import assert from 'node:assert/strict';
import {unitCellImages,axisProjection,projectionSvg,fractionalLayers} from '../cell-projections.js';
import {poscarText} from '../structure-export.js';

const cubic=a=>[[a,0,0],[0,a,0],[0,0,a]];
const near=(x,y,eps=1e-9)=>Math.abs(x-y)<eps;

test('unit-cell images repeat atoms on faces, edges and corners',()=>{
 const atoms=unitCellImages([{symbol:'Na',label:'Na1',x:0,y:0,z:0},{symbol:'Cl',label:'Cl1',x:.5,y:.5,z:.5},{symbol:'Cl',label:'Cl2',x:.5,y:0,z:0}]);
 assert.equal(atoms.filter(a=>a.symbol==='Na').length,8,'corner atom on all 8 corners');
 assert.equal(atoms.filter(a=>a.label==='Cl1').length,1,'body centre once');
 assert.equal(atoms.filter(a=>a.label==='Cl2').length,4,'edge centre on 4 parallel edges');
 assert.equal(atoms.filter(a=>!a.image).length,3,'one original per site');
 assert.ok(atoms.every(a=>a.frac.every(v=>v>=0&&v<=1)));
 assert.equal(unitCellImages([{symbol:'Si',x:1.25,y:-.25,z:.5}])[0].frac.join(),'0.25,0.75,0.5','wrapped into the cell');
});

test('projection along each axis drops that axis and matches the view-along frame',()=>{
 const B=cubic(4),atoms=unitCellImages([{symbol:'O',label:'O1',x:.25,y:.5,z:.75}]);
 for(const axis of [0,1,2]){
  const p=axisProjection(B,axis,atoms);
  assert.equal(p.axis,'abc'[axis]);assert.equal(p.edges.length,12);
  // A cube seen along an edge projects to a square: 4 distinct corner points.
  const corners=new Set(p.edges.flatMap(e=>[[e.x1,e.y1],[e.x2,e.y2]]).map(([x,y])=>x.toFixed(6)+','+y.toFixed(6)));
  assert.equal(corners.size,4,'axis '+axis);
  assert.deepEqual(p.inPlane.map(v=>v.name),['abc'].join('').split('').filter((_,i)=>i!==axis));
  assert.ok(p.inPlane.every(v=>near(Math.hypot(v.x,v.y),4)),'in-plane axes keep their length');
 }
 // Along c the up direction is b, so b points up and a points right.
 const c=axisProjection(B,2,atoms),[a,b]=c.inPlane;
 assert.equal(c.upAxis,'b');assert.ok(near(a.x,4)&&near(a.y,0));assert.ok(near(b.x,0)&&near(b.y,4));
 assert.ok(near(c.atoms[0].x,1)&&near(c.atoms[0].y,2)&&near(c.atoms[0].depth,3));
 // Along a, c is up and b points to the right (a out of the screen).
 const along=axisProjection(B,0,atoms);
 assert.equal(along.upAxis,'c');
 assert.ok(near(along.inPlane.find(v=>v.name==='b').x,4)&&near(along.inPlane.find(v=>v.name==='c').y,4));
});

test('atoms are painted far to near and the SVG escapes labels',()=>{
 const atoms=unitCellImages([{symbol:'Si',label:'<b>',x:.5,y:.5,z:.9},{symbol:'O',label:'O1',x:.5,y:.5,z:.1}]);
 const p=axisProjection(cubic(5),2,atoms,{radius:s=>s==='Si'?.5:.3});
 assert.deepEqual(p.atoms.map(a=>a.symbol),['O','Si'],'smaller depth first');
 const svg=projectionSvg(p,{labels:true,color:s=>s==='Si'?'#f0c000':'#ff0000',title:'c boyunca'});
 assert.match(svg,/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
 assert.match(svg,/&lt;b&gt;/);assert.doesNotMatch(svg,/<b>/);
 assert.equal((svg.match(/<line /g)||[]).length,12+2,'12 cell edges and 2 axis-key arrows');
 assert.match(svg,/c ⊙<\/text>/);
 assert.throws(()=>axisProjection(cubic(5),3,atoms),/Eksen/);
});

test('fractional layers group equal coordinates, including across 0/1',()=>{
 const sites=[{x:0,y:0,z:.0002},{x:.5,y:.5,z:.5},{x:0,y:.5,z:.9998},{x:.5,y:0,z:.25}];
 const layers=fractionalLayers(sites,2);
 assert.deepEqual(layers.map(l=>l.indices.length),[2,1,1]);
 assert.deepEqual(layers[0].indices.sort(),[0,2]);
 assert.deepEqual(fractionalLayers(sites,0).map(l=>+l.value.toFixed(3)),[0,.5]);
});

test('POSCAR sorting orders atoms by one axis inside each species',()=>{
 const sites=[{symbol:'Na',x:.5,y:.5,z:.5},{symbol:'Cl',x:0,y:0,z:.75},{symbol:'Na',x:0,y:0,z:0},{symbol:'Cl',x:.5,y:0,z:.25}];
 const {text,sites:ordered}=poscarText({name:'t',basis:cubic(5),sites},{digits:3,sortAxis:2});
 assert.deepEqual(ordered.map(s=>s.symbol+s.z),['Na0','Na0.5','Cl0.25','Cl0.75']);
 assert.match(text,/Direct\n\s+0\.000\s+0\.000\s+0\.000\n\s+0\.500\s+0\.500\s+0\.500\n/);
 assert.deepEqual(poscarText({name:'t',basis:cubic(5),sites}).sites.map(s=>s.z),[.5,0,.75,.25],'default keeps the model order within species groups');
 assert.throws(()=>poscarText({name:'t',basis:cubic(5),sites},{sortAxis:5}),/Sıralama/);
});
