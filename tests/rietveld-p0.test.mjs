import test from 'node:test';
import assert from 'node:assert/strict';
import {fitFixedProfile} from '../rietveld-core.js';
import {createCrysFML08Adapter} from '../crysfml08-adapter.js';
const model={angles:[10,11,12,13,14],intensity:[0,2,7,2,0]};
test('recovers synthetic scale and background on different observation grid',()=>{
 const observed=[10,10.5,11,12,13,14].map((angle,i)=>({angle,intensity:3*[0,1,2,7,2,0][i]+4}));
 const r=fitFixedProfile({observed,model});
 assert.ok(Math.abs(r.scale-3)<1e-10);assert.ok(Math.abs(r.background-4)<1e-10);assert.ok(r.rwp<1e-10&&r.rp<1e-10);
});
test('constrained fit and invalid scans',()=>{
 const observed=model.angles.map((angle,i)=>({angle,intensity:20-model.intensity[i]}));
 assert.equal(fitFixedProfile({observed,model}).scale,0);
 assert.throws(()=>fitFixedProfile({observed:observed.map(r=>({...r,angle:r.angle+5})),model}));
 assert.throws(()=>fitFixedProfile({observed,model:{...model,intensity:[1,1,1,1,1]}}));
 assert.throws(()=>fitFixedProfile({observed:observed.map(r=>({...r,intensity:-1})),model}));
});
test('CrysFML adapter contract (mock only)',async()=>{
 await assert.rejects(()=>createCrysFML08Adapter(),/not installed/);
 await assert.rejects(()=>createCrysFML08Adapter(async()=>({abiVersion:2})));
 const adapter=await createCrysFML08Adapter(async()=>({abiVersion:1,sourceRevision:'mock-test',reflections:async()=>[{h:1,k:1,l:1,d:3.1,powderIntensity:4}]}));
 assert.equal((await adapter.reflections({}))[0].d,3.1);
 const bad=await createCrysFML08Adapter(async()=>({abiVersion:1,sourceRevision:'mock-test',reflections:async()=>[{d:-1}]}));
 await assert.rejects(()=>bad.reflections({}));
});
