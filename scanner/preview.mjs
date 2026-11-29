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
