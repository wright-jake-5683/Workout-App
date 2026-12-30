import { STARTER } from "./game.js";

// Backdrops, drawn on a 640 by 320 sheet. The droid stands near the middle or right, so features sit left of center.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
  closed = (top) => top + "V320H0Z",
  STARS = repeat(46, (i) => [(i * 137.5) % 640, (i * i * 53 + 17) % 170, i % 6 === 0 ? 1.7 : 0.9]),
  WINDOWS = [[50, 132], [68, 146], [122, 104], [138, 122], [122, 142], [206, 146], [222, 164], [292, 122], [306, 140], [382, 96], [400, 114], [382, 134], [402, 154], [462, 140], [482, 156], [546, 116], [566, 132], [546, 152]],
  HILLS = [
    "M0 214L70 176L118 190L186 142L246 184L300 160L372 196L432 150L506 188L566 158L640 196V320H0Z",
    "M0 250L92 218L168 240L250 206L338 244L420 212L512 246L640 214V320H0Z",
  ],
  tree = (x, y, h) => `M${x} ${y - h}L${x + h * 0.26} ${y - h * 0.55}H${x + h * 0.13}L${x + h * 0.36} ${y}H${x - h * 0.36}L${x - h * 0.13} ${y - h * 0.55}H${x - h * 0.26}Z`,
  // Each is [far, near]. Land in front of both is always the same flat strip.
  LANDS = {
    peaks: ["M0 226L62 150L98 184L170 96L236 190L292 134L352 204L436 108L500 186L560 128L640 210V320H0Z", "M0 262L84 214L150 246L238 200L322 250L410 208L500 250L584 212L640 236V320H0Z"],
    mesa: ["M0 206H58L70 150H168L182 206H262L274 178H338L350 206H424L440 132H548L562 206H640V320H0Z", "M0 252H96L110 226H220L236 252H380L392 232H500L514 252H640V320H0Z"],
    city: ["M0 206V160H40V120H86V178H112V92H158V170H196V134H240V188H282V110H322V160H372V84H418V176H452V128H500V166H536V104H586V150H640V320H0Z", "M0 246V214H56V236H118V200H176V240H250V216H318V244H394V206H452V238H520V212H584V234H640V320H0Z"],
    dunes: ["M0 210Q90 130 190 196Q270 150 360 204Q470 118 640 200V320H0Z", "M0 262Q130 184 270 250Q400 196 520 246Q590 222 640 240V320H0Z"],
    pines: [closed("M0 206H640") + repeat(17, (i) => tree(14 + i * 39, 214 - (i % 3) * 5, 62 + ((i * 29) % 44))).join(""), closed("M0 250H640") + repeat(12, (i) => tree(30 + i * 55, 266 - (i % 2) * 6, 74 + ((i * 37) % 40))).join("")],
    sea: ["M0 214H640V320H0Z", "M0 258Q40 250 80 258T160 258T240 258T320 258T400 258T480 258T560 258T640 258V320H0Z"],
    crystals: [repeat(11, (i) => { const x = i * 62, h = 70 + ((i * 47) % 84); return `M${x - 26} 236L${x - 14} ${236 - h * 0.8}L${x + 4} ${236 - h}L${x + 24} ${236 - h * 0.7}L${x + 34} 236Z`; }).join("") + "M0 226H640V320H0Z", repeat(9, (i) => { const x = 20 + i * 76, h = 40 + ((i * 53) % 50); return `M${x - 30} 268L${x - 20} ${268 - h * 0.7}L${x} ${268 - h}L${x + 18} ${268 - h * 0.6}L${x + 30} 268Z`; }).join("") + "M0 258H640V320H0Z"],
    castle: ["M0 222L90 204L104 204V128H98V114H108V120H118V114H128V120H138V114H148V128H142V164H168V96H160V80H172V88H184V80H198V88H210V80H222V96H214V164H240V128H234V114H244V120H254V114H264V120H274V114H284V128H278V204L420 218L640 196V320H0Z", HILLS[1]],
    grid: ["M0 206L40 186L80 200L140 150L190 194L240 172L300 204L400 206L460 168L510 196L570 152L640 200V320H0Z", "M0 214H640V320H0Z"],
    mushrooms: [closed("M0 222Q160 196 320 216T640 204") + repeat(7, (i) => { const x = 36 + i * 96, h = 56 + ((i * 41) % 62), r = 34 + ((i * 17) % 18); return `M${x - 7} 226V${226 - h}H${x - r}Q${x - r * 0.9} ${226 - h - r * 1.25} ${x} ${226 - h - r * 1.25}Q${x + r * 0.9} ${226 - h - r * 1.25} ${x + r} ${226 - h}H${x + 7}V226Z`; }).join(""), HILLS[1]],
    acacia: [closed("M0 222H640") + [[84, 78, 58], [250, 58, 42], [470, 88, 64], [598, 60, 44]].map(([x, h, r]) => `M${x - 5} 224L${x - 3} ${224 - h}H${x - r}Q${x - r * 0.7} ${206 - h} ${x} ${200 - h}Q${x + r * 0.7} ${206 - h} ${x + r} ${224 - h}H${x + 4}L${x + 6} 224Z`).join(""), closed("M0 260Q160 244 320 256T640 248") + repeat(26, (i) => `M${i * 25} 262L${i * 25 + 5} ${238 - (i % 4) * 5}L${i * 25 + 10} 262Z`).join("")],
    volcano: ["M0 226L72 206L172 92L188 100L206 92L222 98L326 208L460 220L560 190L640 214V320H0Z", HILLS[1]],
    craters: ["M0 210Q120 184 260 204T520 196T640 206V320H0Z", "M0 250Q150 230 320 248T640 240V320H0Z"],
    temple: ["M0 226H52V216H64V206H276V216H288V226H640V320H0ZM62 126L170 78L278 126V138H62Z" + repeat(6, (i) => `M${74 + i * 35} 136H${91 + i * 35}V208H${74 + i * 35}Z`).join("") + [[420, 62], [470, 34], [520, 74], [572, 48]].map(([x, h]) => `M${x} ${228 - h}H${x + 16}V228H${x}Z`).join(""), HILLS[1]],
    kelp: [repeat(13, (i) => { const x = 10 + i * 51, h = 90 + ((i * 43) % 90); return `M${x - 7} 250Q${x + 15} ${250 - h * 0.3} ${x - 5} ${250 - h * 0.6}T${x + 4} ${250 - h}Q${x + 24} ${250 - h * 0.7} ${x + 6} ${250 - h * 0.5}T${x + 8} 250Z`; }).join("") + "M0 238Q160 216 320 234T640 224V320H0Z", repeat(9, (i) => { const x = 34 + i * 72, h = 50 + ((i * 31) % 54); return `M${x - 7} 276Q${x + 13} ${276 - h * 0.4} ${x} ${276 - h}Q${x + 22} ${276 - h * 0.4} ${x + 7} 276Z`; }).join("") + "M0 262Q160 246 320 260T640 252V320H0Z"],
  };
const LANTERNS = [[36, 60], [92, 128], [128, 34], [170, 96], [214, 152], [246, 58], [300, 112], [342, 30], [388, 140], [434, 74], [492, 36], [540, 118], [596, 66]];
const cloud = (x, y, s) => `M${x} ${y}q${2 * s} ${-13 * s} ${17 * s} ${-11 * s}q${9 * s} ${-19 * s} ${29 * s} ${-9 * s}q${16 * s} ${-6 * s} ${20 * s} ${9 * s}q${13 * s} 0 ${11 * s} ${11 * s}Z`;

function Behind({ scene, id }) {
  return (
    <>
      {scene.stars && STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.3 + (i % 4) * 0.17} />)}
      {scene.aurora && (
        <g fill="none" stroke={scene.aurora} strokeLinecap="round">
          <path d="M-20 92Q130 24 270 84T660 48" strokeWidth="34" opacity=".13" />
          <path d="M-20 112Q150 52 300 104T660 78" strokeWidth="13" opacity=".28" />
        </g>
      )}
      {scene.rays && (
        <g fill={scene.rays} opacity=".1">
          <path d="M90 0H150L70 320H-30ZM260 0H300L270 320H190ZM430 0H510L520 320H400Z" />
        </g>
      )}
      {scene.rainbow && (
        <g fill="none" strokeWidth="9" opacity=".6">
          {["#ff6f6f", "#ffb35c", "#ffe27a", "#7fd68a", "#6fb4ff", "#b08bff"].map((color, i) => (
            <circle key={color} cx="210" cy="246" r={196 - i * 9} stroke={color} />
          ))}
        </g>
      )}
      {scene.sun && <circle cx="196" cy="116" r="40" fill={scene.sun} opacity=".92" />}
      {scene.sun && scene.lines && repeat(4, (i) => <rect key={i} x="150" y={114 + i * 12} width="92" height={3 + i} fill={scene.sky[1]} />)}
      {scene.moon && (
        <>
          <circle cx="188" cy="88" r="30" fill={scene.moon} />
          <g fill={scene.sky[1]} opacity=".22">
            <circle cx="178" cy="80" r="7" />
            <circle cx="198" cy="96" r="5" />
            <circle cx="194" cy="74" r="3.5" />
          </g>
        </>
      )}
      {scene.moon2 && <circle cx="276" cy="54" r="15" fill={scene.moon2} />}
      {scene.earth && (
        <>
          <circle cx="190" cy="92" r="40" fill={scene.earth} />
          <path d="M160 76q18-16 34-10q4 12-8 16q-4 14-16 12q-12-6-10-18zM196 104q16-8 28 0q-4 16-20 22q-10-8-8-22z" fill="#7fd68a" />
          <path d="M190 52a40 40 0 0 1 0 80a52 52 0 0 0 0-80z" fill={scene.sky[0]} opacity=".45" />
        </>
      )}
      {scene.hole && (
        <g transform="rotate(-14 190 104)" fill="none" stroke={scene.hole}>
          <circle cx="190" cy="104" r="50" strokeWidth="10" opacity=".35" />
          <circle cx="190" cy="104" r="42" fill="#020205" strokeWidth="3" />
          <ellipse cx="190" cy="106" rx="104" ry="11" strokeWidth="5" opacity=".9" />
        </g>
      )}
      {scene.ring && (
        <g transform="rotate(-18 190 100)">
          <circle cx="190" cy="100" r="42" fill="#565d92" />
          <ellipse cx="190" cy="100" rx="82" ry="15" fill="none" stroke={scene.ring} strokeWidth="6" opacity=".85" />
          <path d="M148 100a42 42 0 0 1 84 0Z" fill="#6a72ab" />
        </g>
      )}
      {scene.comet && (
        <g transform="rotate(-24 300 70)">
          <defs>
            <linearGradient id={id + "-tail"}>
              <stop stopColor={scene.comet} />
              <stop offset="1" stopColor={scene.comet} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M296 61L470 70L296 79Z" fill={`url(#${id}-tail)`} opacity=".7" />
          <circle cx="296" cy="70" r="9" fill={scene.comet} />
        </g>
      )}
      {scene.clouds && (
        <g fill={scene.clouds} opacity=".72">
          <path className="drift" d={cloud(56, 88, 1.15) + cloud(300, 58, 0.85) + cloud(452, 100, 1.3) + cloud(226, 132, 0.7)} />
        </g>
      )}
      {scene.bolt && <path d="M250 60L214 120H236L210 176L268 104H244L272 60Z" fill={scene.bolt} />}
      {scene.balloons &&
        [[92, 74, 1], [262, 52, 0.7], [560, 66, 0.85]].map(([x, y, s], i) => (
          <g key={x} className="bob" style={{ animationDelay: -i * 2.3 + "s" }}>
            <g transform={`translate(${x} ${y}) scale(${s})`}>
              <path d="M-13 32L-7 46M13 32L7 46" stroke="#5a4a42" strokeWidth="1.6" />
              <path d="M-28 0a28 28 0 0 1 56 0q0 18-20 34h-16q-20-16-20-34z" fill={scene.balloons[i]} />
              <path d="M-10 0q0-28 10-28t10 28q0 18-6 34h-8q-6-16-6-34z" fill="#fff" opacity=".45" />
              <rect x="-7" y="44" width="14" height="10" rx="3" fill="#8a5f3c" />
            </g>
          </g>
        ))}
    </>
  );
}
function Scene({ scene }) {
  if (scene.id === STARTER.scene) return null;
  const { id, hills } = scene,
    land = LANDS[scene.land] || HILLS;
  return (
    <svg className="droidScene" viewBox="0 0 640 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={id + "-sky"} x2="0" y2="1">
          <stop stopColor={scene.sky[0]} />
          <stop offset=".8" stopColor={scene.sky[1]} />
        </linearGradient>
      </defs>
      <rect width="640" height="320" fill={`url(#${id}-sky)`} />
      <Behind scene={scene} id={id} />
      <path d={land[0]} fill={hills[0]} />
      {scene.land === "sea" && scene.sun && <path d="M150 222H242M164 234H230M176 246H218" stroke={scene.sun} strokeWidth="4" strokeLinecap="round" opacity=".6" />}
      {scene.land === "volcano" && <path d="M176 98q12 10 26 0l10 6l-12 26l6 30l-14-8l-6 26l-6-40l-10-12z" fill={scene.glow} />}
      {scene.land === "craters" && (
        <g fill="#0003">
          {[[80, 232, 34], [210, 222, 20], [330, 232, 40], [500, 220, 28], [592, 234, 20]].map(([x, y, r]) => (
            <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.26} />
          ))}
        </g>
      )}
      {scene.land === "mushrooms" && (
        <g fill="#fff" opacity=".3">
          {repeat(7, (i) => (
            <circle key={i} cx={28 + i * 96} cy={190 - ((i * 41) % 62) - 20} r="6" />
          ))}
        </g>
      )}
      {scene.bergs && <path d="M52 218L84 166L104 184L128 150L166 218ZM268 218L296 184L318 196L342 218ZM520 218L556 158L580 178L614 218Z" fill={scene.bergs} />}
      {scene.windows && WINDOWS.map(([x, y], i) => <rect key={i} x={x} y={y} width="6" height="8" fill={scene.windows[i % scene.windows.length]} opacity={0.35 + (i % 3) * 0.25} />)}
      {scene.glow && scene.land !== "volcano" && <path d={land[1]} fill="none" stroke={scene.glow} strokeWidth="7" opacity=".55" />}
      <path d={land[1]} fill={hills[1]} />
      {scene.lines && (
        <g stroke={scene.lines} strokeWidth="1.6" opacity=".65">
          {repeat(17, (i) => (
            <path key={i} d={`M320 150L${-640 + i * 120} 320`} clipPath={`url(#${id}-floor)`} />
          ))}
          {[214, 220, 229, 242, 261, 288].map((y) => (
            <path key={y} d={`M0 ${y}H640`} />
          ))}
          <clipPath id={id + "-floor"}>
            <rect y="214" width="640" height="106" />
          </clipPath>
        </g>
      )}
      {!scene.lines && <path d="M0 284H640V320H0Z" fill={hills[1]} />}
      {scene.lanterns &&
        repeat(13, (i) => (
          <g key={i} className="bob" style={{ animationDelay: -i * 0.9 + "s" }}>
            <circle cx={LANTERNS[i][0] + 6} cy={LANTERNS[i][1] + 8} r={13 + (i % 3) * 3} fill={scene.lanterns} opacity=".16" />
            <rect x={LANTERNS[i][0]} y={LANTERNS[i][1]} width="12" height="15" rx="4" fill={scene.lanterns} />
          </g>
        ))}
      {scene.rain && (
        <g className="rain" stroke={scene.rain} strokeWidth="1.8" strokeLinecap="round" opacity=".45">
          {repeat(54, (i) => (
            <path key={i} d={`M${(i * 407.9) % 660} ${((i * 149.3) % 400) - 80}l-5 17`} />
          ))}
        </g>
      )}
      {scene.flakes && STARS.map(([x, y], i) => <circle key={i} className="flake" cx={x} cy={y * 1.5} r={1.6 + (i % 4) * 0.7} fill={scene.flakes} opacity={0.35 + (i % 3) * 0.2} />)}
    </svg>
  );
}

export { Scene, LANDS };
