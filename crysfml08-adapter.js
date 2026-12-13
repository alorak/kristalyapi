/* Future audited local WASM wrapper contract. No engine is bundled in P0. */
export async function createCrysFML08Adapter(factory){
 if(typeof factory!=='function')throw Error('CrysFML08 WASM not installed.');
 const engine=await factory();
 if(engine?.abiVersion!==1||typeof engine.reflections!=='function'||typeof engine.sourceRevision!=='string'||!engine.sourceRevision.trim())throw Error('Unsupported CrysFML08 wrapper ABI.');
 return Object.freeze({name:'CrysFML08',sourceRevision:engine.sourceRevision,async reflections(input){
  const rows=await engine.reflections(input);
  if(!Array.isArray(rows)||!rows.length||rows.length>250000||rows.some(r=>!r||![r.h,r.k,r.l].every(Number.isInteger)||!(r.h||r.k||r.l)||!Number.isFinite(r.d)||r.d<=0||!Number.isFinite(r.powderIntensity)||r.powderIntensity<0))throw Error('Invalid CrysFML08 reflections.');
  return rows;
 }});
}
