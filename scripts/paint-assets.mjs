import { mkdirSync, writeFileSync } from "node:fs";

const root = "public/assets/svg";
mkdirSync(`${root}/creatures`, { recursive: true });
mkdirSync(`${root}/ui`, { recursive: true });
mkdirSync(`${root}/bg`, { recursive: true });

const ink = "#1c140c";
const wrap = (w, h, body) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>\n`;

const shadow = `<ellipse cx="100" cy="206" rx="48" ry="9" fill="#070910" opacity="0.45"/>`;

function creature(parts) {
  return wrap(
    200,
    220,
    `${shadow}<g stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${parts}</g>`,
  );
}

const eye = (x, y, r = 7) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r + 1}" ry="${r + 2}" fill="#f4efe4"/><ellipse cx="${x}" cy="${y + 1}" rx="${r * 0.45}" ry="${r * 0.55}" fill="#1c140c"/><circle cx="${x - 2}" cy="${y - 2}" r="1.6" fill="#fff" stroke="none"/>`;

const creatures = {
  alley_moth: `
    <path d="M96 118 C62 108 18 86 14 52 C10 22 42 8 74 28 C88 40 96 68 100 92 Z" fill="#e2b15a"/>
    <path d="M104 118 C138 108 182 86 186 52 C190 22 158 8 126 28 C112 40 104 68 100 92 Z" fill="#e2b15a"/>
    <path d="M92 112 C68 98 34 78 32 50 C46 62 70 80 90 96 Z" fill="#a56b2c" stroke="none"/>
    <path d="M108 112 C132 98 166 78 168 50 C154 62 130 80 110 96 Z" fill="#a56b2c" stroke="none"/>
    <circle cx="48" cy="58" r="11" fill="#6e3c86" stroke="${ink}" stroke-width="3"/>
    <circle cx="152" cy="58" r="11" fill="#6e3c86" stroke="${ink}" stroke-width="3"/>
    <circle cx="48" cy="58" r="4" fill="#f3e2c4" stroke="none"/>
    <circle cx="152" cy="58" r="4" fill="#f3e2c4" stroke="none"/>
    <path d="M100 78 C86 70 78 96 86 150 C96 176 104 176 114 150 C122 96 114 70 100 78 Z" fill="#c4a06a"/>
    <path d="M100 96 C94 120 94 146 100 162 C106 146 106 120 100 96 Z" fill="#8d6840" stroke="none"/>
    ${eye(90, 112, 6)}${eye(110, 112, 6)}
    <path d="M92 128 Q100 136 108 128" fill="none" stroke="${ink}" stroke-width="3"/>
    <path d="M86 86 Q70 40 58 28" fill="none"/>
    <path d="M114 86 Q130 40 142 28" fill="none"/>
    <circle cx="56" cy="26" r="4" fill="#f3e2c4"/>
    <circle cx="144" cy="26" r="4" fill="#f3e2c4"/>
    <path d="M88 156 Q78 176 70 184" fill="none"/>
    <path d="M112 156 Q122 176 130 184" fill="none"/>`,

  drainpipe_hound: `
    <path d="M46 150 Q28 120 40 86 Q52 58 86 62 Q78 40 96 36 Q118 30 128 58 Q160 48 168 86 Q184 120 160 168 Q140 190 100 186 Q60 188 46 150 Z" fill="#6f8ea3"/>
    <path d="M58 150 Q48 124 62 96 Q78 78 96 86 Q90 150 78 176 Q64 168 58 150 Z" fill="#4d6c80" stroke="none"/>
    <path d="M36 92 Q18 70 28 48 Q48 36 62 62 Z" fill="#7f9eb0"/>
    <path d="M150 78 Q176 58 168 40 Q148 34 140 58 Z" fill="#7f9eb0"/>
    <path d="M118 168 Q150 176 168 150 Q176 186 140 196 Q112 188 118 168 Z" fill="#d8c4a4"/>
    <ellipse cx="78" cy="176" rx="10" ry="6" fill="#3d342c"/>
    <ellipse cx="132" cy="188" rx="10" ry="6" fill="#3d342c"/>
    ${eye(78, 96, 7)}${eye(112, 92, 7)}
    <ellipse cx="92" cy="118" rx="10" ry="7" fill="#2c241c"/>
    <path d="M82 128 Q92 138 108 126" fill="none" stroke="${ink}" stroke-width="3"/>
    <path d="M70 40 Q86 18 78 8" fill="none" stroke="#8fd0e8" stroke-width="3"/>
    <circle cx="76" cy="10" r="3" fill="#b7e6f4" stroke="none"/>
    <path d="M148 150 Q186 140 176 168" fill="none" stroke-width="6"/>`,

  filing_imp: `
    <path d="M70 168 Q48 140 58 100 Q66 70 100 66 Q134 70 142 100 Q152 140 130 168 Q112 184 88 184 Q74 180 70 168 Z" fill="#7dae4e"/>
    <path d="M78 160 Q70 130 82 104 Q100 92 112 110 Q108 150 96 172 Z" fill="#5c8636" stroke="none"/>
    <path d="M78 78 Q64 36 84 28 Q96 48 92 74 Z" fill="#c46a3a"/>
    <path d="M122 78 Q136 36 116 28 Q104 48 108 74 Z" fill="#c46a3a"/>
    ${eye(86, 104, 7)}${eye(114, 104, 7)}
    <path d="M70 108 Q58 112 62 100" fill="none" stroke="#1c140c" stroke-width="3"/>
    <path d="M130 108 Q142 112 138 100" fill="none" stroke="#1c140c" stroke-width="3"/>
    <path d="M90 124 Q100 132 112 122" fill="#f3e2c4"/>
    <path d="M46 120 Q24 110 30 96 Q48 100 52 116 Z" fill="#6f9a44"/>
    <path d="M154 118 Q176 108 170 94 Q152 100 148 116 Z" fill="#6f9a44"/>
    <path d="M148 108 L186 86 L178 78 L150 96 Z" fill="#f3e2c4"/>
    <path d="M156 96 L182 80" stroke="#c45a4a" stroke-width="2" fill="none"/>
    <path d="M160 102 L184 88" stroke="#3c6f8c" stroke-width="2" fill="none"/>
    <ellipse cx="78" cy="186" rx="12" ry="6" fill="#3d342c"/>
    <ellipse cx="124" cy="186" rx="12" ry="6" fill="#3d342c"/>`,

  soft_brick: `
    <path d="M38 78 H162 Q174 78 174 92 V156 Q174 172 158 172 H42 Q28 172 28 156 V92 Q28 78 38 78 Z" fill="#d07a45"/>
    <path d="M40 86 H150 Q160 86 160 96 V112 H36 V96 Q36 86 40 86 Z" fill="#e8a06a" stroke="none"/>
    <path d="M48 70 Q40 48 58 46 Q70 62 66 78 Z" fill="#e09a62"/>
    <path d="M152 70 Q160 48 142 46 Q130 62 134 78 Z" fill="#e09a62"/>
    <path d="M22 118 Q8 110 14 96 Q30 104 34 120 Z" fill="#c46a38"/>
    <path d="M178 118 Q192 110 186 96 Q170 104 166 120 Z" fill="#c46a38"/>
    <path d="M70 150 Q62 176 78 182" fill="none" stroke-width="8"/>
    <path d="M130 150 Q138 176 122 182" fill="none" stroke-width="8"/>
    <ellipse cx="74" cy="186" rx="12" ry="6" fill="#3d342c"/>
    <ellipse cx="126" cy="186" rx="12" ry="6" fill="#3d342c"/>
    ${eye(74, 112, 8)}${eye(126, 112, 8)}
    <path d="M86 138 Q100 148 118 136" fill="none" stroke-width="3"/>
    <path d="M108 96 L118 78" fill="none" stroke="#8a4a2a" stroke-width="3"/>
    <path d="M60 150 L78 162" fill="none" stroke="#8a4a2a" stroke-width="2"/>`,

  gutter_choir: `
    <path d="M40 168 Q28 110 54 78 H146 Q174 110 160 168 Q130 190 100 188 Q64 190 40 168 Z" fill="#3d4e66"/>
    <path d="M52 160 Q46 120 66 96 H100 V176 Q70 178 52 160 Z" fill="#2c3a4e" stroke="none"/>
    <circle cx="62" cy="86" r="22" fill="#d8c4a4"/>
    <circle cx="100" cy="74" r="24" fill="#e7d3b4"/>
    <circle cx="138" cy="86" r="22" fill="#d8c4a4"/>
    ${eye(54, 84, 5)}${eye(70, 84, 5)}${eye(92, 72, 5)}${eye(108, 72, 5)}${eye(130, 84, 5)}${eye(146, 84, 5)}
    <ellipse cx="62" cy="98" rx="8" ry="6" fill="#5c2a32"/>
    <ellipse cx="100" cy="88" rx="9" ry="7" fill="#5c2a32"/>
    <ellipse cx="138" cy="98" rx="8" ry="6" fill="#5c2a32"/>
    <path d="M48 118 Q62 108 74 122" fill="none" stroke="#e8a23a" stroke-width="3"/>
    <path d="M90 108 Q100 98 112 110" fill="none" stroke="#e8a23a" stroke-width="3"/>
    <path d="M126 118 Q138 108 152 122" fill="none" stroke="#e8a23a" stroke-width="3"/>`,

  claim_stub: `
    <path d="M58 36 H142 Q156 36 156 50 V170 Q156 184 142 184 H58 Q44 184 44 170 V50 Q44 36 58 36 Z" fill="#f3e2c4"/>
    <path d="M52 48 H148 V70 H52 Z" fill="#e8a23a" stroke="none"/>
    <path d="M44 78 Q34 78 34 88 Q34 98 44 98" fill="#121820"/>
    <path d="M156 78 Q166 78 166 88 Q166 98 156 98" fill="#121820"/>
    <path d="M44 118 Q34 118 34 128 Q34 138 44 138" fill="#121820"/>
    <path d="M156 118 Q166 118 166 128 Q166 138 156 138" fill="#121820"/>
    ${eye(80, 104, 7)}${eye(120, 104, 7)}
    <path d="M84 128 Q100 140 118 126" fill="none" stroke-width="3"/>
    <path d="M36 100 Q16 92 22 78 Q38 86 42 102 Z" fill="#e7d3b0"/>
    <path d="M164 100 Q184 92 178 78 Q162 86 158 102 Z" fill="#e7d3b0"/>
    <path d="M70 160 Q62 186 78 190" fill="none" stroke-width="7"/>
    <path d="M130 160 Q138 186 122 190" fill="none" stroke-width="7"/>
    <path d="M64 58 H136" stroke="#1c140c" stroke-width="2" fill="none"/>
    <path d="M78 150 H122" stroke="#c45a4a" stroke-width="3" stroke-dasharray="6 4" fill="none"/>`,

  tooth_jar: `
    <path d="M62 58 H138 Q150 58 150 72 V168 Q150 186 132 186 H68 Q50 186 50 168 V72 Q50 58 62 58 Z" fill="#d5ece8" opacity="0.95"/>
    <path d="M58 64 H142 Q148 64 148 74 V90 H54 V74 Q54 64 58 64 Z" fill="#8fd0c8" stroke="none"/>
    <path d="M70 48 H130 Q138 48 138 40 Q138 32 126 32 H74 Q62 32 62 40 Q62 48 70 48 Z" fill="#c46a38"/>
    <path d="M78 150 L88 118 L100 146 L112 112 L124 150 Z" fill="#f4efe4"/>
    <path d="M84 168 L92 140 L100 162 Z" fill="#f4efe4"/>
    ${eye(78, 96, 6)}${eye(122, 96, 6)}
    <path d="M86 118 Q100 128 116 116" fill="none" stroke-width="3"/>
    <path d="M40 120 Q22 112 28 96 Q44 104 48 122 Z" fill="#b7ddd6"/>
    <path d="M160 120 Q178 112 172 96 Q156 104 152 122 Z" fill="#b7ddd6"/>
    <path d="M96 32 Q100 16 108 22" fill="none" stroke="#e8a23a" stroke-width="3"/>`,

  night_stench: `
    <path d="M100 40 C60 36 24 70 30 112 C18 140 40 180 78 176 C70 200 120 206 140 178 C176 186 190 140 170 112 C186 70 146 32 100 40 Z" fill="#8fbf4a"/>
    <path d="M70 150 C50 160 40 130 58 112 C48 90 78 70 96 92 C80 120 90 146 70 150 Z" fill="#6a9432" stroke="none"/>
    <path d="M40 150 Q24 170 36 186" fill="none" stroke="#8fbf4a" stroke-width="8"/>
    <path d="M70 176 Q60 198 78 204" fill="none" stroke="#6a9432" stroke-width="7"/>
    <path d="M150 170 Q170 192 154 206" fill="none" stroke="#8fbf4a" stroke-width="8"/>
    ${eye(78, 96, 8)}${eye(122, 96, 8)}
    <path d="M84 124 Q100 140 122 120" fill="#2c241c"/>
    <path d="M150 70 Q168 48 154 36" fill="none" stroke="#c6e07a" stroke-width="4"/>
    <circle cx="160" cy="32" r="5" fill="#d6ee8a" stroke="none"/>`,

  paper_louse: `
    <path d="M36 120 Q28 70 78 58 Q100 40 130 62 Q176 70 168 124 Q160 170 100 176 Q40 172 36 120 Z" fill="#f3e2c4"/>
    <path d="M70 64 Q100 48 132 70 Q100 86 70 72 Z" fill="#e7d3b0" stroke="${ink}" stroke-width="3"/>
    <path d="M48 100 Q100 78 156 104" fill="none" stroke="#c4a882" stroke-width="3"/>
    <path d="M50 128 Q100 108 154 132" fill="none" stroke="#c4a882" stroke-width="3"/>
    ${eye(78, 96, 6)}${eye(108, 92, 6)}
    <path d="M84 118 Q100 128 114 114" fill="none" stroke-width="3"/>
    <path d="M46 96 L22 80" fill="none" stroke-width="4"/>
    <path d="M44 116 L16 112" fill="none" stroke-width="4"/>
    <path d="M46 136 L18 146" fill="none" stroke-width="4"/>
    <path d="M156 96 L180 78" fill="none" stroke-width="4"/>
    <path d="M158 116 L186 112" fill="none" stroke-width="4"/>
    <path d="M156 136 L182 148" fill="none" stroke-width="4"/>
    <path d="M90 168 L78 196" fill="none" stroke-width="4"/>
    <path d="M112 168 L124 196" fill="none" stroke-width="4"/>
    <path d="M120 58 Q140 30 128 22" fill="none" stroke-width="3"/>`,

  shift_lead: `
    <path d="M70 186 Q58 120 78 78 Q92 52 108 56 Q128 50 136 84 Q156 120 146 186 Z" fill="#3d4a3a"/>
    <path d="M78 120 H138 V168 H78 Z" fill="#d8c4a4" stroke="${ink}" stroke-width="3"/>
    <path d="M86 128 H130" stroke="#1c140c" stroke-width="2" fill="none"/>
    <path d="M86 140 H130" stroke="#1c140c" stroke-width="2" fill="none"/>
    <path d="M86 152 H118" stroke="#1c140c" stroke-width="2" fill="none"/>
    <circle cx="108" cy="70" r="22" fill="#e7d3b4"/>
    <path d="M86 58 Q108 36 132 56 Q120 48 108 50 Q96 48 86 58 Z" fill="#2c241c"/>
    ${eye(98, 74, 5)}${eye(118, 74, 5)}
    <path d="M100 88 Q108 94 116 86" fill="none" stroke-width="3"/>
    <path d="M46 120 Q24 108 36 92 Q54 102 58 122 Z" fill="#3d4a3a"/>
    <path d="M154 118 Q178 100 166 88 Q150 100 146 120 Z" fill="#3d4a3a"/>
    <path d="M148 110 L184 96 L180 86 L146 100 Z" fill="#f3e2c4"/>
    <ellipse cx="86" cy="192" rx="12" ry="6" fill="#1c140c"/>
    <ellipse cx="128" cy="192" rx="12" ry="6" fill="#1c140c"/>`,

  lost_and_found: `
    <path d="M40 96 H160 L172 176 H28 Z" fill="#a56b2c"/>
    <path d="M48 104 H152 L160 168 H40 Z" fill="#c4893e" stroke="none"/>
    <path d="M36 96 H164 L156 80 H44 Z" fill="#8a5624"/>
    <path d="M70 78 Q62 40 86 36 Q90 62 84 80 Z" fill="#c45a4a"/>
    <circle cx="118" cy="62" r="14" fill="#3c6f8c"/>
    <path d="M128 50 Q148 40 140 62" fill="none" stroke="#e8a23a" stroke-width="4"/>
    <circle cx="146" cy="70" r="8" fill="#e8a23a"/>
    ${eye(78, 128, 7)}${eye(118, 128, 7)}
    <path d="M88 150 Q100 162 122 148" fill="none" stroke-width="3"/>
    <path d="M28 130 Q10 122 18 108 Q34 116 36 132 Z" fill="#8a5624"/>
    <path d="M172 130 Q190 122 182 108 Q166 116 164 132 Z" fill="#8a5624"/>`,

  stamp_fiend: `
    <path d="M62 170 Q46 130 64 96 Q80 70 108 74 Q136 68 146 102 Q164 136 140 172 Q112 188 84 184 Q68 180 62 170 Z" fill="#c45a4a"/>
    <path d="M78 150 Q70 120 86 100 Q108 90 118 112 Q112 150 98 168 Z" fill="#9a3e34" stroke="none"/>
    <path d="M78 86 Q64 48 86 42 Q98 64 94 86 Z" fill="#e7d3b4"/>
    <path d="M124 84 Q140 46 118 40 Q108 62 110 84 Z" fill="#e7d3b4"/>
    ${eye(88, 108, 7)}${eye(118, 108, 7)}
    <path d="M92 128 Q104 138 118 126" fill="#f3e2c4"/>
    <path d="M150 120 L186 108 L186 92 L168 86 L150 100 Z" fill="#d8c4a4"/>
    <rect x="166" y="72" width="28" height="22" rx="3" fill="#e8a23a"/>
    <path d="M170 78 H190" stroke="${ink}" stroke-width="2" fill="none"/>
    <path d="M40 124 Q18 116 26 100 Q44 108 48 126 Z" fill="#c45a4a"/>
    <ellipse cx="82" cy="186" rx="12" ry="6" fill="#3d342c"/>
    <ellipse cx="124" cy="186" rx="12" ry="6" fill="#3d342c"/>`,

  bin_cat: `
    <path d="M48 100 H152 L160 186 H40 Z" fill="#5c6570"/>
    <path d="M56 108 H144 L150 178 H50 Z" fill="#3d4650" stroke="none"/>
    <path d="M40 100 H160 L152 88 H48 Z" fill="#7a8490"/>
    <path d="M78 108 Q70 40 96 48 Q90 80 100 100 Q112 78 118 46 Q146 38 132 108 Z" fill="#2c241c"/>
    <path d="M84 62 L96 40 L104 66 Z" fill="#2c241c"/>
    <path d="M116 64 L128 36 L136 70 Z" fill="#2c241c"/>
    ${eye(92, 78, 6)}${eye(118, 78, 6)}
    <path d="M100 88 L96 96 L106 94 Z" fill="#e7b2a4"/>
    <path d="M90 100 Q100 108 112 98" fill="none" stroke-width="2"/>
    <path d="M132 100 Q168 70 176 108 Q150 96 140 112" fill="#2c241c" stroke="${ink}" stroke-width="3"/>
    <path d="M70 150 H130" stroke="#8fd0c8" stroke-width="3" fill="none"/>
    <path d="M60 164 H110" stroke="#e8a23a" stroke-width="3" fill="none"/>`,

  redacted_hound: `
    <path d="M48 156 Q30 120 46 84 Q62 52 96 56 Q130 46 148 82 Q172 118 154 164 Q132 190 96 186 Q62 188 48 156 Z" fill="#6a5344"/>
    <path d="M60 150 Q50 118 66 92 Q86 76 100 90 Q92 140 80 170 Z" fill="#4e3c32" stroke="none"/>
    <path d="M40 90 Q16 64 34 42 Q56 36 64 66 Z" fill="#7a6252"/>
    <path d="M150 78 Q180 58 166 38 Q144 40 140 64 Z" fill="#7a6252"/>
    <rect x="46" y="86" width="108" height="22" rx="3" fill="#121418"/>
    <circle cx="78" cy="97" r="5" fill="#f3e2c4" stroke="none"/>
    <circle cx="118" cy="97" r="5" fill="#f3e2c4" stroke="none"/>
    <ellipse cx="96" cy="124" rx="12" ry="8" fill="#2c241c"/>
    <path d="M82 136 Q96 148 116 134" fill="none" stroke-width="3"/>
    <path d="M40 150 Q16 160 28 176" fill="none" stroke-width="6"/>
    <ellipse cx="78" cy="180" rx="11" ry="6" fill="#1c140c"/>
    <ellipse cx="128" cy="184" rx="11" ry="6" fill="#1c140c"/>`,

  overtime_bat: `
    <path d="M70 150 Q56 110 78 80 Q96 60 112 78 Q132 58 140 96 Q156 130 132 164 Q108 184 84 176 Q72 170 70 150 Z" fill="#4a3d66"/>
    <path d="M30 110 Q8 70 36 58 Q70 78 78 108 Q60 120 30 110 Z" fill="#6a5a90"/>
    <path d="M170 110 Q192 70 164 58 Q130 78 122 108 Q140 120 170 110 Z" fill="#6a5a90"/>
    <path d="M40 100 Q20 88 28 74" fill="none" stroke="#3a3058" stroke-width="3"/>
    ${eye(90, 108, 7)}${eye(118, 108, 7)}
    <path d="M96 124 Q108 132 116 122" fill="none" stroke-width="3"/>
    <path d="M92 78 L100 52 L110 80 Z" fill="#3a3058"/>
    <path d="M112 76 L124 48 L128 82 Z" fill="#3a3058"/>
    <circle cx="108" cy="148" r="14" fill="#f3e2c4" stroke="${ink}" stroke-width="3"/>
    <path d="M108 138 V148 L116 152" fill="none" stroke="${ink}" stroke-width="2"/>
    <ellipse cx="86" cy="182" rx="10" ry="5" fill="#1c140c"/>
    <ellipse cx="124" cy="182" rx="10" ry="5" fill="#1c140c"/>`,

  missed_shift: `
    <path d="M40 120 Q36 70 100 62 Q168 70 162 128 Q170 180 100 190 Q30 180 40 120 Z" fill="#6f8ea3"/>
    <path d="M48 130 Q70 100 150 118 Q160 170 100 178 Q50 170 48 130 Z" fill="#4d6c80" stroke="none"/>
    <circle cx="100" cy="86" r="28" fill="#e7d3b4"/>
    <path d="M74 78 Q100 48 140 74 Q120 60 100 64 Q84 62 74 78 Z" fill="#2c3a4e"/>
    ${eye(88, 90, 6)}
    <path d="M112 88 H128" stroke="${ink}" stroke-width="3" fill="none"/>
    <path d="M90 108 Q100 114 112 106" fill="none" stroke-width="3"/>
    <path d="M150 150 Q178 160 170 140" fill="none" stroke-width="6"/>
    <ellipse cx="70" cy="186" rx="14" ry="7" fill="#d8c4a4"/>
    <ellipse cx="128" cy="188" rx="12" ry="6" fill="#3d342c"/>`,

  supervisor: `
    <path d="M58 190 Q40 120 70 78 Q90 48 112 52 Q140 44 150 86 Q176 130 156 190 Z" fill="#2c3344"/>
    <path d="M78 110 H136 L142 176 H72 Z" fill="#1c2230" stroke="${ink}" stroke-width="3"/>
    <path d="M86 118 H128 V168 H86 Z" fill="#3d4658" stroke="none"/>
    <circle cx="108" cy="64" r="24" fill="#e7d3b4"/>
    <path d="M82 56 Q108 28 140 54 L132 46 Q108 30 90 50 Z" fill="#121418"/>
    ${eye(96, 68, 5)}${eye(120, 68, 5)}
    <path d="M96 82 H122" stroke="${ink}" stroke-width="3" fill="none"/>
    <path d="M40 120 Q16 100 30 82 Q52 96 56 122 Z" fill="#2c3344"/>
    <path d="M168 118 Q194 96 178 80 Q156 96 152 122 Z" fill="#2c3344"/>
    <circle cx="108" cy="132" r="10" fill="#e8a23a" stroke="${ink}" stroke-width="3"/>
    <path d="M108 126 V138 M103 132 H113" stroke="${ink}" stroke-width="2" fill="none"/>
    <path d="M164 108 L188 90 L180 80" fill="none" stroke="#e8a23a" stroke-width="4"/>
    <circle cx="188" cy="78" r="6" fill="#f3c56b" stroke="${ink}" stroke-width="2"/>
    <ellipse cx="86" cy="196" rx="14" ry="6" fill="#121418"/>
    <ellipse cx="132" cy="196" rx="14" ry="6" fill="#121418"/>`,
};

const icons = {
  "icon-fight": `<path d="M28 62 L48 28 L58 40 L70 18 L78 48 L96 30 L84 70 L58 58 Z" fill="#e8a23a"/><path d="M70 40 L96 70 L78 78 L52 52 Z" fill="#c45a4a"/>`,
  "icon-elite": `<path d="M48 28 Q32 48 36 70 Q28 78 34 92 H82 Q88 78 80 70 Q84 48 68 28 Q60 40 48 28 Z" fill="#f3e2c4"/><ellipse cx="50" cy="62" rx="6" ry="8" fill="#1c140c" stroke="none"/><ellipse cx="70" cy="62" rx="6" ry="8" fill="#1c140c" stroke="none"/><path d="M44 84 H76" stroke="${ink}" stroke-width="3" fill="none"/>`,
  "icon-event": `<path d="M30 24 H78 L90 36 V96 H30 Z" fill="#f3e2c4"/><path d="M78 24 V36 H90" fill="#e7d3b0"/><path d="M42 52 H74 M42 64 H74 M42 76 H64" stroke="#5c4a32" stroke-width="3" fill="none"/><text x="58" y="46" text-anchor="middle" font-size="22" font-family="Georgia" fill="#1c140c" stroke="none">?</text>`,
  "icon-camp": `<path d="M58 86 L40 70 L48 86 Z" fill="#c46a38"/><path d="M58 86 L76 66 L68 86 Z" fill="#e8a23a"/><path d="M58 86 L52 52 L64 86 Z" fill="#f3c56b"/><path d="M28 90 H88" stroke="#5c3a22" stroke-width="6" fill="none"/><circle cx="48" cy="46" r="3" fill="#f3c56b" stroke="none"/>`,
  "icon-shop": `<path d="M28 48 H88 L80 36 H36 Z" fill="#c45a4a"/><path d="M32 48 H84 V86 H32 Z" fill="#8a5624"/><path d="M50 62 H66 V86 H50 Z" fill="#1c140c" stroke="none"/><path d="M36 56 H46 V64 H36 Z" fill="#f3c56b" stroke="none"/>`,
  "icon-treasure": `<path d="M30 46 H86 V82 H30 Z" fill="#a56b2c"/><path d="M26 46 H90 L82 34 H34 Z" fill="#e8a23a"/><path d="M54 46 V82" stroke="#5c3a22" stroke-width="4" fill="none"/><circle cx="58" cy="64" r="5" fill="#f3c56b"/>`,
  "icon-boss": `<path d="M36 78 V40 H48 L58 58 L68 40 H80 V78 Z" fill="#6e3c86"/><path d="M30 78 H86 V90 H30 Z" fill="#3d2a4e"/>`,
  "icon-start": `<path d="M34 30 H70 V78 H34 Z" fill="#8a5624"/><path d="M70 46 H90 V62 H70 Z" fill="#c4893e"/><circle cx="78" cy="54" r="3" fill="#f3c56b" stroke="none"/><path d="M42 40 H62 V52 H42 Z" fill="#f3c56b" stroke="none"/>`,
  "icon-heart": `<path d="M48 34 Q32 18 24 34 Q16 52 48 74 Q80 52 72 34 Q64 18 48 34 Z" fill="#c45a4a"/>`,
  "icon-coin": `<circle cx="48" cy="48" r="26" fill="#e8a23a"/><circle cx="48" cy="48" r="16" fill="none" stroke="#a56b2c" stroke-width="4"/><path d="M48 36 V60 M40 44 H54 M40 52 H54" stroke="#5c3a22" stroke-width="3" fill="none"/>`,
  "icon-flag": `<path d="M30 20 V84" stroke="#5c3a22" stroke-width="6" fill="none"/><path d="M34 24 H78 L66 40 L78 56 H34 Z" fill="#c45a4a"/>`,
  "icon-bag": `<path d="M30 40 H66 Q74 40 74 50 V78 Q74 86 64 86 H36 Q26 86 26 76 V50 Q26 40 30 40 Z" fill="#8a5624"/><path d="M38 40 Q40 24 48 24 Q56 24 58 40" fill="none" stroke="${ink}" stroke-width="4"/>`,
  "icon-tomb": `<path d="M28 84 H68 V48 Q48 24 28 48 Z" fill="#8d93a0"/><path d="M44 52 V72 M36 62 H52" stroke="#1c140c" stroke-width="3" fill="none"/>`,
  "icon-claw": `<path d="M24 70 Q30 30 40 28 Q36 50 42 70 Z" fill="#f3e2c4"/><path d="M42 72 Q48 26 58 30 Q50 52 56 74 Z" fill="#e7d3b4"/><path d="M58 74 Q66 36 78 42 Q64 58 70 78 Z" fill="#f3e2c4"/>`,
  "icon-sword": `<path d="M46 16 L54 16 L52 62 H48 Z" fill="#d5dde6"/><path d="M34 62 H62 L58 70 H38 Z" fill="#e8a23a"/><rect x="46" y="70" width="8" height="14" fill="#5c3a22" stroke="none"/>`,
  firefly: `<circle cx="8" cy="8" r="3" fill="#f3c56b" stroke="none"/><circle cx="8" cy="8" r="6" fill="#f3c56b" opacity="0.35" stroke="none"/>`,
};

const items = {
  paper_collar: `<ellipse cx="48" cy="48" rx="26" ry="16" fill="none" stroke="#f3e2c4" stroke-width="8"/><circle cx="70" cy="48" r="6" fill="#e8a23a"/>`,
  day_old_chow: `<path d="M24 40 H72 L64 70 H32 Z" fill="#c4893e"/><ellipse cx="48" cy="38" rx="22" ry="8" fill="#e8a23a"/><circle cx="40" cy="54" r="3" fill="#5c3a22" stroke="none"/>`,
  claim_ticket: `<path d="M28 24 H68 L76 32 V80 H28 Z" fill="#f3e2c4"/><path d="M36 40 H64 M36 50 H64 M36 60 H52" stroke="#5c4a32" stroke-width="3" fill="none"/>`,
  splint_stamp: `<rect x="26" y="30" width="44" height="36" rx="4" fill="#c45a4a"/><path d="M34 42 H62 M34 52 H62" stroke="#f3e2c4" stroke-width="3" fill="none"/>`,
  mute_muzzle: `<path d="M24 40 H72 V58 Q48 78 24 58 Z" fill="#5c6570"/><path d="M32 48 H64" stroke="#1c140c" stroke-width="3" fill="none"/>`,
  lights_out: `<circle cx="48" cy="40" r="16" fill="#2c3344"/><path d="M48 56 V78 M36 70 H60" stroke="#e8a23a" stroke-width="4" fill="none"/>`,
  roll_call: `<path d="M30 28 H66 V76 H30 Z" fill="#f3e2c4"/><path d="M38 40 H58 M38 50 H58 M38 60 H50" stroke="#1c140c" stroke-width="3" fill="none"/>`,
  false_alarm: `<path d="M30 58 Q30 30 48 30 Q66 30 66 58 Z" fill="#e8a23a"/><path d="M26 58 H70" stroke="${ink}" stroke-width="4" fill="none"/><circle cx="48" cy="70" r="6" fill="#c45a4a"/>`,
  inventory_error: `<path d="M24 28 H72 V76 H24 Z" fill="#f3e2c4"/><path d="M34 38 L62 66 M62 38 L34 66" stroke="#c45a4a" stroke-width="5" fill="none"/>`,
};

function iconWrap(body, size = 96) {
  return wrap(size, size, `<g stroke="${ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${body}</g>`);
}

const btn = (top, mid) =>
  wrap(
    420,
    80,
    `<path d="M16 10 H404 Q414 10 414 20 V60 Q414 70 404 70 H16 Q6 70 6 60 V20 Q6 10 16 10 Z" fill="${mid}" stroke="#3a2412" stroke-width="5"/>
     <path d="M20 16 H400 Q406 16 406 24 V34 H14 V24 Q14 16 20 16 Z" fill="${top}" stroke="none"/>
     <circle cx="28" cy="40" r="4" fill="#5c3a22" stroke="none"/>
     <circle cx="392" cy="40" r="4" fill="#5c3a22" stroke="none"/>`,
  );

const frame = (outer, inner, gem) =>
  wrap(
    220,
    300,
    `<path d="M16 12 H204 Q212 12 212 22 V278 Q212 290 200 290 H20 Q8 290 8 278 V22 Q8 12 16 12 Z" fill="${outer}" stroke="#1c140c" stroke-width="6"/>
     <path d="M24 22 H196 V168 H24 Z" fill="#1a2433" stroke="#1c140c" stroke-width="3"/>
     <path d="M24 176 H196 V250 H24 Z" fill="${inner}" stroke="#1c140c" stroke-width="3"/>
     <path d="M24 258 H196 V276 H24 Z" fill="#2a2118" stroke="none"/>
     <circle cx="196" cy="28" r="10" fill="${gem}" stroke="#1c140c" stroke-width="3"/>
     <circle cx="28" cy="250" r="16" fill="#241810" stroke="#1c140c" stroke-width="3"/>
     <circle cx="192" cy="250" r="16" fill="#241810" stroke="#1c140c" stroke-width="3"/>`,
  );

const lark = wrap(
  280,
  360,
  `<ellipse cx="140" cy="330" rx="70" ry="14" fill="#070910" opacity="0.45"/>
   <g stroke="${ink}" stroke-width="5" stroke-linejoin="round">
     <path d="M70 300 Q48 180 90 120 Q120 70 150 78 Q190 64 206 130 Q236 190 214 300 Q180 330 110 324 Q80 320 70 300 Z" fill="#2c3344"/>
     <path d="M96 150 Q140 110 196 156 Q170 250 140 270 Q100 240 96 150 Z" fill="#1c2230"/>
     <path d="M118 168 Q140 150 168 172 Q150 210 128 196 Z" fill="#d8c4a4"/>
     <ellipse cx="150" cy="176" rx="7" ry="8" fill="#f4efe4"/>
     <ellipse cx="152" cy="178" rx="3" ry="4" fill="#1c140c" stroke="none"/>
     <path d="M128 196 Q146 206 160 194" fill="none" stroke-width="3"/>
     <path d="M168 210 Q210 230 196 270" fill="none" stroke="#e8a23a" stroke-width="6"/>
     <circle cx="198" cy="268" r="12" fill="#f3c56b"/>
     <path d="M120 120 Q150 86 196 108" fill="none" stroke="#121418" stroke-width="8"/>
   </g>`,
);

const sky = `<rect width="1280" height="720" fill="#141a2e"/>
  <circle cx="1040" cy="120" r="54" fill="#f3e2c4"/>
  <circle cx="1060" cy="108" r="48" fill="#141a2e"/>
  <circle cx="180" cy="80" r="2" fill="#f3e2c4"/><circle cx="260" cy="140" r="1.5" fill="#f3e2c4"/><circle cx="420" cy="60" r="2" fill="#f3e2c4"/><circle cx="640" cy="100" r="1.5" fill="#f3e2c4"/><circle cx="860" cy="70" r="2" fill="#f3e2c4"/>`;

const bgs = {
  title: `${sky}
    <path d="M0 560 Q200 500 400 540 T800 520 T1280 560 V720 H0 Z" fill="#1c2830"/>
    <path d="M0 600 H1280 V720 H0 Z" fill="#121820"/>
    <g stroke="${ink}" stroke-width="4">
      <path d="M80 560 V420 H160 V560" fill="none" stroke="#3a2412" stroke-width="6"/>
      <path d="M1120 560 V420 H1200 V560" fill="none" stroke="#3a2412" stroke-width="6"/>
      <path d="M360 560 H920 V250 H360 Z" fill="#3a2a22"/>
      <path d="M340 250 H940 L860 180 H420 Z" fill="#2a1c16"/>
      <path d="M400 300 H480 V390 H400 Z" fill="#f3c56b"/>
      <path d="M560 300 H660 V390 H560 Z" fill="#1a2433"/>
      <path d="M740 300 H820 V390 H740 Z" fill="#f3c56b"/>
      <path d="M560 430 H700 V560 H560 Z" fill="#1c140c"/>
      <path d="M620 470 H660 V560 H620 Z" fill="#5c3a22"/>
      <circle cx="500" cy="200" r="8" fill="#e8a23a"/>
      <path d="M500 208 V250" stroke="#e8a23a" stroke-width="3" fill="none"/>
    </g>
    <g fill="#8fbf4a" opacity="0.7"><circle cx="200" cy="500" r="3"/><circle cx="1080" cy="480" r="3"/><circle cx="300" cy="460" r="2"/></g>`,
  map: `${sky}
    <path d="M0 180 Q300 120 640 180 T1280 140 V720 H0 Z" fill="#1b2a28"/>
    <path d="M0 460 Q240 400 520 470 T980 430 T1280 490 V720 H0 Z" fill="#243832"/>
    <path d="M80 640 Q200 600 320 640" fill="none" stroke="#5c4a32" stroke-width="8"/>
    <circle cx="160" cy="300" r="26" fill="#1c3a32" stroke="#0e241e" stroke-width="4"/>
    <circle cx="1100" cy="260" r="34" fill="#1c3a32" stroke="#0e241e" stroke-width="4"/>
    <path d="M980 520 L1040 470 L1100 530 Z" fill="#2a2218" stroke="#1c140c" stroke-width="3"/>
    <g fill="#f3c56b" opacity="0.8"><circle cx="240" cy="220" r="3"/><circle cx="700" cy="200" r="2"/><circle cx="900" cy="320" r="3"/></g>`,
  battle: `${sky}
    <path d="M0 300 Q200 250 420 300 T860 270 T1280 310 V720 H0 Z" fill="#1c2c34"/>
    <path d="M0 430 Q320 380 640 440 T1280 400 V720 H0 Z" fill="#2a241c"/>
    <path d="M0 500 H1280 V720 H0 Z" fill="#1a1814"/>
    <g stroke="${ink}" stroke-width="4">
      <path d="M80 430 V300 H120 V430" fill="#3a2a22"/>
      <path d="M90 300 Q100 270 110 300" fill="#f3c56b"/>
      <path d="M1160 360 V240 H1200 V360" fill="#3a2a22"/>
      <circle cx="1180" cy="230" r="14" fill="#f3c56b"/>
    </g>
    <path d="M200 460 Q400 430 640 470 T1100 440" fill="none" stroke="#8aa0a8" stroke-width="18" opacity="0.25"/>`,
  camp: `${sky}
    <path d="M0 520 Q400 460 1280 540 V720 H0 Z" fill="#1a1814"/>
    <g stroke="${ink}" stroke-width="4">
      <path d="M180 540 V220 H420 V540" fill="#3a2a22"/>
      <path d="M160 220 H440 L400 160 H200 Z" fill="#2a1c16"/>
      <path d="M240 280 H320 V350 H240 Z" fill="#f3c56b"/>
      <path d="M700 500 L760 380 L820 500 Z" fill="#c46a38"/>
      <path d="M740 470 L760 400 L780 470 Z" fill="#f3c56b"/>
      <path d="M680 510 H840" stroke="#5c3a22" stroke-width="10"/>
    </g>`,
  shop: `${sky}
    <path d="M0 560 H1280 V720 H0 Z" fill="#1a1814"/>
    <g stroke="${ink}" stroke-width="4">
      <path d="M260 560 V240 H1020 V560" fill="#3a2a22"/>
      <path d="M220 240 H1060 L980 160 H300 Z" fill="#8a3030"/>
      <path d="M340 300 H500 V400 H340 Z" fill="#f3c56b"/>
      <path d="M560 300 H760 V400 H560 Z" fill="#1a2433"/>
      <path d="M800 300 H960 V400 H800 Z" fill="#f3c56b"/>
      <path d="M560 430 H760 V560 H560 Z" fill="#1c140c"/>
      <path d="M180 480 H300 V560 H180 Z" fill="#8a5624"/>
      <path d="M980 470 H1140 V560 H980 Z" fill="#8a5624"/>
    </g>`,
  event: `${sky}
    <path d="M0 500 Q640 420 1280 520 V720 H0 Z" fill="#1c2830"/>
    <g stroke="${ink}" stroke-width="4">
      <path d="M460 540 V200 H820 V540" fill="#2a3144"/>
      <path d="M440 200 H840 L780 140 H500 Z" fill="#1c2230"/>
      <path d="M520 250 H620 V340 H520 Z" fill="#8fd0c8" opacity="0.8"/>
      <path d="M680 250 H760 V340 H680 Z" fill="#1a2433"/>
      <path d="M560 400 H720 V540 H560 Z" fill="#121418"/>
      <circle cx="240" cy="460" r="18" fill="#8fbf4a" opacity="0.5"/>
      <circle cx="1040" cy="420" r="26" fill="#8fbf4a" opacity="0.35"/>
    </g>`,
  treasure: `${sky}
    <path d="M0 560 H1280 V720 H0 Z" fill="#1a1814"/>
    <g stroke="${ink}" stroke-width="5">
      <path d="M430 520 H850 V360 H430 Z" fill="#a56b2c"/>
      <path d="M400 360 H880 L820 280 H460 Z" fill="#e8a23a"/>
      <path d="M620 360 V520" stroke="#5c3a22" stroke-width="16"/>
      <circle cx="640" cy="440" r="16" fill="#f3c56b"/>
      <path d="M300 500 L360 430 L420 520 Z" fill="#243832"/>
      <path d="M900 480 L980 400 L1060 520 Z" fill="#243832"/>
    </g>`,
  roster: `${sky}
    <path d="M0 620 H1280 V720 H0 Z" fill="#121820"/>
    <g stroke="${ink}" stroke-width="4">
      <path d="M40 200 H260 V520 H40 Z" fill="#2a2118"/>
      <path d="M1020 180 H1240 V540 H1020 Z" fill="#2a2118"/>
      <path d="M80 240 H220 V300 H80 Z" fill="#1a2433"/>
      <path d="M1060 240 H1200 V320 H1060 Z" fill="#f3c56b" opacity="0.7"/>
    </g>`,
  summary: `${sky}
    <path d="M0 480 Q400 420 1280 500 V720 H0 Z" fill="#121820"/>
    <g stroke="${ink}" stroke-width="4" fill="#8d93a0">
      <path d="M180 500 V390 Q220 340 260 390 V500 Z"/>
      <path d="M300 520 V400 Q350 340 400 400 V520 Z"/>
      <path d="M860 510 V380 Q930 320 1000 380 V510 Z"/>
    </g>`,
};

for (const [id, body] of Object.entries(creatures)) {
  writeFileSync(`${root}/creatures/${id}.svg`, creature(body));
}
for (const [id, body] of Object.entries(icons)) {
  const size = id === "firefly" ? 16 : 96;
  writeFileSync(`${root}/ui/${id}.svg`, iconWrap(body, size));
}
for (const [id, body] of Object.entries(items)) {
  writeFileSync(`${root}/ui/${id}.svg`, iconWrap(body));
}
writeFileSync(`${root}/ui/btn.svg`, btn("#f0b25a", "#c47a2c"));
writeFileSync(`${root}/ui/btn-hover.svg`, btn("#ffd27a", "#e0983a"));
writeFileSync(`${root}/ui/btn-down.svg`, btn("#d0892d", "#a86220"));
writeFileSync(`${root}/ui/plaque.svg`, wrap(220, 90, `<path d="M10 8 H210 Q216 8 216 16 V74 Q216 82 208 82 H12 Q4 82 4 74 V16 Q4 8 12 8 Z" fill="#2a2118" stroke="#e7d3b0" stroke-width="4"/>`));
writeFileSync(`${root}/ui/frame-monster.svg`, frame("#8a5624", "#f3e2c4", "#e8a23a"));
writeFileSync(`${root}/ui/frame-trick.svg`, frame("#3d4a6a", "#d5e4ea", "#8fd0e8"));
writeFileSync(`${root}/ui/frame-item.svg`, frame("#5c4a32", "#e7d3b0", "#8fbf4a"));
writeFileSync(`${root}/ui/lark.svg`, lark);
writeFileSync(`${root}/ui/panel.svg`, wrap(760, 240, `<path d="M16 12 H744 Q752 12 752 22 V218 Q752 230 740 230 H20 Q8 230 8 218 V22 Q8 12 16 12 Z" fill="#241c14" stroke="#e8a23a" stroke-width="6"/>`));
for (const [id, body] of Object.entries(bgs)) {
  writeFileSync(`${root}/bg/${id}.svg`, wrap(1280, 720, body));
}
console.log("wrote svg assets");
