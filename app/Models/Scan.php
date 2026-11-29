<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Scan extends Model {
 public $incrementing=false;
 protected $keyType='string';
 protected $fillable=['id','target','variant','status','result'];
 protected $casts=['result'=>'array'];
}
