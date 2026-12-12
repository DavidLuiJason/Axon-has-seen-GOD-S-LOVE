import React from 'react';

export interface PiecesProps {
  code: string | null;
  legend: Record<string, string>;
  gameId: string;
}

/** AXON's own small, monochrome SVG pieces. No downloaded art, glyphs or emoji. */
export const Pieces: React.FC<PiecesProps> = ({ code, legend, gameId }) => {
  if (!code) return null;

  const label = (legend[code] ?? '').toLowerCase();
  const isHexOrange = gameId === 'hex' && code === 'red';
  const isHexLight = gameId === 'hex' && code === 'blue';
  const light = isHexLight || code === 'white' || code === 'light' || code === 'w' ||
    (gameId === 'draughts' ? label.includes('light') : /^[KQRBNP]$/.test(code));
  const fill = isHexOrange ? '#E85A3C' : light ? '#ECECEC' : '#121315';
  const stroke = light || isHexOrange ? '#121315' : '#ECECEC';
  const strokeWidth = 2.4;

  if (gameId === 'go' || gameId === 'reversi' || gameId === 'hex') {
    const darkStone = code === 'black' || code === 'dark';
    const stoneFill = isHexOrange ? '#E85A3C' : isHexLight ? '#ECECEC' : darkStone ? '#121315' : '#ECECEC';
    const stoneStroke = darkStone ? '#ECECEC' : '#121315';
    return (
      <svg viewBox="0 0 48 48" className="h-[76%] w-[76%]" aria-hidden="true" focusable="false">
        <circle cx="24" cy="24" r="17" fill={stoneFill} stroke={stoneStroke} strokeWidth="2.2" />
      </svg>
    );
  }

  if (gameId === 'draughts') {
    const king = code === 'K' || code === 'W';
    return (
      <svg viewBox="0 0 48 48" className="h-[82%] w-[82%]" aria-hidden="true" focusable="false">
        <ellipse cx="24" cy="27" rx="18" ry="13" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        <path d="M8 23 C10 12 17 8 24 8 C31 8 38 12 40 23" fill="none" stroke={stroke} strokeWidth="2" opacity="0.55" />
        {king && <path d="M14 24 L17 14 L24 20 L31 14 L34 24 Z" fill={stroke} stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />}
      </svg>
    );
  }

  const kind = code.toLowerCase();
  return (
    <svg viewBox="0 0 48 48" className="h-[82%] w-[82%]" aria-hidden="true" focusable="false">
      {kind === 'p' && <>
        <circle cx="24" cy="11" r="6" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
        <path d="M17 21 C17 17 31 17 31 21 L29 31 L35 40 L13 40 L19 31 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M11 42 H37" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      </>}
      {kind === 'r' && <>
        <path d="M11 8 H18 V14 H22 V8 H29 V14 H33 V8 H39 V19 H36 L34 39 H14 L12 19 H9 V8 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M15 24 H33 M13 42 H35" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
      </>}
      {kind === 'n' && <>
        <path d="M12 39 C14 31 11 24 16 18 L13 10 L24 14 C28 10 34 12 38 18 L33 24 L36 39 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M22 17 L28 21 L23 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <circle cx="31" cy="17" r="1.8" fill={stroke} />
        <path d="M10 42 H38" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      </>}
      {kind === 'b' && <>
        <path d="M24 7 C33 13 34 20 29 25 L33 38 H15 L19 25 C14 20 15 13 24 7 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M20 14 L28 23 M14 42 H34" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="24" cy="10" r="2" fill={stroke} />
      </>}
      {kind === 'q' && <>
        <path d="M11 15 L17 22 L24 12 L31 22 L37 15 L33 36 H15 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        <circle cx="11" cy="12" r="3" fill={fill} stroke={stroke} strokeWidth="2" />
        <circle cx="24" cy="8" r="3" fill={fill} stroke={stroke} strokeWidth="2" />
        <circle cx="37" cy="12" r="3" fill={fill} stroke={stroke} strokeWidth="2" />
        <path d="M13 42 H35" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      </>}
      {kind === 'k' && <>
        <path d="M24 7 V18 M18 12 H30" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
        <path d="M15 22 C15 17 33 17 33 22 L30 35 H18 Z" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M12 42 H36" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      </>}
    </svg>
  );
};
