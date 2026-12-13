// Cut-corner lettering in a 90-unit cap height, with individual advances.
const glyphs: Record<string, [number, string]> = {
  T: [80, "M0 0H80L75 23H54V90H26V23H0Z"],
  I: [32, "M0 0H32V90H0Z"],
  D: [79, "M0 0H60L79 19V69L58 90H0ZM28 23V67H45L51 61V29L45 23Z"],
  A: [88, "M0 90L22 0H66L88 90H59L56 74H31L28 90ZM36 54H52L44 18Z"],
  L: [70, "M0 0H29V66H70L65 90H0Z"],
  S: [
    77,
    "M16 0H77L72 21H30L26 25V33H61L76 48V74L60 90H0L5 68H46L50 64V56H15L0 41V16Z",
  ],
  R: [
    82,
    "M0 0H61L77 16V44L62 58L82 90H50L33 61H27V90H0ZM27 21V41H46L51 36V26L46 21Z",
  ],
  K: [81, "M0 0H27V35L51 0H82L50 43L81 90H48L28 55V90H0Z"],
  E: [71, "M0 0H71L66 21H27V34H63V54H27V68H70L65 90H0Z"],
};
function word(text: string, y: number, width: number, warm: boolean) {
  const letters = [...text].map((c) => glyphs[c]);
  const advance = letters.reduce((sum, [w]) => sum + w + 6, -6);
  let x = 0;
  const outlines: string[] = [], faces: string[] = [];
  for (const [i, [w, d]] of letters.entries()) {
    const letter = `<path fill-rule="evenodd" d="${d}"/>`;
    const group = (body: string) =>
      `<g transform="translate(${x} 0)"><g class="swell" style="animation-delay:-${
        (i + (warm ? 2 : 0)) * .26
      }s">${body}</g></g>`;
    outlines.push(
      group(
        `<g fill="#06122e" stroke="#06122e" stroke-width="13" transform="translate(-3 9)">${letter}</g><g fill="#06122e" stroke="#06122e" stroke-width="11">${letter}</g>`,
      ),
    );
    faces.push(
      group(
        `<g fill="${
          warm ? "#9d1933" : "#13509c"
        }" transform="translate(-2 6)">${letter}</g>
 <g fill="url(#${warm ? "fireFace" : "surfFace"})" stroke="${
          warm ? "#fff2a6" : "#ecffff"
        }" stroke-width="1.7">${letter}</g>`,
      ),
    );
    x += w + 6;
  }
  return `<g transform="translate(${
    300 - width / 2 + 10
  } ${y}) skewX(-13) scale(${width / advance} 1)">${outlines.join("")}${
    faces.join("")
  }</g>`;
}
function burst(x: number, y: number, delay: number) {
  const sparks = Array.from(
    { length: 11 },
    (_, i) =>
      `<g transform="rotate(${i * 137})"><path class="ember" style="--reach:${
        25 + i % 4 * 11
      }px" fill="${
        i % 2 ? "#fff7aa" : "#ff9527"
      }" d="M-2 0L0 -10L2 0L0 6Z"/></g>`,
  ).join("");
  return `<g transform="translate(${x} ${y})" style="--delay:-${delay}s">
 <g class="pop"><path fill="#f43a12" stroke="#7d1626" stroke-width="2" d="M0 -34L7 -15L29 -25L18 -6L36 1L16 9L22 30L2 16L-15 31L-12 13L-36 11L-17 -3L-30 -25L-7 -14Z"/>
 <path fill="#ffbf23" d="M0 -24L6 -9L20 -15L11 0L24 6L7 8L3 21L-4 9L-24 5L-11 -3L-16 -14L-4 -9Z"/>
 <circle r="8" fill="#fffde0"/></g>${sparks}</g>`;
}
export function logo() {
  return `<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300" role="img" aria-label="Tidal Strike" stroke-linejoin="round">
 <defs>
 <linearGradient id="surfFace" x2="0" y2="1">
 <stop stop-color="white"/><stop offset=".42" stop-color="#c9fbff"/><stop offset=".42" stop-color="#5cecff"/><stop offset=".75" stop-color="#13b6f9"/><stop offset=".75" stop-color="#4bdcff"/><stop offset="1" stop-color="#89faff"/></linearGradient>
 <linearGradient id="fireFace" x2="0" y2="1">
 <stop stop-color="#fffcd4"/><stop offset=".43" stop-color="#ffe457"/><stop offset=".43" stop-color="#ffad17"/><stop offset=".76" stop-color="#ff5b16"/><stop offset=".76" stop-color="#ff3820"/><stop offset="1" stop-color="#ff6527"/></linearGradient>
 </defs>
 <g transform="rotate(-4 300 150)">
 <path fill="#081732" stroke="#081732" stroke-width="10" d="M84 62L165 71L541 57L490 128L561 136L510 211L131 244L30 212L117 174Z"/>
 <path fill="#ff902a" d="M12 191L100 182L95 193L37 196ZM36 208L88 201L87 210Z"/>
 <path fill="#50efff" d="M0 45L166 65L168 80L44 61ZM27 78L153 88L148 99L70 92ZM73 109H132V120Z"/>
 <path fill="#008add" stroke="#081732" stroke-width="9" d="M353 124Q403 -17 533 41Q558 52 570 84Q524 53 503 94Q491 123 562 126L456 162Z"/>
 <path fill="#77f9ff" d="M373 93Q439 -4 535 48L517 48L550 65Q470 42 457 132L411 143Q476 20 373 93Z"/>
 <path fill="white" d="M421 48Q491 7 549 60L517 51L533 61Q500 49 475 69L489 48L460 54L471 43Z"/>
 <path fill="#ff5924" stroke="#06122e" stroke-width="8" d="M57 233H355L298 252L540 233L225 287L274 259Z"/>
 <path fill="#ffe55b" d="M63 235H335L285 254L514 237L258 269L296 251Z"/>
 ${word("TIDAL", 45, 382, false)}
 ${word("STRIKE", 143, 474, true)}
 ${
    [[122, 47], [443, 132], [78, 206], [322, 151], [493, 224]].map((
      [x, y],
      i,
    ) =>
      `<g transform="translate(${x} ${y})"><path class="glint" style="animation-delay:-${
        i * .63
      }s" fill="white" d="M0 -25L3 -4L21 0L3 3L0 25L-3 3L-21 0L-3 -4Z"/></g>`
    ).join("")
  }
 ${burst(83, 139, .28)}${burst(543, 102, 2.6)}${burst(391, 238, 4.4)}
 </g></svg>`;
}
