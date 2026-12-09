// Orbit – Embleme für Spieler-Avatare (24er-Raster, Linienstil)
export const EMBLEMS=[
 '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-20 12 12)"/>',
 '<path d="M12 2.5c3.2 2.4 4.5 6 4 10.5l-2 3h-4l-2-3C7.5 8.5 8.8 4.9 12 2.5z"/><circle cx="12" cy="9" r="1.6"/><path d="M9.5 16 7 20l3.2-1.3M14.5 16l2.5 4-3.2-1.3"/>',
 '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
 '<path d="M13.5 2.5 5.5 13h6l-1 8.5 8-10.5h-6z"/>',
 '<path d="M4 17.5 3 7l5 4 4-6.5 4 6.5 5-4-1 10.5z"/><path d="M4.5 20.5h15"/>',
 '<path d="M12 2.8 19.5 6v5.6c0 4.6-3.2 8.3-7.5 9.6-4.3-1.3-7.5-5-7.5-9.6V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
 '<circle cx="15.5" cy="8.5" r="3.5"/><path d="M12.8 10.8 3.5 20M13.8 12.2 7 19.5M11.4 9.6 4.5 16.5"/>',
 '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
 '<path d="M6.5 3.5h11l3.5 5-9 12-9-12z"/><path d="M3 8.5h18M9.5 3.5 8 8.5l4 12 4-12-1.5-5"/>',
 '<path d="M12 21c-4 0-6.5-2.7-6.5-6.4 0-3.7 3-5.6 3.8-9.6 2.6 1.6 3.4 3.8 3.2 6 1.2-.7 1.9-2 1.9-3.4 2.4 1.8 4.1 4.4 4.1 7 0 3.7-2.5 6.4-6.5 6.4z"/>',
 '<circle cx="12" cy="12" r="1.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>',
 '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5"/>',
 '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 3h7l-2 5.5h-3z"/><path d="m12 12 .9 1.8 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2-1.4-1.4 2-.3z"/>',
 '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>',
 '<path d="M4 9l3.5 10h9L20 9l-4.5 3L12 4.5 8.5 12z"/><path d="M7.5 19h9"/>',
 '<path d="M3 9.5c3-4 15-4 18 0M3 14.5c3 4 15 4 18 0"/><circle cx="12" cy="12" r="2.5"/><path d="M2 12h3M19 12h3"/>',
 '<circle cx="12" cy="12" r="3"/><path d="M12 4a8 8 0 0 1 8 8M12 20a8 8 0 0 1-8-8M17 6.5a6 6 0 0 1 .5 8.5M7 17.5a6 6 0 0 1-.5-8.5"/>',
 '<path d="M4 20V9h3V5h3v3h4V5h3v4h3v11z"/><path d="M10 20v-5h4v5"/>',
 '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><ellipse cx="12" cy="18" rx="7" ry="2.5"/><path d="M5 6c3 3 3 9 0 12M19 6c-3 3-3 9 0 12"/>',
 '<circle cx="16" cy="8" r="3.5"/><path d="M13.5 10.5 3 21M14.5 12 8 19M12 9.5 5 16.5"/>',
 '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
 '<path d="M12 2.5 14 7l5-1-2 4.5 3 3-4.5.8L14 19l-2-3-2 3-1.5-4.7L4 13.5l3-3L5 6l5 1z"/><circle cx="12" cy="11" r="2"/>'
];
export const BASE_EMBLEMS=12;
// Emblem 12+k wird mit Kapitel k+1 freigeschaltet
export const emblemUnlocked=(i,arcLvl)=>i<BASE_EMBLEMS||(arcLvl|0)>=(i-BASE_EMBLEMS+1)*10;
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function emb(i){const n=Number.isInteger(i)&&i>=0&&i<EMBLEMS.length?i:0;return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EMBLEMS[n]}</svg>`}
export function avStyle(c){return /^#[0-9a-fA-F]{6}$/.test(c||'')?c:'#62d2ff'}
