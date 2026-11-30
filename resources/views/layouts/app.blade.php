<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="csrf-token" content="{{ csrf_token() }}">
<title>AccessReplay | Accessibility workspace</title>
<link rel="stylesheet" href="/css/accessreplay.css?v=live8">
@if (file_exists(public_path('css/tailwind.css')))
<link rel="stylesheet" href="/css/tailwind.css">
@endif
</head>
<body>
<a class="skip" href="#main">Skip to content</a><div class="shell">@include('partials.sidebar')<div class="main"><header><span class="muted">Workspace / <strong id="crumb">Overview</strong></span><div class="account-bar"><span class="pill" id="mode">No scan yet</span><span class="account-name">{{ auth()->user()->name }}</span><form method="post" action="{{ route('logout') }}">@csrf<button class="secondary" type="submit">Sign out</button></form></div></header><main id="main" tabindex="-1">@yield('content')</main></div></div><div id="status" class="sr" role="status" aria-live="polite"></div>
<script src="/js/ai-format.js?v=1" defer></script>
<script src="/js/accessreplay.js?v=live8" defer></script>
</body>
</html>
