# PulseRoute

**English** · [Türkçe](README.tr.md)

![PulseRoute — latency intelligence for gamers](docs/screenshots/readme-hero-en.png)

**Latency intelligence for gamers.** A dark, desktop-native command center for benchmarking DNS resolvers, tracing every hop to a game server, and measuring real throughput — all from one place.

> Every screenshot in this repository uses PulseRoute's built-in demo data. No real device, network, location, or account details are shown.

## What it does

PulseRoute combines four live network instruments into one local-first desktop app:

- **Target diagnostics** — ICMP latency, jitter, packet loss, min/max range, and resolved address for any hostname or IP.
- **DNS benchmark** — measures Cloudflare, Google, Quad9, OpenDNS, AdGuard, NextDNS, Mullvad, your system resolver, and any custom IPv4/IPv6 resolvers. Each one gets real ICMP probes and a real A/AAAA (or PTR) lookup, then a combined score based on latency (50%), lookup speed (30%), and stability (20%).
- **Route trace** — runs the platform-native traceroute engine and renders every hop, probe, timeout, and zone. It keeps filtered routers visible, counts every timeout, and surfaces the **last responsive IP** when a path goes dark. A route-specific playbook highlights latency jumps, jitter pockets, and blackhole tails.
- **Speed test** — Cloudflare edge download/upload test with live samples, original network metadata, latency, jitter, packet loss, and a connection grade. Quick, Standard, and Thorough presets.
- **Local history** — every explicit session is recorded on-device with trend charts, filters, JSON export, and one-click revisit.
- **Command palette** — `Ctrl/Cmd + K` to scan a target, jump to a page, or launch a test without touching the mouse.
- **Live monitor** — optional automatic refresh of the current target every three minutes (never while another test is running).
- **English + Turkish UI** — switch languages from the topbar or Settings → Behavior. The choice is saved locally, and dates and relative times follow the active locale.

## Screens

| DNS benchmark | Route trace |
| --- | --- |
| ![DNS benchmark](docs/screenshots/dns-benchmark.png) | ![Route trace](docs/screenshots/route-trace.png) |

| Speed test | Session history |
| --- | --- |
| ![Speed test](docs/screenshots/speed-test.png) | ![Session history](docs/screenshots/history.png) |

## Run it

Requirements: **Node.js 22+**, npm, and a working network stack.

```bash
npm install
npm run dev
```

Build the production bundles:

```bash
npm run build
```

Build a Windows installer locally:

```bash
npm run package
```

The installer is written to `release/`. The web preview is useful for UI work and falls back to realistic demo data when the Electron bridge is absent:

```bash
npm run dev:web
```

> Route tracing on macOS/Linux expects the `traceroute` binary to be installed. Windows uses the built-in `tracert`. ICMP can be blocked by targets or intermediate hops; PulseRoute treats that as data, not an error.

## Privacy and security

- Network tests execute in the Electron main process. The renderer is sandboxed with `nodeIntegration: false` and `contextIsolation: true`.
- All hostnames, counts, timeouts, and custom resolver addresses are validated in the main process before use.
- History, settings, and custom resolvers live in local app storage. No telemetry is collected or uploaded.
- The speed test talks only to `speed.cloudflare.com`.
- External links open in the system browser and only `https://` URLs are accepted.
- Demo data uses documentation ranges and generic placeholders. Screenshots are captured with the demo bridge and contain no real device or network details.

## Tech stack

- **Desktop runtime:** Electron + electron-vite
- **UI:** React 19, TypeScript, Tailwind CSS 4, Framer Motion
- **Components & icons:** custom primitives, lucide-react, react-icons
- **Charts:** Recharts + custom SVG gauges/sparklines
- **State:** Zustand with local persistence
- **Network engine:** Node.js in the Electron main process — `child_process` for ICMP/traceroute, `node:dns/promises` for resolver benchmarks, `node:https` for throughput testing
- **Packaging:** electron-builder (NSIS on Windows, DMG on macOS, AppImage on Linux)

## Project map

```text
src/
  main/                 Electron main process
    network/            ping, DNS benchmark, traceroute, speed test, utilities
    index.ts            window lifecycle and security
    ipc.ts              validated IPC handlers
  preload/              contextBridge API (no Node access in the renderer)
  shared/               Types, resolver definitions, game presets
  renderer/
    src/bridge/         Real bridge + browser demo bridge
    src/components/     Design system, dashboard, DNS, trace, layout
    src/i18n/           English/Turkish dictionary, runtime, React hook
    src/pages/          Overview, DNS, Trace, Speed, History, Settings
    src/store/          Zustand state + persistence
    src/lib/            Actions, formatters, scoring helpers
docs/screenshots/       Demo-mode captures used above
resources/icon.svg      Vector brand mark (app icon source)
scripts/build-icons.mjs Rasterizes the icon set for electron-builder
```

## License

MIT
