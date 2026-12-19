// Chỉ lấy mã và tài nguyên tĩnh. Không sao chép DOM, nội dung hoặc tệp đang mở.
const pdf=!!document.querySelector('#drop-zone');
const cdn='https://cdn.jsdelivr.net/npm/';
const assets={
 zip:cdn+'fflate@0.8.2/esm/browser.js',
 ...(pdf?{
  pdfjs:cdn+'pdfjs-dist@4.10.38/build/pdf.min.mjs',
  worker:cdn+'pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
  lib:cdn+'pdf-lib@1.17.1/dist/pdf-lib.min.js',
  kit:cdn+'@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js',
  ocr:cdn+'tesseract.js@5.1.1/dist/tesseract.esm.min.js',
  scan:cdn+'tesseract.js@5.1.1/dist/worker.min.js',
  core:cdn+'tesseract.js-core@5.1.1/tesseract-core-lstm.wasm.js',
  vie:cdn+'@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz'
 }:{})
};
const modules=pdf?['sample-pdf.js','word-pdf.js','pdf-analyzer.js','layout-engine.js','ooxml-writer.js','app.js']:
 ['bo-cuc.mjs','zip.mjs','quy-tac.mjs','word.mjs','mau-loi.mjs','luu-tep.mjs','tao-docx.mjs','du-lieu-nd30.mjs','ung-dung.mjs','cong-cu.mjs'];
async function read(path,binary=false){
 const res=await fetch(path);
 if(!res.ok) throw Error('Không tải được '+path);
 if(!binary) return res.text();
 return new Promise((resolve,reject)=>{
  const f=new FileReader();
  f.onload=()=>resolve(f.result);
  f.onerror=reject;
  res.blob().then(b=>f.readAsDataURL(b),reject);
 });
}
async function boot(data){
 const js=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
 const urls={};
 for(const k of ['zip','pdfjs','ocr']) if(data[k]) urls[k]=js(data[k]);
 if(data.worker){
   window.pdfWorkerSource=data.worker;
   window.embeddedFonts=data.fonts;
   // Chỉ cho phép worker ngoại tuyến đọc dữ liệu tiếng Việt đi kèm.
   const localLang = 'const nativeFetch=self.fetch.bind(self);self.fetch=url=>String(url).endsWith("/vie.traineddata.gz")?nativeFetch('+JSON.stringify(data.vie)+'):Promise.reject(Error("Chỉ hỗ trợ tiếng Việt"));';
   window.localOCR={path:js(data.core+'\n;'+localLang+'\n;'+data.scan)};
   for(const k of ['lib','kit']){
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=js(data[k]);script.onload=resolve;script.onerror=reject;document.head.append(script);
    });
   }
 }
 for(const name of data.order){
   const code=data[name].replace(/(from\s*['"])\.\/([\w.-]+)(?:\?v=\d+)?/g,(_,start,file)=>start+urls[file])
    .replaceAll(data.assets.zip,urls.zip)
    .replaceAll(data.assets.pdfjs,urls.pdfjs)
    .replaceAll(data.assets.ocr,urls.ocr)
    .replace(/import \{ PDFDocument(, rgb)? \} from [^;]+;/,'const {PDFDocument,rgb}=window.PDFLib;')
    .replace(/import fontkit from [^;]+;/,'const fontkit=window.fontkit;');
   urls[name]=js(code);
 }
 for(const name of data.entries) await import(urls[name]);
}
async function portable(){
 const data={assets,order:modules,entries:pdf?['app.js']:['ung-dung.mjs','cong-cu.mjs']};
 const tasks={...assets,...Object.fromEntries(modules.map(n=>[n,(pdf?'js/':'')+n]))};
 await Promise.all(Object.entries(tasks).map(async([key,url])=>{data[key]=await read(url,key==='vie')}));
 if(pdf){
  data.fonts={};
  await Promise.all([...data['sample-pdf.js'].matchAll(/'(https:[^']+Tinos-[^']+ttf)'/g)].map(async([,url])=>{data.fonts[url]=await read(url,true)}));
 }
 const doc=new DOMParser().parseFromString(await read('index.html'),'text/html');
 doc.querySelectorAll('script,link[rel=manifest],link[rel=icon],#portable').forEach(n=>n.remove());
 for(const link of doc.querySelectorAll('link[rel=stylesheet]')){
   const style=doc.createElement('style');style.textContent=await read(link.getAttribute('href'));link.replaceWith(style);
 }
 if(!pdf){doc.querySelector('.brand').href='#';doc.querySelector('.brand img').src=await read('bieu-tuong.png',true)}
 const script=doc.createElement('script');
 script.textContent='('+boot.toString()+')('+JSON.stringify(data).replaceAll('<','\\u003c')+').catch(e=>document.body.prepend("Không khởi động được. "+e.message))';
 doc.body.append(script);
 const url=URL.createObjectURL(new Blob(['<!DOCTYPE html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
 const a=document.createElement('a');a.download=pdf?'Word-PDF.html':'The-thuc-ND30.html';a.href=url;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
const button=document.querySelector('#offline');
button.onclick=async()=>{
 button.disabled=true;
 const message=document.querySelector('#pack-status');
 message.textContent='Đang đóng gói ứng dụng…';
 try{await portable();message.textContent='Mở tệp HTML vừa tải trong Chrome hoặc Edge.'}
 catch(e){message.textContent='Chưa tạo được bản HTML. Kiểm tra mạng và thử lại. '+e.message}
 finally{button.disabled=false}
};
if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.warn);
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();
 const install=document.querySelector('#install');
 install.hidden=false;
 install.onclick=async()=>{await event.prompt();install.hidden=true};
});
