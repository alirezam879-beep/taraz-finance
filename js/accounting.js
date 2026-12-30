const T='Transactions',A='Accounts',P='Parties',I='Invoices',C='Checks_Installments',K='Categories',B='Budgets_Goals',S='Settings'
const schema={
Transactions:'id date_jalali type category account_id to_account_id party_id amount tax discount ref_id description created_at',
Accounts:'id name type card_number sheba initial_balance is_active',
Parties:'id name role phone initial_balance notes',
Invoices:'id invoice_no type date_jalali party_id items_json subtotal discount tax total paid_amount status',
Checks_Installments:'id kind title party_id account_id principal_amount total_repayment installment_amount total_count paid_count start_date_jalali end_date_jalali due_date_jalali serial_no status',
Categories:'id name type color icon',
Budgets_Goals:'id kind title category_id target_amount current_amount deadline_jalali',Settings:'key value'}
function blank(){
 let d=Object.fromEntries(Object.keys(schema).map(k=>[k,[]]))
 d.Settings=['name','phone','note','tax','unit'].map((key,i)=>({key,value:['دفتر من','','','0','تومان'][i]}))
 d.Categories=['حقوق','خدمات','فروش','خوراک','مسکن','حمل و نقل','خرید','سایر'].map((name,i)=>({id:'c'+i,name,type:i<3?'درآمد':'هزینه',color:['#567ded','#30b89c','#efa854','#7357eb','#ff9674','#50bace','#f3c64e','#9a99b6'][i],icon:'●'}))
 return d
}
const digits=s=>String(s??'').replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)&15),num=v=>Number(digits(v).replace(/[,٬]/g,'')),fa=s=>String(s??'').replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]),fmt=v=>Number(v).toLocaleString('fa-IR'),pad=v=>String(v).padStart(2,'0')
const cal=new Intl.DateTimeFormat('en-US-u-ca-persian',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'}),jal=d=>{let [m,a,y]=cal.format(d).split(' ')[0].split('/');return [y,m,a].join('/')},today=()=>jal(new Date())
function greg(s){
 let [y,m,d]=s.split('/').map(Number),g=Date.UTC(y+621,2,21,9)+((m-1)*30+Math.min(6,m-1)+d-1)*86400000
 for(let i=-2;i<=2;i++){let x=new Date(g+i*86400000);if(jal(x)==s)return x}
 throw Error('تاریخ شمسی نامعتبر است '+s)
}
function shift(s,n){
 let [y,m,d]=s.split('/').map(Number),a=y*12+m-1+n,p=Math.floor(a/12)+'/'+pad(a%12+1)
 if(!d)return p
 while(d>28){try{greg(p+'/'+d);break}catch{d--}}
 return p+'/'+pad(d)
}
const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0),uid=()=>crypto.randomUUID(),by=(k,id)=>db[k]?.find(x=>x.id===id),setting=k=>db[S].find(x=>x.key===k)?.value||'',label=(k,id)=>by(k,id)?.name||'—'
function entries(k,id){
 let out=[],add=(date,text,value)=>out.push({date,text,value})
 for(let x of db[T]){
 let v=x.amount,t=x.type
 if(k===A){
 if(x.account_id===id)add(x.date_jalali,x.description||t,['درآمد','دریافت_طلب'].includes(t)||t==='تسویه_فاکتور'&&by(I,x.ref_id)?.type==='فروش'?v:-v)
 if(x.to_account_id===id)add(x.date_jalali,'انتقال ورودی',v)
 }else if(x.party_id===id&&['دریافت_طلب','پرداخت_بدهی','تسویه_فاکتور'].includes(t))add(x.date_jalali,x.description||t,t==='دریافت_طلب'||t==='تسویه_فاکتور'&&by(I,x.ref_id)?.type==='فروش'?v:-v)
 }
 if(k===P)for(let x of db[I])if(x.party_id===id)add(x.date_jalali,'فاکتور '+x.invoice_no,(x.type==='خرید'?1:-1)*x.total)
 return out.sort((a,b)=>a.date.localeCompare(b.date)||Number(b.text.startsWith('فاکتور'))-Number(a.text.startsWith('فاکتور')))
}
const balance=(k,x,end='9999')=>x.initial_balance+sum(entries(k,x.id).filter(r=>r.date<=end),r=>r.value)
function sheet(end='9999'){
 let cash=sum(db[A],x=>balance(A,x,end)),p=db[P].map(x=>balance(P,x,end)),rec=sum(p,x=>Math.max(-x,0)),due=sum(p,x=>Math.max(x,0)),loan=sum(db[C].filter(x=>x.kind==='قسط'&&x.start_date_jalali<=end),x=>x.total_repayment-sum(db[T].filter(y=>y.ref_id===x.id&&y.date_jalali<=end),y=>y.amount))
 return {cash,rec,due:due+loan,net:cash+rec-due-loan,loan}
}
function profit(from='',to='9999'){
 let groups=new Map(),inc=0,exp=0
 function add(d,income,name,v){if(d<from||d>to)return
 if(income)inc+=v;else exp+=v
 let key=(income?'درآمد · ':'هزینه · ')+name;groups.set(key,(groups.get(key)||0)+v)}
 for(let x of db[T])if(['درآمد','هزینه'].includes(x.type))add(x.date_jalali,x.type==='درآمد',label(K,x.category),x.amount)
 for(let x of db[I])add(x.date_jalali,x.type==='فروش',x.type,x.subtotal-x.discount)
 for(let x of db[C])if(x.kind==='قسط')add(x.start_date_jalali,false,'سود اقساط',x.total_repayment-x.principal_amount)
 return {inc,exp,net:inc-exp,groups}
}
function transaction(x){return {id:uid(),date_jalali:today(),category:'',party_id:'',to_account_id:'',tax:0,discount:0,ref_id:'',description:'',created_at:new Date().toISOString(),...x}}
function check(ok,msg='مقادیر واردشده را بررسی کنید'){if(!ok)throw Error(msg)}
function validate(d){
 for(let [k,h] of Object.entries(schema)){
 let seen=new Set()
 for(let x of d[k]){
 let id=k===S?x.key:x.id;check(typeof id==="string"&&id.length>0);check(/^[\w-]+$/.test(id)&&!seen.has(id));seen.add(id)
 for(let f of h.split(' ')){let v=x[f];check(['number','boolean','string'].includes(typeof v)&&String(v).length<49000,'ساختار نامعتبر '+k+' '+f)
 if(/(_amount|_balance|_count|^amount|^subtotal|^total|^tax|^discount)/.test(f))check(Number.isSafeInteger(v)&&(f==='initial_balance'||v>=0))
 if(f.endsWith('jalali')&&v)greg(v)
 }
 for(let [f,j] of Object.entries({account_id:A,to_account_id:A,party_id:P,category:K,category_id:K}))if(x[f])check(d[j].some(r=>r.id===x[f]),'رکورد وابسته وجود دارد یا انتخاب نامعتبر است')
 }}
 for(let x of d[T])check(x.amount>0&&x.account_id&&x.date_jalali&&(!x.ref_id||[...d[I],...d[C]].some(r=>r.id===x.ref_id)))
 for(let x of d[I])check(x.total>0&&x.paid_amount<=x.total&&x.paid_amount===sum(d[T].filter(r=>r.ref_id===x.id),r=>r.amount)&&Array.isArray(JSON.parse(x.items_json)))
 for(let x of d[C])check(x.total_count>0&&x.installment_amount>0&&x.total_repayment>=x.principal_amount&&x.paid_count<=x.total_count)
 for(let x of d[B])check(x.target_amount>0)
 return d
}

