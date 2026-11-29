const fixes={
 'image-alt':'Add meaningful alt text, or alt="" for decorative images.',
 'label':'Associate a visible label with the input using for and id.',
 'html-has-lang':'Set the correct language on the html element.',
 'button-name':'Provide a descriptive accessible name for the button.',
 'link-name':'Provide descriptive link text.',
 'color-contrast':'Adjust foreground and background colors and verify the required contrast ratio.',
 'region':'Place relevant content in appropriate semantic landmarks.',
 'fieldset-legend':'Use a meaningful legend as the first child of the fieldset where a group label is needed.',
 'keyboard-reachability':'Use a native button or link; ensure it is reachable and operable by keyboard.',
 'aria-valid-attr-value':'Correct invalid ARIA values and referenced IDs.'
};
export const suggestion=(id,help)=>fixes[id]||help||'Review the affected element against the linked accessibility rule.';
export function groups(issues){
 const map=new Map();
 for(const i of issues){const k=i.rule+'|'+i.selector;const g=map.get(k)||{rule:i.rule,selector:i.selector,count:0,pages:[]};g.count++;if(!g.pages.includes(i.page))g.pages.push(i.page);map.set(k,g)}
 return [...map.values()].sort((a,b)=>b.count-a.count);
}
