const prefix='sonkurus.1.'
export let storageOK=true
export let runStatus:'missing'|'invalid'|'loaded'='missing'
const failed=new Map<string,unknown>()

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
 if(key==='run')runStatus='invalid'
 let text:string|null
 try{ text=localStorage.getItem(prefix+key) }catch{storageOK=false;return base}
 if(text===null&&key==='run')runStatus='missing'
 if(!text||text.length>262144)return base
 try{
   const raw=JSON.parse(text)
   if(key==='meta'&&raw&&typeof raw==='object'){
     if(raw.shop===undefined)raw.shop=0
     if(raw.kitchen===undefined)raw.kitchen=0
   }
   if((key==='run'||key==='backup')&&raw&&typeof raw==='object'){
     const defaults=base as {asked?:boolean[],shared?:boolean[]}
     if(raw.asked===undefined)raw.asked=defaults.asked
     if(raw.shared===undefined)raw.shared=defaults.shared
     if(raw.firstNight===undefined)raw.firstNight=false
     if(raw.meals===undefined)raw.meals=Array.isArray(raw.shared)?raw.shared.filter(Boolean).length:0
     if(raw.endless===undefined)raw.endless=false
     if(raw.completed===undefined)raw.completed=false
     if(raw.windbreak===undefined)raw.windbreak=false
     if(raw.laleTrust===undefined&&raw.laleBreakfast===undefined){
       raw.laleTrust=-1
       raw.laleBreakfast=false
     }
   }
   if(key==='run' && raw && typeof raw==='object'){
     if(raw.mini===undefined)raw.mini=(base as Record<string,unknown>).mini
     if(raw.catDecision===undefined)raw.catDecision=0
     if(raw.delivery===undefined)raw.delivery=-1
     if(!Number.isInteger(raw.delivery)||raw.delivery < -2||raw.delivery>6)return base
     if(raw.version===undefined){
       const defaults=base as Record<string,unknown>
       for(const field of ['version','spent','relationships','relationshipBase','journal','durability','discovered','target']){
         raw[field]=defaults[field]
       }
     }
     const schema=base as {version:number,visited:boolean[]}
     if(raw.version===2 || raw.visited===undefined && raw.version===schema.version){
       const n=schema.visited.length
       const before=raw.searched?.length
       if(!Array.isArray(raw.searched)||![7,14,n].includes(before))return base
       const book=read('notebook',{seed:0,seen:0,target:-1,day:0,cash:0,rep:0})
       const legacy=book.seed===raw.seed
       raw.visited=schema.visited.map((_,i)=>legacy && i<before && !!(book.seen & (1<<i)))
       if(legacy && raw.target===-1 && Number.isInteger(book.target) && book.target>=0 && book.target<before)raw.target=book.target
       raw.version=schema.version
     }
     if(Array.isArray(raw.searched)&&[7,14].includes(raw.searched.length)){
       if(!raw.searched.every((v:unknown)=>typeof v==='boolean'))return base
       raw.searched=Array.from({length:schema.visited.length},(_,i)=>raw.searched[i]??false)
     }
     if(raw.version!==(base as Record<string,unknown>).version)return base
   }
   const result=restore(raw,base,key) as T
   if(key==='run')runStatus='loaded'
   return result
 }catch{return base}
}

export function write(key:string,data?:unknown){
 try{
   const text=JSON.stringify(data)
   if(text===undefined)localStorage.removeItem(prefix+key)
   else localStorage.setItem(prefix+key,text)
   // Yedek için yer kalmasa da ana kayıt kullanılabilir.
   if(key==='run'){
     try{
       if(text===undefined)localStorage.removeItem(prefix+'backup')
       else localStorage.setItem(prefix+'backup',text)
     }catch{
       try{localStorage.removeItem(prefix+'backup')}catch{}
     }
   }
   failed.delete(key)
 }catch{failed.set(key,data)}
 storageOK=failed.size===0
 return storageOK
}

export function retryWrites(){
 for(const [key,value] of [...failed])write(key,value)
 return storageOK
}
