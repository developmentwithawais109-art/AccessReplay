<?php
namespace App\Http\Controllers;
use App\Models\Scan;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
class ScanController {
 public function index(Request $request) {
  return response()->json(Scan::where('user_id',$request->user()->id)->where('status','complete')->latest()->limit(30)->get()->pluck('result'));
 }
 public function ai(Request $request) {
  $data=$request->validate(['scan_id'=>'required|uuid','issue'=>'required|integer|min:0|max:10000']);
  $scan=Scan::where('user_id',$request->user()->id)->where('status','complete')->findOrFail($data['scan_id']);
  $issue=$scan->result['issues'][$data['issue']]??null;
  abort_unless(is_array($issue),404);
  return response()->json(app(\App\Services\FixAdvisor::class)->advise($issue));
 }
 public function store(Request $request) {
  $data=$request->validate(['variant'=>'nullable|in:broken,fixed','url'=>'nullable|required_without:variant|url:http,https|max:2048','authorized'=>'nullable|boolean','pages'=>'nullable|integer|min:1|max:5']);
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
  $target=$variant ? 'Local admission fixture: '.$variant : $data['url'];
  $id=(string)Str::uuid();
  $scan=Scan::create(['id'=>$id,'user_id'=>$request->user()->id,'target'=>$target,'variant'=>$variant,'status'=>'running']);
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
   $scan->update(['status'=>'complete','result'=>$result]);
   return response()->json($result);
  } catch (\Throwable $e) {
   $scan->update(['status'=>'failed']);
   report($e);
   return response()->json(['error'=>'Scan failed. Check browser installation, target availability and scanner configuration.'],502);
  }
 }
}
