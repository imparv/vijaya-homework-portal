import type { CSSProperties } from 'react';

interface Flake {
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  sway: string;
  spin: string;
  opacity: number;
  kind: 'crystal' | 'dot';
  blur?: string;
}

const SNOWFLAKES: Flake[] = [
  // Delicate crystalline snowflakes
  { left: '4%', size: 16, duration: '15s', delay: '-2s', drift: '36px', sway: '-18px', spin: '180deg', opacity: 0.62, kind: 'crystal' },
  { left: '14%', size: 12, duration: '19s', delay: '-9s', drift: '-28px', sway: '16px', spin: '-160deg', opacity: 0.48, kind: 'crystal' },
  { left: '24%', size: 18, duration: '14s', delay: '-5s', drift: '42px', sway: '-20px', spin: '210deg', opacity: 0.56, kind: 'crystal' },
  { left: '36%', size: 13, duration: '21s', delay: '-13s', drift: '-30px', sway: '14px', spin: '150deg', opacity: 0.44, kind: 'crystal' },
  { left: '47%', size: 15, duration: '17s', delay: '-1s', drift: '26px', sway: '-22px', spin: '-190deg', opacity: 0.52, kind: 'crystal' },
  { left: '58%', size: 17, duration: '16s', delay: '-7s', drift: '-38px', sway: '18px', spin: '175deg', opacity: 0.54, kind: 'crystal' },
  { left: '69%', size: 12, duration: '22s', delay: '-14s', drift: '32px', sway: '-14px', spin: '-140deg', opacity: 0.46, kind: 'crystal' },
  { left: '80%', size: 16, duration: '15s', delay: '-4s', drift: '-26px', sway: '22px', spin: '200deg', opacity: 0.58, kind: 'crystal' },
  { left: '91%', size: 14, duration: '18s', delay: '-11s', drift: '-32px', sway: '16px', spin: '-180deg', opacity: 0.5, kind: 'crystal' },
  { left: '96%', size: 11, duration: '20s', delay: '-6s', drift: '-18px', sway: '-10px', spin: '160deg', opacity: 0.42, kind: 'crystal' },
  // Soft depth-layered snow dots
  { left: '2%', size: 3.5, duration: '13s', delay: '-3s', drift: '24px', sway: '-12px', spin: '0deg', opacity: 0.65, kind: 'dot' },
  { left: '8%', size: 2.5, duration: '18s', delay: '-12s', drift: '-16px', sway: '10px', spin: '0deg', opacity: 0.42, kind: 'dot' },
  { left: '12%', size: 5, duration: '11s', delay: '-1s', drift: '30px', sway: '-14px', spin: '0deg', opacity: 0.45, kind: 'dot', blur: '0.6px' },
  { left: '18%', size: 3, duration: '16s', delay: '-8s', drift: '20px', sway: '-8px', spin: '0deg', opacity: 0.58, kind: 'dot' },
  { left: '22%', size: 2, duration: '22s', delay: '-16s', drift: '-14px', sway: '12px', spin: '0deg', opacity: 0.36, kind: 'dot' },
  { left: '28%', size: 4, duration: '14s', delay: '-6s', drift: '28px', sway: '-12px', spin: '0deg', opacity: 0.62, kind: 'dot' },
  { left: '32%', size: 2.5, duration: '19s', delay: '-10s', drift: '-20px', sway: '10px', spin: '0deg', opacity: 0.44, kind: 'dot' },
  { left: '39%', size: 3.5, duration: '15s', delay: '-4s', drift: '18px', sway: '-16px', spin: '0deg', opacity: 0.56, kind: 'dot' },
  { left: '43%', size: 2, duration: '23s', delay: '-15s', drift: '16px', sway: '-10px', spin: '0deg', opacity: 0.38, kind: 'dot' },
  { left: '51%', size: 4.5, duration: '12s', delay: '-2s', drift: '-26px', sway: '14px', spin: '0deg', opacity: 0.52, kind: 'dot', blur: '0.5px' },
  { left: '54%', size: 2.5, duration: '18s', delay: '-11s', drift: '20px', sway: '-8px', spin: '0deg', opacity: 0.48, kind: 'dot' },
  { left: '61%', size: 3, duration: '15s', delay: '-5s', drift: '-22px', sway: '14px', spin: '0deg', opacity: 0.58, kind: 'dot' },
  { left: '65%', size: 2, duration: '21s', delay: '-13s', drift: '14px', sway: '-10px', spin: '0deg', opacity: 0.36, kind: 'dot' },
  { left: '72%', size: 4, duration: '13s', delay: '-7s', drift: '-24px', sway: '16px', spin: '0deg', opacity: 0.6, kind: 'dot' },
  { left: '76%', size: 2.5, duration: '19s', delay: '-14s', drift: '18px', sway: '-12px', spin: '0deg', opacity: 0.44, kind: 'dot' },
  { left: '83%', size: 3.5, duration: '14s', delay: '-3s', drift: '-18px', sway: '12px', spin: '0deg', opacity: 0.56, kind: 'dot' },
  { left: '87%', size: 5, duration: '12s', delay: '-9s', drift: '26px', sway: '-14px', spin: '0deg', opacity: 0.42, kind: 'dot', blur: '0.8px' },
  { left: '93%', size: 3, duration: '17s', delay: '-6s', drift: '-22px', sway: '12px', spin: '0deg', opacity: 0.58, kind: 'dot' },
  { left: '97%', size: 2.5, duration: '20s', delay: '-15s', drift: '-14px', sway: '8px', spin: '0deg', opacity: 0.44, kind: 'dot' },
  { left: '7%', size: 3, duration: '16s', delay: '-17s', drift: '22px', sway: '-10px', spin: '0deg', opacity: 0.48, kind: 'dot' },
  { left: '49%', size: 2.5, duration: '24s', delay: '-18s', drift: '-16px', sway: '10px', spin: '0deg', opacity: 0.38, kind: 'dot' },
  { left: '74%', size: 3, duration: '17s', delay: '-19s', drift: '20px', sway: '-12px', spin: '0deg', opacity: 0.46, kind: 'dot' },
];

function CrystalSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
      <path d="M12 5l-2-2m2 2l2-2M12 19l-2 2m2-2l2 2M5 12l-2-2m2 2l-2 2M19 12l2-2m-2 2l2 2" />
    </svg>
  );
}

export function SnowfallOverlay() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-[5]"
    >
      {SNOWFLAKES.map((flake, idx) => {
        const style: CSSProperties = {
          left: flake.left,
          top: '-24px',
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          filter: flake.blur ? `blur(${flake.blur})` : undefined,
          ['--snow-drift' as string]: flake.drift,
          ['--snow-sway' as string]: flake.sway,
          ['--snow-spin' as string]: flake.spin,
          ['--snow-opacity' as string]: String(flake.opacity),
        };

        if (flake.kind === 'crystal') {
          return (
            <span
              key={idx}
              style={style}
              className="snowflake-particle absolute text-sky-100/90 drop-shadow-[0_0_4px_rgba(186,230,253,0.45)]"
            >
              <CrystalSvg size={flake.size} />
            </span>
          );
        }

        return (
          <span
            key={idx}
            style={style}
            className="snowflake-particle absolute rounded-full bg-sky-50/95 shadow-[0_0_6px_rgba(186,230,253,0.55)]"
          />
        );
      })}
    </div>
  );
}
