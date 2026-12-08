/* ---------------------------------------------------------------------------
 * Narator pengganggu (gaya Getting Over It): setiap kematian memunculkan satu
 * kalimat acak di layar — kadang sesuai penyebab mati, kadang sekadar mengolok.
 * Teks saja, tanpa suara/aset, supaya game tetap ringan dan tidak saling
 * menimpa saat pemain mati berulang cepat.
 *
 * 120 kalimat, dan 14 kalimat terakhir tidak diulang, jadi pengulangan jarang.
 * ------------------------------------------------------------------------- */

import { getCharacter } from '../core/character.js';

const GENERIC = [
  'Jatuh lagi? Aku sudah hafal bunyi kakimu yang gagal.',
  'Tidak apa-apa. Tidak ada yang melihat. Aku melihat, tapi tidak apa-apa.',
  'Kamu tahu game ini tidak punya medali untuk "hampir sampai"?',
  'Sudah kubilang pipanya lari. Kamu tetap kaget.',
  'Kamu bisa berhenti kapan saja. Aku tahu kamu tidak akan.',
  'Rimba ini tidak butuh kamu menang. Dia cuma butuh hiburan.',
  'Kematian ke-{n}. Aku mulai menamai setiap kematianmu.',
  'Kontrolnya sudah benar. Masalahnya di jarinya.',
  'Aku tidak bilang kamu buruk. Aku bilang kamu konsisten.',
  'Itu bukan jebakan. Itu kamu yang terlalu percaya.',
  'Kamu tidak kalah. Kamu cuma menambah data.',
  'Hebat. Kesalahan yang sama, gaya yang berbeda.',
  'Kalau butuh jeda, tekan Esc. Aku akan menunggu, dan menilai.',
  'Satu hari kamu akan menang, dan aku kehilangan pekerjaan.',
  'Aku mulai mencurigai tombol lompatmu cuma hiasan.',
  'Kamu bergerak seperti orang yang yakin, tapi hasilnya tidak.',
  'Jangan buru-buru. Kamu sudah terlalu cepat jatuh.',
  'Ada tiga trap di layar itu. Kamu menemukan semuanya.',
  'Kamu bukan buruk. Kamu cuma sangat efisien dalam gagal.',
  'Setiap jatuh, kamu mengulang kalimat "sekali lagi". Aku hafal.',
  'Aku punya banyak waktu. Kamu punya banyak nyawa. Adil.',
  'Coba perhatikan layar, bukan perasaanmu.',
  'Itu bukan strategi. Itu kebiasaan.',
  'Kamu mengeluh, padahal kamunya yang jalan ke jurang.',
  'Kalau ragu, jangan lompat. Kalau yakin, tetap jangan.',
  'Kamu hampir sampai. Hampir. Kata favoritmu.',
  'Aku tidak akan bilang "hati-hati". Kamu tidak mendengarkan.',
  'Pemandangan dari bawah memang bagus, ya?',
  'Kamu seperti speedrunner, tapi untuk kematian.',
  'Satu langkah salah. Setiap langkah salah.',
  'Kamu bisa menang kapan saja. Mungkin bukan hari ini.',
  'Aku mencatat semuanya. Nanti kubacakan saat kamu menang.',
  'Jangan sedih. Jebakannya juga capek.',
  'Kamu sudah mencoba berhenti? Aku belum melihat usahanya.',
  'Ini bukan ujian. Tapi kamu tetap dapat nilai jelek.',
  'Kamu jatuh dengan sangat percaya diri. Itu bakat.',
  'Kalau kamu tidak bergerak, kamu tidak akan mati. Cuma bosan.',
  'Aku sudah menyiapkan kursi. Silakan duduk dan menyesal.',
  'Kamu tidak butuh strategi baru. Kamu butuh istirahat.',
  'Pelan-pelan saja. Kamu sudah cepat, hasilnya tetap sama.',
];

const BY_CAUSE = {
  fall: [
    'Gravitasi menang lagi. Skornya masih 1-0.',
    'Jurang itu tidak dalam-dalam amat. Kamu yang terlalu cepat menyerah.',
    'Kamu tidak bisa terbang. Sudah kami uji berkali-kali.',
    'Lompatan itu kurang satu piksel. Selamat, kamu menemukannya.',
    'Di bawah sana bukan jalan pintas.',
    'Kamu jatuh lagi. Aku mulai hafal suara anginnya.',
    'Tepi itu bukan tempat berdiri. Namanya tepi.',
    'Kamu jatuh dengan gaya yang berbeda. Progres.',
    'Kamu tahu ada lompatan sebelum tepi, kan?',
    'Jurangnya diam. Kamu yang datang sendiri.',
  ],
  spike: [
    'Duri tidak bergerak. Kamu yang mendatanginya.',
    'Itu duri, bukan karpet. Kelihatan tajam, kan?',
    'Alam berkata: jangan disentuh. Kamu berkata: coba dulu.',
    'Duri itu sudah di situ sebelum kamu lahir.',
    'Kamu seperti mencari pelukan, tapi dari besi.',
    'Satu-satunya benda tajam di layar, dan kamu menemukannya.',
    'Duri: 1. Kamu: 0. Lagi.',
    'Kalau ada tulisan "bahaya", itu bukan dekorasi.',
    'Kamu menghindari duri seperti magnet menghindari kutub.',
    'Lompati, bukan diinjak. Konsep sederhana.',
  ],
  enemy: [
    'Kamu kalah dari jamur. Aku ulangi: jamur.',
    'Jamurnya bahkan tidak mengejarmu. Dia cuma jalan pelan.',
    'Musuh itu lambat. Kamu yang terlalu cepat panik.',
    'Kamu menabraknya dengan sengaja? Aku bertanya serius.',
    'Jamur itu tidak punya kaki, tapi tetap mengalahkanmu.',
    'Kamu bisa menginjaknya. Coba ingat itu.',
    'Dia kecil, lambat, dan menang. Selamat.',
    'Kamu mengalahkan dirimu sendiri, bukan jamurnya.',
  ],
  star: [
    'Bintang palsu. Lagi. Kamu memang suka kejutan.',
    'Bintang itu sudah bilang jangan. Pakai bahasa bintang.',
    'Kalau bentuknya bintang, belum tentu hadiah.',
    'Kamu mengambil bintang duri. Lagi.',
    'Bintang itu menipu. Kamu percaya. Aku mencatat.',
    'Kamu mengejar bintang, bukan jalan. Itu masalahnya.',
    'Bintangnya sudah terbuka. Durinya baru terasa.',
    'Kamu kolektor bintang palsu sekarang?',
  ],
  stalactite: [
    'Batu di atas kepalamu bergetar. Kamu malah menunggu.',
    'Stalaktit itu memberi aba-aba. Kamu yang tidak peka.',
    'Langit-langitnya bergemuruh. Kamu tetap di situ.',
    'Batu jatuh, kamu berdiri. Matematika sederhana.',
    'Kamu melihat bayangan di tanah dan tidak curiga?',
    'Stalaktit itu tidak jatuh sendiri. Kamu yang mengundang.',
    'Satu batu, satu pemain, satu kesempatan. Kamu pakai dengan baik.',
    'Kepalamu keras, tapi tidak sekeras batu.',
  ],
  lightning: [
    'Petirnya berkedip dulu. Berkedip. Kamu tetap masuk.',
    'Langit sudah memberi peringatan. Kamu memberi alamat.',
    'Petir tidak mengejar. Kamu yang berdiri di bawahnya.',
    'Kamu melihat kilat dan berpikir "lewat sini aman".',
    'Satu sambaran. Satu pelajaran. Nol perubahan.',
    'Petir itu pola. Kamu tidak suka pola.',
    'Kamu lebih cepat dari petir? Tidak.',
    'Kamu seperti penangkal petir yang berjalan.',
  ],
  crystal: [
    'Kristal itu menyala sebelum menyembur. Kamu seperti mencari alasan.',
    'Itu kristal, bukan air mancur. Jangan dimasuki.',
    'Semburannya berirama. Kamu tidak.',
    'Kristal itu sudah bunyi. Kamu tetap jalan.',
    'Kamu menunggu semburan, bukan menghindarinya.',
    'Cahaya itu peringatan, bukan dekorasi.',
    'Kristal: diam, diam, sembur. Kamu: jalan, jalan, mati.',
    'Kamu punya waktu di antara semburan. Kamu pilih semburannya.',
  ],
  hunter: [
    'Kotak itu bangun dan mengejarmu. Kamu malah menunggu.',
    'Crate yang mengejar. Dan kamu kalah.',
    'Kamu lari dari kotak. Kotak itu tidak punya kaki.',
    'Pemburu itu lambat. Kamu yang berhenti.',
    'Kamu bisa melompatinya. Kamu memilih menabraknya.',
    'Kotak kayu menang. Aku ikut malu.',
    'Dia mengejar, kamu diam. Strategi yang berani.',
    'Crate itu bukan teman. Sudah kubilang.',
  ],
};

/** Kalimat yang baru terbuka setelah kematian menumpuk. */
const SAVAGE = [
  'Kematian ke-{n}. Aku mulai menulis buku tentang kamu.',
  'Kamu sudah mati lebih sering daripada aku tersenyum. Dan aku banyak tersenyum.',
  'Bahkan jebakannya mulai kasihan. Itu memalukan.',
  'Aku sudah menyiapkan pidato kemenangan. Untuk diriku, saat kamu menyerah.',
  'Kamu seperti keras kepala yang belajar berjalan: tidak maju, tidak berhenti.',
  'Kamu sudah mati {n} kali. Aku sudah kehabisan kata baik. Aku tidak punya kata baik.',
  'Aku mulai berpikir jebakan ini yang jadi korban.',
  'Kamu mengulang level ini lebih sering daripada aku mengulang kalimat.',
  'Kematianmu mulai punya pola. Itu yang paling menyedihkan.',
  'Kamu tidak butuh penyelamat. Kamu butuh istirahat panjang.',
  'Kalau rasa sakit bisa jadi skor, kamu juara.',
  'Aku bangga. Bukan pada kamu, tapi pada kesabaranku.',
];

/** Jumlah kalimat yang tidak boleh muncul lagi sampai sekian kematian. */
const RECENT_LIMIT = 14;

export function createNarrator(root = document) {
  const box = root.getElementById('narrator');
  const text = root.getElementById('narrator-text');
  const tag = box ? box.querySelector('.narrator-tag') : null;
  let hideTimer = 0;
  const recent = [];

  /** Label pembicara mengikuti karakter yang dipilih di lobby. */
  function setSpeaker() {
    if (tag) tag.textContent = getCharacter().name;
  }

  setSpeaker();

  function pick(pool) {
    const fresh = pool.filter((line) => !recent.includes(line));
    if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];

    // Semua kalimat pool sudah dipakai baru-baru ini: minimal jangan ulangi
    // kalimat terakhir, supaya tidak muncul dua kali beruntun.
    const last = recent[recent.length - 1];
    const fallback = pool.filter((line) => line !== last);
    const source = fallback.length ? fallback : pool;

    return source[Math.floor(Math.random() * source.length)];
  }

  function remember(line) {
    recent.push(line);
    while (recent.length > RECENT_LIMIT) recent.shift();
  }

  function show(line) {
    setSpeaker();
    text.textContent = line;
    box.classList.add('is-visible');
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => box.classList.remove('is-visible'), 4000);
  }

  return {
    /** Dipanggil setiap kematian: cause = jenis trap, deaths = total kematian. */
    speak(cause, deaths = 0) {
      if (!box || !text) return;

      const causeLines = BY_CAUSE[cause] ?? [];
      const pool = causeLines.length && Math.random() < 0.55 ? [...causeLines] : [...GENERIC];
      if (deaths >= 6) pool.push(...SAVAGE);

      const raw = pick(pool);
      const line = raw.replace('{n}', String(deaths));
      remember(raw);

      show(line);
    },

    /** Kalimat naskah (bukan reaksi kematian), mis. peringatan palsu Stage 4. */
    say(line) {
      if (!box || !text) return;
      show(line);
    },

    /** Segarkan label nama pembicara setelah pemain ganti karakter. */
    setSpeaker,

    hide() {
      clearTimeout(hideTimer);
      if (box) box.classList.remove('is-visible');
    },
  };
}
