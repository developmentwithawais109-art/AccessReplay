export function fixture(fixed) {
return '<!doctype html><html'+(fixed?' lang="en"':'')+'><head><title>Admissions</title></head><body>'+ (fixed?'<main>':'<div>')+'<h1>University admissions</h1><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" '+(fixed?'alt=""':'')+'><form><fieldset>'+(fixed?'<legend>Contact information</legend><label for="email">Email address</label>':'')+'<input id="email" type="email">'+(fixed?'<button type="button">Apply</button>':'<div role="button">Apply</div>')+'</fieldset></form>'+(fixed?'</main>':'</div>')+'</body></html>';
}
