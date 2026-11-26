# PulseRoute

[English](README.md) · **Türkçe**

![PulseRoute — oyuncular için gecikme zekâsı](docs/screenshots/readme-hero-tr.png)

**Oyuncular için gecikme zekâsı.** DNS sunucularını kıyaslamak, oyun sunucusuna giden her hopu izlemek ve gerçek bant genişliğini ölçmek için karanlık, masaüstüne özel bir komuta merkezi — hepsi tek yerde.

> Bu depodaki tüm ekran görüntüleri PulseRoute’un yerleşik demo verilerini kullanır. Gerçek cihaz, ağ, konum veya hesap bilgisi gösterilmez.

## Neler yapar

PulseRoute dört canlı ağ aracını yerel öncelikli tek masaüstü uygulamasında birleştirir:

- **Hedef teşhisi** — herhangi bir ana bilgisayar adı veya IP için ICMP gecikmesi, jitter, paket kaybı, min/maks aralığı ve çözümlenen adres.
- **DNS kıyaslaması** — Cloudflare, Google, Quad9, OpenDNS, AdGuard, NextDNS, Mullvad, sistem çözümleyiciniz ve özel IPv4/IPv6 DNS sunucularınızı ölçer. Her biri gerçek ICMP yoklamaları ve gerçek bir A/AAAA (veya PTR) sorgusu alır; ardından gecikme (%50), sorgu hızı (%30) ve stabilite (%20) üzerinden puanlanır.
- **Rota izleme** — platformun yerel traceroute motorunu çalıştırır; her hopu, yoklamayı, zaman aşımını ve bölgeyi gösterir. Filtrelenen yönlendiricileri görünür tutar, tüm zaman aşımlarını sayar ve yol karardığında **son yanıt veren IP**’yi öne çıkarır. Rotaya özel rehber; gecikme sıçramalarını, jitter bölgelerini ve kara delik kuyruklarını işaretler.
- **Hız testi** — canlı örnekler, ağ meta verileri, gecikme, jitter, paket kaybı ve bağlantı notuyla Cloudflare uç noktası indirme/yükleme testi. Hızlı, Standart ve Kapsamlı ön ayarları.
- **Yerel geçmiş** — her açık oturum cihazda saklanır; eğilim grafikleri, filtreler, JSON dışa aktarma ve tek tıkla geri dönüş.
- **Komut paleti** — `Ctrl/Cmd + K` ile fareye dokunmadan hedef tarayın, sayfaya gidin veya test başlatın.
- **Canlı izleme** — mevcut hedefi üç dakikada bir isteğe bağlı olarak yeniler (başka bir test çalışırken asla).
- **İngilizce + Türkçe arayüz** — üst çubuktan veya Ayarlar → Davranış’tan dil değiştirin. Seçim yerelde saklanır; tarihler ve göreli zamanlar etkin dile uyar.

## Ekran görüntüleri

| DNS kıyaslaması | Rota izleme |
| --- | --- |
| ![DNS kıyaslaması](docs/screenshots/dns-benchmark.png) | ![Rota izleme](docs/screenshots/route-trace.png) |

| Hız testi | Oturum geçmişi |
| --- | --- |
| ![Hız testi](docs/screenshots/speed-test.png) | ![Oturum geçmişi](docs/screenshots/history.png) |

## Çalıştırma

Gereksinimler: **Node.js 22+**, npm ve çalışan bir ağ yığını.

```bash
npm install
npm run dev
```

Üretim paketlerini oluşturun:

```bash
npm run build
```

Windows kurulum dosyasını yerelde oluşturun:

```bash
npm run package
```

Kurulum dosyası `release/` altına yazılır. Web önizlemesi arayüz çalışması için kullanışlıdır; Electron köprüsü yokken gerçekçi demo verisine düşer:

```bash
npm run dev:web
```

> macOS/Linux’ta rota izleme için `traceroute` kurulu olmalıdır. Windows yerleşik `tracert` aracını kullanır. ICMP hedefler veya ara hoplar tarafından engellenebilir; PulseRoute bunu hata değil, veri olarak değerlendirir.

## Gizlilik ve güvenlik

- Ağ testleri Electron ana sürecinde çalışır. Renderer, `nodeIntegration: false` ve `contextIsolation: true` ile sandbox içindedir.
- Tüm ana bilgisayar adları, sayaçlar, zaman aşımları ve özel DNS adresleri kullanılmadan önce ana süreçte doğrulanır.
- Geçmiş, ayarlar ve özel DNS sunucuları yerel uygulama depolamasında tutulur. Telemetri toplanmaz veya yüklenmez.
- Hız testi yalnızca `speed.cloudflare.com` ile konuşur.
- Dış bağlantılar sistem tarayıcısında açılır ve yalnızca `https://` adresleri kabul edilir.
- Demo verileri dokümantasyon aralıkları ve genel yer tutucular kullanır. Ekran görüntüleri demo köprüsüyle alınır; gerçek cihaz veya ağ bilgisi içermez.

## Teknoloji yığını

- **Masaüstü çalışma ortamı:** Electron + electron-vite
- **Arayüz:** React 19, TypeScript, Tailwind CSS 4, Framer Motion
- **Bileşenler ve simgeler:** özel temel bileşenler, lucide-react, react-icons
- **Grafikler:** Recharts + özel SVG göstergeler ve sparkline’lar
- **Durum yönetimi:** Zustand ve yerel kalıcılık
- **Ağ motoru:** Electron ana sürecinde Node.js — ICMP/traceroute için `child_process`, DNS kıyaslamaları için `node:dns/promises`, bant genişliği testi için `node:https`
- **Paketleme:** electron-builder (Windows’ta NSIS, macOS’ta DMG, Linux’ta AppImage)

## Proje haritası

```text
src/
  main/                 Electron ana süreci
    network/            ping, DNS kıyaslaması, traceroute, hız testi, yardımcılar
    index.ts            pencere yaşam döngüsü ve güvenlik
    ipc.ts              doğrulanmış IPC işleyicileri
  preload/              contextBridge API (renderer’da Node erişimi yok)
  shared/               Tipler, DNS tanımları, oyun ön ayarları
  renderer/
    src/bridge/         Gerçek köprü + tarayıcı demo köprüsü
    src/components/     Tasarım sistemi, panel, DNS, izleme, düzen
    src/i18n/           İngilizce/Türkçe sözlük, çalışma zamanı, React hook
    src/pages/          Genel bakış, DNS, İzleme, Hız, Geçmiş, Ayarlar
    src/store/          Zustand durumu + kalıcılık
    src/lib/            Eylemler, biçimlendiriciler, puanlama yardımcıları
docs/screenshots/       Yukarıda kullanılan demo modu ekran görüntüleri
resources/icon.svg      Vektör marka işareti (uygulama simgesi kaynağı)
scripts/build-icons.mjs electron-builder için simge setini rasterleştirir
```

## Lisans

MIT
