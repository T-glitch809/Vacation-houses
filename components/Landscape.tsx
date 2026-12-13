import type { Season } from "@/lib/season";

/* A drawn Bohinj scene (Julian Alps, the lake, the church of St John) in the season's colours.
   It sits under every photo, so the page still looks finished while a photo loads or if it fails. */

const P: Record<Season, { sky: [string, string]; far: string; snow: string; mid: string; trees: string; lake: string; shine: string }> = {
  winter: { sky: ["#b9c6cc", "#eceff0"], far: "#8d9ea7", snow: "#f6f8f8", mid: "#62747e", trees: "#2a373d", lake: "#71878f", shine: "#c9d5da" },
  spring: { sky: ["#bfd3d6", "#eeeee3"], far: "#8ea2a6", snow: "#eef2f2", mid: "#6d8768", trees: "#2f4a35", lake: "#5f8f95", shine: "#bcd3d2" },
  summer: { sky: ["#8fb8c6", "#ecefe6"], far: "#7b95a0", snow: "#e8edef", mid: "#4c6c58", trees: "#1f3a2b", lake: "#2c6a73", shine: "#9cc7c9" },
  autumn: { sky: ["#d3c0a6", "#f1e9dc"], far: "#8b8a8c", snow: "#f2eee7", mid: "#87653f", trees: "#553620", lake: "#55777a", shine: "#c9c6b6" },
};

// Conifer treeline along the shore, drawn once
function treeline() {
  let d = "M0 640";
  for (let x = 0; x <= 1600; x += 14) {
    const h = 26 + 18 * Math.abs(Math.sin(x * 0.037)) + 12 * Math.abs(Math.sin(x * 0.11));
    d += ` L${x} ${640 - h * 0.35} L${x + 7} ${640 - h} L${x + 14} ${640 - h * 0.35}`;
  }
  return d + " L1600 660 L0 660Z";
}
const TREES = treeline();

export default function Landscape({ season, className }: { season: Season; className?: string }) {
  const c = P[season];
  const id = `sky-${season}`;
  return (
    <svg className={className} viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.sky[0]} />
          <stop offset="0.7" stopColor={c.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill={`url(#${id})`} />
      {/* far peaks */}
      <path fill={c.far} d="M0 470 L120 400 L210 430 L330 330 L400 370 L470 300 L540 350 L620 280 L700 340 L760 310 L860 380 L960 300 L1040 250 L1080 272 L1120 226 L1180 300 L1260 340 L1350 290 L1440 350 L1520 318 L1600 360 L1600 900 L0 900Z" />
      <g fill={c.snow} opacity="0.9">
        <path d="M1096 256 L1120 226 L1150 266 L1134 258 L1122 272 L1110 258Z" />
        <path d="M1018 270 L1040 250 L1060 262 L1048 268 L1038 280Z" />
        <path d="M600 298 L620 280 L644 300 L630 296 L620 308Z" />
        <path d="M452 318 L470 300 L490 314 L478 316 L468 326Z" />
        <path d="M312 348 L330 330 L350 344 L338 346 L328 356Z" />
        <path d="M942 316 L960 300 L980 318 L966 314 L956 326Z" />
      </g>
      {/* forested middle ridge */}
      <path fill={c.mid} d="M0 560 C200 500 320 540 460 505 C600 470 700 520 860 492 C1020 465 1160 520 1300 482 C1420 452 1520 498 1600 480 L1600 900 L0 900Z" />
      <path fill={c.trees} d={TREES} />
      {/* church of St John the Baptist on the shore */}
      <g fill={c.trees}>
        <rect x="1184" y="586" width="16" height="50" />
        <path d="M1182 588 L1192 548 L1202 588Z" />
        <rect x="1200" y="606" width="46" height="30" />
        <path d="M1198 608 L1223 590 L1248 608Z" />
      </g>
      {/* the lake and its reflections */}
      <rect y="652" width="1600" height="248" fill={c.lake} />
      <path fill={c.trees} opacity="0.35" d="M0 652 L1600 652 L1600 668 C1200 676 400 676 0 668Z" />
      <g stroke={c.shine} strokeWidth="2" opacity="0.5" strokeLinecap="round">
        <path d="M180 700 H420" /><path d="M620 724 H760" /><path d="M980 712 H1300" />
        <path d="M300 770 H520" /><path d="M1100 790 H1240" /><path d="M700 820 H980" />
      </g>
      <path fill={c.trees} opacity="0.55" d="M0 860 C300 846 600 870 900 856 C1200 842 1400 866 1600 852 L1600 900 L0 900Z" />
    </svg>
  );
}
