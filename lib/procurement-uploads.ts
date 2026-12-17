export type ProcurementUpload={url:string;title:string;source:string;sourceUrl:string};
const clean=(s:string)=>s.replace(/<[^>]*>/g," ").replace(/&amp;/gi,"&").replace(/&nbsp;/gi," ").replace(/\s+/g," ").trim();
// Link candidates only. Never infer a deadline or open status from a filename.
export function procurementUploads(html:string,base:string,source:string):ProcurementUpload[]{
 const out=new Map<string,ProcurementUpload>();
 for(const a of html.matchAll(/<a\b[^>]*\s+href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi)){
  try{
   const u=new URL((a[1]??a[2]??a[3]).replace(/&(?:amp|#0*38|#x26);/gi,"&"),base);
   if(u.protocol!=="https:"||u.username||u.password)continue;
   const title=clean(a[4])||decodeURIComponent(u.pathname.split("/").pop()||"");
   const filename=decodeURIComponent(u.pathname+" "+u.search);
   if(!/\.(pdf|docx?|xlsx?|zip)(?:$|[?&#\s])/i.test(filename)&&!(/download|attachment/i.test(filename)&&/tender|bid|rfq|quotation|procurement|boq/i.test(title)))continue;
   if(/\b(cancelled|canceled|withdrawn|awarded)\b|award[ -]?(notice|register)|bid[ -]?opening/i.test(title+" "+filename))continue;
   u.hash="";if(!out.has(u.href))out.set(u.href,{url:u.href,title:title.slice(0,300)||"Document",source,sourceUrl:base});
   if(out.size>=40)break;
  }catch{}
 }
 return [...out.values()];
}
