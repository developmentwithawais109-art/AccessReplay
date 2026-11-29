<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="csrf-token" content="{{ csrf_token() }}">
<title>AccessReplay | Accessibility workspace</title>
<link rel="stylesheet" href="{{ asset('css/accessreplay.css') }}">
@if (file_exists(public_path('css/tailwind.css')))
<link rel="stylesheet" href="{{ asset('css/tailwind.css') }}">
@endif
</head>
<body>
<a class="skip" href="#main">Skip to content</a><div class="shell">@include('partials.sidebar')<div class="main"><header><span class="muted">Workspace / <strong id="crumb">Overview</strong></span><span class="pill" id="mode">Recorded demo</span></header><main id="main" tabindex="-1">@yield('content')</main></div></div><div id="status" class="sr" role="status" aria-live="polite"></div>
<script src="{{ asset('js/accessreplay.js') }}" defer></script>
</body>
</html>
