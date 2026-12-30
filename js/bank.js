// Tracking codes live alongside the description for compatibility with existing Sheets deployments.
const tracePattern=/\n⟦رهگیری: ([A-Za-z0-9_.\/-]{1,80})⟧$/
function traceOf(x){return (x.description||'').match(tracePattern)?.[1]||''}
function plain(x){return (x.description||'').replace(tracePattern,'')}
function tagged(text,code){
 code=digits(code).trim()
 check(!code||/^[A-Za-z0-9_.\/-]{1,80}$/.test(code),'کد رهگیری باید حداکثر ۸۰ نویسه و شامل حروف انگلیسی، رقم یا . / - _ باشد.')
 return text+(code?'\n⟦رهگیری: '+code+'⟧':'')
}
function traceEdit(id){
 const x=by(T,id)
 form('کد رهگیری تراکنش',field('track','کد رهگیری',traceOf(x)),r=>write(()=>{
 let t=by(T,id);t.description=tagged(plain(t),r.track)
 }))
}
function receipt(id){
 check(!hidden,'ابتدا نمایش مبالغ را فعال کنید')
 const x=by(T,id)
 const details=[['تاریخ',fa(x.date_jalali)],['نوع',x.type.replaceAll('_',' ')],['حساب',label(A,x.account_id)]]
 if(x.to_account_id)details.push(['مقصد',label(A,x.to_account_id)])
 if(x.party_id)details.push(['طرف‌حساب',label(P,x.party_id)])
 if(x.category)details.push(['دسته',label(K,x.category)])
 details.push(['کد رهگیری',traceOf(x)||'—'],['شرح',plain(x)||'—'],['مبلغ (تومان)',fmt(x.amount)])
 preview({title:'فاکتور تراکنش '+id.slice(0,8),subtitle:['name','phone','note'].map(setting).filter(Boolean).join(' · ')+'\nشناسه سند '+id,headers:['مشخصات','مقدار'],rows:details,summary:[words(x.amount)+' تومان','این سند از دفتر تراز صادر شده و تأییدیهٔ بانک نیست.'],image:true})
}
function linkedAccount(id){
 return db[T].some(x=>x.account_id===id||x.to_account_id===id)||db[C].some(x=>x.account_id===id)
}
async function removeAccount(id){
 const x=by(A,id)
 if(x.is_active===false)return write(()=>by(A,id).is_active=true)
 const archive=linkedAccount(id)
 const msg=archive?'این حساب سابقه دارد. برای حفظ گزارش‌ها و مانده، از انتخاب‌های جدید بایگانی شود؟':'حساب و ماندهٔ اولیه آن از دفتر حذف شود؟'
 if(!confirm(x.name+' · '+fmt(balance(A,x))+' تومان\n'+msg))return
 await write(()=>{
 if(archive)by(A,id).is_active=false
 else {check(!linkedAccount(id));db[A]=db[A].filter(a=>a.id!==id)}
 })
 toast(archive?'حساب بایگانی شد':'حساب حذف شد')
}
function activeAccounts(id){return db[A].filter(a=>a.is_active!==false||a.id===id)}
function parseBank(raw,accounts){
 let s=digits(raw).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[٬،]/g,',').replace(/[\u200c\u200e\u200f\u202a-\u202e]/g,' ').replace(/[−–]/g,'-').replace(/ريال|﷼/g,'ریال')
 check(!/(رمز|کد\s*(تأیید|تایید|فعال)|otp|ناموفق|لغو شد|انجام نشد|موجودی کافی نیست)/i.test(s),'پیام رمز، تأیید یا تراکنش ناموفق را حذف کنید.')
 let ref=s.match(/(?:پیگیری|پی\s*گیری|رهگیری|ره\s*گیری|شماره\s*مرجع|کد\s*مرجع|شناسه\s*تراکنش|ref(?:erence)?|rrn|trace)[\s:#=.-]*([A-Za-z0-9][A-Za-z0-9_./-]*)/i)?.[1]||''
 let dateMatch=s.match(/(?:^|[^\d])((?:13|14)?\d\d)[\/.-](\d{1,2})[\/.-](\d{1,2})(?!\d)/)
 let day=''
 if(dateMatch){let y=dateMatch[1];day=(y.length===2?(+y>80?'13':'14'):'')+y+'/'+pad(dateMatch[2])+'/'+pad(dateMatch[3]);try{greg(day)}catch{day=''}}
 let body=s.replace(/(?:پیگیری|پی\s*گیری|رهگیری|ره\s*گیری|شماره\s*مرجع|کد\s*مرجع|شناسه\s*تراکنش|ref(?:erence)?|rrn|trace)[\s:#=.-]*[A-Za-z0-9][A-Za-z0-9_./-]*/gi,' ').replace(/(?:مانده|موجودی|باقی\s*مانده|balance|کارمزد)[^\d\n]*[+-]?[\d,.]+(?:\s*(?:ریال|تومان))?/gi,' ').replace(/(?:شماره\s*)?(?:کارت|حساب|سپرده|شبا)\s*[:=]?\s*[\d*xX.-]+/g,' ').replace(dateMatch?.[0]||'',' ').replace(/\d{1,2}:\d{2}(?::\d{2})?/g,' ')

 const plus=/واریز|بستانکار|افزایش|دریافت|برگشت|credit|deposit/i.test(body),minus=/برداشت|بدهکار|کاهش|خرید|پرداخت|withdraw|debit/i.test(body)
 let match=body.match(/(?:مبلغ|واریز|برداشت|خرید|بستانکار|بدهکار|افزایش|کاهش|پرداخت|دریافت|amount|credit|debit)[^\d+\-]{0,22}([+-]?)\s*([\d,.]+)\s*(ریال|تومان|تومن|IRR|IRT)?/i)
 if(match&&!/^\d/.test(match[2]))match=null
 if(!match)match=body.match(/([+-]?)\s*(\d[\d,.]*)\s*(ریال|تومان|تومن|IRR|IRT)/i)||body.match(/([+-])\s*(\d[\d,.]*)/i)||body.match(/()(\d[\d,.]{2,})\s*[+-](?:\s|$)/)
 let amount=match?.[2]?.replace(/[,.]/g,'')||'',sign=match?.[1]||body.match(/\d([+-])(?:\s|$)/)?.[1]
 if(amount&&!/^\d+$|^\d{1,3}([,.]\d{3})+$/.test(match[2]))amount=''
 let type=plus!==minus?(plus?'درآمد':'هزینه'):!plus&&sign?(sign==='+'?'درآمد':'هزینه'):''
 if(sign&&type&&((sign==='+')!==(type==='درآمد')))type=''
 let unit=match?.[3]||'',currency=/توم|IRT/i.test(unit)?'تومان':unit?'ریال':''
 if(!amount){let standalone=body.match(/(?:^|\s)(\d{1,3}(?:[,.]\d{3})+)(?:\s|$)/);if(standalone)amount=standalone[1].replace(/[,.]/g,'')}
 let hits=accounts.filter(x=>{let last=x.card_number.replace(/\D/g,'').slice(-4);return last.length===4&&new RegExp(last+'(?!\\d)').test(s)})
 if(!hits.length)hits=accounts.filter(x=>x.name.length>=3&&s.includes(x.name))
 return {type,amount,currency,day,ref,account:hits.length===1?hits[0].id:''}
}
function sms(){
 if(!activeAccounts().length){form('ابتدا حساب بسازید','<p class="full">برای ثبت پیامک، یک حساب بانکی فعال لازم است.</p>',()=>{create(A);return false},'افزودن حساب');return}
 let f=form('ورود پیامک‌های بانکی','<p class="full">پیامک‌های برداشت یا واریز را اینجا بچسبانید. بین دو پیام یک خط خالی بگذارید. رمز یک‌بارمصرف وارد نکنید. متن اصلی در شیت ذخیره نمی‌شود.</p><textarea class="full" rows="8" name="sms" required placeholder="برداشت ۲۵۰٬۰۰۰ ریال …"></textarea>',r=>{
 let parts=r.sms.trim().split(/\r?\n[ \t]*\r?\n+/).filter(s=>s.trim())
 check(parts.length>0&&parts.length<=50,'هر بار ۱ تا ۵۰ پیام وارد کنید')
 let data=parts.map(s=>parseBank(s,activeAccounts()))
 reviewBank(parts,data);return false
 },'تحلیل و پیش‌نمایش')
}
function reviewBank(parts,data){
 let html='<p class="full">مبلغ و واحد اصلی را با هر پیام تطبیق دهید. فقط موارد انتخاب‌شده با تأیید شما ثبت می‌شوند.</p>'
 data.forEach((d,i)=>{
 let n=String(i)
 html+='<fieldset class="full smsBox"><legend><label><input type="checkbox" name="use'+n+'" checked> پیام '+fa(i+1)+'</label></legend><div class="smsText">'+esc(parts[i])+'</div><div class="fields">'+
 sel('kind'+n,'عملیات',[{id:'درآمد',name:'واریز · درآمد'},{id:'هزینه',name:'برداشت · هزینه'},{id:'انتقال',name:'انتقال بین حساب‌ها'},{id:'دریافت_طلب',name:'دریافت طلب'},{id:'پرداخت_بدهی',name:'پرداخت بدهی'}],d.type)+sel('acc'+n,'حساب',activeAccounts(),d.account)+
 field('amt'+n,'مبلغ پیامک',d.amount,'cash')+sel('unit'+n,'واحد پیامک',['ریال','تومان'],d.currency)+
 field('day'+n,d.day?'تاریخ':'تاریخ · پیش‌فرض امروز',d.day||today(),'date')+field('ref'+n,'کد رهگیری',d.ref)+
 sel('cat'+n,'دسته',db[K])+sel('dest'+n,'حساب مقصد',activeAccounts())+sel('person'+n,'طرف‌حساب',db[P])+field('memo'+n,'شرح','تراکنش بانکی')+'</div><div class="smsResult good"></div></fieldset>'
 })
 let f=form('مرور پیامک‌ها',html,async r=>{
 let list=[]
 data.forEach((d,i)=>{
 if(!r['use'+i])return
 let val=k=>r[k+i],type=val('kind'),account_id=val('acc'),amount=val('amt')/(val('unit')==='ریال'?10:1),date_jalali=val('day'),direct=types.slice(0,2).includes(type)
 let category=direct?val('cat'):'',party_id=types.indexOf(type)>2?val('person'):'',to_account_id=type==='انتقال'?val('dest'):''
 check(type&&account_id&&date_jalali&&val('unit')&&Number.isSafeInteger(amount)&&amount>0&&(!direct||by(K,category)?.type===type)&&(type!=='انتقال'||to_account_id&&to_account_id!==account_id)&&(types.indexOf(type)<3||party_id),'پیام '+fa(i+1)+' را بررسی کنید. مبلغ نهایی باید تومان صحیح باشد و تمام فیلدهای لازم انتخاب شوند.')
 let x=transaction({type,amount,account_id,date_jalali,category,party_id,to_account_id,description:tagged(val('memo'),val('ref'))})
 let dup=[...db[T],...list].some(y=>y.account_id===account_id&&y.date_jalali===date_jalali&&(traceOf(x)?traceOf(y)===traceOf(x):y.amount===amount&&y.type===type))
 if(dup&&!confirm('پیام '+fa(i+1)+' مشابه سند قبلی است. دوباره ثبت شود؟'))throw Error('ثبت انجام نشد. تیک پیام تکراری را بردارید.')
 list.push(x)
 })
 check(list.length,'حداقل یک پیام انتخاب کنید')
 if(!confirm('ثبت '+fa(list.length)+' سند در دفتر؟\n'+list.map(x=>x.type.replaceAll('_',' ')+' · '+label(A,x.account_id)+' · '+fmt(x.amount)+' تومان').join('\n')))return false
 await write(()=>db[T].push(...list))
 },'تأیید و ثبت انتخاب‌ها')
 function refresh(i){
 let el=k=>f.elements[k+i],type=el('kind').value,category=el('cat'),v=num(el('amt').value)/(el('unit').value==='ریال'?10:1)
 for(let [k,visible] of Object.entries({cat:types.slice(0,2).includes(type),dest:type==='انتقال',person:types.indexOf(type)>2}))el(k).parentNode.hidden=!visible
 for(let o of category.options)o.hidden=!!o.value&&by(K,o.value).type!==type
 if(category.selectedOptions[0]?.hidden||!category.value)category.value=db[K].find(x=>x.type===type&&x.name==='سایر')?.id||''
 f.querySelectorAll('.smsResult')[i].textContent=el('unit').value&&v?'مبلغ نهایی '+fmt(v)+' تومان':'مبلغ و واحد را مشخص کنید'
 }
 data.forEach((d,i)=>{f.elements['use'+i].onchange=e=>{for(let input of e.target.closest('fieldset').querySelectorAll('select,input:not([type=checkbox])'))input.disabled=!e.target.checked};refresh(i);for(let k of ['kind','unit','amt'])elBind(k,i)})
 function elBind(k,i){f.elements[k+i].oninput=()=>refresh(i)}
}
