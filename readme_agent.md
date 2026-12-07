# readme_agent.md — "Bintang Rimba" Platformer Browser

Panduan proyek untuk agent & developer. Side-scrolling platformer 2D, satu stage utuh, jalan di browser desktop & mobile landscape tanpa build native.
**Status:** blueprint final. Tech stack terkunci. Fase 1 belum dikerjakan.

---

## 0. Keputusan yang Sudah Dikunci

| Aspek | Keputusan |
|---|---|
| Tech stack | **Vanilla Canvas 2D** (ES modules, Vite hanya untuk dev server + build) |
| Dependency runtime | **Nol** (tanpa Phaser/PixiJS/Howler) |
| Resolusi desain | 1280×720 logis, *scale-to-fit* + letterbox |
| Kontrol | Keyboard + overlay sentuh (D-pad kiri, A/B kanan) |
| Tombol A | Lompat (variable height) |
| Tombol B | **Run/dash** — menaikkan kecepatan maksimum & akselerasi |
| Panjang level | **±75 detik** start → pipe (±12.400 px horizontal) |
| Aset | 100% prosedural (Canvas path), tanpa file gambar/audio |
| Audio | Web Audio API, synth prosedural, unlock pada gesture pertama |

**Non-goals (jangan dikerjakan tanpa izin):** multi-level, editor level, checkpoint, boss, power-up, skor online, save game, sprite sheet final, build native (APK/PWA), i18n, gamepad API.

---

## 1. Bedah Visual & Mekanik

### 1.1 Kamera & Atmosfer

| Dari gambar | Implementasi |
|---|---|
| Kamera side-scroll, pemain di kiri-tengah | Deadzone horizontal ±120 px; kamera hanya bergeser saat pemain mendekati tepi |
| Pandangan jauh, banyak lapisan lanskap | Parallax 3 lapis: langit/awan (0,2×), pegunungan + air terjun + danau (0,35×), vegetasi depan (0,9×) |
| Awan tersenyum, matahari hangat | Bentuk prosedural: lingkaran gabungan + kurva senyum, warna lembut |
| Vertikal hampir statis | Kamera Y mengikuti dengan lerp 4× lebih lambat, di-clamp ke batas dunia (720) |
| Getaran halus saat mendarat | Kamera *shake* 3 px selama 0,12 s (opsional, mudah dimatikan) |

### 1.2 Level

- **Tanah bergelombang**: permukaan rata per segmen dengan tinggi bervariasi (480–660), visual bergelombang lewat rumput bergerigi + tepi tanah, bukan collider miring.
- **Platform melayang**: pulau tanah kecil, collider *one-way* (bisa ditembus dari bawah, mendarat dari atas).
- **Brick blocks**: bata oranye, solid semua sisi, bisa disundul dari bawah (Fase 2: berpotensi memunculkan koin; Fase 1: hanya memblok).
- **Spiral mystery crates**: kotak kayu berpola spiral, solid; disundul dari bawah → memunculkan bintang (Fase 2).
- **Jurang**: celah antar segmen tanah, 100–190 px (masih bisa dilompati), jatuh ke bawah = mati.
- **Green pipe**: di ujung kanan sebagai garis finish, trigger overlap.
- **Dekorasi non-collider**: bunga, semak, batu, air terjun, danau, rumput tinggi.

### 1.3 Player (petualang)

- Visual: tunik biru-kehijauan, syal kuning yang berkibar, ransel coklat, rambut coklat acak-acakan, sepatu coklat.
- Fisika yang wajib terasa (angka di §4): akselerasi & friksi tanah, kontrol udara lebih lemah, **variable jump height**, **coyote time**, **jump buffer**, run/dash dengan tombol B.
- Animasi: run cycle (kaki bergantian + badan naik-turun), squash saat mendarat, stretch saat melompat, badan miring saat dash, wajah menghadap arah gerak.

### 1.4 Musuh jamur ungu (Fase 2)

- Patroli bolak-balik di atas platform: berbalik saat mencapai tepi (deteksi dengan probe ke bawah) atau menabrak dinding.
- **Stomp**: pemain turun (`vy > 0` dan kaki sebelumnya di atas kepala musuh) → musuh gepeng 0,25 s lalu hilang, pemain memantul `vy = -620`, skor +100, SFX.
- **Damage**: kontak samping/bawah → nyawa −1, respawn di titik aman terakhir, invulnerability 1,2 s berkedip.

### 1.5 Bintang & Kotak (Fase 2)

- Bintang melayang berputar (rotasi + bob), koleksi via overlap → skor +50, counter bintang +1, SFX ding.
- Crate: hanya bisa disundul sekali; state `used`, animasi *bump* 0,18 s, bintang muncul & naik lalu melayang.

### 1.6 HUD & Kontrol Sentuh (Fase 3, layout disiapkan sejak Fase 1)

| Posisi | Elemen | Isi |
|---|---|---|
| Kiri atas | Nyawa | Potret bulat + `x03` |
| Kiri atas (tengah) | Skor | 5 digit ber-leading zero: `01250` |
| Kiri atas (kanan) | Bintang | Ikon bintang + `x15` |
| Kanan atas | Timer | `TIME 245` (mundur, merah + tik saat < 50) |
| Kiri bawah | D-pad | 4 tombol semi-transparan; ▲ juga = lompat |
| Kanan bawah | A & B | Bulat, 90 px, A = lompat, B = run/dash |

Aturan UI:
- HUD dan tombol = **DOM overlay**, bukan digambar di canvas (tajam di semua DPI, mudah di-scale).
- `#ui { pointer-events: none }`, hanya tombol `pointer-events: auto`.
- `touch-action: none; user-select: none; -webkit-tap-highlight-color: transparent`.
- Ukuran tombol ≥ 72 px, jarak tepi ≥ `env(safe-area-inset-*) + 16px`.
- Multi-touch wajib: setiap tombol menangani `pointerdown/pointerup/pointercancel` dengan `pointerId` sendiri.
- Teks HUD: font tebal, outline gelap + drop shadow (gaya kartun gambar).

### 1.7 Pemetaan Elemen → Modul

| Elemen | Modul |
|---|---|
| Kamera deadzone & clamp | `core/camera.js` |
| Parallax, awan, air terjun | `render/background.js` |
| Tanah/platform/brick/crate/pipe | `render/terrain.js` |
| Karakter & musuh | `render/actorDraw.js` (satu-satunya tempat menggambar aktor) |
| Fisika & collision | `entities/player.js`, `world/collision.js` |
| Data level | `world/level.js` |
| HUD & tombol | `ui/hud.js`, `ui/touch.js`, `ui/screens.js` |
| SFX | `core/audio.js` |

---

## 2. Tech Stack (keputusan)

**Dipilih: Vanilla Canvas 2D.** Alasan: scope 1 level / 4 jenis entity, semua art awalnya prosedural (Canvas path native, tanpa perlu `Graphics → generateTexture` seperti Phaser), bundle akhir ±30–50 KB, dan *feel* lompatan sepenuhnya di tangan kita.

Pembanding yang ditolak (untuk catatan):
- **Phaser 4.2.1** — Arcade Physics siap pakai, sprite sheet & tween paling mulus, tapi ±313–345 KB gzip dan API baru (render node) menambah beban belajar untuk kebutuhan sekecil ini. Pilih ini jika nanti ada 5+ level atau editor.
- **PixiJS 8** — renderer cepat, tetapi fisika tetap manual; hasil mirip vanilla dengan satu dependency ekstra.

Struktur render dibuat agar sprite sheet bisa masuk nanti tanpa mengubah logika: semua gambar aktor lewat `render/actorDraw.js` dengan signature `drawPlayer(ctx, player)` / `drawEnemy(ctx, enemy)`.

---

## 3. Arsitektur Folder & Modul

```
bintang-rimba/
├─ index.html               # <canvas id="stage"> + <div id="ui"> (HUD & tombol)
├─ package.json             # vite (devDependency saja)
├─ vite.config.js           # base:'./' agar aman dibuka dari subfolder
├─ readme_agent.md          # dokumen ini
└─ src/
   ├─ main.js               # bootstrap, state machine (start/playing/dead/clear), resize
   ├─ style.css             # layout canvas, HUD, tombol sentuh
   ├─ core/
   │  ├─ config.js          # SEMUA konstanta tuning
   │  ├─ loop.js            # fixed-step 60 Hz + render rAF, pause saat tab hidden
   │  ├─ input.js           # keyboard + touch → aksi abstrak
   │  ├─ camera.js          # deadzone, clamp, shake
   │  └─ audio.js           # AudioContext + synth SFX (Fase 2)
   ├─ world/
   │  ├─ level.js           # data level → solids/platforms/entities
   │  └─ collision.js       # AABB sumbu-terpisah + substep, info sisi tumbukan
   ├─ entities/
   │  ├─ player.js          # fisika, jump buffer/coyote, squash-stretch
   │  ├─ enemy.js           # patroli, tepi platform, stomp (Fase 2)
   │  └─ star.js, crate.js, pipe.js   # (Fase 2)
   ├─ render/
   │  ├─ background.js      # parallax 3 layer
   │  ├─ terrain.js         # gambar semua solid & dekorasi
   │  └─ actorDraw.js       # gambar player (dan musuh di Fase 2)
   └─ ui/
      ├─ hud.js             # (Fase 3)
      ├─ touch.js           # D-pad + A/B
      └─ screens.js         # start / game over / stage clear (Fase 3)
```

**Alur data satu arah:**
```
level.js ──► world {solids, platforms, props, spawn, width}
input.js ──► player.update(dt) ──► collision.move() ──► camera.update()
                                        └──► render (bg → terrain → actors)
```

Aturan: level = **data**, bukan kode. Semua angka tuning di `config.js`. Tidak ada state ganda: posisi kamera, posisi player, dan data level adalah satu-satunya sumber kebenaran.

---

## 4. Spesifikasi Fisika (angka awal, wajib dituning nanti)

| Parameter | Nilai | Catatan |
|---|---|---|
| Gravity | 2200 px/s² | Arcade, jatuh cepat |
| Max fall | 1500 px/s | |
| Run speed | 320 px/s | Tanpa B |
| Dash speed (B) | 470 px/s | Akselerasi lebih tinggi saat menekan B |
| Ground accel | 2600 px/s² | |
| Dash accel | 3400 px/s² | |
| Air accel | 1600 px/s² | Kontrol udara lebih lemah |
| Ground friction | 2400 px/s² | Berhenti dalam ±0,13 s |
| Air drag | 0,35 × vx per detik | |
| Jump velocity | −790 px/s | Tinggi lompatan ±142 px |
| Jump cut | `vy × 0.45` sekali saat tombol dilepas | Variable jump height |
| Coyote time | 0,10 s | |
| Jump buffer | 0,12 s | |
| Stomp bounce | −620 px/s | |
| Player collision | 34 × 58 px | AABB, origin kiri-atas |
| Enemy | 44 × 40 px | |
| Brick | 40 × 40 px | |
| Crate | 56 × 56 px | |
| Pipe | 96 × 110 px | Finish |
| Substep | gerak dipecah ≤ 8 px per langkah | Cegah tunneling |

**Collision**: sumbu X dulu, lalu Y, dengan substep. Platform = *one-way* (hanya saat `vy > 0` dan posisi kaki sebelumnya di atas permukaan). Tumbukan mengembalikan `{ side: 'top' | 'bottom' | 'left' | 'right', target }` supaya Fase 2 bisa memicu sundul crate/brick.

---

## 5. Tata Letak Level (±75 detik)

- Panjang dunia ±12.400 px, tinggi 720 px, 22 segmen tanah dengan 21 jurang (100–190 px).
- Tinggi permukaan berselang-seling 480–660 px; tanjakan maks 120 px (masih terjangkau lompatan 142 px).
- 15 platform melayang one-way di ketinggian 360–470 px.
- 1 klaster brick (±4 blok) di area x ≈ 8.100, 1 crate di tanah dekat x ≈ 2.500, 1 crate dekat x ≈ 10.800.
- Pipe finish di x ≈ 12.000.
- Arah alur: bukit landai → jurang pertama → tanjakan platform → area brick → turunan cepat → pipe.
- Target pace: 12.400 px / 75 s ≈ 165 px/s rata-rata (lari + lompat + sesekali berhenti).

---

## 6. Roadmap 3 Fase

### Fase 1 — Dunia, Fisika, Kontrol (±2–3 hari)
**File:** `index.html`, `style.css`, `main.js`, `core/{config,loop,input,camera}.js`, `world/{level,collision}.js`, `entities/player.js`, `render/{background,terrain,actorDraw}.js`, `ui/touch.js`
- Vite + modul dasar, canvas 1280×720 scale-to-fit, letterbox, resize/orientation.
- Parallax 3 lapis + langit, awan, air terjun, danau.
- Data level lengkap (22 segmen, 15 platform, brick, crate, pipe) + render tanah bergaya gambar.
- Fisika player penuh: akselerasi, friksi, gravitasi, variable jump, coyote, buffer, run/dash B, squash-stretch.
- Collision AABB + one-way platform + deteksi tepi (probe) untuk persiapan musuh.
- Kamera deadzone + clamp; keyboard (←/→/A/D, Space/W/↑, Shift) + D-pad & A/B di layar.
- **Lulus bila:** level bisa ditamatkan dari spawn sampai menyentuh pipe, tidak menembus tanah/platform, dash & variable jump terasa berbeda, tombol sentuh berfungsi multi-touch di HP, 60 FPS di desktop.

### Fase 2 — Interaksi & Audio (±2–3 hari)
**File:** `entities/{enemy,star,crate,pipe}.js`, `core/audio.js`, update `level.js` (spawn entity), `main.js` (state nyawa/respawn), `render/actorDraw.js` (gambar musuh)
- Crate: sundul → bump + bintang keluar + state `used` + SFX.
- Bintang: koleksi + counter + SFX.
- Musuh jamur: patroli, berbalik di tepi, stomp → gepeng & hilang + pantulan, kontak samping → nyawa −1 + respawn + invulnerability berkedip.
- Audio prosedural: lompat, bintang, stomp, bump, hurt, mati, plus unlock di gesture pertama + tombol mute.
- **Lulus bila:** semua interaksi berjalan berurutan tanpa bug, suara muncul setelah tap pertama dan tidak dobel, kematian & respawn kembali ke posisi aman.

### Fase 3 — HUD, Layar, Polish (±2–3 hari)
**File:** `ui/{hud,screens}.js`, `style.css`, `core/config.js` (tuning), `main.js`
- HUD: nyawa, skor 5 digit, bintang, timer mundur (merah + tik saat <50, habis = game over).
- Layar start, game over, stage clear + tombol ulangi; pause saat tab tidak aktif.
- Polish: partikel debu lompat/mendarat, bintang berkilau, transisi kamera saat clear, shake halus.
- Responsivitas: uji landscape HP nyata, safe-area, DPR clamp (maks 2), tombol tidak menumpuk di layar pendek.
- **Lulus bila:** satu putaran penuh start → main → clear/game over → restart tanpa reload, di desktop dan HP.

**Estimasi total: ±6–9 hari kerja efektif.**

---

## 7. Aturan Kerja (untuk agent)

1. **Satu fase = satu sesi.** Jangan melompat ke fase berikutnya tanpa konfirmasi.
2. **Tanpa dependency baru.** Hanya `vite` sebagai devDependency. Jangan tambah Phaser, Howler, Howler-like, GSAP, lodash, dsb.
3. **Tanpa aset eksternal.** Tidak ada PNG/MP3. Semua gambar via Canvas path, semua suara via Web Audio.
4. **Semua angka tuning di `core/config.js`** — jangan sebar magic number di modul lain.
5. **Jangan refactor file yang tidak sedang dikerjakan.** Perubahan minimal, satu tujuan per edit.
6. **Render aktor hanya di `render/actorDraw.js`** agar penggantian ke sprite sheet nanti bersifat lokal.
7. **Verifikasi tiap fase** di `npm run dev` (desktop + lebar viewport HP), bukan hanya "kode jalan".
8. **Jangan menulis HUD/layar sebelum Fase 3**, meski terlihat mudah — kecuali tombol sentuh yang memang bagian Fase 1.
