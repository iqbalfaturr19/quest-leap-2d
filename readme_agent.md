# readme_agent.md — "Normal Adventure" Platformer Browser

Panduan proyek untuk agent & developer. Side-scrolling platformer 2D, satu stage utuh, jalan di browser desktop & mobile landscape tanpa build native.
**Status:** blueprint final. Tech stack terkunci. Fase 1 (dunia, fisika, kontrol), Fase 2 (interaksi & audio), Fase 3 (HUD, layar, polish), Fase 4 (checkpoint, turun pijakan, power-up), Fase 5 (mode troll: level dipadatkan, duri, pijakan rapuh, brick terkutuk, pipa palsu, nyawa tak terbatas), Fase 5b (timer 120 s, pijakan hancur instan, daratan ujung menghilang, kotak pemburu, bintang jebakan), Fase 6 (Stage 2 “Jurang Akar”: map pilar gua, stalaktit jatuh, pijakan palsu), dan Fase 7b (Stage 3 “Langit Badai”: pulau langit, angin, awan rapuh, petir, pipa finish yang kabur) selesai.

**Istilah tetap:** *segmen* = potongan tanah besar; **pijakan** = pijakan melayang one-way (pulau tanah kecil); *crate* = kotak kayu spiral.

**Fase 7 (lobby & pause):** nama game "Normal Adventure"; lobby = pemilihan ronde dengan pratinjau **tangkapan layar asli** tiap stage (satu-satunya pengecualian aturan "tanpa aset": gambar dibuat dari canvas game sendiri, disimpan di `public/lobby/`); BGM santai di lobby/pause; menu pause dengan tombol "Ke Lobby"; daratan ujung tidak lagi terlihat beda dari tanah asli (tidak ada garis jahitan).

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
| Panjang level | **±30 detik** start → pipe (±6.840 px horizontal, 12 segmen) |
| Aset | Prosedural (Canvas path), tanpa file gambar/audio — kecuali pratinjau ronde di lobby (`public/lobby/*.jpg` hasil tangkapan canvas) |
| Audio | Web Audio API, synth prosedural, unlock pada gesture pertama |

**Non-goals (jangan dikerjakan tanpa izin):** multi-level, editor level, boss, skor online, save game, sprite sheet final, build native (APK/PWA), i18n, gamepad API. (checkpoint dan power-up sudah diizinkan lewat Fase 4.)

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
- **Pijakan melayang**: pulau tanah kecil, collider *one-way* (bisa ditembus dari bawah, mendarat dari atas).
- **Pijakan rapuh** (`RAPUH_PIJAKAN`): retakan terlihat sejak awal, dan **langsung hancur** begitu dipijak (tanpa jeda). Kembali utuh setiap respawn.
- **Daratan ujung** (`CRUMBLE_DATA`): 70 px terakhir sebuah segmen langsung lenyap begitu dipijak (tanpa jeda, tanpa getar); sisa lompatan tetap terjangkau (±220 px). Kembali utuh setiap respawn.
- **Brick blocks**: bata oranye, solid semua sisi, bisa disundul dari bawah (Fase 2: berpotensi memunculkan koin; Fase 1: hanya memblok).
- **Spiral mystery crates**: kotak kayu berpola spiral, solid; disundul dari bawah → memunculkan bintang (Fase 2).
- **Jurang**: celah antar segmen tanah, 100–190 px (masih bisa dilompati), jatuh ke bawah = mati.
- **Green pipe**: di ujung kanan sebagai garis finish, trigger overlap.
- **Dekorasi non-collider**: bunga, semak, batu, air terjun, danau, rumput tinggi.

### 1.3 Player (petualang)

- Visual (opsi A “Penjelajah Senja”): tunik indigo gelap, syal jingga dengan ekor ramping di belakang badan, celana krem, sepatu coklat tua, topi penjelajah lebar dengan pita coklat, ransel coklat. Silhouette sengaja memakai warna non-hijau agar tidak tenggelam di latar rimba.
- Fisika yang wajib terasa (angka di §4): akselerasi & friksi tanah, kontrol udara lebih lemah, **variable jump height**, **coyote time**, **jump buffer**, run/dash dengan tombol B.
- Animasi: run cycle (kaki bergantian + badan naik-turun), squash saat mendarat, stretch saat melompat, badan miring saat dash, wajah menghadap arah gerak.

### 1.4 Musuh jamur ungu (Fase 2)

- Patroli bolak-balik di atas platform: berbalik saat mencapai tepi (deteksi dengan probe ke bawah) atau menabrak dinding.
- **Stomp**: pemain turun (`vy > 0` dan kaki sebelumnya di atas kepala musuh) → musuh gepeng 0,25 s lalu hilang, pemain memantul `vy = -620`, skor +100, SFX.
- **Damage**: kontak musuh → pemain **melompat ke atas** 0,55 s tanpa kontrol, lalu respawn di checkpoint terakhir dengan invulnerability 1,2 s berkedip. Duri/jurang → respawn **instan**. Nyawa tak terbatas; yang dihitung jumlah kematian.

### 1.5 Bintang & Kotak (Fase 2)

- Bintang melayang berputar (rotasi + bob), koleksi via overlap → skor +50, counter bintang +1, SFX ding.
- Crate: hanya bisa disundul sekali; state `used`, animasi *bump* 0,18 s, bintang muncul & naik lalu melayang.

### 1.6 HUD & Kontrol Sentuh (Fase 3, layout disiapkan sejak Fase 1)

| Posisi | Elemen | Isi |
|---|---|---|
| Kiri atas | Kematian | Tengkorak + `x00` (nyawa tak terbatas) |
| Kiri atas (tengah) | Skor | 5 digit ber-leading zero: `01250` |
| Kiri atas (kanan) | Bintang | Ikon bintang + `x15` |
| Kanan atas | Timer | `TIME 120` (mundur, merah + tik saat < 25; habis = game over) |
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
   │  ├─ star.js, crate.js  # bintang & crate (Fase 2)
   │  └─ checkpoint.js, powerup.js  # checkpoint & power-up (Fase 4)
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
level.js ──► world {solids, pijakan, crumbles, props, spawn, width}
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

- Panjang dunia ±6.840 px, tinggi 720 px, 12 segmen tanah dengan 11 jurang (120–160 px).
- Tinggi permukaan berselang-seling 480–660 px; tanjakan maks 120 px (masih terjangkau lompatan 142 px).
- 8 pijakan melayang one-way di ketinggian ±120 px di atas tanahnya (2 di antaranya rapuh).
- 1 klaster brick (±4 blok) di area x ≈ 8.100, 2 crate melayang di segmen 4 dan 19 (dasar 76 px di atas tanah agar bisa disundul dari bawah).
- Pipe finish di x ≈ 12.000.
- Arah alur: 2 segmen jinak → crate & musuh pertama → checkpoint + umpan duri di bawah platform rapuh → duri tersembunyi → power-up → brick terkutuk → checkpoint 2 + platform rapuh → crate & duri terlihat → pipa palsu → pipa asli.
- Target pace: ±6.840 px / ±30 s ≈ 230 px/s (padat: cepat mati, cepat mengulang).

---

## 6. Roadmap 4 Fase

### Fase 1 — Dunia, Fisika, Kontrol (±2–3 hari)
**File:** `index.html`, `style.css`, `main.js`, `core/{config,loop,input,camera}.js`, `world/{level,collision}.js`, `entities/player.js`, `render/{background,terrain,actorDraw}.js`, `ui/touch.js`
- Vite + modul dasar, canvas 1280×720 scale-to-fit, letterbox, resize/orientation.
- Parallax 3 lapis + langit, awan, air terjun, danau.
- Data level lengkap (12 segmen, 8 platform, brick, crate, 2 pipa) + render tanah bergaya gambar.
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

### Fase 4 — Checkpoint, Turun Platform, Power-up (permintaan lanjutan)
**File:** `entities/{checkpoint,powerup}.js`, `world/{level,collision}.js`, `entities/player.js`, `render/actorDraw.js`, `ui/hud.js`, `main.js`, `core/{config,audio}.js`, `index.html`, `style.css`
- **Checkpoint** bendera di segmen 3, 9, 16: disentuh → jadi titik respawn (bendera menyala + toast + SFX). Respawn memakai checkpoint terakhir; sebelum checkpoint pertama kembali ke titik awal level.
- **Turun menembus platform melayang**: panah bawah saat menapak platform one-way → platform diabaikan 0,22 s (`PHYSICS.dropThroughTime`), pemain jatuh ke bawah. Di tanah padat tombol ini tidak berefek.
- **Power-up** bola bintang di segmen 5 dan 12: kebal 8 s (`POWER.duration`), kontak musuh dari sisi mana pun mengalahkannya (+100), aura emas pada pemain, toast + SFX.
- **Animasi terkena musuh** (`PHYSICS.hurtTime` = 0,55 s): pemain **hanya melompat ke atas** (vx 0, vy −430) tanpa kontrol dan tanpa putaran, lalu respawn di checkpoint + invulnerability 1,2 s.
- **Lulus bila:** ketiganya bekerja dan tidak mengganggu mekanik Fase 1–3 (stomp, crate, bintang, pipa, HUD).

### Fase 5 — Mode Troll (permintaan lanjutan)
**File:** `entities/spike.js` (baru), `world/{level,collision}.js`, `main.js`, `render/{actorDraw,terrain}.js`, `ui/hud.js`, `index.html`, `style.css`, `core/config.js`
- **Level dipadatkan**: 22 → 12 segmen (±6.840 px), 8 pijakan, 6 bintang, 6 musuh, 2 checkpoint, 2 power-up.
- **Duri** (`SPIKES`): 4 statis (terlihat = adil) dan 6 `pop` tersembunyi yang menerkam saat pemain dalam radius 130 px. Respawn instan, tanpa animasi. Duri `pop` tidak pernah berada dalam radius 130 px dari titik respawn.
- **Pijakan rapuh** (`RAPUH_PIJAKAN` = [2, 5]): hancur **instan** saat dipijak (retakan permanen sebagai petunjuk jujur). Pijakan 5 berada di atas duri `pop` — jatuh = kena duri. Kembali utuh setiap respawn.
- **Brick terkutuk**: satu dari 4 brick (segmen 6) memunculkan duri `burst` dari tanah saat disundul, bukan bintang.
- **Pipa palsu**: pipa di segmen 10 memunculkan layar “Stage Clear!” bohong 1,4 s, lalu permainan lanjut (sekali per sesi). Tanpa toast pembocor.
- **Nyawa tak terbatas**: `deaths` tampil di HUD (tengkorak) dan di layar clear/game over; game over hanya karena timer habis.
- **Respawn**: kena musuh = melompat ke atas 0,55 s lalu respawn; duri/jurang/brick = respawn instan agar loop coba-lagi cepat.
- **Lulus bila:** keempat jebakan berfungsi, kematian terhitung tanpa batas, dan tidak ada soft-lock.
- **Tanpa notif jebakan**: tidak ada toast yang membocorkan trap (duri terkutuk, tanah rapuh, kotak pemburu, bintang palsu, pipa palsu). Toast hanya untuk checkpoint dan power-up.

### Fase 5b — Tuning Timer & Trap Baru (permintaan lanjutan)
**File:** `core/config.js`, `world/{level,collision}.js`, `entities/{hunter}.js` (baru), `render/{terrain,actorDraw}.js`, `main.js`
- **Timer 245 → 120 s** (`HUD.timerStart`), ambang merah + tik `HUD.warnAt` 50 → 25 (satu-satunya cara kalah).
- **Istilah**: pijakan melayang disebut **pijakan** di seluruh kode (`world.pijakan`, `pijakan.js`-style data, `PIJAKAN_*`), menggantikan `platforms`.
- **Pijakan rapuh langsung hancur** (jeda 0,35 s dihapus) — tidak ada getar, tidak ada kesempatan berdiri.
- **Daratan ujung menghilang** (`CRUMBLE_DATA`, 70 px, langsung lenyap saat dipijak, sekali pakai): segmen 1 dan 7.
- **Kotak pemburu** (`entities/hunter.js`): crate spiral yang menyamar sebagai crate biasa; mata terbuka 0,28 s (`HUNTER.wakeDelay`) lalu merayap 140–170 px/s ke arah pemain. Berhenti di tepi jurang, menabrak solid, dan pulang bila pemain menjauh (`sleepRange`). Sentuhan = mati instan. Segmen 4 dan 9.
- **Bintang jebakan** (`TRAP_STAR_PIJAKAN`): bintang di pijakan 1 (dekat spawn, seperti sketsa pemain) dan 6. Diambil = mati, bukan poin. Setelah sekali menipu, bintang berubah jadi bintang berduri (tidak bisa diambil lagi) — adil setelah belajar.
- **Tinjauan keadilan**: klaster duri statis segmen 3 digeser ke 190–324 px agar tidak berada di bawah pijakan umpan; titik respawn kedua checkpoint diverifikasi di tanah padat, tanpa duri `pop` dalam radius 130 px, tanpa pijakan rapuh/daratan ujung; tidak ada jebakan yang menutup jalur (semua bisa dilompati dan diulang dari respawn < 700 px).
- **Lulus bila:** seluruh kematian baru terhitung, respawn instan, dan level tetap bisa ditamatkan.

### Fase 6 — Stage 2: Jurang Akar (permintaan lanjutan)
**File:** `world/level.js` (`LEVELS`, `buildCave`), `entities/stalactite.js` (baru), `render/{terrain,background,actorDraw}.js`, `main.js`, `ui/hud.js`, `index.html`, `core/config.js`
- **Dua stage** (`LEVELS`): `createWorld(index)` membangun dunia per stage; skor, bintang, dan kematian dibawa antar stage, timer di-reset tiap stage. Layar clear menawarkan “Lanjut: Jurang Akar”, dan HUD menampilkan `STAGE · NAMA`.
- **Jenis map berbeda**: Stage 2 bukan daratan panjang, melainkan **12 pilar batu** terpisah di atas jurang tanpa dasar (jatuh = mati), ditutup langit-langit batu. Tidak ada tanah datar untuk berlari jauh — seluruh stage adalah lompat pilar ke pilar.
- **Trap baru** (Stage 1 tidak punya satu pun):
  - **Stalaktit** (`entities/stalactite.js`, `STALACTITE`): menggantung di langit-langit di atas celah; bergetar 0,34 s lalu jatuh menimpa. Sentuhan = mati; hancur di tanah/jurang, kembali saat respawn. 2 buah di celah (varian baru ada di Fase 7c).
  - **Pijakan palsu** (`world.fakePijakan`): digambar identik dengan pijakan batu tetapi tanpa collision. 3 buah, semuanya melayang di tengah celah.
  - **Pijakan batu one-way**: lompatan bantu di dalam gua (tetap bisa ditembus dengan panah bawah).
- **Tanpa** crate, brick terkutuk, duri, kotak pemburu, pipa palsu, tanah rapuh, dan bintang jebakan — semuanya diganti trap gua di atas.
- **Keadilan**: celah 140–170 px dan kenaikan 40–70 px, di dalam lompatan normal (naik 142 px, jarak lari ±221 px); semua bintang terjangkau; checkpoint & spawn di atas pilar padat; tidak ada soft-lock karena jatuh selalu respawn.
- **Tema visual**: latar gua 3 lapis (lengkung batu, dinding mineral, akar + jamur bercahaya), pilar batu bertekstur, jamur/kristal/akar sebagai dekor, HUD stage.
- **Lulus bila:** Stage 1 tetap bisa ditamatkan, transisi ke Stage 2 berjalan, semua trap gua berfungsi, dan stage 2 bisa ditamatkan.

### Fase 7c — Stage 2 dirombak (permintaan lanjutan)
**File:** `world/level.js` (`buildCave`), `entities/{stalactite,crystal}.js`, `core/config.js` (`CAVE_SINK`, `CRYSTAL`), `render/actorDraw.js`, `main.js`
- **Runtuh beruntun** (`CAVE_ROCKFALL`): 3 stalaktit di atas pilar 0 dipicu serentak dengan jeda 0,22 s (`wave`, `delay`); pemain harus melewati ritme jatuhnya, bukan bereaksi satu per satu.
- **Stalaktit penghancur pijakan** (`CAVE_BREAKER`): menggantung di atas pijakan pilar 6, dipicu saat pijakan diinjak, lalu memecahkannya. Pemain turun ke pilar; pijakan pulih saat respawn.
- **Pilar ambles** (`CAVE_SINK_PILLARS`): pilar 2 turun 80 px dan pilar 8 turun 40 px setelah pemain berdiri 0,7 s (`CAVE_SINK`). Keduanya bersih dari checkpoint/pijakan/bintang/musuh, dan **semua 11 celah tetap terlewati** setelah ambles (disimulasikan dengan fisika pemain).
- **Kelelawar** (`entities/crystal.js`, `CRYSTAL`): bertengger di atas jurang kanan pilar 3 dan 5, ancang-ancang 0,5 s, lalu terbang **melintas dari kanan ke kiri** rendah di atas pilar (300 px/s). Hanya badan yang melintas yang mematikan, jadi bisa dilompati.
- **Lulus bila:** trap lama tetap berfungsi, tidak ada jalur yang tertutup, dan Stage 2 tetap bisa ditamatkan.

### Fase 8 — Ronde 4: Ruang Kosong (ilusi, bukan trap)
**File:** `world/level.js` (`buildRoom`, `ROOM_ILLUSIONS`), `render/background.js` (`paintRoom`), `render/terrain.js` (`drawRoomGround`, `drawDoor`, `drawRoomIllusions`), `ui/narrator.js` (`say`), `main.js` (`ROOM_WARNINGS`), `style.css`
- Satu ruangan = **satu layar** (1280×720), lantai rata, tanpa jurang, musuh, duri, kristal, petir, atau trap apa pun. Finish berupa pintu logam "KELUAR".
- **Semua bahaya adalah ilusi** tanpa collision/damage: duri yang mengempis saat didekati, duri lukisan, stalaktit yang bergetar dan turun sedikit tapi tidak pernah jatuh, lubang yang cuma cat di lantai, kristal yang berdenyut tanpa menyembur, papan peringatan, dan retakan lantai.
- Narator ikut berbohong: 5 peringatan naskah dipicu di ambang x tertentu (`narrator.say`), seolah ruangan itu penuh jebakan.
- Dinding tak terlihat di dua ujung ruangan mencegah pemain jatuh keluar; pintu selesai begitu pemain melewati tepi kirinya (melompati pintu tidak bisa merusak run).
- Lobby jadi 4 kartu (grid 2×2) dengan `public/lobby/stage-4.jpg` (tangkapan ruangan).
- **Lulus bila:** tidak ada satu pun kematian yang mungkin terjadi di dalam ruangan, dan pemain tetap merasa waspada.

### Fase 7d — Narator pengganggu
**File:** `ui/narrator.js` (baru), `index.html`, `style.css`, `main.js`
- Setiap kematian (`die()`) memunculkan satu kalimat acak di kartu bawah-tengah berlabel **NARATOR**; hilang sendiri setelah 4 detik.
- **120 kalimat**: 40 umum, 10 per penyebab (`fall`, `spike`), 8 per penyebab lain (`enemy`, `star`, `stalactite`, `lightning`, `crystal`, `hunter`), plus 12 kalimat "pedas" yang baru terbuka setelah 6 kematian.
- 14 kalimat terakhir tidak dipakai lagi, jadi pengulangan jarang dan tidak pernah dua kali beruntun; **teks saja, tanpa suara** (game singkat dan kematian sering, suara akan saling menimpa).
- Narator disembunyikan saat pause, kembali ke lobby, dan mulai stage.

### Fase 7b — Stage 3: Langit Badai (permintaan lanjutan)
**File:** `world/level.js` (`LEVELS`, `buildSky`), `entities/lightning.js` (baru), `core/config.js` (`WIND`, `CLOUD`, `LIGHTNING`, `PIPE_RUN`), `render/{terrain,background,actorDraw}.js`, `main.js`, `style.css`
- **Arena ketiga**: 10 pulau batu berlumut yang mengambang di atas laut awan + 1 landasan pipa 2.200 px. Tidak ada tanah menyambung (Stage 1) dan tidak ada langit-langit (Stage 2); jatuh ke celah = mati.
- **Trap baru** (tidak dipakai di stage lain):
  - **Angin** (`world.windZones`, `WIND`): garis angin mengalir; pemain yang diam di tanah diseret 220 px/s, lari melawan angin dipotong dari 320 → 200 px/s (`WIND.slow`), dan lompatan di dalam zona didorong 1.500 px/s² ke arah angin. 3 zona, sengaja **tidak menutup celah** dan tidak menutupi titik respawn.
  - **Awan rapuh** (`pijakan.awan`, `CLOUD`): lenyap seketika saat dipijak, kembali utuh setelah 2,2 s; saat lenyap digambar samar sebagai penanda. 4 awan (3 di celah, 1 umpan melayang).
  - **Petir** (`entities/lightning.js`, `LIGHTNING`): siklus tetap diam → peringatan 0,7 s (cincin tanah + sambaran tipis) → sambaran 0,32 s yang mematikan. 5 buah, fase berbeda.
- **Pipa finish kabur**: saat pemain dalam 240 px, pipa berlari 340 px/s selama **5 detik** (±1.700 px) sambil melompati duri; selama kabur pipa tidak bisa dimasuki (toast “PIPANYA KABUR — KEJAR!”). Setelah berhenti di ujung landasan, sentuhan pipa = clear seperti biasa. Status `world.pipe.flee` hanya ada di Stage 3.
- **Trak pipa bertrap**: 7 duri `pop` di landasan (pipa melompatinya), 3 petir, dan zona angin di sepanjang jalur kabur.
- **Isi lain**: 2 checkpoint, 1 power-up, 3 musuh jamur, 6 bintang (2 di atas awan), dekorasi rumput/bunga/batu.
- **Keadilan**: celah 140–170 px, kenaikan ≤70 px (di dalam lompatan 142 px); lari-dari-titik-aman lalu lompat di tepi disimulasikan untuk **semua 10 celah** dan semuanya mendarat di pulau berikutnya; duri & petir tidak berada dalam radius 130 px dari titik respawn; awan yang lenyap tetap terlihat samar; Stage 1 & 2 tidak tersentuh.
- **Tema visual**: langit badai 3 lapis (laut awan, menara awan, kabut dekat), pulau meruncing dengan retakan, lumut, akar menjuntai; awan pijakan putih; garis angin; sambaran petir berkedip.
- **Lulus bila:** Arena 3 bisa ditamatkan, pipa kabur 5 detik lalu berhenti dan bisa dimasuki, semua trap baru berfungsi, dan Stage 1–2 tetap normal.

**Estimasi total: ±6–9 hari kerja efektif (Fase 1–3) + ±1 hari Fase 4 + ±1 hari Fase 5 + ±0,5 hari Fase 5b + ±0,5 hari Fase 6 + ±1 hari Fase 7b.**

---

## 7. Aturan Kerja (untuk agent)

1. **Satu fase = satu sesi.** Jangan melompat ke fase berikutnya tanpa konfirmasi.
2. **Tanpa dependency baru.** Hanya `vite` sebagai devDependency. Jangan tambah Phaser, Howler, Howler-like, GSAP, lodash, dsb.
3. **Tanpa aset eksternal.** Tidak ada PNG/MP3 dari luar. Semua gambar via Canvas path, semua suara via Web Audio (sintesis). Pengecualian: `public/lobby/stage-*.jpg` = tangkapan layar game sendiri untuk pratinjau ronde.
4. **Semua angka tuning di `core/config.js`** — jangan sebar magic number di modul lain.
5. **Jangan refactor file yang tidak sedang dikerjakan.** Perubahan minimal, satu tujuan per edit.
6. **Render aktor hanya di `render/actorDraw.js`** agar penggantian ke sprite sheet nanti bersifat lokal.
7. **Verifikasi tiap fase** di `npm run dev` (desktop + lebar viewport HP), bukan hanya "kode jalan".
8. **Jangan menulis HUD/layar sebelum Fase 3**, meski terlihat mudah — kecuali tombol sentuh yang memang bagian Fase 1.
