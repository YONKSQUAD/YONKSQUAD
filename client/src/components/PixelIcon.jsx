// Iconos pixelados originales (12×12), dibujados a mano para este proyecto.
const PALETTE = {
  k: '#0a0a0a', w: '#ffffff', g: '#c3c3c3', d: '#808080', y: '#ffd400', o: '#e89b00',
  b: 'var(--blue)', m: 'var(--magenta)', a: 'var(--acid)', r: 'var(--red)', p: '#f3d9c4',
};

const ICONS = {
  home: ['.....kk.....', '....kaak....', '...kaaaak...', '..kaaaaaak..', '.kaaaaaaaak.', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kwkkwwbbwk.', '.kwkkwwbbwk.', '.kwkkwwwwwk.', '.kwkkwwwwwk.', '.kkkkkkkkkk.'],
  calendar: ['.k..k..k..k.', 'kkkkkkkkkkkk', 'krrrrrrrrrrk', 'kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwkwkwkwkwwk', 'kwwwwwwwwwwk', 'kwkwkwkwkwwk', 'kwwwwwwwwwwk', 'kwkwkwbbwwwk', 'kwwwwwbbwwwk', 'kkkkkkkkkkkk'],
  notebook: ['.kkkkkkkkk..', 'kkwwwwwwwwk.', '.kwkkkkkkwk.', 'kkwwwwwwwwk.', '.kwkkkkkwwk.', 'kkwwwwwwwwk.', '.kwkkkkkkwk.', 'kkwwwwwwwwk.', '.kwkkkwwwwk.', 'kkwwwwwwwwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.'],
  cd: ['...kkkkkk...', '..kbbbbbbk..', '.kbbwbbbbbk.', 'kbbwbbbbmmmk', 'kbbbbkkbmmmk', 'kbbbkwwkmmmk', 'kbbbkwwkmmmk', 'kbbbbkkmmmmk', 'kbbbbbmmmmmk', '.kbbbmmmmmk.', '..kmmmmmmk..', '...kkkkkk...'],
  person: ['....kkkk....', '...kppppk...', '..kppppppk..', '..kpkppkpk..', '..kppppppk..', '...kppppk...', '....kkkk....', '..kkmmmmkk..', '.kmmmmmmmmk.', 'kmmmmmmmmmmk', 'kmmmmmmmmmmk', 'kkkkkkkkkkkk'],
  mail: ['............', 'kkkkkkkkkkkk', 'kkwwwwwwwwkk', 'kwkwwwwwwkwk', 'kwwkwwwwkwwk', 'kwwwkwwkwwwk', 'kwwwwkkwwwwk', 'kwwwwwwwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '............', '............'],
  folder: ['............', '.kkkkk......', 'kooooak.....', 'kyyyyykkkkk.', 'kyyyyyyyyyyk', 'kaaaaaaaaaak', 'kyyyyyyyyyyk', 'kyyyyyyyyyyk', 'kyyyyyyyyyyk', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk', '............'],
  file: ['.kkkkkkk....', '.kwwwwwkk...', '.kwwwwwkwk..', '.kwkkkwkkkk.', '.kwwwwwwwwk.', '.kwkkkkkkwk.', '.kwwwwwwwwk.', '.kwkkkkkkwk.', '.kwwwwwwwwk.', '.kwkkkkwwwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.'],
  star: ['.....kk.....', '....kaak....', '....kaak....', 'kkkkkaakkkkk', 'kaaaaaaaaaak', '.kaaaaaaaak.', '..kaaaaaak..', '..kaaaaaak..', '.kaaakkaaak.', '.kaak..kaak.', 'kaak....kaak', 'kkk......kkk'],
  gear: ['....kkkk....', '.kk.kggk.kk.', '.kgkkggkkgk.', '..kggggggk..', 'kkkggkkggkkk', 'kgggk..kgggk', 'kgggk..kgggk', 'kkkggkkggkkk', '..kggggggk..', '.kgkkggkkgk.', '.kk.kggk.kk.', '....kkkk....'],
  image: ['kkkkkkkkkkkk', 'kbbbbbbbbbbk', 'kbbbbbbbaabk', 'kbbbbbbbaabk', 'kbbbbbbbbbbk', 'kbbbkbbbbbbk', 'kbbkgkbbbkbk', 'kbkgggkbkgkk', 'kkgggggkgggk', 'kgggggggggggk', 'kgggggggggggk', 'kkkkkkkkkkkk'],
  computer: ['.kkkkkkkkkk.', '.kggggggggk.', '.kgbbbbbbgk.', '.kgbabbbbgk.', '.kgbbbbbbgk.', '.kgbbbbbbgk.', '.kggggggggk.', '.kkkkkkkkkk.', '....kggk....', '..kkkkkkkk..', '.kggggggggk.', '.kkkkkkkkkk.'],
  note: ['....kkkkkkk.', '....kmmmmmk.', '....kkkkkkk.', '....k.....k.', '....k.....k.', '....k.....k.', '.kkkk...kkk.', 'kmmmk..kmmk.', 'kmmmk..kmmk.', '.kkk....kk..', '............', '............'],
  play: ['............', '..kk........', '..kak.......', '..kaak......', '..kaaak.....', '..kaaaak....', '..kaaaak....', '..kaaak.....', '..kaak......', '..kak.......', '..kk........', '............'],
  speaker: ['............', '.....kk.....', '....kgk..k..', 'kkkkggk.k...', 'kgggggk..k..', 'kgggggk..k..', 'kgggggk..k..', 'kkkkggk.k...', '....kgk..k..', '.....kk.....', '............', '............'],
  trash: ['....kkkk....', '.kkkkkkkkkk.', '.kggggggggk.', '.kkkkkkkkkk.', '..kgkgkgkk..', '..kgkgkgkk..', '..kgkgkgkk..', '..kgkgkgkk..', '..kgkgkgkk..', '..kgkgkgkk..', '..kkkkkkkk..', '............'],
  link: ['............', '....kkkk....', '...kbbbbk...', '..kbk..kbk..', '..kbk..kbk..', '...kk..kk...', '...kk..kk...', '..kmk..kmk..', '..kmk..kmk..', '...kmmmmk...', '....kkkk....', '............'],
  warning: ['.....kk.....', '....kaak....', '....kaak....', '...kaaaak...', '...kakkak...', '..kaakkaak..', '..kaakkaak..', '.kaaaaaaaak.', '.kaaakkaaak.', 'kaaaaaaaaaak', 'kkkkkkkkkkkk', '............'],
};

export default function PixelIcon({ name, size = 24, title, className = '' }) {
  const rows = ICONS[name] || ICONS.file;
  const rects = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < 12; x++) {
      const c = row[x];
      if (c && c !== '.' && PALETTE[c]) rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={PALETTE[c]} />);
    }
  });
  return (
    <svg
      className={`pixel-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 12 12"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {rects}
    </svg>
  );
}

export const ICON_NAMES = Object.keys(ICONS);
