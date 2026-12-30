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

const props=PropertiesService.getScriptProperties()
function setup(){
 const ss=SpreadsheetApp.getActiveSpreadsheet(),seed=blank()
 if(!props.getProperty('TOKEN'))props.setProperty('TOKEN',Utilities.getUuid()+Utilities.getUuid())
 props.setProperty('BOOK',ss.getId())
 for(let [k,h] of Object.entries(schema)){
 const sh=ss.getSheetByName(k)||ss.insertSheet(k),cols=h.split(' ')
 if(!sh.getLastRow()){
 let rows=[cols,...seed[k].map(x=>cols.map(c=>x[c]))]
 sh.getRange(1,1,rows.length,cols.length).setValues(rows)
 sh.setFrozenRows(1);sh.getRange(1,1,1,cols.length).setBackground('#6749e8').setFontColor('white')
 }}
 SpreadsheetApp.flush()
}
function read_(ss){
 let data={}
 for(let [k,h] of Object.entries(schema)){
 const rows=ss.getSheetByName(k).getDataRange().getValues(),cols=h.split(' ')
 if(rows.shift().join(' ')!==h)throw Error('ستون‌های '+k+' تغییر کرده‌اند')
 data[k]=rows.map(r=>Object.fromEntries(cols.map((c,i)=>[c,r[i]])))
 }
 return data
}
function version_(d){return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(d),Utilities.Charset.UTF_8))}
function commit_(ss,d,old){
 let requests=[]
 for(let [k,h] of Object.entries(schema)){
 let sh=ss.getSheetByName(k),sheetId=sh.getSheetId(),cols=h.split(' ')
 if(!Array.isArray(d[k]))throw Error('ساختار نامعتبر')
 let rows=d[k].map(x=>({values:cols.map(c=>{
 let v=x[c],t=typeof v
 if(!['string','boolean','number'].includes(t))throw Error('مقدار نامعتبر')
 return {userEnteredValue:{[t==='boolean'?'boolValue':t+'Value']:v}}
 })}))
 let end=1+Math.max(rows.length,old[k].length)
 if(end===1||JSON.stringify(old[k])===JSON.stringify(d[k]))continue
 if(end>sh.getMaxRows())requests.push({appendDimension:{sheetId,dimension:'ROWS',length:end-sh.getMaxRows()}})
 requests.push({updateCells:{range:{sheetId,startRowIndex:1,endRowIndex:end,startColumnIndex:0,endColumnIndex:cols.length},rows,fields:'userEnteredValue'}})
 }
 if(requests.length)Sheets.Spreadsheets.batchUpdate({requests},ss.getId())
}
function doPost(e){
 const lock=LockService.getScriptLock(),reply=x=>ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON)
 try{
 let q=JSON.parse(e.postData.contents)
 if(!q.token||q.token!==props.getProperty('TOKEN'))return reply({error:'توکن نامعتبر است'})
 lock.waitLock(20000)
 let id=props.getProperty('BOOK'),ss=SpreadsheetApp.openById(id)
 if(q.action==='excel'){
 let url='https://docs.google.com/spreadsheets/d/'+id+'/export?format=xlsx'
 return reply({file:Utilities.base64Encode(UrlFetchApp.fetch(url,{headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}}).getContent())})
 }
 let data=read_(ss),rev=version_(data)
 if(q.action==='write'){
 if(props.getProperty('LAST')===q.id&&props.getProperty('REV')===rev)return reply({rev})
 if(q.base!==rev)return reply({conflict:true,rev,data})
 commit_(ss,q.data,data)
 let values=Sheets.Spreadsheets.Values.batchGet(id,{ranges:Object.keys(schema),valueRenderOption:'UNFORMATTED_VALUE'}).valueRanges
 let canonical={}
 Object.entries(schema).forEach(([k,h],i)=>canonical[k]=(values[i].values||[]).slice(1).map(r=>Object.fromEntries(h.split(' ').map((c,j)=>[c,r[j]??'']))))
 rev=version_(canonical)
 props.setProperties({LAST:q.id,REV:rev})
 return reply({rev})
 }
 return reply(q.base===rev?{rev}:{rev,data})
 }catch(err){return reply({error:String(err.message).slice(0,220)})}
 finally{if(lock.hasLock())lock.releaseLock()}
}
