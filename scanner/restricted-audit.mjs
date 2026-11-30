export function restrictedHeaders(contentType='text/html; charset=utf-8'){
 return {'content-type':contentType,'content-security-policy':"default-src 'none'; script-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'",'x-content-type-options':'nosniff','referrer-policy':'no-referrer','permissions-policy':'camera=(), microphone=(), geolocation=(), payment=()'};
}
export async function restrictedAudit(page,source){
 // Playwright evaluates trusted local axe code directly, without loading target scripts.
 await page.evaluate(source);
 return page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']},iframes:false}));
}
