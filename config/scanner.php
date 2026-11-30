<?php
return ['public_domains'=>env('SCAN_PUBLIC_DOMAINS',false),'allowed_hosts'=>env('SCAN_ALLOWED_HOSTS',''),'external'=>env('SCAN_EXTERNAL',false),'proxy'=>env('SCAN_PROXY',''),'ai'=>env('ACCESSREPLAY_AI',false),'provider'=>env('AI_PROVIDER','ollama'),'groq_key'=>env('GROQ_API_KEY'),'groq_model'=>env('GROQ_MODEL','openai/gpt-oss-20b'),'model'=>env('OLLAMA_MODEL','llama3.2:1b')];
