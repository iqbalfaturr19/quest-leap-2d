/* ---------------------------------------------------------------------------
 * Karakter yang bisa dipilih di lobby. Satu sumber data untuk:
 *   - baris pilihan karakter (nama + preview idle),
 *   - sprite player di `drawPlayer` (idle/walk),
 *   - label nama di kotak narator.
 * Pilihan disimpan di localStorage supaya tidak hilang saat halaman dimuat ulang.
 * ------------------------------------------------------------------------- */

const STORAGE_KEY = 'normal-adventure.character';
const BASE = `${import.meta.env.BASE_URL}assets/platformers/Tiles/Characters/`;

export const CHARACTERS = Object.freeze([
  {
    id: 'steve',
    name: 'STEVE',
    idle: 'steveIdle',
    walk: 'steveWalk',
    image: `${BASE}tile_0000.png`,
  },
  {
    id: 'kevin',
    name: 'KEVIN',
    idle: 'kevinIdle',
    walk: 'kevinWalk',
    image: `${BASE}tile_0002.png`,
  },
  {
    id: 'jeniffer',
    name: 'JENIFFER',
    idle: 'jenifferIdle',
    walk: 'jenifferWalk',
    image: `${BASE}tile_0004.png`,
  },
  {
    id: 'alex',
    name: 'ALEX',
    idle: 'alexIdle',
    walk: 'alexWalk',
    image: `${BASE}tile_0006.png`,
  },
  {
    id: 'george',
    name: 'GEORGE',
    idle: 'georgeIdle',
    walk: 'georgeWalk',
    image: `${BASE}tile_0009.png`,
  },
]);

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

let selectedId = readStored() ?? CHARACTERS[0].id;

if (!CHARACTERS.some((character) => character.id === selectedId)) {
  selectedId = CHARACTERS[0].id;
}

/** Karakter yang sedang dipilih (default STEVE). */
export function getCharacter() {
  return CHARACTERS.find((character) => character.id === selectedId) ?? CHARACTERS[0];
}

/** Pilih karakter berdasarkan id. Id tak dikenal diabaikan. */
export function selectCharacter(id) {
  if (CHARACTERS.some((character) => character.id === id)) {
    selectedId = id;
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // localStorage bisa diblokir (mode privat); pilihan tetap berlaku di sesi ini.
    }
  }
  return getCharacter();
}
