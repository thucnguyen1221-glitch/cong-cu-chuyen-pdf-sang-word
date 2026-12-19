import { unzipSync } from 'https://cdn.jsdelivr.net/npm/fflate@0.8.2/esm/browser.js';
import { PDFDocument } from 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm';
import fontkit from 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm';
import {fetchFirstAvailableFont,FONT_URLS} from './sample-pdf.js';

// Xuất lớp chữ để tìm kiếm được, không tải liên kết hay đối tượng nhúng.
export async function wordPdf(buffer) {
  const name='word/document.xml';
  let expanded=0;
  const files=unzipSync(new Uint8Array(buffer),{filter:e=>{
    if(e.name!==name && e.name!=='word/_rels/document.xml.rels' && !/^word\/media\/[^/]+\.(png|jpe?g)$/i.test(e.name)) return false;
    expanded+=e.originalSize;
    if(expanded>48*1024*1024)throw Error('Ảnh trong tài liệu quá lớn.');
    if(e.originalSize>10*1024*1024) throw Error('Phần văn bản Word vượt 10 MB.');
    return true;
  }});
  const bytes=files[name];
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
  const fonts={};
  await Promise.all(Object.keys(FONT_URLS).map(async k=>{
    fonts[k]=await doc.embedFont(await fetchFirstAvailableFont(FONT_URLS[k]),{subset:true});
  }));
  const supported=new Set(fonts.regular.getCharacterSet());
  const child=(n,key)=>Array.from(n?.children||[]).filter(c=>c.namespaceURI===w && c.localName===key);
  const val=(n,key='val')=>n?.getAttributeNS(w,key);
  const prop=(n,k)=>child(n,k)[0];
  const on=n=>n && !['false','off','0'].includes(val(n));
  const bounded=(v,min,max,defaultValue)=>Number.isFinite(v)&&v>=min&&v<=max?v:defaultValue;
  const body=all(dom,'body')[0], sect=prop(body,'sectPr');
  const size=prop(sect,'pgSz'),margin=prop(sect,'pgMar');
  const width=bounded(val(size,'w')/20,300,1500,595.28);
  const height=bounded(val(size,'h')/20,300,1500,841.89);
  const left=bounded(val(margin,'left')/20,0,width/3,85);
  const area=width-left-bounded(val(margin,'right')/20,0,width/3,43);
  const top=height-bounded(val(margin,'top')/20,0,height/3,57);
  const bottom=bounded(val(margin,'bottom')/20,0,height/3,57);
  const rels=files['word/_rels/document.xml.rels'];
  const links=new Map();
  if(rels){
    const xml=new TextDecoder().decode(rels);
    if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Quan hệ XML không hợp lệ.');
    const root=new DOMParser().parseFromString(xml,'application/xml').documentElement;
    for(const e of root.children)if(!e.hasAttribute('TargetMode'))links.set(e.getAttribute('Id'),'word/'+e.getAttribute('Target'));
  }
  const drawings=new Map();
  let imagePixels=0;
  for(const pic of all(dom,'drawing')){
    const id=pic.getElementsByTagNameNS('*','blip')[0]?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','embed');
    const path=links.get(id);
    if(!path || !files[path] || !/^word\/media\//.test(path))continue;
    const png=/\.png$/i.test(path);
    if(png){
      const view=new DataView(files[path].buffer,files[path].byteOffset,files[path].byteLength);
      imagePixels+=view.getUint32(16)*view.getUint32(20);
      if(imagePixels>24000000)throw Error('Tổng kích thước ảnh PNG quá lớn.');
    }
    const img=png?await doc.embedPng(files[path]):await doc.embedJpg(files[path].slice());
    const ext=pic.getElementsByTagNameNS('*','extent')[0];
    const natural=Number(ext?.getAttribute('cx'))/12700 || img.width*.75;
    drawings.set(pic,{img,natural});
  }
  function paragraph(p,max){
    const props=prop(p,'pPr'), gap=prop(props,'spacing'),align=val(prop(props,'jc'));
    const indent=bounded(val(prop(props,'ind'),'firstLine')/20,0,max/2,0);
    const rows=[];
    let parts=[],used=0,offset=indent;
    const flush=()=>{
      const h=parts.reduce((n,r)=>Math.max(n,r.sz),0)||13;
      const x=align==='center'?(max-used)/2:align==='right'?max-used:offset;
      rows.push({parts,x,h:h*bounded(val(gap,'line')/240,1,2,1.1)*1.13});
      parts=[];used=0;offset=0;
    };
    if(on(prop(props,'pageBreakBefore')))rows.push({page:true,h:0});
    for(const r of all(p,'r')){
      const rp=prop(r,'rPr'), b=on(prop(rp,'b')),it=on(prop(rp,'i'));
      const font=fonts[b?(it?'boldItalic':'bold'):(it?'italic':'regular')];
      const sz=bounded(val(prop(rp,'sz'))/2,5,80,13);
      for(const n of r.children){
        if(n.localName==='drawing' && drawings.has(n)){
          if(parts.length)flush();
          const {img,natural}=drawings.get(n);
          const ww=Math.min(max,natural,(top-bottom-8)*img.width/img.height);
          rows.push({img,w:ww,h:ww*img.height/img.width,x:align==='center'?(max-ww)/2:0});
          continue;
        }
        if(['br','cr'].includes(n.localName)){
          if(parts.length || val(n,'type')!=='page')flush();
          if(val(n,'type')==='page')rows.push({page:true,h:0});
          continue;
        }
        if(!['t','tab'].includes(n.localName))continue;
        const str=n.localName==='tab'?'    ':n.textContent.normalize('NFC').replace(/[\r\n\t]/g,' ');
        if([...str].some(c=>!supported.has(c.codePointAt(0))))throw Error('Có ký tự ngoài phông hỗ trợ. Hãy xuất PDF trong Word.');
        for(const token of str.match(/\S+|\s+/gu)||[]){
          const len=font.widthOfTextAtSize(token,sz);
          if(used && used+len>max-offset){flush();if(!token.trim())continue}
          for(const t of len>max-offset?[...token]:[token]){
            const advance=font.widthOfTextAtSize(t,sz);
            if(used && used+advance>max-offset)flush();
            parts.push({font,sz,t,at:used});used+=advance;
          }
        }
      }
    }
    if(parts.length||!rows.length)flush();
    rows.unshift({h:bounded(val(gap,'before')/20,0,200,0)});
    rows.push({h:bounded(val(gap,'after')/20,0,200,0)});
    return rows;
  }
  let page=doc.addPage([width,height]),y=top,printed=false;
  function next(){if(y!==top)page=doc.addPage([width,height]);y=top}
  function draw(rows,x){
    for(const row of rows){
      if(row.page || y-row.h<bottom)next();
      y-=row.h;
      if(row.img){page.drawImage(row.img,{x:x+row.x,y,width:row.w,height:row.h});printed=true}
      for(const part of row.parts||[]){
        if(!part.t.trim())continue;
        page.drawText(part.t,{x:x+row.x+part.at,y:y+row.h*.17,size:part.sz,font:part.font});
        printed=true;
      }
    }
  }
  if(all(body,'tbl').some(t=>all(t,'tbl').length))throw Error('Bảng lồng nhau cần xuất trực tiếp trong Word.');
  for(const block of body.children){
    if(block.localName!=='tbl'){
      const ps=block.localName==='p'?[block]:all(block,'p');
      for(const p of ps){
        if(all(p,'p').length)throw Error('Hộp văn bản lồng nhau cần xuất trong Word.');
        draw(paragraph(p,area),left);
      }
      continue;
    }
    const widths=child(prop(block,'tblGrid'),'gridCol').map(c=>Number(val(c,'w'))||1);
    const sum=widths.reduce((a,b)=>a+b,0);
    const borders=prop(prop(block,'tblPr'),'tblBorders');
    const border=Array.from(borders?.children||[]).some(e=>!['none','nil'].includes(val(e))) || /Grid/i.test(val(prop(prop(block,'tblPr'),'tblStyle'))||'');
    for(const tr of child(block,'tr')){
      let index=0;
      const cells=child(tr,'tc');
      const columns=cells.map(c=>{
        const span=Number(val(prop(prop(c,'tcPr'),'gridSpan')))||1;
        const count=widths.slice(index,index+span).reduce((a,b)=>a+b,0);
        index+=span;
        const w=sum && count?area*count/sum:area/cells.length;
        const lines=all(c,'p').flatMap(p=>paragraph(p,Math.max(1,w-8)));
        return {w,lines,h:lines.reduce((h,l)=>h+l.h,4)};
      });
      const h=Math.max(0,...columns.map(c=>c.h));
      if(h>top-bottom || columns.some(c=>c.lines.some(l=>l.page)))throw Error('Hàng bảng vượt trang. Hãy xuất PDF trực tiếp trong Word.');
      if(y-h<bottom)next();
      let x=left;
      const start=y;
      for(const col of columns){
        if(border)page.drawRectangle({x,y:start-h,width:col.w,height:h,borderWidth:.5});
        y=start-2;draw(col.lines,x+4);x+=col.w;
      }
      y=start-h;
    }
  }
  if(!printed)throw Error('Không có chữ hoặc ảnh phù hợp để xuất PDF.');
  return new Blob([await doc.save()],{type:'application/pdf'});
}
