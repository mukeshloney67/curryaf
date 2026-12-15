"use client";

import { useId, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import type { AccentId } from "./accents";

/**
 * Illustrated scenes, one per accent, drawn like a two-colour riso print:
 * the accent's ink, Night for lines, white and the accent's tint.
 * Layers drift with the pointer when the parent is a <ParallaxBox>.
 */
const NIGHT = "#17132B";
const L = (depth: number): CSSProperties => ({
  transform: `translate(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth * 0.6}px))`,
  transition: "transform 600ms cubic-bezier(.16,1,.3,1)",
});

export function ParallaxBox({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    ref.current.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const leave = () => {
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={className} style={style}>
      {children}
    </div>
  );
}

export function Scene({ id, className = "", label }: { id: AccentId; className?: string; label?: string }) {
  const S = id === "uk" ? London : id === "us" ? NewYork : Sydney;
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" className={`block h-full w-full ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <S />
    </svg>
  );
}

function London() {
  const uid = useId().replace(/:/g, "");
  return (
    <>
      <rect width="400" height="260" fill="#FDEBE7" />
      <g style={L(-4)}>
        <path d="M250 52c0-12 10-20 22-18 4-10 18-14 28-6 10-6 26 0 26 14 12 0 18 12 12 20h-82c-6 0-6-10-6-10z" fill="#fff" />
        <path d="M30 40c0-9 8-15 17-13 3-8 14-10 21-4 8-4 19 1 19 11 9 0 13 9 9 14H36c-5 0-6-8-6-8z" fill="#fff" />
        <g stroke="#F2A89C" strokeWidth="3" strokeLinecap="round">
          {[[150, 30], [190, 60], [340, 90], [360, 30], [120, 80], [230, 100], [20, 100], [290, 120]].map(([x, y]) => (
            <path key={`${x}${y}`} d={`M${x} ${y}l-6 14`} />
          ))}
        </g>
      </g>
      {/* terraced roofs */}
      <g style={L(2)}>
        <path d="M130 250V168l22-20 22 20 22-20 22 20 22-20 22 20 22-20 22 20 22-20 22 20 22-20 22 20v82z" fill="#F7C6BD" stroke={NIGHT} strokeWidth="3" strokeLinejoin="round" />
        {[160, 204, 248, 292, 336, 380].map((x) => (
          <rect key={x} x={x - 6} y="186" width="12" height="18" rx="6" fill="#fff" stroke={NIGHT} strokeWidth="2.5" />
        ))}
        {[148, 236, 324].map((x) => (
          <rect key={x} x={x} y="134" width="10" height="18" fill="#F7C6BD" stroke={NIGHT} strokeWidth="3" />
        ))}
      </g>
      {/* clock tower */}
      <g style={L(5)}>
        <path d="M74 52 96 4l22 48z" fill="#861A10" stroke={NIGHT} strokeWidth="3" strokeLinejoin="round" />
        <rect x="78" y="52" width="36" height="20" fill="#F7C6BD" stroke={NIGHT} strokeWidth="3" />
        <rect x="70" y="70" width="52" height="46" rx="4" fill="#fff" stroke={NIGHT} strokeWidth="3" />
        <circle cx="96" cy="93" r="16" fill="#FDEBE7" stroke={NIGHT} strokeWidth="3" />
        <path d="M96 93V82M96 93l7 4" stroke={NIGHT} strokeWidth="3" strokeLinecap="round" />
        <rect x="76" y="116" width="40" height="140" fill="#DA3224" stroke={NIGHT} strokeWidth="3" />
        <path d="M86 128v118M96 128v118M106 128v118" stroke={NIGHT} strokeOpacity=".35" strokeWidth="2.5" />
      </g>
      {/* bus */}
      <g style={L(10)}>
        <rect x="168" y="128" width="200" height="104" rx="20" fill="#DA3224" stroke={NIGHT} strokeWidth="4" />
        <path d="M168 178h200" stroke="#861A10" strokeWidth="6" />
        {[188, 234, 280, 326].map((x) => (
          <rect key={`u${x}`} x={x} y="142" width="36" height="24" rx="6" fill="#FDEBE7" stroke={NIGHT} strokeWidth="3" />
        ))}
        {[188, 234, 280].map((x) => (
          <rect key={`l${x}`} x={x} y="188" width="36" height="24" rx="6" fill="#FDEBE7" stroke={NIGHT} strokeWidth="3" />
        ))}
        <rect x="326" y="188" width="28" height="40" rx="5" fill="#861A10" stroke={NIGHT} strokeWidth="3" />
        <circle cx="210" cy="234" r="15" fill={NIGHT} />
        <circle cx="210" cy="234" r="5" fill="#F7C6BD" />
        <circle cx="320" cy="234" r="15" fill={NIGHT} />
        <circle cx="320" cy="234" r="5" fill="#F7C6BD" />
        <path d="M192 152l8-6M238 152l8-6" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>
      <rect y="248" width="400" height="12" fill={NIGHT} />
      <pattern id={`g${uid}`} width="9" height="9" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill={NIGHT} opacity=".18" />
      </pattern>
      <rect width="400" height="260" fill={`url(#g${uid})`} opacity=".5" />
    </>
  );
}

function NewYork() {
  const uid = useId().replace(/:/g, "");
  return (
    <>
      <rect width="400" height="260" fill="#E8EDFF" />
      <defs>
        <pattern id={`w${uid}`} width="14" height="16" patternUnits="userSpaceOnUse">
          <rect x="3" y="4" width="7" height="8" rx="1.5" fill="#E8EDFF" />
        </pattern>
        <pattern id={`d${uid}`} width="12" height="14" patternUnits="userSpaceOnUse">
          <rect x="3" y="4" width="6" height="6" rx="1" fill="#C2CDFF" />
        </pattern>
      </defs>
      {/* far skyline */}
      <g style={L(-3)}>
        <path d="M0 250V150h30v-24h26v40h22V110h30v60h24v-30h28v110zM250 250V120h26V96h20v24h26v50h30v-40h24v40h24v80z" fill="#C2CDFF" />
        <circle cx="330" cy="54" r="26" fill="#fff" />
      </g>
      {/* stepped tower */}
      <g style={L(4)}>
        <path d="M150 250V96h14V78h12V56h8V20h4v36h8v22h12v18h14v154z" fill="#14238F" stroke={NIGHT} strokeWidth="3" strokeLinejoin="round" />
        <rect x="156" y="104" width="56" height="140" fill={`url(#d${uid})`} />
      </g>
      {/* mid blocks */}
      <g style={L(7)}>
        <rect x="40" y="132" width="86" height="120" fill="#2D4EF5" stroke={NIGHT} strokeWidth="3" />
        <rect x="46" y="140" width="76" height="108" fill={`url(#w${uid})`} />
        <rect x="236" y="150" width="70" height="102" fill="#2D4EF5" stroke={NIGHT} strokeWidth="3" />
        <rect x="242" y="158" width="60" height="90" fill={`url(#w${uid})`} />
      </g>
      {/* water tower on a roof */}
      <g style={L(11)}>
        <rect x="300" y="186" width="100" height="70" fill="#fff" stroke={NIGHT} strokeWidth="3" />
        <path d="M310 200h80M310 214h80M310 228h80" stroke={NIGHT} strokeOpacity=".25" strokeWidth="3" />
        <path d="M326 186l6-34M374 186l-6-34M350 186v-34M330 172h40" stroke={NIGHT} strokeWidth="3" strokeLinecap="round" />
        <rect x="326" y="112" width="48" height="42" rx="4" fill="#C2CDFF" stroke={NIGHT} strokeWidth="3" />
        <path d="M322 114l28-20 28 20z" fill="#2D4EF5" stroke={NIGHT} strokeWidth="3" strokeLinejoin="round" />
        <path d="M338 116v36M350 116v36M362 116v36" stroke={NIGHT} strokeOpacity=".35" strokeWidth="2.5" />
        {/* street lamp */}
        <path d="M18 256V170q0-12 14-12h10" stroke={NIGHT} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M38 154h14l-3 10H41z" fill="#2D4EF5" stroke={NIGHT} strokeWidth="3" strokeLinejoin="round" />
      </g>
      <rect y="248" width="400" height="12" fill={NIGHT} />
    </>
  );
}

function Sydney() {
  return (
    <>
      <rect width="400" height="260" fill="#FFF4D1" />
      {/* sun */}
      <g style={L(-4)}>
        <g stroke="#FFBE0B" strokeWidth="6" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            const r = (n: number) => n.toFixed(1);
            return <path key={i} d={`M${r(300 + Math.cos(a) * 56)} ${r(70 + Math.sin(a) * 56)}L${r(300 + Math.cos(a) * 72)} ${r(70 + Math.sin(a) * 72)}`} />;
          })}
        </g>
        <circle cx="300" cy="70" r="44" fill="#FFBE0B" stroke={NIGHT} strokeWidth="3" />
      </g>
      {/* harbour bridge */}
      <g style={L(2)}>
        <path d="M150 180Q260 60 370 180" fill="none" stroke={NIGHT} strokeWidth="5" />
        <path d="M168 180Q260 86 352 180" fill="none" stroke={NIGHT} strokeWidth="3" />
        {[190, 215, 240, 260, 280, 305, 330].map((x) => (
          <path key={x} d={`M${x} 180V${x < 260 ? 180 - (x - 150) * 0.78 : 180 - (370 - x) * 0.78}`} stroke={NIGHT} strokeWidth="2.5" />
        ))}
        <path d="M130 180h260" stroke={NIGHT} strokeWidth="5" />
        <rect x="138" y="150" width="20" height="44" fill="#FFE08A" stroke={NIGHT} strokeWidth="3" />
        <rect x="362" y="150" width="20" height="44" fill="#FFE08A" stroke={NIGHT} strokeWidth="3" />
      </g>
      {/* water */}
      <g style={L(6)}>
        <rect y="196" width="400" height="64" fill="#1E8466" />
        <g stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M20 214q10-6 20 0t20 0M140 226q10-6 20 0t20 0M260 212q10-6 20 0t20 0M330 236q10-6 20 0t20 0M70 244q10-6 20 0t20 0" />
        </g>
      </g>
      {/* opera house */}
      <g style={L(10)}>
        <path d="M16 206h224v16H16z" fill="#FFE08A" stroke={NIGHT} strokeWidth="3" />
        <path d="M30 206C36 160 66 128 112 118 92 148 86 176 90 206z" fill="#fff" stroke={NIGHT} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M84 206C92 168 120 144 160 136 144 160 140 182 144 206z" fill="#fff" stroke={NIGHT} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M138 206C146 176 170 158 204 154 192 172 190 190 192 206z" fill="#fff" stroke={NIGHT} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M56 204c4-26 18-50 44-68M110 204c5-24 18-40 38-52M162 204c4-18 14-30 30-38" stroke="#FFBE0B" strokeWidth="3" fill="none" />
      </g>
    </>
  );
}
