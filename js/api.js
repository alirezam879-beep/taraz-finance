const key=location.hash==='#demo'?'taraz:demo-v3':'taraz:'+(location.hostname==='alirezam879-beep.github.io'&&/^\/taraz-finance\/(index\.html)?$/.test(location.pathname)?'/dakhlokharj/taraz/':location.pathname),local=k=>localStorage.getItem(key+k),save=(k,v)=>localStorage.setItem(key+k,v)
let url=local('url'),token=local('token'),state,db,busy=false,conflict,cache
async function storage(){
 cache=await new Promise((resolve,reject)=>{let r=indexedDB.open(key,1);r.onupgradeneeded=()=>r.result.createObjectStore('books');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
 state=await new Promise((resolve,reject)=>{let r=cache.transaction('books').objectStore('books').get(url||'demo');r.onsuccess=()=>resolve(r.result||{rev:'',queue:[],data:url?blank():demo()});r.onerror=()=>reject(r.error)})
 db=state.data
}
function persist(){
 return new Promise((resolve,reject)=>{let t=cache.transaction('books','readwrite');t.objectStore('books').put(state,url||'demo');t.oncomplete=resolve;t.onabort=()=>reject(t.error)})
}
async function write(fn){
 check(!url||state.rev,'ابتدا اتصال را کامل کنید')
 let old=db;db=structuredClone(old)
 try{fn();validate(db);state.data=db;if(url)state.queue.push({id:uid(),data:db});await persist()}
 catch(e){if(state.data===db&&url)state.queue.pop();state.data=db=old;throw e}
 render();sync()
}
async function post(action,args={},u=url,t=token){
 check(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u),'نشانی استقرار /exec صحیح نیست')
 let r=await fetch(u,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token:t,...args}),credentials:'omit',signal:AbortSignal.timeout(45000)})
 let a=await r.json();check(!a.error,a.error);return a
}
async function sync(){
 if(!url)return statusText('نسخه آزمایشی')
 if(busy||conflict)return
 if(!navigator.onLine)return statusText('آفلاین · صف '+state.queue.length)
 busy=true
 try{
 do{
 let q=state.queue[0]
 statusText(q?'ذخیره در گوگل شیت…':'بررسی اتصال…')
 let a=await post(q?'write':'read',{base:state.rev,...q})
 if(a.conflict){conflict=a;statusText('تعارض · تنظیمات');toast('نسخه شیت تغییر کرده است. تنظیمات را ببینید');break}
 if(!q&&state.queue.length)continue
 if(q)state.queue.shift()
 else if(a.data){db=state.data=validate(a.data);render()}
 state.rev=a.rev;await persist();statusText('آنلاین')
 }while(state.queue.length)
 }catch(e){statusText('خطا · صف '+state.queue.length);document.querySelector('#sync').title=e.message;toast(e.message)}
 finally{busy=false}
}
