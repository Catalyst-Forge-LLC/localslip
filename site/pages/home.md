---
title: "Keep each app at the port you expect."
description: "When development apps start in a different order, their URLs should not swap. LocalSlip assigns a port to a name, and your app integration reads that assignment before starting."
---

<section class="stage" data-scene="shop" aria-label="LocalSlip overview">
<div class="water">
<div class="copy">
<h1>Keep each app at the port you expect.</h1>
<p class="lede">When development apps start in a different order, their URLs should not swap. LocalSlip assigns a port to a name, and your app integration reads that assignment before starting.</p>
<a class="cta" href="/install">Install LocalSlip</a>
</div>
<img class="boats" src="/art/slips.webp" alt="Two boats in wooden slips numbered 5173 and 5174" width="1200" height="876">
</div>
<div class="dock" data-demo="first=shop">
<h2>You bookmarked your notes app at localhost:5173. Today, which app do you start first?</h2>
<div class="switch" role="group" aria-label="Which app starts first"><button type="button" data-set="first=notes" aria-pressed="false">Notes first</button><button type="button" data-set="first=shop" aria-pressed="true">Shop first</button></div>
<div class="rows" aria-live="polite">
<div>
<h3>Without LocalSlip</h3>
<div class="tab shop" data-show="first=shop"><p class="url">localhost:5173</p><p class="app">Shop</p><p class="verdict">Wrong app. Shop took the port because it started first.</p></div>
<div class="tab notes" data-show="first=notes" hidden><p class="url">localhost:5173</p><p class="app">Notes</p><p class="verdict">Right app, but only because it started first.</p></div>
</div>
<div>
<h3>With LocalSlip</h3>
<div class="tab notes"><p class="url">localhost:5173</p><p class="app">Notes</p><p class="verdict">Right app, whichever starts first.</p></div>
</div>
</div>
<p class="note">Example assignments. The app must read its claim before it starts.</p>
</div>
</section>

## Claim a port, then make the app read it

Creating a claim does not start or reconfigure the app. Add the integration, then start the app and confirm the printed URL. The app keeps its old port until its config reads the claim.

**1. Record the claim.**

```bash
localslip claim notes --port 5173
localslip get notes
```

`get` prints only the port (`5173`).

**2. Make the app read it.** In the app's `vite.config.ts`:

```ts
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';

function localslipPort(name: string, fallback: number): number {
	try {
		const out = execSync(`localslip get ${name}`, { encoding: 'utf8', timeout: 5000, windowsHide: true });
		const port = Number(out.trim());
		return Number.isInteger(port) && port > 0 ? port : fallback;
	} catch {
		return fallback;
	}
}

export default defineConfig({
	// keep your existing plugins
	server: { host: '127.0.0.1', port: localslipPort('notes', 5173), strictPort: true },
});
```

This example reads the claimed port and binds Vite to `127.0.0.1`. A LAN claim records your intended wider bind, but the application must be configured to use that bind separately. This sample does not read the stored host.

`strictPort: true` makes Vite exit when 5173 is busy instead of moving to 5174. The fallback applies only when `localslip get` fails, for example when LocalSlip is not installed or the claim does not exist. More in [Vite](/docs/vite).

**localhost** is the machine. **LocalSlip** is the slip. The mechanism is a named registry on this computer (`~/.localslip/`). It is not DNS, not a reverse proxy, and not an OS port reservation. Another process can still bind the port. You still type the port.

Start and stop also live on [LocalHelm](https://localhelm.dev). Claim, release, and firewall stay here.

A claim records loopback (`127.0.0.1`) unless you pass `--lan`. `--lan` stores bind `0.0.0.0` and tries to add an inbound firewall allow. It does not start the app or bind the app's socket. The app must honor the stored host and port.

After you install, `localslip serve` listens on all interfaces. The lease table is `http://127.0.0.1:54321`. A Tailscale or LAN address shows the visitor tiles.

[Docs](/docs) · [Install](/install) · [LocalHelm](https://localhelm.dev)

<script src="/demo.js" defer></script>
