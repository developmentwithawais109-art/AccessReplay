import AxeBuilder from '@axe-core/playwright';
export async function admissionJourney(page,image){
 const steps=[];
 const field=page.locator('#email'),button=page.getByRole('button',{name:'Apply'});
 for(const [name,target] of [['Reach email field',field],['Reach Apply button',button]]){
  let reached=false;
  for(let n=0;n<12;n++){await page.keyboard.press('Tab');if(await target.count()===1&&await target.evaluate(e=>e===document.activeElement)){reached=true;break;}}
  if(reached&&name==='Reach email field')await page.keyboard.type('demo@example.test');
  steps.push({name,status:reached?'passed':'blocked',image:image(await page.screenshot())});
  if(!reached)break;
 }
 return {name:'Admission form — keyboard reachability',steps,passed:steps.length===2&&steps.every(s=>s.status==='passed'),note:'Stops before submission. Does not certify full keyboard operability.'};
}
export async function previewFixes(page,image){
 const audit=()=>new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']).analyze();
 const before=await audit(), beforeImage=image(await page.screenshot());
 await page.evaluate(()=>{
  document.documentElement.lang='en';
  const img=document.querySelector('img');if(img)img.alt='';
  const input=document.querySelector('#email');
  if(input&&!input.labels.length){const label=document.createElement('label');label.htmlFor='email';label.textContent='Email address';input.before(label);}
  const fs=document.querySelector('fieldset');if(fs&&!fs.querySelector('legend')){const l=document.createElement('legend');l.textContent='Contact information';fs.prepend(l);}
  const custom=document.querySelector('div[role="button"]');if(custom){const b=document.createElement('button');b.type='button';b.textContent=custom.textContent;custom.replaceWith(b);}
  if(!document.querySelector('main')){const m=document.createElement('main');while(document.body.firstChild)m.append(document.body.firstChild);document.body.append(m);}
 });
 const after=await audit();
 const count=a=>a.violations.reduce((n,v)=>n+v.nodes.length,0);
 return {before:count(before),after:count(after),beforeImage,afterImage:image(await page.screenshot()),remaining:after.violations.map(v=>v.id),note:'Temporary patch of the known local fixture only. Counts are axe findings, not supplemental checks. No source website modified.'};
}

/** Only deterministic, local DOM changes. Never execute model-generated code.
 * These are reviewable proposals, not certified semantic fixes. */
export async function previewExternal(page,audit,image,findings){
 const before=await audit();
 const count=a=>a.violations.reduce((n,v)=>n+v.nodes.length,0);
 const candidates=findings.filter(i=>['color-contrast','document-title','html-has-lang'].includes(i.rule)).slice(0,12);
 const beforeImage=image(await page.screenshot({timeout:4000,animations:'disabled'}));
 const applied=await page.evaluate(items=>{
  const changes=[];
  for(const i of items){
   let el;try{el=document.querySelector(i.selector)}catch{continue}
   if(!el)continue;
   if(i.rule==='color-contrast'){
    // Explicitly show an illustrative black-on-white pair; axe must retest it.
    el.style.setProperty('color','#111111','important');
    el.style.setProperty('background-color','#ffffff','important');
    changes.push({rule:i.rule,selector:i.selector,description:'Preview dark text on a white background'});
   }else if(i.rule==='document-title'&&!document.title.trim()){
    document.title='Review required — '+location.hostname;
    changes.push({rule:i.rule,selector:i.selector,description:'Illustrative title; replace with a meaningful page title'});
   }else if(i.rule==='html-has-lang'&&!document.documentElement.lang){
    // Do not guess the page language.
    continue;
   }
  }
  return changes;
 },candidates.map(i=>({rule:i.rule,selector:i.selector})));
 if(!applied.length)return {available:false,note:'No supported deterministic patch for the detected issues. Semantic fixes require developer review.'};
 const after=await audit();
 return {available:true,before:count(before),after:count(after),beforeImage,afterImage:image(await page.screenshot({timeout:4000,animations:'disabled'})),applied,remaining:after.violations.map(v=>v.id),note:'Measured axe retest in an isolated temporary page rendering. Changes are illustrative proposals, not edits to the original website. Review semantics, design, remaining issues and manual checks.'};
}
