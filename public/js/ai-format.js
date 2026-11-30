// Render model output as text-only DOM nodes; never interpret model HTML.
function renderAIText(root, raw) {
 const lines=String(raw??'').slice(0,8000).replace(/\r\n?/g,'\n').split('\n');
 const inline=(node,value)=>{
  const tokens=String(value).split(/(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*)/g);
  for(const token of tokens){
   if(!token)continue;
   const bold=token.startsWith('**')&&token.endsWith('**')&&token.length>4;
   const code=token.startsWith('\x60')&&token.endsWith('\x60')&&token.length>2;
   if(bold||code){const el=document.createElement(bold?'strong':'code');el.textContent=token.slice(bold?2:1,bold?-2:-1);node.append(el);}
   else node.append(document.createTextNode(token));
  }
 };
 let paragraph=[], list=null, listType='', codeLines=null;
 const flush=()=>{if(paragraph.length){const p=document.createElement('p');inline(p,paragraph.join(' '));root.append(p);paragraph=[];}list=null;listType='';};
 const finishCode=()=>{if(codeLines===null)return;const pre=document.createElement('pre');pre.className='code';const code=document.createElement('code');code.textContent=codeLines.join('\n');pre.append(code);root.append(pre);codeLines=null;};
 for(const line of lines){
  const trimmed=line.trim();
  if(/^\x60{3}/.test(trimmed)){if(codeLines!==null)finishCode();else{flush();codeLines=[];}continue;}
  if(codeLines!==null){codeLines.push(line);continue;}
  if(!trimmed){flush();continue;}
  const heading=trimmed.match(/^#{1,6}\s+(.+)$/)||trimmed.match(/^\*\*([^*]+)\*\*:?\s*$/);
  if(heading){flush();const h=document.createElement('h3');inline(h,heading[1]);root.append(h);continue;}
  const item=trimmed.match(/^([-*+]|\d+[.)])\s+(.+)$/);
  if(item){const type=/^\d/.test(item[1])?'ol':'ul';if(!list||type!==listType){flush();list=document.createElement(type);listType=type;root.append(list);}const li=document.createElement('li');inline(li,item[2]);list.append(li);continue;}
  if(list)flush();paragraph.push(trimmed);
 }
 flush();finishCode();
}
