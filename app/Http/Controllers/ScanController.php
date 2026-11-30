<?php
namespace App\Http\Controllers;
use App\Models\Scan;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
class ScanController {
 private function inventory($scan,$result,$requested=null) {
  foreach(array_slice($result['discovered']??[],0,25) as $url){if(!is_string($url)||strlen($url)>2048)continue; if(DB::table('scan_pages')->where('scan_id',$scan->id)->count()>=100)break; DB::table('scan_pages')->insertOrIgnore(['scan_id'=>$scan->id,'url'=>$url,'url_hash'=>hash('sha256',$url),'status'=>'pending','created_at'=>now(),'updated_at'=>now()]);}
  foreach($result['pages']??[] as $page){
   $url=$page['url'];$key=$requested??$url;
   $values=['result_url'=>$url,'status'=>'complete','issue_count'=>count(array_filter($result['issues']??[],fn($i)=>$i['page']===$url)),'updated_at'=>now()];
   DB::table('scan_pages')->insertOrIgnore(['scan_id'=>$scan->id,'url'=>$key,'url_hash'=>hash('sha256',$key),'created_at'=>now()]+$values);
   DB::table('scan_pages')->where('scan_id',$scan->id)->whereIn('url_hash',[hash('sha256',$key),hash('sha256',$url)])->update($values);
  }
 }
 private function issueKey(array $issue): string {
  return hash('sha256',json_encode(array_intersect_key($issue,array_flip(['page','rule','selector','snippet'])),JSON_INVALID_UTF8_SUBSTITUTE));
 }
 private function responseResult($scan){
  $r=$scan->result;
  $r['inventory']=DB::table('scan_pages')->where('scan_id',$scan->id)->orderBy('id')->get()->toArray();
  $stored=DB::table('scan_fix_suggestions')->where('scan_id',$scan->id)->get()->keyBy('issue_key');
  $r['saved_advice']=(object)[];
  foreach($r['issues']??[] as $n=>$issue){$row=$stored->get($this->issueKey($issue));if($row)$r['saved_advice']->{$n}=json_decode($row->response,true);}
  return $r;
 }
 public function index(Request $request) {
  return response()->json(Scan::where('user_id',$request->user()->id)->where('status','complete')->latest()->limit(30)->get()->map(fn($scan)=>$this->responseResult($scan)));
 }
 public function ai(Request $request) {
  $data=$request->validate(['scan_id'=>'required|uuid','issue'=>'required|integer|min:0|max:10000']);
  $scan=Scan::where('user_id',$request->user()->id)->where('status','complete')->findOrFail($data['scan_id']);
  $issue=$scan->result['issues'][$data['issue']]??null;
  abort_unless(is_array($issue),404);
  $key=$this->issueKey($issue);
  $row=DB::table('scan_fix_suggestions')->where('scan_id',$scan->id)->where('issue_key',$key)->first();
  if($row){$saved=json_decode($row->response,true);if(($saved['source']??'rules')!=='rules'||!config('scanner.ai'))return response()->json($saved);}
  $advice=app(\App\Services\FixAdvisor::class)->advise($issue);
  DB::table('scan_fix_suggestions')->upsert([['scan_id'=>$scan->id,'issue_key'=>$key,'response'=>json_encode($advice,JSON_INVALID_UTF8_SUBSTITUTE),'created_at'=>now(),'updated_at'=>now()]],['scan_id','issue_key'],['response','updated_at']);
  return response()->json($advice);
 }
 public function store(Request $request) {
  $data=$request->validate(['variant'=>'nullable|in:broken,fixed','url'=>'nullable|required_without:variant|url:http,https|max:2048','authorized'=>'nullable|boolean','pages'=>'nullable|integer|min:1|max:5','parent_scan_id'=>'nullable|uuid']);
  $variant=$data['variant']??null;
  if (!$variant && !$request->boolean('authorized')) return response()->json(['error'=>'Confirm authorization before scanning an external website.'],422);
  if (!$variant && !config('scanner.external')) return response()->json(['error'=>'External scanning is disabled on this deployment. Ask the administrator to configure approved domains and an isolated scanner.'],422);
  if (!$variant) {
   $url=parse_url($data['url']);
   $host=strtolower($url['host']??'');
   $allowed=array_filter(array_map(fn($host)=>strtolower(trim($host)),explode(',',(string)config('scanner.allowed_hosts'))));
   if ((!config('scanner.public_domains') && !in_array($host,$allowed,true)) || isset($url['user']) || isset($url['pass']) || isset($url['port']) && !in_array($url['port'],[80,443],true)) {
    return response()->json(['error'=>'This URL is not eligible for scanning on this deployment.'],422);
   }
  }
  $parent=null;
  if(!empty($data['parent_scan_id'])){
   abort_if($variant,422);$parent=Scan::where('user_id',$request->user()->id)->where('status','complete')->whereNull('variant')->findOrFail($data['parent_scan_id']);
   $inventory=DB::table('scan_pages')->where('scan_id',$parent->id)->where('url_hash',hash('sha256',$data['url']))->first();
   if(!$inventory||$inventory->status==='complete')return response()->json(['error'=>'Page is not available for scanning.'],422);
  }
  $target=$variant ? 'Local admission fixture: '.$variant : $data['url'];
  $id=$parent?->id??(string)Str::uuid();
  $scan=$parent??Scan::create(['id'=>$id,'user_id'=>$request->user()->id,'target'=>$target,'variant'=>$variant,'status'=>'running']);
  $p=new Process(['node',base_path('scanner/scan.mjs')],base_path(),[
   'SCAN_EXTERNAL'=>config('scanner.external')?'1':'0',
   'SCAN_PROXY'=>(string)config('scanner.proxy'),
   'SCAN_ALLOWED_HOSTS'=>(string)config('scanner.allowed_hosts'),
   'SCAN_PUBLIC_DOMAINS'=>config('scanner.public_domains')?'1':'0'
  ],json_encode(['id'=>$id,'url'=>$data['url']??null,'variant'=>$variant,'pages'=>1]),90);
  try {
   $p->mustRun();
   $result=json_decode($p->getOutput(),true,512,JSON_THROW_ON_ERROR);
   if (!is_array($result['pages']??null)||!is_array($result['issues']??null)) throw new \RuntimeException('Invalid scanner response');
   DB::transaction(function() use ($scan,$parent,$result,$data){
    $locked=Scan::whereKey($scan->id)->lockForUpdate()->firstOrFail();
    $this->inventory($locked,$result,$parent?$data['url']:null);
    if($parent){
     $previous=$locked->result;
     $urls=array_column($result['pages'],'url');
     foreach(['pages','issues','incomplete'] as $key){
      $field=$key==='pages'?'url':'page';
      $previous[$key]=array_values(array_merge(array_filter($previous[$key]??[],fn($item)=>!in_array($item[$field],$urls,true)),$result[$key]??[]));
     }
     $previous['discovered']=array_values(array_unique(array_merge($previous['discovered']??[],$result['discovered']??[])));
     $previous['groups']=collect($previous['issues'])->groupBy(fn($i)=>$i['rule'].'|'.$i['selector'])->map(fn($items)=>['rule'=>$items[0]['rule'],'selector'=>$items[0]['selector'],'count'=>$items->count(),'pages'=>$items->pluck('page')->unique()->values()->all()])->values()->all();
     $result=$previous;
    }
    $locked->update(['status'=>'complete','result'=>$result]);
   });
   return response()->json($this->responseResult($scan->fresh()));
  } catch (\Throwable $e) {
   if(!$parent)$scan->update(['status'=>'failed']);
   report($e);
   return response()->json(['error'=>'Scan failed. Check browser installation, target availability and scanner configuration.'],502);
  }
 }
}
