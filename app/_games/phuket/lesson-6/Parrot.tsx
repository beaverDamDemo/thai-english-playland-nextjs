export type ParrotHat = 'none' | 'captain' | 'flower' | 'glasses';
export type ParrotLook = { body: string; wing: string; belly: string; hat: ParrotHat };

/** The parrot on its branch, facing the picture on the right. */
export default function Parrot({ look, beakClass }: { look: ParrotLook; beakClass?: string }) {
  return (
    <svg viewBox="0 0 130 140" aria-hidden="true" focusable="false">
      <path d="M36 92 18 138l14-3 8 4 14-40z" fill={look.wing} />
      <path d="M4 118q60-10 122 2" stroke="#7a4e2a" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M108 116q8-14 18-12-2 12-18 12z" fill="#3f9a4f" />
      <ellipse cx="60" cy="78" rx="31" ry="38" fill={look.body} />
      <ellipse cx="69" cy="84" rx="18" ry="27" fill={look.belly} />
      <path d="M36 62q-14 30 6 50 18-14 14-46z" fill={look.wing} />
      <path d="M52 112v8M62 113v8M72 112v8" stroke="#e8a33a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="68" cy="38" r="27" fill={look.body} />
      <path d="M48 18q-8-14 4-16 0 6 6 8 0-8 10-8-2 6 2 10z" fill={look.wing} />
      <circle cx="76" cy="37" r="12" fill="#fff" />
      <circle cx="79" cy="37" r="5" fill="#222" />
      <circle cx="80.5" cy="35" r="1.6" fill="#fff" />
      <path className={beakClass} d="M90 50q8 2 12 0-2 11-14 10z" fill="#c9821f" />
      <path d="M90 34q22-2 19 20-6-6-20-5z" fill="#f2b23c" />
      {look.hat === 'captain' && (
        <g>
          <path d="M42 18q26-22 54 0l-4 6H46z" fill="#fff" stroke="#24446b" strokeWidth="2" />
          <path d="M45 21q24-8 48 0l3 7q-26-8-52 0z" fill="#24446b" />
          <circle cx="69" cy="14" r="4" fill="#f4c542" />
        </g>
      )}
      {look.hat === 'flower' && (
        <g transform="translate(54 16)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse key={angle} cy="-7" rx="5" ry="7" fill="#ff7fa8" transform={`rotate(${angle})`} />
          ))}
          <circle r="4" fill="#ffd23f" />
        </g>
      )}
      {look.hat === 'glasses' && (
        <g stroke="#222" strokeWidth="3" fill="#ffffff22">
          <circle cx="76" cy="37" r="14" />
          <path d="M62 36 43 32" />
        </g>
      )}
    </svg>
  );
}
