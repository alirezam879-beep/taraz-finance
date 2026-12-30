const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],modal=$('#modal'),main=$('main'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=n=>`<b class="money" dir="ltr">${fmt(n)}</b>`,btn=(a,t,c='')=>`<button type="button" data-a="${esc(a)}" class="${c}">${t}</button>`,row=s=>`<div class="spread">${s}</div>`,box=(s,c='')=>`<section class="card ${c}">${s}</section>`,grid=(s,c='grid')=>`<div class="${c}">${s}</div>`
const pages={home:'داشبورد',[T]:'تراکنش‌ها',[A]:'حساب‌ها',[P]:'طرف‌حساب‌ها',[I]:'فاکتورها',[C]:'چک و اقساط',[B]:'بودجه و اهداف',report:'گزارش‌ها',[K]:'دسته‌بندی‌ها',[S]:'تنظیمات'}
const paths=['M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z','M3 7h17l-4-4M21 17H4l4 4','M2 5h20v14H2zM2 10h20M6 15h4','M3 21v-3q0-5 7-5t7 5v3M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M18 5q6 4 0 7M19 14q3 1 3 6','M5 2h14v20l-4-2-3 2-3-2-4 2zM9 8h6M9 13h6','M3 5h18v16H3zM7 2v6M17 2v6M3 10h18M8 15l3 3 5-5','M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12L22 2','M3 3v18h18M8 16v-5M13 16V5M18 16V9','M3 3h9l10 10-9 9L3 12zM8 8h1','M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M9 16v4','M2 12Q12-3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`
let page='home',month=today().slice(0,7),filters={},range={},charts=[],timer,locked=false,reportData,filtered,ledger,hidden=false
const months='فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' '),mn=m=>months[+m.slice(5,7)-1],types=['درآمد','هزینه','انتقال','دریافت_طلب','پرداخت_بدهی'],fullTypes=[...types,'تسویه_فاکتور','پرداخت_قسط']
function demo(){
 let d=blank()
 d[A]=['بانک ملت','صندوق فروشگاه'].map((name,i)=>({id:'a'+i,name,type:i?'نقدی':'بانکی',card_number:i?'':'6104330000001234',sheba:'',initial_balance:i?5400000:38000000,is_active:true}))
 d[P]=['استودیو باران','شرکت آبان'].map((name,i)=>({id:'p'+i,name,role:'هر_دو',phone:'',initial_balance:i?6750000:-12400000,notes:''}))
 for(let i=0;i<6;i++)[ [19,28,22,36,31,43][i], [7,4,8,6,10,7][i],5+i,3+i%3,2].forEach((v,j)=>d[T].push(transaction({type:types[+!!j],category:['c1','c3','c4','c5','c6'][j],amount:v*1000000,account_id:'a0',description:['طراحی وب‌سایت','خرید روزانه','اجاره دفتر','هزینه رفت‌وآمد','لوازم اداری'][j],date_jalali:shift(month,i-5)+'/'+pad(Math.min(j*4+1,+today().slice(-2)))})))
 d[C].push({id:uid(),kind:'چک_دریافتی',title:'تسویه استودیو باران',party_id:'p0',account_id:'a0',principal_amount:4200000,total_repayment:4200000,installment_amount:4200000,total_count:1,paid_count:0,start_date_jalali:today(),end_date_jalali:today(),due_date_jalali:today(),serial_no:'۵۰۱',status:'در_جریان'})
 return d
}
function toast(s){clearTimeout(timer);let t=$('#toast');t.textContent=s;timer=setTimeout(()=>t.textContent='',4200)}
function statusText(s){$('#sync').textContent=fa(s)}
function table(headers,rows){return `<div class="scroll"><table><thead><tr>${headers.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table>${rows.length?'':'<p class="muted">هنوز موردی ثبت نشده است.</p>'}</div>`}
function plot(id,type,labels,data,colors){
 let el=$('#'+id);if(!el)return
 if(!window.Chart){let max=Math.max(1,...data.flat());el.parentNode.innerHTML='<div class="bar">'+labels.map((l,i)=>'<div>'+data.map((d,j)=>`<i style="display:inline-block;background:${colors[type==='doughnut'?i:j]};height:${Math.max(2,d[i]*135/max)}px"></i>`).join('')+'<br>'+esc(l)+'</div>').join('')+'</div>';return}
 Chart.defaults.font.family='Vazirmatn';Chart.defaults.color=getComputedStyle(document.body).getPropertyValue('--muted')
 let pie=type==='doughnut'
 charts.push(new Chart(el,{type,data:{labels,datasets:data.map((d,i)=>({label:pie?'هزینه':type==='line'?'نقدینگی':['درآمد','هزینه'][i],data:d,backgroundColor:pie?colors:type==='line'?'#7357eb22':colors[i],borderColor:pie?'transparent':colors[i],borderRadius:6,maxBarThickness:23,tension:.3,fill:type==='line'}))},options:{animation:false,devicePixelRatio:2,maintainAspectRatio:false,cutout:pie?'72%':undefined,plugins:{legend:{display:type!=='line',position:'bottom',labels:{usePointStyle:true,pointStyle:'circle',boxHeight:7,padding:15}}},scales:pie?{}:{x:{grid:{display:false}},y:{beginAtZero:true,ticks:{callback:v=>fmt(v/1e6)+' م'}}}}}))
}
const canvas=(id,title)=>box('<h2>'+title+'</h2><div class="chart"><canvas id="'+id+'"></canvas></div>')
function home(){
 let s=sheet(),p=profit(month,month+'/31'),ms=Array.from({length:6},(_,i)=>shift(month,i-5)),ps=ms.map(m=>profit(m,m+'/31')),alerts=db[C].filter(x=>x.status!=='پاس_شده'&&greg(x.due_date_jalali)-greg(today())<=604800000).sort((a,b)=>a.due_date_jalali.localeCompare(b.due_date_jalali))
 let cats=db[K].filter(x=>x.type==='هزینه').map(x=>({...x,v:spent(x.id,month)})).filter(x=>x.v)
 if(p.exp>sum(cats,x=>x.v))cats.push({name:'خرید و سود',color:'#9890b8',v:p.exp-sum(cats,x=>x.v)})
 main.innerHTML=row('<div><h1>نمای کلی مالی</h1><small>'+esc(setting('name'))+' ・ '+fa(today())+' ・ تومان</small></div><div class="row">'+btn('prev','‹')+mn(month)+' '+fa(month.slice(0,4))+btn('next','›')+btn('sms','پیامک بانکی')+btn('new:'+T,'＋ ثبت تراکنش','primary')+'</div>')+
 grid(['دارایی خالص','کل نقدینگی','مطالبات','بدهی‌ها'].map((n,i)=>box(row('<small>'+n+'</small><span class="badge">'+icon([7,2,1,5][i])+'</span>')+'<div class="value">'+money([s.net,s.cash,s.rec,s.due][i])+'</div><small>تومان</small>',i?'':'hero')).join(''),'stats')+
 grid(canvas('bars','درآمد و هزینه در ۶ ماه اخیر')+canvas('pie','سهم هزینه‌ها · '+mn(month)),'split')+
 grid(box(row('<h2>تراز '+mn(month)+'</h2>'+money(p.net))+row('<span class="good">درآمد '+money(p.inc)+'</span><span class="bad">هزینه '+money(p.exp)+'</span>')+'<div class="chart"><canvas id="trend"></canvas></div><small>روند نقدینگی پایان ماه</small>')+box(row('<h2>سررسیدهای نزدیک</h2>'+btn('go:'+C,'مشاهده همه'))+(alerts.map(x=>'<div class="block">'+row(esc(x.title)+money(x.installment_amount))+'<span class="bad">'+(x.due_date_jalali<today()?'معوق · ':'')+fa(x.due_date_jalali)+'</span></div>').join('')||'تا هفت روز آینده سررسیدی ندارید.')),'split')+
 box(row('<h2>آخرین تراکنش‌ها</h2>'+btn('go:'+T,'دفتر روزنامه'))+journal(sorted().slice(0,5)))
 plot('bars','bar',ms.map(mn),[ps.map(x=>x.inc),ps.map(x=>x.exp)],['#7055eb','#ff9978'])
 plot('trend','line',ms.map(mn),[ms.map(m=>sheet(m+'/31').cash)],['#7055eb'])
 if(cats.length)plot('pie','doughnut',cats.map(x=>x.name),[cats.map(x=>x.v)],cats.map(x=>/^#[a-f0-9]{6}$/i.test(x.color)?x.color:'#909090'));else $('#pie').parentNode.textContent='هزینه‌ای ثبت نشده است'
}
const spent=(id,m)=>sum(db[T].filter(x=>x.category===id&&x.date_jalali.startsWith(m)&&x.type==='هزینه'),x=>x.amount),sorted=()=>db[T].slice().reverse().sort((a,b)=>b.date_jalali.localeCompare(a.date_jalali))
const headers=['تاریخ','نوع','شرح','کد رهگیری','حساب','طرف‌حساب','دسته','مبلغ'],txrow=x=>[fa(x.date_jalali),x.type.replaceAll('_',' '),plain(x),traceOf(x),label(A,x.account_id)+(x.to_account_id?' ← '+label(A,x.to_account_id):''),label(P,x.party_id),label(K,x.category),fmt(x.amount)]
function journal(xs){return table([...headers,'عملیات'],xs.map(x=>[...txrow(x).slice(0,-1).map(esc),money(x.amount),'<div class="actions">'+btn('receipt:'+x.id,'فاکتور','primary')+(x.ref_id?btn('track:'+x.id,'کد رهگیری'):btn('edit:'+x.id,'ویرایش')+btn('del:'+x.id,'حذف','bad'))+'</div>']))}
const field=(n,t,v='',type='text',req=false)=>`<label>${t}<input name="${n}" value="${esc(v)}" ${req?'required':''} ${type==='cash'?'class="cash" inputmode="decimal"':type==='date'?'class="date" dir="ltr" placeholder="1405/01/01"':'type="'+type+'"'}></label>`,sel=(n,t,list,v='',req=false)=>`<label>${t}<select name="${n}" ${req?'required':''}><option value="">انتخاب…</option>${list.map(a=>{let id=a.id||a;return `<option value="${esc(id)}" ${id===v?'selected':''}>${esc(a.name||a).replaceAll('_',' ')}</option>`}).join('')}</select></label>`
function period(f){return field('from','از تاریخ',f.from,'date')+field('to','تا تاریخ',f.to,'date')}
function read(f){
 let r=Object.fromEntries(new FormData(f))
 for(let i of f.querySelectorAll('input[name]')){
 if(i.type==='checkbox'||i.disabled)continue
 let v=digits(i.value.trim())
 if(i.matches('.cash'))r[i.name]=num(v)
 else if(i.matches('.date')&&v){v=v.replaceAll('-','/').split('/').map(pad).join('/');greg(v);r[i.name]=v}
 else if(i.type!=='password')r[i.name]=v
 }
 check(!r.from||!r.to||r.from<=r.to,'بازه تاریخ نادرست است');return r
}
const output=btn('print','چاپ و PDF'),inRange=(d,f)=>d>=(f.from||'')&&d<=(f.to||'9999')
function transactions(){
 let f=filters
 filtered=sorted().filter(x=>inRange(x.date_jalali,f)&&['type','account_id','category','party_id'].every(k=>!f[k]||x[k]===f[k]||k==='account_id'&&x.to_account_id===f[k])&&digits([...txrow(x),x.amount].join(' ')).includes(f.q||''))
 main.innerHTML+=box('<form id="filter" class="fields">'+field('q','جستجو',f.q)+sel('type','نوع',fullTypes,f.type)+period(f)+[A,P,K].map((k,i)=>sel(['account_id','party_id','category'][i],pages[k],db[k],f[['account_id','party_id','category'][i]])).join('')+'<div class="row"><button class="primary">اعمال</button>'+btn('reset','پاک کردن')+'</div></form>'+row(output+btn('xlsx','اکسل جدول')+btn('sms','ورود پیامک‌های بانکی','primary'))+journal(filtered))
}
function statement(k,id){
 let x=by(k,id),party=k===P,rs=entries(k,id),start=x.initial_balance+sum(rs.filter(r=>r.date<(range.from||'')),r=>r.value),v=start
 let rows=rs.filter(r=>inRange(r.date,range)).map(r=>{v+=r.value;return [fa(r.date),r.text,fmt(Math.max(party?-r.value:r.value,0)),fmt(Math.max(party?r.value:-r.value,0)),fmt(v)]})
 reportData={title:'صورت‌حساب '+x.name,subtitle:(party?x.phone:x.card_number)+'\n'+dates()+' | مانده ابتدا '+fmt(start),headers:['تاریخ','شرح',...(party?['بدهکار','بستانکار']:['واریز','برداشت']),'مانده'],rows,summary:['مانده پایان '+fmt(v)+(party?' '+role(v):'')]}
 main.innerHTML=row('<h1>'+esc(reportData.title)+'</h1>'+btn('go:'+k,'بازگشت'))+box(rangeForm()+'<span class="money">'+esc(reportData.subtitle)+'</span>'+table(reportData.headers,rows.map(r=>r.map(esc)))+'<span class="money">'+esc(reportData.summary[0])+'</span>')
}
const role=v=>v>0?'بستانکار':v<0?'بدهکار':'تسویه',dates=()=>fa((range.from||'ابتدا')+' تا '+(range.to||'پایان')),rangeForm=()=>'<form id="range" class="fields">'+period(range)+'<button>اعمال بازه</button>'+output+'</form>'
function reports(){
 let p=profit(range.from||'',range.to||'9999'),s=sheet(range.to||'9999')
 let rows=[...[...p.groups],['کل درآمد',p.inc],['کل هزینه',p.exp],['سود و زیان خالص',p.net],['نقدینگی',s.cash],['مطالبات',s.rec],['جمع دارایی',s.cash+s.rec],['بدهی اشخاص',s.due-s.loan],['مانده اقساط',s.loan],['جمع بدهی',s.due],['سرمایه خالص',s.net]].map(([t,v])=>[t,fmt(v)])
 reportData={title:'سود و زیان و ترازنامه',subtitle:dates(),headers:['سرفصل','تومان'],rows,summary:['سرمایه خالص '+fmt(s.net)]}
 main.innerHTML+=grid(box(rangeForm()+table(reportData.headers,rows.map(r=>r.map(esc))))+canvas('rep','عملکرد دوره'))
 plot('rep','bar',['جمع دوره'],[[p.inc],[p.exp]],['#7055eb','#ff9978'])
}
function card(k,x){
 let id=x.id,b=(a,t)=>btn(a+':'+id,t),h=esc(x.name||x.title),v
 if(k===A)return box('<div class="bank card">'+row(h+(x.is_active===false?' · بایگانی':'')+icon(2))+'<div dir="ltr">'+fa(x.card_number?.replace(/(.{4})/g,'$1 '))+'</div><div class="value">'+money(balance(A,x))+'</div>تومان</div><br><div class="actions">'+b('ledger','گردش')+b('copy','کارت')+b('iban','شبا')+btn('removeAccount:'+id,x.is_active===false?'بازگردانی از بایگانی':'حذف حساب','bad')+'</div>')
 if(k===P){v=balance(P,x);return box(row('<h2>'+h+'</h2>'+role(v))+row(money(Math.abs(v))+esc(fa(x.phone)))+b('ledger','دفتر معین')+(v?b('quick','تسویه سریع'):''))}
 if(k===I)return box(row(esc(x.type+' · '+x.invoice_no)+fa(x.date_jalali))+row(esc(label(P,x.party_id))+money(x.total))+row(esc(x.status.replaceAll('_',' '))+' مانده '+money(x.total-x.paid_amount))+b('invoice','چاپ و PDF')+(x.total>x.paid_amount?b('pay','پرداخت'):''))
 if(k===C){let paid=x.paid_count*x.installment_amount;return box(row('<h2>'+h+'</h2>'+esc(x.status.replaceAll('_',' ')))+esc(x.kind.replaceAll('_',' ')+' · '+label(P,x.party_id))+'<p>'+fa(x.start_date_jalali+' تا '+x.end_date_jalali)+'</p>'+[['مبلغ هر نوبت',x.installment_amount],['کل بازپرداخت',x.total_repayment],['سود',x.total_repayment-x.principal_amount],['پرداخت‌شده',paid],['مانده',x.total_repayment-paid]].map(([l,n])=>row(l+money(n))).join('')+(x.paid_count<x.total_count?'<p>سررسید '+fa(x.due_date_jalali)+'</p><div class="actions">'+b('clear',x.kind==='قسط'?'پرداخت قسط':'پاس شد')+b('ics','یادآور')+(x.kind!=='قسط'?b('bounce','برگشتی'):'')+'</div>':''))}
 if(k===B){v=x.kind==='هدف'?x.current_amount:spent(x.category_id,x.deadline_jalali.slice(0,7));let pct=Math.round(100*v/x.target_amount);return box(row(h+fa(x.deadline_jalali))+row(money(v)+' از '+money(x.target_amount))+`<progress max="100" value="${pct}" style="accent-color:${x.kind==='هدف'?'#179d88':pct>=100?'#e55353':pct>=80?'orange':'#6749e8'}"></progress>`+fmt(pct)+'٪ '+(x.kind==='هدف'?b('deposit','افزایش پس‌انداز'):pct>=100?'سقف پر شده':pct>=80?'نزدیک سقف':''))}
 return box(row(h+esc(x.type)))
}
function render(){
 if(locked)return
 charts.forEach(c=>c.destroy());charts=[]
 $('#page').textContent=pages[page];$('nav').innerHTML=Object.entries(pages).map(([k,t],i)=>btn('go:'+k,icon(i)+t,page===k?'active':'')).join('')
 $('footer').innerHTML=['home',T,A,'report'].map(k=>btn('go:'+k,icon(Object.keys(pages).indexOf(k))+pages[k],page===k?'active':'')).join('')+btn('menu',icon(9)+'بیشتر')
 if(ledger)return statement(page,ledger)
 if(page==='home')home()
 else{
 main.innerHTML=row('<h1>'+pages[page]+'</h1>'+(![S,'report'].includes(page)?btn('new:'+page,'＋ افزودن','primary'):''))
 if(page===T)transactions()
 else if(page==='report')reports()
 else if(page===S)main.innerHTML+=grid(box('<h2>دفتر و اتصال</h2><p>'+esc(setting('name'))+'</p><div class="row">'+btn('setup','اتصال گوگل شیت')+btn('phone','اتصال گوشی','primary')+btn('profile','سربرگ و مالیات')+btn('pin','رمز ورود')+'</div>')+box('<h2>پشتیبان و خروجی</h2><div class="row">'+btn('backup','پشتیبان JSON')+btn('restore','بازیابی')+btn('excel','اکسل کامل شیت')+'</div>')+(conflict?box('<p>تعارض نسخه‌ها. ابتدا پشتیبان بگیرید.</p>'+btn('remote','پذیرش شیت')+btn('force','جایگزینی شیت با این دستگاه','bad')):''))
 else main.innerHTML+=grid(db[page].slice().reverse().map(x=>card(page,x)).join('')||box('اولین مورد را با دکمه افزودن ثبت کنید.'))
 }
 if(hidden)all('main td,main .card .value').forEach(e=>{if(/[۰-۹0-9]/.test(e.textContent)&&!e.querySelector('button'))e.classList.add('money')});if(!url&&page==='home')main.insertAdjacentHTML('beforeend','<p>اطلاعات نمونه فقط روی این دستگاه هستند. '+btn('setup','اتصال به گوگل شیت')+'</p>')
}
function form(title,html,fn,ok='ذخیره',close=true){
 modal.innerHTML=row('<h2>'+title+'</h2>'+(close?btn('close','×'):''))+'<form><div class="fields">'+html+'</div><p class="bad" id="err"></p><button class="primary">'+ok+'</button></form>'
 if(!modal.open)modal.showModal()
 let f=modal.querySelector('form')
 f.onsubmit=async e=>{e.preventDefault();let submit=e.submitter;if(submit)submit.disabled=true;try{let result=await fn(read(f));if(result!==false){modal.close();toast('انجام شد')}}catch(e){$('#err').textContent=e.message}finally{if(submit)submit.disabled=false}}
 return f
}
const cash=(n,t,v=0)=>field(n,t,v,'cash',true),req=(n,t,v='')=>field(n,t,v,'text',true),date=(n='date_jalali',t='تاریخ',v=today())=>field(n,t,v,'date',true),party=(v='',r=true)=>sel('party_id','طرف‌حساب',db[P],v,r),account=(v='',r=true)=>sel('account_id','حساب',activeAccounts(v),v,r)
function tx(x={}){
 let f=form('ثبت تراکنش',sel('type','نوع',types,x.type||types[0],true)+cash('amount','مبلغ (تومان)',x.amount||'')+date('date_jalali','تاریخ',x.date_jalali)+account(x.account_id)+sel('to_account_id','حساب مقصد',activeAccounts(x.to_account_id),x.to_account_id)+party(x.party_id,false)+sel('category','دسته',db[K],x.category)+field('description','شرح',plain(x))+field('track','کد رهگیری',traceOf(x)),r=>write(()=>{
 let i=types.indexOf(r.type)
 if(i!==2)r.to_account_id='';else check(r.to_account_id&&r.account_id!==r.to_account_id,'حساب مقصد متفاوت انتخاب کنید')
 if(i<2)check(by(K,r.category)?.type===r.type,'دسته مناسب انتخاب کنید');else r.category=''
 if(i>=3)check(r.party_id,'طرف‌حساب انتخاب کنید')
 if(i===2)r.party_id=''
 r.description=tagged(r.description,r.track);delete r.track
 if(x.id)Object.assign(by(T,x.id),r);else db[T].push(transaction(r))
 }))
 let t=f.elements.type;t.onchange=()=>{let i=types.indexOf(t.value)
 for(let [k,b] of Object.entries({to_account_id:i===2,party_id:i!==2,category:i<2}))f.elements[k].parentNode.hidden=!b
 for(let o of f.elements.category.options)o.hidden=!!o.value&&by(K,o.value).type!==t.value
 };t.onchange()
}
function item(){ $('#items').insertAdjacentHTML('beforeend','<div class="item"><input required placeholder="کالا یا خدمت"><input required value="1" aria-label="تعداد"><input class="cash" required placeholder="قیمت واحد">'+btn('remove','×')+'</div>')}
function bill(){
 let f=form('صدور فاکتور',sel('type','نوع',['فروش','خرید'],'فروش',true)+req('invoice_no','شماره',db[I].length+1)+date()+party()+'<div class="full"><div id="items"></div>'+btn('item','＋ قلم جدید')+'</div>'+cash('discount','تخفیف')+field('rate','مالیات ٪',setting('tax'))+cash('paid_amount','پرداخت اولیه')+account('',false)+'<div id="total" class="full"></div>',r=>write(()=>{
 let z=calc();check(!db[I].some(x=>x.invoice_no===r.invoice_no),'شماره تکراری است');check(z.total>0&&r.paid_amount<=z.total&&z.items.every(a=>a.name&&a.qty>0&&a.price>=0)&&z.tax>=0)
 let {rate,account_id,...rest}=r,x={...rest,id:uid(),items_json:JSON.stringify(z.items),subtotal:z.subtotal,tax:z.tax,total:z.total,paid_amount:0,status:'نسیه'}
 db[I].push(x);if(r.paid_amount)settle(x,r.paid_amount,account_id,r.date_jalali)
 }))
 function calc(){
 let items=all('.item').map(el=>{let [a,b,c]=el.querySelectorAll('input');return {name:a.value.trim(),qty:num(b.value),price:num(c.value)}}),subtotal=sum(items,a=>a.qty*a.price),net=subtotal-num(f.elements.discount.value),tax=Math.round(net*num(f.elements.rate.value)/100),total=net+tax
 $('#total').textContent='جمع '+fmt(subtotal)+' | مالیات '+fmt(tax)+' | نهایی '+fmt(total)+' | مانده '+fmt(total-num(f.elements.paid_amount.value));return {items,subtotal,total,tax}
 }
 item();f.oninput=calc;calc()
}
function settle(x,v,a,d){
 check(a&&v>0&&v<=x.total-x.paid_amount&&d>=x.date_jalali,'حساب، تاریخ و مبلغ را بررسی کنید')
 x.paid_amount+=v;x.status=x.total===x.paid_amount?'پرداخت_شده':'نیمه_پرداخت'
 db[T].push(transaction({amount:v,type:'تسویه_فاکتور',account_id:a,date_jalali:d,party_id:x.party_id,ref_id:x.id,description:'تسویه '+x.invoice_no}))
}
function create(k){
 if(k===T)return tx()
 if(k===I)return bill()
 let choose=(n,t,l)=>sel(n,t,l,l[0],true),name=req('name','نام'),initial=cash('initial_balance','مانده اولیه (با علامت)'),title=req('title','عنوان')
 let html={
 [A]:name+choose('type','نوع',['بانکی','نقدی','تنخواه','کیف_پول'])+initial+field('card_number','شماره کارت')+field('sheba','شبا'),
 [P]:name+choose('role','نقش',['مشتری','تامین‌کننده','هر_دو','شخصی'])+initial+field('phone','تلفن')+field('notes','یادداشت')+'<small>مثبت بستانکار، منفی بدهکار</small>',
 [K]:name+choose('type','نوع',types.slice(0,2))+field('color','رنگ','#6749e8','color'),
 [C]:choose('kind','نوع',['قسط','چک_دریافتی','چک_پرداختی'])+title+account()+party('',false)+cash('principal_amount','اصل وام یا مبلغ چک')+cash('installment_amount','مبلغ هر قسط')+cash('total_count','تعداد اقساط',1)+date('start_date_jalali','اولین سررسید')+field('serial_no','سریال'),
 [B]:choose('kind','نوع',['بودجه','هدف'])+title+sel('category_id','دسته هزینه',db[K].filter(x=>x.type==='هزینه'))+cash('target_amount','مبلغ هدف یا سقف')+date('deadline_jalali','مهلت هدف یا تاریخ در ماه بودجه')
 }[k]
 let f=form(pages[k],html,r=>write(()=>{
 if(k===A)r.is_active=true
 if(k===K)r.icon='●'
 if(k===B){if(r.kind==='بودجه')check(r.category_id,'دسته را انتخاب کنید');r.current_amount=0}
 if(k===C){
 if(r.kind!=='قسط'){check(r.party_id,'طرف چک را وارد کنید');r.total_count=1;r.installment_amount=r.principal_amount}
 check(r.total_count>=1&&r.total_count<=1200&&r.principal_amount>0)
 Object.assign(r,{paid_count:0,total_repayment:r.installment_amount*r.total_count,due_date_jalali:r.start_date_jalali,end_date_jalali:shift(r.start_date_jalali,r.total_count-1),status:'در_جریان'})
 }
 db[k].push({id:uid(),...r})
 }))
 if(k===C)f.elements.kind.onchange=()=>{for(let n of ['installment_amount','total_count'])f.elements[n].parentNode.hidden=f.elements.kind.value!=='قسط'}
}
function printDoc(id){check(!hidden,'ابتدا نمایش مبالغ را فعال کنید');
 let doc=reportData
 if(id){
 let x=by(I,id)
 doc={title:'فاکتور '+x.type+' شماره '+x.invoice_no,subtitle:fa(x.date_jalali)+' | '+label(P,x.party_id)+' '+by(P,x.party_id).phone,headers:['شرح','تعداد','فی','جمع'],rows:JSON.parse(x.items_json).map(a=>[a.name,fmt(a.qty),fmt(a.price),fmt(a.qty*a.price)]),summary:['جمع جزء '+fmt(x.subtotal)+' | تخفیف '+fmt(x.discount)+' | مالیات '+fmt(x.tax),'نهایی '+fmt(x.total)+' · '+words(x.total)+' تومان','پرداخت '+fmt(x.paid_amount)+' · مانده '+fmt(x.total-x.paid_amount)],signature:true}
 }else if(page===T)doc={title:'دفتر روزنامه',subtitle:Object.entries(filters).filter(([k,v])=>v).map(([k,v])=>({account_id:label(A,v),party_id:label(P,v),category:label(K,v)})[k]||v).join(' · '),headers,rows:filtered.map(txrow),summary:types.slice(0,2).map(t=>t+' '+fmt(sum(filtered.filter(x=>x.type===t),x=>x.amount)))}
 preview({...doc,subtitle:['name','phone','note'].map(setting).join(' ')+' | تومان\n'+doc.subtitle,charts:charts.map(c=>c.toBase64Image())})
}
function download(name,data,type='application/json'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}

function phoneGuide(){
 return '<ol style="padding-inline-start:22px;line-height:2;margin:8px 0"><li>در گوشی، لینک همین وب‌اپ را در Chrome یا Safari باز کنید. برای نصب، در اندروید از منوی مرورگر و در آیفون از منوی اشتراک‌گذاری، «افزودن به صفحهٔ اصلی» را بزنید و برنامه را از آیکون آن باز کنید.</li><li>در دستگاه متصل به دفتر، «تنظیمات ← اتصال گوشی» را باز کنید. در صفحهٔ کوچک ابتدا «بیشتر» را بزنید.</li><li>نشانی سرویس و توکن را جداگانه با مدیر رمز شخصی خود به گوشی منتقل کنید.</li><li>در گوشی، در فرم اتصال گوگل شیت، نشانی دارای پسوند <b dir="ltr">/exec</b> را در <b dir="ltr">Web App URL</b> و توکن را در <b dir="ltr">Secret Token</b> بچسبانید. اگر در حالت آزمایشی هستید، «نسخه آزمایشی» را بالای صفحه بزنید.</li><li>«اتصال» را بزنید. وقتی «آنلاین» ظاهر شد نام دفتر را بررسی کنید. پیش از ویرایش روی دستگاه دیگر، منتظر پایان ذخیره بمانید و دکمهٔ «آنلاین» را در دستگاه دوم بزنید.</li></ol><small>توکن اجازهٔ خواندن و تغییر کل دفتر را می‌دهد. آن را در چت، عکس یا لینک به اشتراک نگذارید. بعد از انتقال، حافظهٔ کپی را پاک کنید. پین ورود هر دستگاه جداست.</small>'
}
function phonePanel(){
 if(!url||!token)return connect()
 modal.innerHTML=row('<h2>اتصال گوشی</h2>'+btn('close','×'))+'<p>دفتر '+esc(setting('name'))+'</p><div class="row">'+btn('phoneLink','کپی لینک وب‌اپ')+btn('phoneURL','کپی نشانی سرویس')+btn('phoneSecret','کپی توکن','primary')+'</div><div id="err" role="status"></div>'+phoneGuide()
 if(!modal.open)modal.showModal()
}
function phoneAccess(){
 if(!local('pin'))return phonePanel()
 form('تأیید پین',field('code','پین این دستگاه','','password',true),async r=>{
 check(await pinHash(digits(r.code),local('salt'))===local('pin'),'پین اشتباه است')
 phonePanel();return false
 },'ادامه')
}
function connect(){
 if(location.hash==='#demo'){toast('برای ورود به دفتر، نشانی عادی برنامه را باز کنید');return}
 form('اتصال به Google Sheets','<details class="full"><summary style="color:var(--accent);cursor:pointer;font-weight:bold">راهنمای اتصال گوشی به دفتر فعلی</summary>'+phoneGuide()+'</details><p class="full">نشانی و توکن روی همین مرورگر ذخیره می‌شوند. فقط از دستگاه شخصی استفاده کنید. دفتر آزمایشی جداست و به شیت منتقل نمی‌شود.</p>'+req('url','Web App URL',url||'')+field('token','Secret Token','','password',true)+(!url?btn('close','ادامه با دفتر آزمایشی'):''),async r=>{
 check(!state.queue.length||url===r.url,'ابتدا صف ارسال را تکمیل کنید')
 let a=await post('read',{},r.url,r.token.trim());validate(a.data);if(!state.queue.length&&(!url||url===r.url)){await new Promise((ok,no)=>{let t=cache.transaction('books','readwrite');t.objectStore('books').put({rev:a.rev,data:a.data,queue:[]},r.url);t.oncomplete=ok;t.onabort=()=>no(t.error)})}
 save('url',r.url);save('token',r.token.trim());location.reload()
 },'اتصال')
}
async function pinHash(pin,salt){
 let e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pin),'PBKDF2',false,['deriveBits'])
 return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:e.encode(salt),iterations:400000,hash:'SHA-256'},k,256))).join('.')
}
function pin(set){
 if(!set){locked=true;main.innerHTML='';if($('#paperViewer')?.open)$('#paperViewer').close()}
 form(set?'تنظیم پین':'ورود به تراز',field('code',set?'۴ تا ۱۲ رقم، خالی برای حذف':'پین','','password'),async r=>{
 let code=digits(r.code)
 if(set){check(!code||/^\d{4,12}$/.test(code));let salt=uid();save('salt',salt);save('pin',code?await pinHash(code,salt):'')}
 else{check(await pinHash(code,local('salt'))===local('pin'),'پین اشتباه است');locked=false;render();sync()}
 },set?'ذخیره':'ورود',set)
}
async function act(a,el){
 let [op,id]=a.split(':'),x=by(page,id)
 if(locked)return
 switch(op){
 case 'go':page=id;ledger=null;range={};document.body.classList.remove('collapse');render();scrollTo(0,0);break
 case 'menu':document.body.classList.toggle('collapse');break
 case 'theme':save('dark',document.body.classList.toggle('dark')?'1':'0');render();break
 case 'privacy':hidden=!hidden;document.body.classList.toggle('hiddenMoney',hidden);el.style.opacity=hidden?.45:1;render();break
 case 'lock':pin(!local('pin'));break
 case 'pin':pin(true);break
 case 'sync':if(url){if(conflict){page=S;ledger=null;render()}else sync()}else connect();break
 case 'setup':connect();break
 case 'phone':phoneAccess();break
 case 'phoneLink':case 'phoneURL':case 'phoneSecret':{
 if(!modal.open||!url||!token||!el.closest('#modal'))return
 if(op==='phoneSecret'&&!confirm('توکن دسترسی کامل به دفتر در حافظهٔ کپی دستگاه قرار می‌گیرد. کپی شود؟'))return
 await navigator.clipboard.writeText(op==='phoneSecret'?token:op==='phoneURL'?url:location.origin+location.pathname)
 $('#err').textContent=({'phoneLink':'لینک وب‌اپ','phoneURL':'نشانی سرویس','phoneSecret':'توکن'})[op]+' کپی شد.'
 break
 }
 case 'close':modal.close();break
 case 'new':create(id);break
 case 'prev':case 'next':month=shift(month,op==='next'?1:-1);render();break
 case 'edit':tx(by(T,id));break
 case 'del':if(confirm('این تراکنش حذف شود؟'))await write(()=>db[T]=db[T].filter(r=>r.id!==id||r.ref_id));break
 case 'ledger':ledger=id;range={};render();break
 case 'quick':{let v=balance(P,x);tx({type:v>0?'پرداخت_بدهی':'دریافت_طلب',party_id:id,amount:Math.abs(v)});break}
 case 'copy':case 'iban':{let v=op==='copy'?x.card_number:x.sheba;check(v,'شماره ثبت نشده');await navigator.clipboard.writeText(v);toast('کپی شد');break}
 case 'item':item();break
 case 'remove':if(all('.item').length>1)el.closest('.item').remove();modal.querySelector('form').oninput();break
 case 'pay':form('تسویه فاکتور',cash('amount','مبلغ',x.total-x.paid_amount)+account()+date(),r=>write(()=>settle(by(I,id),r.amount,r.account_id,r.date_jalali)));break
 case 'deposit':form('تخصیص پس‌انداز',cash('amount','مبلغ')+'<small>این تخصیص داخلی موجودی حساب را تغییر نمی‌دهد.</small>',r=>write(()=>{check(r.amount>0);by(B,id).current_amount+=r.amount}));break
 case 'bounce':await write(()=>by(C,id).status='برگشتی');break
 case 'clear':form('ثبت پرداخت یا وصول',date()+account(x.account_id),r=>write(()=>{
 let y=by(C,id);check(y.paid_count<y.total_count)
 db[T].push(transaction({...r,type:y.kind==='قسط'?'پرداخت_قسط':y.kind==='چک_دریافتی'?'دریافت_طلب':'پرداخت_بدهی',party_id:y.party_id,amount:y.installment_amount,ref_id:id,description:y.title}))
 y.status=++y.paid_count===y.total_count?'پاس_شده':'در_جریان'
 if(y.status==='در_جریان')y.due_date_jalali=shift(y.start_date_jalali,y.paid_count)
 }));break
 case 'ics':download('Taraz.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Taraz//FA','BEGIN:VEVENT','UID:'+uid()+'@taraz','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+greg(x.due_date_jalali).toISOString().slice(0,10).replaceAll('-',''),'SUMMARY:'+x.title.replace(/[\\,;\r\n]/g,' '),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:سررسید','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar');break
 case 'print':case 'invoice':printDoc(id);break
 case 'sms':sms();break
 case 'receipt':receipt(id);break
 case 'track':traceEdit(id);break
 case 'removeAccount':await removeAccount(id);break
 case 'reset':filters={};render();break
 case 'backup':download('Taraz-'+today().replaceAll('/','-')+'.json',JSON.stringify(db));break
 case 'restore':$('#restore').click();break
 case 'excel':{check(url&&!state.queue.length&&!conflict,'ابتدا همگام‌سازی را تکمیل کنید');let a=await post('excel');download('Taraz.xlsx',Uint8Array.from(atob(a.file),c=>c.charCodeAt(0)),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');break}
 case 'xlsx':{check(window.XLSX,'کتابخانه اکسل بارگیری نشده است');let b=XLSX.utils.book_new();XLSX.utils.book_append_sheet(b,XLSX.utils.aoa_to_sheet([headers,...filtered.map(t=>[...txrow(t).slice(0,-1),t.amount])]),'دفتر');XLSX.writeFile(b,'Journal.xlsx');break}
 case 'profile':form('مشخصات دفتر',['name','phone','note','tax'].map((k,i)=>field(k,['نام','تلفن','متن سربرگ','مالیات پیش‌فرض ٪'][i],setting(k))).join(''),r=>write(()=>{check(+r.tax>=0&&+r.tax<=100);for(let x of db[S])if(Object.hasOwn(r,x.key))x.value=r[x.key]}));break
 case 'remote':case 'force':if(confirm('نسخه دیگر کنار گذاشته می‌شود. ادامه می‌دهید؟')){
 state.rev=conflict.rev;if(op==='remote'){state.queue=[];db=state.data=validate(conflict.data)}else state.queue=[{id:uid(),data:db}]
 conflict=null;await persist();render();sync()
 }break
 }}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-a]')
 if(el)act(el.dataset.a,el).catch(e=>{if(modal.open)$('#err').textContent=e.message;else toast(e.message)})
 else if(innerWidth<=960&&!e.target.closest('aside'))document.body.classList.remove('collapse')
})
document.addEventListener('input',e=>{
 let i=e.target;if(i.matches('.cash')){
 let s=digits(i.value).replace(/[^0-9-]/g,'');i.value=s.replace(/\B(?=(\d{3})+(?!\d))/g,',')
 }
})
main.onsubmit=e=>{e.preventDefault();try{let r=read(e.target);if(e.target.id==='range')range=r;else filters=r;render()}catch(e){toast(e.message)}}
$('#restore').onchange=async e=>{try{let d=validate(JSON.parse(await e.target.files[0].text()));if(confirm('تمام اطلاعات دفتر با فایل جایگزین شود؟'))await write(()=>{db=d;ledger=null})}catch(e){toast(e.message)}finally{e.target.value=''}}
modal.oncancel=e=>{if(locked)e.preventDefault()}
async function boot(){
 document.body.classList.toggle('dark',local('dark')==='1');$('[data-a="privacy"]').innerHTML=icon(10)
 await storage()
 if(local('pin'))pin(false);else{render();sync();if(location.hash!=='#demo'&&!url&&!local('seen')){save('seen','1');connect()}}
 addEventListener('online',sync);addEventListener('offline',sync);setInterval(()=>{if(url&&!locked&&!document.hidden&&!modal.open)sync()},30000)
 if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js')
}
boot().catch(e=>toast(e.message))
addEventListener('hashchange',()=>location.reload())
addEventListener('load',()=>{if(db&&!locked)render()})
let dateTarget,dm
const picker=document.createElement('dialog')
document.body.append(picker)
function drawCalendar(){
 let first=(greg(dm+'/01').getUTCDay()+1)%7,last=+jal(new Date(+greg(shift(dm,1)+'/01')-86400000)).slice(-2)
 picker.innerHTML=row('<button id="previous">‹</button>'+mn(dm)+' '+fa(dm.slice(0,4))+'<button id="following">›</button>')+'<div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:3px">'+['ش','ی','د','س','چ','پ','ج'].map(x=>'<b>'+x+'</b>').join('')+'<i></i>'.repeat(first)+Array.from({length:last},(_,i)=>'<button style="padding:7px 0" data-day="'+dm+'/'+pad(i+1)+'">'+fa(i+1)+'</button>').join('')+'</div><br><button data-day="'+today()+'">امروز</button> <button id="cancelDay">بستن</button>'
}
picker.onclick=e=>{let b=e.target;if(b.dataset.day){dateTarget.value=b.dataset.day;picker.close()}else if(b.id==='cancelDay')picker.close();else if(['previous','following'].includes(b.id)){dm=shift(dm,b.id==='previous'?-1:1);drawCalendar()}}
document.addEventListener('click',e=>{if(e.target.matches('.date')){dateTarget=e.target;dm=today().slice(0,7);try{greg(dateTarget.value);dm=dateTarget.value.slice(0,7)}catch{}drawCalendar();picker.showModal()}})

