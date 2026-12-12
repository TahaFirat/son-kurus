const prefix='sonkurus.1.'
export let storageOK=true
export function read<T>(key:string,base:T):T{
 try{
 const raw=JSON.parse(localStorage.getItem(prefix+key)||'null')
 if(key==='run' && raw && typeof raw==='object'){
   if(raw.delivery===undefined)raw.delivery=-1
   if(!Number.isInteger(raw.delivery)||raw.delivery < -2||raw.delivery>6)return base
 }
 function valid(a:any,b:any):boolean{
 if(Array.isArray(b))return Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>valid(a[i],v))
 if(typeof b==='object')return !!a&&Object.keys(b).every(k=>valid(a[k],b[k]))
 return typeof a===typeof b&&(typeof b!=='number'||Number.isFinite(a))
 }
 if(valid(raw,base))return raw
 }catch{storageOK=false}
 return base
}
export function write(key:string,data?:unknown){
 try{if(data===undefined)localStorage.removeItem(prefix+key)
 else localStorage.setItem(prefix+key,JSON.stringify(data))}catch{storageOK=false}
}
