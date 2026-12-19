import { unzipSync } from 'https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';
import { PDFDocument } from 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';
import fontkit from 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm';
import {fetchFirstAvailableFont,FONT_URLS} from './sample-pdf.js';

// Xuất lớp chữ để tìm kiếm được, không tải liên kết hay đối tượng nhúng.
export async function wordPdf(buffer) {
  const name='word/document.xml';
  const bytes=unzipSync(new Uint8Array(buffer),{filter:e=>{
    if(e.name!==name) return false;
    if(e.originalSize>10*1024*1024) throw Error('Phần văn bản Word vượt 10 MB.');
    return true;
  }})[name];
  if(!bytes) throw Error('Không tìm thấy nội dung DOCX.');
  const xml=new TextDecoder().decode(bytes);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error('XML không được hỗ trợ.');
  const dom=new DOMParser().parseFromString(xml,'application/xml');
  const w='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const all=(n,k)=>Array.from(n.getElementsByTagNameNS(w,k));
  if(dom.querySelector('parsererror') || !all(dom,'body').length) throw Error('Tệp Word không hợp lệ.');
  if(['del','ins','moveFrom','moveTo','vanish'].some(k=>all(dom,k).length)) throw Error('Rà lại thay đổi hoặc chữ ẩn trong Word trước khi xuất.');
  const doc=await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font=await doc.embedFont(await fetchFirstAvailableFont(FONT_URLS.regular),{subset:true});
  const supported=new Set(font.getCharacterSet());
  let page, y=0, printed=false;
  function line(t,center){
    if(y<64){page=doc.addPage([595.28,841.89]);y=771;}
    const width=font.widthOfTextAtSize(t,13);
    if(t.trim()) {
      printed=true;
      page.drawText(t,{font,size:13,x:85+(center?(467-width)/2:0),y});
    }
    y-=18;
  }
  for(const p of all(dom,'p')){
    if(all(p,'p').length) throw Error('Có hộp văn bản lồng nhau. Hãy xuất PDF trực tiếp trong Word.');
    const center=all(p,'jc')[0]?.getAttributeNS(w,'val')==='center';
    const text=all(p,'*').map(n=>n.localName==='t'?n.textContent:
      n.localName==='tab'?'    ':n.localName==='br' && n.getAttributeNS(w,'type')==='page'?'\f':
      ['br','cr'].includes(n.localName)?'\n':'').join('').normalize('NFC');
    if([...text].some(c=>!/[\r\n\f\t]/.test(c)&&!supported.has(c.codePointAt(0))))
      throw Error('Có ký tự ngoài phông hỗ trợ. Hãy xuất PDF trong Word để giữ đủ chữ.');
    for(const part of text.split(/(\f)/)){
      if(part==='\f'){y=0;continue}
      for(const row of part.split('\n')){
        let current='';
        for(const word of row.match(/\S+|\s+/gu)||[]){
          if(font.widthOfTextAtSize(current+word,13)>467){
            if(current.trim()) line(current.trimEnd(),center);
            current='';
          }
          for(const c of word){
            if(font.widthOfTextAtSize(current+c,13)>467){line(current,center);current=''}
            current+=c;
          }
        }
        line(current.trimEnd(),center);
      }
    }
    y-=6;
  }
  if(!printed) throw Error('Không có chữ để xuất PDF.');
  return new Blob([await doc.save()],{type:'application/pdf'});
}
