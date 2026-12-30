(() => {
  'use strict';
  const units = 'صفر یک دو سه چهار پنج شش هفت هشت نه ده یازده دوازده سیزده چهارده پانزده شانزده هفده هجده نوزده'.split(' ');
  const tens = '۰ ۱ بیست سی چهل پنجاه شصت هفتاد هشتاد نود'.split(' ');
  const hundreds = '۰ یکصد دویست سیصد چهارصد پانصد ششصد هفتصد هشتصد نهصد'.split(' ');
  const scales = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون', 'کوادریلیون', 'کوینتیلیون'];
  window.words = value => {
    const str = String(value).replace(/[۰-۹٠-٩]/g, c => c.charCodeAt(0) & 15).replace(/[,٬\s]/g, '');
    if (!/^-?\d+$/.test(str) || str.replace(/^-?0*/, '').length > 21) return 'مبلغ نامعتبر';
    let n = BigInt(str), i = 0;
    const negative = n < 0n;
    if (negative) n = -n;
    if (!n) return units[0];
    const chunks = [];
    while (n) {
      const a = Number(n % 1000n), b = a % 100, parts = [];
      if (a >= 100) parts.push(hundreds[Math.floor(a / 100)]);
      if (b >= 20) parts.push(tens[Math.floor(b / 10)]);
      const u = b >= 20 ? b % 10 : b;
      if (u) parts.push(units[u]);
      if (a) chunks.unshift((parts.join(' و ') + ' ' + scales[i]).trim());
      i++;
      n /= 1000n;
    }
    return (negative ? 'منفی ' : '') + chunks.join(' و ');
  };
  const css = document.createElement('style');
  css.textContent = `
    #paperViewer { background:#e9ebf2;color:#17223d;border:0;border-radius:16px;width:min(960px,97vw);max-width:97vw;max-height:94dvh;padding:0;overflow:auto;color-scheme:light;direction:rtl }
    #paperViewer::backdrop {background:#070b19aa}
    #paperViewer .paperTools {position:sticky;top:0;right:0;z-index:2;background:white;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px;box-shadow:0 1px 9px #171e3822}
    #paperViewer button {background:#373d86;color:white;border:none;border-radius:10px;cursor:pointer;font:inherit;font-size:14px;padding:9px 13px;min-height:42px}
    #paperViewer button:last-of-type {background:#edf0fa;color:#17223d}
    #paperViewer button:disabled {opacity:.65}
    #paperViewer .paperScroll {padding:16px;min-width:max-content}
    #paperViewer #print {display:block!important;position:static;visibility:visible;width:186mm;height:auto;margin:auto;padding:0;overflow:visible}
    .paperSheet,.paperSheet * {box-sizing:border-box;direction:rtl;color:#18223b;white-space:normal;overflow-wrap:anywhere;font-family:Vazirmatn,Tahoma,sans-serif;letter-spacing:normal;text-shadow:none}
    .paperSheet {width:186mm;height:271mm;position:relative;background:white!important;color-scheme:light;padding:4mm 4mm 11mm;line-height:1.75;font-size:10pt;text-align:right;break-after:page;print-color-adjust:exact;-webkit-print-color-adjust:exact}
    .paperSheet:last-child {break-after:auto}
    #paperViewer .paperSheet {margin-bottom:18px;box-shadow:0 2px 8px #18234219}
    .paperSheet .paperTop,.paperSheet .paperFoot,.paperSheet .paperSign {display:flex;align-items:center;justify-content:space-between;gap:10px}
    .paperSheet .paperTop {border-bottom:2px solid #343d84;padding-bottom:3mm;margin-bottom:3mm}
    .paperSheet .paperTop strong {font-size:15pt;color:#293374}
    .paperSheet .paperTop span,.paperSheet .paperFoot {font-size:8.5pt;color:#46516b}
    .paperSheet .paperFoot {position:absolute;bottom:2mm;left:4mm;right:4mm;border-top:1px solid #cbd2df;padding-top:1mm}
    .paperSheet .paperSub {white-space:pre-line;margin-bottom:4mm}
    .paperSheet table {display:table;width:100%;min-width:0;border-collapse:collapse;table-layout:auto;font-size:9pt;background:white;margin:0}
    .paperSheet thead {display:table-header-group}
    .paperSheet tr,.paperSheet .paperTotal,.paperSheet .paperSign,.paperSheet img {break-inside:avoid;page-break-inside:avoid}
    .paperSheet th,.paperSheet td {position:static;text-align:right;padding:2mm 1.4mm;border:1px solid #d3d9e4;line-height:1.6;font-size:inherit;background:white;white-space:pre-line;unicode-bidi:plaintext}
    .paperSheet th {background:#e9edf7;font-weight:700}
    .paperSheet tbody tr:nth-child(even) td {background:#f8f9fc}
    .paperSheet .paperTotal {margin-top:4mm;background:#eff2fa;padding:3mm;border-right:3px solid #343d84;font-weight:600;white-space:pre-line}
    .paperSheet .paperSign {padding:8mm 12mm 18mm}
    .paperSheet img {display:block;max-width:100%;max-height:90mm;margin:5mm auto 0}
    @page {size:A4;margin:12mm}
    @media print {
      body.paperPrinting,html:has(body.paperPrinting) {display:block!important;overflow:visible!important;background:white!important;margin:0!important;padding:0!important;height:auto!important;min-height:0!important}
      body.paperPrinting > :not(#print) {display:none!important}
      body.paperPrinting > #print {display:block!important;position:static!important;visibility:visible!important;overflow:visible!important;margin:0!important;padding:0!important;width:186mm!important;height:auto!important}
      body.paperPrinting #print * {visibility:visible!important}
    }`;
  document.head.append(css);
  function node(type, cls, content) {
    const el = document.createElement(type);
    if (cls) el.className = cls;
    if (content != null) el.textContent = String(content).replace(/\d/g, c => '۰۱۲۳۴۵۶۷۸۹'[c]);
    return el;
  }
  const viewer = node('dialog');
  viewer.id = 'paperViewer';
  viewer.setAttribute('aria-label','پیش‌نمایش چاپ');
  const tools = node('div','paperTools'), scroll = node('div','paperScroll');
  const direct = node('button','','چاپ مستقیم A4'), save = node('button','','دانلود PDF'), close = node('button','','بستن'), msg = node('span');
  for (const b of [direct,save,close]) b.type='button';
  const png=node('button','','دانلود عکس PNG');png.type='button';tools.append(direct,save,png,close,msg);
  viewer.append(tools,scroll);
  const disable = value => { png.disabled = direct.disabled = save.disabled = value };
  close.onclick = () => viewer.close();
  window.preview = async ({title='گزارش', subtitle='', headers=[], rows=[], summary=[], charts=[], signature=false, image=false}) => {
    const box = document.getElementById('print') || node('div');
    box.id='print';
    box.hidden=false;png.hidden=!image;
    box.replaceChildren();
    document.body.append(viewer);
    scroll.append(box);
    disable(true);
    msg.textContent='آماده‌سازی…';
    if (!viewer.open) viewer.showModal();
    viewer.scrollTop=0;
    const now = new Date();
    const stamp = new Intl.DateTimeFormat('fa-IR-u-ca-persian',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).format(now);
    const date = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn',{year:'numeric',month:'2-digit',day:'2-digit'}).format(now).replace(/[^0-9]+/g,'-');
    const filename = title.replace(/[^\p{L}\p{N}]+/gu,'_').slice(0,75)+'_'+date+'.pdf';
    const pages = [], footers = [];
    let page,foot,tbody;
    const addRow = (container,values,tag) => {
      const tr = node('tr');
      for (const v of values) tr.append(node(tag,'',v));
      container.append(tr);
      return tr;
    };
    function fresh(table) {
      page=node('div','paperSheet');
      const top=node('div','paperTop');
      top.append(node('strong','',title),node('span','','چاپ '+stamp));
      foot=node('div','paperFoot');
      foot.append(node('span','','واحد مبالغ • تومان'),node('span'));
      page.append(top,node('div','paperSub',subtitle),foot);
      if(table){
        const grid=node('table');
        addRow(grid.createTHead(),headers,'th');
        tbody=grid.createTBody();
        page.append(grid);
      }
      pages.push(page);
      footers.push(foot.lastChild);
      box.append(page);
    }
    const overflow = () => page.lastChild.getBoundingClientRect().bottom > foot.getBoundingClientRect().top - 5;
    const check = () => {if(overflow()) throw Error('متن یک ردیف یا سربرگ بیش از ظرفیت صفحه است.')};
    const add = el => {
      page.append(el);
      if(overflow()){el.remove(); fresh(false);page.append(el);check()}
    };
    try {
      fresh(headers.length);
      await document.fonts.ready;
      for(const row of rows){
        const tr=addRow(tbody,row,'td');
        if(overflow()){
          tr.remove();
          if(!tbody.children.length) throw Error('یک ردیف در صفحه جا نمی‌شود.');
          fresh(true);
          tbody.append(tr);
          check();
        }
      }
      if(summary.length) add(node('div','paperTotal',summary.join('\n')));
      for(const url of charts){
        if(!/^data:image\/(png|jpeg|webp);base64,/.test(url)) continue;
        const img=node('img');
        img.src=url;
        await img.decode();
        add(img);
      }
      if(signature){
        const area=node('div','paperSign');
        area.append(node('span','','مهر و امضای فروشنده'),node('span','','امضای خریدار'));
        add(area);
      }
      footers.forEach((el,i) => el.textContent=('صفحه '+(i+1)+' از '+pages.length).replace(/\d/g,c=>'۰۱۲۳۴۵۶۷۸۹'[c]));
      msg.textContent='';
      disable(false);
    }catch(err){msg.textContent=err.message;return}
    direct.onclick=()=>{
      viewer.close();
      document.body.append(box);
      document.body.classList.add('paperPrinting');
      window.addEventListener('afterprint',()=>{
        document.body.classList.remove('paperPrinting');
        scroll.append(box);
        if(!viewer.open) viewer.showModal();
      },{once:true});
      window.print();
    };
    png.onclick=()=>generate(true);
    save.onclick=()=>generate(false);
    const generate=async(asImage)=>{
      if(!window.html2pdf){msg.textContent='کتابخانه PDF بارگیری نشده است. از چاپ مستقیم استفاده کنید.';return}
      disable(true);
      close.disabled=true;
      viewer.oncancel=e=>e.preventDefault();
      try{
        let pdf;
        for(const [i,sheet] of pages.entries()){
          msg.textContent='ساخت صفحه '+(i+1).toLocaleString('fa-IR');
          const worker=window.html2pdf().set({
            margin:12,filename,image:{type:'jpeg',quality:0.98},
            html2canvas:{scale:2.5,backgroundColor:'#ffffff',logging:false,useCORS:true},
            jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:[]}
          }).from(sheet).toCanvas();
          if(asImage){
            const canvas=await worker.get('canvas');
            const a=node('a');a.download=filename.slice(0,-4)+(pages.length>1?'-'+(i+1):'')+'.png';const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
            if(!blob)throw Error('PNG');
            a.href=URL.createObjectURL(blob);
            viewer.append(a);a.click();a.remove();
            setTimeout(()=>URL.revokeObjectURL(a.href),60000);
            continue;
          }
          if(!i) pdf=await worker.toPdf().get('pdf');
          else {
            const canvas=await worker.get('canvas');
            pdf.addPage();
            pdf.addImage(canvas.toDataURL('image/jpeg',0.98),'JPEG',12,12,186,186*canvas.height/canvas.width);
            canvas.width=canvas.height=0;
          }
        }
        if(!asImage)pdf.save(filename);
        msg.textContent='';
      }catch{msg.textContent='ساخت فایل ناموفق بود. چاپ مستقیم را امتحان کنید.'}
      finally{disable(false);close.disabled=false;viewer.oncancel=null}
    };
  };
})();
