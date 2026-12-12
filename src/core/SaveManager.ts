const prefix='sonkurus.1.'
export let storageOK=true

// Yalnızca şablonda tanımlı alanları yükle. Yeni içerikler dizilerin sonuna eklenir.
function restore(value:unknown,base:unknown,key:string):unknown {
 if(Array.isArray(base)){
   if(!Array.isArray(value)||value.length>base.length)throw new Error()
   const minimum=key==='bag'?16:key==='stories'?24:base.length
   if(value.length<Math.min(base.length,minimum))throw new Error()
   return base.map((v,i)=>i<value.length?restore(value[i],v,key):v)
 }
 if(base && typeof base==='object'){
   if(!value||typeof value!=='object'||Array.isArray(value))throw new Error()
   const source=value as Record<string,unknown>
   return Object.fromEntries(Object.entries(base).map(([k,v])=>[k,restore(source[k],v,k)]))
 }
 if(typeof value!==typeof base || (typeof value==='number'&&!Number.isFinite(value)) ||
    (typeof value==='string'&&(value.length>4096||/[<>]/.test(value))))throw new Error()
 return value
}

export function read<T>(key:string,base:T):T{
 let text:string|null
 try{ text=localStorage.getItem(prefix+key) }catch{storageOK=false;return base}
 if(!text||text.length>262144)return base
 try{
   const raw=JSON.parse(text)
   if(key==='run' && raw && typeof raw==='object'){
     if(raw.delivery===undefined)raw.delivery=-1
     if(!Number.isInteger(raw.delivery)||raw.delivery < -2||raw.delivery>6)return base
     if(raw.version===undefined){
       const defaults=base as Record<string,unknown>
       for(const field of ['version','spent','relationships','relationshipBase','journal','durability','discovered','target']){
         raw[field]=defaults[field]
       }
     }
     // Eski cadde aynı yedi adresi iki kez içeriyordu.
     if(Array.isArray(raw.searched)&&raw.searched.length===14){
       if(!raw.searched.every((v:unknown)=>typeof v==='boolean'))return base
       raw.searched=raw.searched.slice(0,7).map((v:boolean,i:number)=>v||raw.searched[i+7])
       if(typeof raw.x==='number'&&raw.x>=78&&raw.x<=161)raw.x=Math.max(-5,raw.x-84)
       else if(typeof raw.x==='number'&&raw.x>77&&raw.x<78)raw.x=77
       if(Number.isInteger(raw.target)&&raw.target>=7&&raw.target<14)raw.target-=7
     }
     if(raw.version!==(base as Record<string,unknown>).version)return base
   }
   return restore(raw,base,key) as T
 }catch{return base}
}

export function write(key:string,data?:unknown){
 try{
   if(data===undefined)localStorage.removeItem(prefix+key)
   else localStorage.setItem(prefix+key,JSON.stringify(data))
 }catch{storageOK=false}
}
