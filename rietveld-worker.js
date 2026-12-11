import {fitFixedProfile} from './rietveld-core.js';
self.onmessage=({data})=>{
 try{self.postMessage({ok:true,result:fitFixedProfile(data)});}
 catch(error){self.postMessage({ok:false,error:String(error.message||error)});}
};
