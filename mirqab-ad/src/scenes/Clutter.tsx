/**
 * فوضى الحوش مرسومة بـ SVG (كراتين، ألعاب، أغراض مبعثرة).
 * لاستبدالها بصورة حقيقية مرّر messyYardFile في Root.tsx.
 * اتجاه الضوء من اليمين ليطابق ظلال صورة الحوش.
 */

const GroundShadow: React.FC<{
  x: number;
  y: number;
  w: number;
  h?: number;
}> = ({ x, y, w, h = 34 }) => (
  <ellipse cx={x} cy={y} rx={w} ry={h} fill="url(#ground)" />
);

const Carton: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  rotate?: number;
  open?: boolean;
}> = ({ x, y, w, h, d, rotate = 0, open = false }) => {
  const dx = -d;
  const dy = -d * 0.42;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <polygon
        points={`0,0 ${dx},${dy} ${dx},${dy - h} 0,${-h}`}
        fill="url(#cartonSide)"
      />
      <rect x={0} y={-h} width={w} height={h} fill="url(#cartonFront)" />
      <polygon
        points={`0,${-h} ${w},${-h} ${w + dx},${-h + dy} ${dx},${-h + dy}`}
        fill={open ? "#6E4A28" : "#E3BE8C"}
      />
      {open ? (
        <>
          <polygon
            points={`0,${-h} ${w},${-h} ${w + 26},${-h + 58} ${-14},${-h + 62}`}
            fill="#D9AF78"
          />
          <polygon
            points={`${w},${-h} ${w + dx},${-h + dy} ${w + dx + 84},${-h + dy - 38} ${w + 78},${-h - 20}`}
            fill="#CFA36B"
          />
          <polygon
            points={`${dx},${-h + dy} ${w + dx},${-h + dy} ${w + dx - 16},${-h + dy - 66} ${dx - 22},${-h + dy - 58}`}
            fill="#B98B55"
          />
        </>
      ) : (
        <>
          <polygon
            points={`${w * 0.42},${-h} ${w * 0.58},${-h} ${w * 0.58 + dx},${-h + dy} ${w * 0.42 + dx},${-h + dy}`}
            fill="#F1DDB9"
            opacity={0.85}
          />
          <rect
            x={w * 0.42}
            y={-h}
            width={w * 0.16}
            height={h * 0.3}
            fill="#F1DDB9"
            opacity={0.8}
          />
        </>
      )}
      <g fill="none" stroke="#8D6437" strokeWidth={4} opacity={0.65}>
        <path
          d={`M${w * 0.78} ${-h * 0.18} v${-h * 0.2} m-9 11 l9 -11 l9 11 M${w * 0.7} ${-h * 0.13} h${w * 0.17}`}
        />
      </g>
      <rect
        x={0}
        y={-h}
        width={w}
        height={h}
        fill="none"
        stroke="#8D6437"
        strokeOpacity={0.35}
        strokeWidth={2}
      />
    </g>
  );
};

const Ball: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="#F4F1EA" />
    <path
      d={`M0 ${-r} A${r} ${r} 0 0 1 ${r} 0 Q${r * 0.35} ${-r * 0.1} 0 ${-r}`}
      fill="#E2483D"
    />
    <path
      d={`M0 ${r} A${r} ${r} 0 0 1 ${-r} 0 Q${-r * 0.35} ${r * 0.1} 0 ${r}`}
      fill="#E2483D"
    />
    <path
      d={`M${r} 0 A${r} ${r} 0 0 1 0 ${r} Q${r * 0.1} ${r * 0.35} ${r} 0`}
      fill="#2F6FD6"
    />
    <circle r={r} fill="url(#ballShade)" />
  </g>
);

const Tyre: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={26} rx={132} ry={56} fill="#17181C" />
    <ellipse cx={0} cy={0} rx={132} ry={56} fill="#2C2E35" />
    <ellipse
      cx={0}
      cy={0}
      rx={104}
      ry={42}
      fill="none"
      stroke="#45484F"
      strokeWidth={5}
    />
    <ellipse cx={0} cy={4} rx={70} ry={27} fill="#0E0F12" />
  </g>
);

const Tricycle: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y}) rotate(-7)`}>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M-88 -50 L-40 -128 L62 -128 L96 -62 M62 -128 L48 -196"
        stroke="#D93A32"
        strokeWidth={17}
      />
      <path d="M22 -196 L76 -202" stroke="#23262D" strokeWidth={16} />
    </g>
    <path d="M-74 -150 q34 -20 72 -4 l-6 24 h-58 z" fill="#23262D" />
    {[
      { cx: 98, r: 60 },
      { cx: -90, r: 44 },
    ].map((w) => (
      <g key={w.cx} transform={`translate(${w.cx} ${-w.r})`}>
        <circle r={w.r} fill="#25272D" />
        <circle r={w.r * 0.68} fill="#F6C443" />
        <circle r={w.r * 0.2} fill="#25272D" />
      </g>
    ))}
  </g>
);

const Bag: React.FC<{ x: number; y: number; s?: number }> = ({
  x,
  y,
  s = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M-120 0 C-160 -90 -96 -170 -34 -192 L-52 -232 L-8 -214 L30 -240 L24 -194 C96 -172 156 -84 122 0 C60 18 -64 18 -120 0 Z"
      fill="url(#bag)"
    />
    <path
      d="M-60 -20 C-84 -84 -54 -130 -20 -172 M36 -14 C70 -70 54 -128 18 -172 M88 -40 C100 -80 86 -112 64 -132"
      fill="none"
      stroke="#6B7080"
      strokeWidth={6}
      strokeLinecap="round"
      opacity={0.6}
    />
  </g>
);

const Bucket: React.FC<{
  x: number;
  y: number;
  color: string;
  rotate?: number;
}> = ({ x, y, color, rotate = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <path d="M-62 -128 L62 -128 L46 0 Q0 16 -46 0 Z" fill={color} />
    <path
      d="M-62 -128 L-20 -128 L-14 8 Q-34 6 -46 0 Z"
      fill="#000"
      opacity={0.18}
    />
    <ellipse cx={0} cy={-128} rx={62} ry={19} fill="#1C2E55" />
    <path
      d="M-60 -124 Q0 -40 60 -124"
      fill="none"
      stroke="#E8EAF0"
      strokeWidth={6}
    />
  </g>
);

const Hose: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g
    transform={`translate(${x} ${y})`}
    fill="none"
    stroke="#2E9E5B"
    strokeWidth={17}
    strokeLinecap="round"
  >
    <ellipse rx={128} ry={50} />
    <ellipse cx={12} cy={-14} rx={112} ry={42} stroke="#38B56B" />
    <ellipse cx={-6} cy={-26} rx={96} ry={35} stroke="#2E9E5B" />
    <path d="M118 16 C210 40 200 90 300 74" stroke="#38B56B" />
  </g>
);

const Block: React.FC<{
  x: number;
  y: number;
  c: string;
  r: number;
  s?: number;
}> = ({ x, y, c, r, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-32} y={-32} width={64} height={64} rx={8} fill={c} />
    <rect
      x={-32}
      y={-32}
      width={16}
      height={64}
      rx={8}
      fill="#000"
      opacity={0.18}
    />
    <circle cx={6} cy={0} r={14} fill="#fff" opacity={0.75} />
  </g>
);

export const Clutter: React.FC = () => (
  <svg
    width={1080}
    height={1920}
    viewBox="0 0 1080 1920"
    style={{ position: "absolute", inset: 0 }}
  >
    <defs>
      <radialGradient id="ground">
        <stop offset="0" stopColor="#1E130A" stopOpacity="0.6" />
        <stop offset="1" stopColor="#1E130A" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="cartonFront" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D9AE77" />
        <stop offset="1" stopColor="#B98A55" />
      </linearGradient>
      <linearGradient id="cartonSide" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9C713F" />
        <stop offset="1" stopColor="#7C5730" />
      </linearGradient>
      <radialGradient id="ballShade" cx="0.68" cy="0.28" r="0.85">
        <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
        <stop offset="0.45" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.42" />
      </radialGradient>
      <linearGradient id="bag" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4A4E5B" />
        <stop offset="1" stopColor="#15171D" />
      </linearGradient>
    </defs>

    {/* الصف الخلفي */}
    <GroundShadow x={250} y={1216} w={300} />
    <Carton x={150} y={1218} w={250} h={210} d={78} />
    <Carton x={182} y={1010} w={190} h={140} d={60} rotate={-6} />
    <GroundShadow x={510} y={1204} w={170} h={24} />
    <Bag x={510} y={1202} s={0.92} />
    <GroundShadow x={800} y={1212} w={260} />
    <Carton x={700} y={1214} w={280} h={180} d={70} />
    <Carton x={760} y={1036} w={170} h={130} d={54} rotate={7} />

    {/* الصف الأوسط */}
    <GroundShadow x={150} y={1452} w={190} />
    <Tyre x={150} y={1396} />
    <GroundShadow x={420} y={1436} w={250} />
    <Carton x={330} y={1438} w={260} h={170} d={74} open />
    <Block x={360} y={1270} c="#2F6FD6" r={18} s={0.9} />
    <Block x={430} y={1258} c="#F6C443" r={-14} />
    <GroundShadow x={790} y={1452} w={180} />
    <Tricycle x={800} y={1452} />

    {/* الصف الأمامي */}
    <GroundShadow x={250} y={1660} w={230} h={40} />
    <Hose x={225} y={1632} />
    <GroundShadow x={560} y={1604} w={130} />
    <Ball x={575} y={1532} r={78} />
    <GroundShadow x={920} y={1650} w={130} />
    <Bucket x={930} y={1648} color="#3B6FE0" rotate={12} />
    <GroundShadow x={440} y={1800} w={90} h={18} />
    <Block x={440} y={1770} c="#E2483D" r={24} s={1.1} />
    <GroundShadow x={730} y={1764} w={80} h={16} />
    <Block x={732} y={1736} c="#2E9E5B" r={-18} s={1.05} />
    <GroundShadow x={95} y={1822} w={80} h={16} />
    <Block x={96} y={1794} c="#F6C443" r={40} />
    <g fill="#F5EFE2" stroke="#B9AD95" strokeWidth={2}>
      <polygon points="600,1690 670,1674 684,1716 612,1730" />
      <polygon points="20,1540 78,1528 84,1562 30,1574" />
      <polygon points="840,1812 912,1800 920,1842 850,1852" />
    </g>
  </svg>
);
