import type { Side } from './talk';

export type Hair = 'short' | 'long' | 'bun' | 'curly';
export type Extra = 'none' | 'hat' | 'flower' | 'glasses';

export type PersonLook = {
  name: string;
  nameTh: string;
  hair: Hair;
  hairColor: string;
  skin: string;
  shirt: string;
  extra: Extra;
};

/** One person from the chest up, looking at the other one. The mouth moves while talking. */
export default function Person({
  look,
  side,
  mouthClass,
}: {
  look: PersonLook;
  side: Side;
  /** Animation class for the mouth of the one who is talking. */
  mouthClass?: string;
}) {
  const gaze = side === 0 ? 2.5 : -2.5;
  return (
    <svg viewBox="0 0 120 128" aria-hidden="true" focusable="false">
      {look.hair === 'long' && <path d="M26 50c0-50 68-50 68 0v46q-34 12-68 0z" fill={look.hairColor} />}
      {look.hair === 'bun' && <circle cx="60" cy="13" r="12" fill={look.hairColor} />}
      {look.hair === 'curly' && (
        <g fill={look.hairColor}>
          <circle cx="32" cy="42" r="14" />
          <circle cx="40" cy="26" r="14" />
          <circle cx="60" cy="19" r="15" />
          <circle cx="80" cy="26" r="14" />
          <circle cx="88" cy="42" r="14" />
        </g>
      )}
      <path d="M12 128c0-26 16-36 48-36s48 10 48 36z" fill={look.shirt} />
      <path d="M30 128c0-12 2-20 6-26M90 128c0-12-2-20-6-26" stroke="#0003" strokeWidth="2" fill="none" />
      <path d="M50 78h20v15q-10 11-20 0z" fill={look.skin} />
      <path d="M50 84q10 7 20 0v5q-10 7-20 0z" fill="#0002" />
      <circle cx="32" cy="56" r="6" fill={look.skin} />
      <circle cx="88" cy="56" r="6" fill={look.skin} />
      <ellipse cx="60" cy="53" rx="28" ry="31" fill={look.skin} />
      {look.hair !== 'curly' && (
        <path d="M30 52c-4-44 64-44 60 0-6-6-10-14-14-20-10 8-28 10-38 8-3 3-6 8-8 12z" fill={look.hairColor} />
      )}
      {look.hair === 'curly' && <path d="M33 42q27-24 54 0-4-20-27-20t-27 20z" fill={look.hairColor} />}
      <g transform={`translate(${gaze} 0)`}>
        <ellipse cx="49" cy="55" rx="3.4" ry="4.4" fill="#2a1d18" />
        <ellipse cx="71" cy="55" rx="3.4" ry="4.4" fill="#2a1d18" />
        <circle cx="50" cy="53.4" r="1.2" fill="#fff" />
        <circle cx="72" cy="53.4" r="1.2" fill="#fff" />
        <path d="M44 47q5-3 9 0M67 47q4-3 9 0" stroke="#2a1d18" strokeWidth="2" strokeLinecap="round" fill="none" />
        {look.extra === 'glasses' && (
          <g fill="#ffffff33" stroke="#333" strokeWidth="2">
            <circle cx="49" cy="55" r="9" />
            <circle cx="71" cy="55" r="9" />
            <path d="M58 55h4" />
          </g>
        )}
        <circle cx="42" cy="65" r="4.5" fill="#ff6b6b44" />
        <circle cx="78" cy="65" r="4.5" fill="#ff6b6b44" />
        {mouthClass ? (
          <ellipse className={mouthClass} cx="60" cy="71" rx="7" ry="5" fill="#8c2f2f" />
        ) : (
          <path d="M52 69q8 7 16 0" stroke="#8c2f2f" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        )}
      </g>
      {look.extra === 'hat' && (
        <g>
          <ellipse cx="60" cy="31" rx="48" ry="9" fill="#e9c46a" stroke="#c99a35" strokeWidth="2" />
          <path d="M34 29c0-30 52-30 52 0q-26 8-52 0z" fill="#f2d58a" stroke="#c99a35" strokeWidth="2" />
          <path d="M34 26q26 9 52 0v5q-26 8-52 0z" fill="#d1495b" />
        </g>
      )}
      {look.extra === 'flower' && (
        <g transform="translate(86 34)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse key={angle} cx="0" cy="-6" rx="4.5" ry="6.5" fill="#fff" stroke="#f3c6d3" transform={`rotate(${angle})`} />
          ))}
          <circle r="3.6" fill="#ffd23f" />
        </g>
      )}
    </svg>
  );
}
