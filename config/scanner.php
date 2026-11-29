<?php
return ['external'=>env('SCAN_EXTERNAL',false),'proxy'=>env('SCAN_PROXY',''),'ai'=>env('ACCESSREPLAY_AI',false),'model'=>env('OLLAMA_MODEL','llama3.2:1b')];
