import type { Option } from './types';

/**
 * Ilustrações próprias do Larica, em SVG.
 * Só desenham a composição escolhida; nenhum preço é calculado aqui.
 */
const INK = '#2a1308';
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const norm = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DEFAULT_BURGER = ['Alface', 'Tomate', 'Cebola', 'Molho'];

type ArtProps = { tipo: 'HAMBURGUER' | 'PIZZA'; nome: string; all?: Option[] | undefined; selected: Option[]; muted?: boolean; className?: string; title?: string; decorative?: boolean };

export function FoodArt({ tipo, nome, all, selected, muted = false, className = '', title, decorative = false }: ArtProps) {
  const label = title ?? (tipo === 'PIZZA' ? 'Ilustração da pizza montada' : 'Ilustração do hambúrguer montado');
  const content = tipo === 'PIZZA' ? <PizzaShape selected={selected} /> : <BurgerShape nome={nome} all={all} selected={selected} />;
  return <svg className={`food-art ${muted ? 'food-art-muted' : ''} ${className}`} viewBox="0 0 220 200" {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}>{content}</svg>;
}

type Layer = { h: number; draw: (y: number) => JSX.Element; key: string };

function BurgerShape({ nome, all, selected }: { nome: string; all?: Option[] | undefined; selected: Option[] }) {
  const groupOf = (grupo: string) => selected.filter(o => o.grupo === grupo).map(o => norm(o.nome));
  const ingredients = (all?.filter(o => o.grupo === 'ingrediente').map(o => o.nome) ?? DEFAULT_BURGER)
    .filter(name => !selected.some(o => o.grupo === 'ingrediente' && norm(o.nome) === norm(name)))
    .map(norm);
  const extras = groupOf('adicional');
  const brioche = groupOf('pao').includes('brioche');
  const ponto = groupOf('ponto')[0] ?? 'ao ponto';
  const patties = norm(nome).includes('duplo') ? 2 : 1;
  const special = ingredients.includes('molho especial');

  const meat = ponto.startsWith('mal') ? '#8a3a1c' : ponto.startsWith('bem') ? '#4a1f0e' : '#6b2a12';
  const bun = brioche ? '#d97a22' : '#f0a742';
  const bunLight = brioche ? '#f0a35a' : '#ffd28a';

  const layers: Layer[] = [];
  layers.push({ key: 'base', h: 24, draw: y => <path {...S} fill={bun} d={`M34 ${y} H186 Q188 ${y + 22} 168 ${y + 24} H52 Q32 ${y + 22} 34 ${y} Z`} /> });
  for (let i = 0; i < patties; i += 1) {
    layers.push({ key: `carne${i}`, h: 22, draw: y => <g><rect {...S} x="28" y={y} width="164" height="22" rx="11" fill={meat} /><path d={`M48 ${y + 8} h14 M86 ${y + 12} h18 M128 ${y + 8} h16 M162 ${y + 13} h10`} stroke="#00000033" strokeWidth="3" strokeLinecap="round" /></g> });
    if (i === 0 && extras.includes('queijo')) layers.push({ key: 'queijo', h: 7, draw: y => <path {...S} fill="#fbbf24" d={`M26 ${y} H194 L190 ${y + 7} L176 ${y + 7} L168 ${y + 20} L160 ${y + 7} L110 ${y + 7} L102 ${y + 22} L94 ${y + 7} L62 ${y + 7} L54 ${y + 17} L46 ${y + 7} L30 ${y + 7} Z`} /> });
  }
  if (extras.includes('bacon')) layers.push({ key: 'bacon', h: 12, draw: y => <g><path {...S} fill="#c2412d" d={`M30 ${y + 6} q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t12 0 v6 q-12 8 -24 0 t-24 0 t-24 0 t-24 0 t-24 0 t-24 0 t-12 0 Z`} /><path d={`M40 ${y + 8} q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0`} fill="none" stroke="#f5b3a6" strokeWidth="2.5" /></g> });
  if (extras.includes('ovo')) layers.push({ key: 'ovo', h: 14, draw: y => <g><path {...S} fill="#fffaf0" d={`M44 ${y + 12} Q46 ${y} 80 ${y + 2} Q110 ${y - 4} 140 ${y + 2} Q176 ${y} 178 ${y + 12} Z`} /><ellipse {...S} cx="112" cy={y + 6} rx="16" ry="7" fill="#f59e0b" /></g> });
  if (ingredients.includes('cebola')) layers.push({ key: 'cebola', h: 8, draw: y => <g>{[56, 92, 128, 164].map(x => <ellipse key={x} {...S} cx={x} cy={y + 4} rx="17" ry="5" fill="#f3e8ff" />)}</g> });
  if (ingredients.includes('picles')) layers.push({ key: 'picles', h: 9, draw: y => <g>{[60, 98, 136, 172].map(x => <g key={x}><ellipse {...S} cx={x} cy={y + 4} rx="15" ry="5.5" fill="#7cab3a" /><circle cx={x - 4} cy={y + 4} r="1.6" fill="#e4f2c4" /><circle cx={x + 5} cy={y + 3} r="1.6" fill="#e4f2c4" /></g>)}</g> });
  if (ingredients.includes('tomate')) layers.push({ key: 'tomate', h: 10, draw: y => <g>{[52, 96, 140, 172].map(x => <g key={x}><rect {...S} x={x - 22} y={y} width="44" height="10" rx="5" fill="#e5483b" /><circle cx={x - 8} cy={y + 5} r="1.8" fill="#ffd2c8" /><circle cx={x + 8} cy={y + 5} r="1.8" fill="#ffd2c8" /></g>)}</g> });
  if (ingredients.includes('alface')) layers.push({ key: 'alface', h: 10, draw: y => <path {...S} fill="#4caf50" d={`M18 ${y} H202 V${y + 3} q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 q-9 12 -18 0 Z`} /> });
  if (ingredients.includes('molho') || special) layers.push({ key: 'molho', h: 4, draw: y => <path {...S} fill={special ? '#f08a24' : '#f3d6a0'} d={`M36 ${y} H184 V${y + 4} H150 q-4 10 -8 0 H96 q-4 12 -8 0 H62 q-4 8 -8 0 H36 Z`} /> });
  layers.push({ key: 'topo', h: 52, draw: y => <g><path {...S} fill={bun} d={`M30 ${y + 52} Q26 ${y + 4} 110 ${y} Q194 ${y + 4} 190 ${y + 52} Z`} /><path d={`M60 ${y + 18} Q84 ${y + 8} 108 ${y + 9}`} fill="none" stroke={bunLight} strokeWidth="6" strokeLinecap="round" />{brioche ? <path d={`M44 ${y + 44} Q110 ${y + 50} 176 ${y + 44}`} fill="none" stroke="#00000022" strokeWidth="3" /> : [[70, 24], [96, 18], [124, 20], [150, 28], [84, 36], [116, 34], [142, 40], [62, 42]].map(([x = 0, dy = 0]) => <ellipse key={`${x}-${dy}`} cx={x} cy={y + dy} rx="4.5" ry="2.4" fill="#fff6dc" stroke={INK} strokeWidth="1.5" transform={`rotate(${(x % 3) * 15 - 15} ${x} ${y + dy})`} />)}</g> });

  const total = layers.reduce((sum, layer) => sum + layer.h, 0);
  let cursor = 100 + total / 2 + 6;
  const drawn = layers.map(layer => { cursor -= layer.h; return <g key={layer.key} className="art-layer">{layer.draw(cursor)}</g>; });
  return <g>
    <ellipse cx="110" cy={100 + total / 2 + 16} rx="92" ry="9" fill="#2a130822" />
    {drawn}
  </g>;
}

type Dot = [number, number];
const LEFT: Dot[] = [[-44, -38], [-58, 4], [-36, 40], [-20, -8], [-18, 62], [-64, -22], [-30, 18], [-50, 54], [-12, -54], [-26, -30]];
const RIGHT: Dot[] = LEFT.map(([x, y]) => [-x, -y * 0.92 + 4]);

function Topping({ flavor, x, y, i }: { flavor: string; x: number; y: number; i: number }) {
  const f = norm(flavor);
  if (f.includes('calabresa')) return <g><circle {...S} strokeWidth={2.5} cx={x} cy={y} r="10" fill="#b8402e" /><circle cx={x - 3} cy={y - 2} r="2" fill="#f2b2a3" /><circle cx={x + 4} cy={y + 3} r="1.8" fill="#f2b2a3" /></g>;
  if (f.includes('frango')) return <g><path {...S} strokeWidth={2.5} fill="#e9bf7f" d={`M${x - 9} ${y + 2} q3 -9 10 -6 q8 -2 8 6 q-4 7 -10 5 q-7 2 -8 -5 Z`} />{i % 2 === 0 && <circle cx={x + 8} cy={y + 8} r="5" fill="#fffaf0" stroke={INK} strokeWidth="2" />}</g>;
  if (f.includes('queijo')) return <circle {...S} strokeWidth={2.5} cx={x} cy={y} r={i % 3 === 0 ? 9 : 7} fill={['#fff3c4', '#f8c64a', '#ffe8a3', '#f6a93b'][i % 4]} />;
  if (f.includes('portuguesa')) return i % 2 ? <circle {...S} strokeWidth={2.5} cx={x} cy={y} r="5" fill="#2a1308" /> : <g><circle {...S} strokeWidth={2.5} cx={x} cy={y} r="9" fill="#fffaf0" /><circle cx={x} cy={y} r="4" fill="#f59e0b" /></g>;
  if (i % 3 === 0) return <path {...S} strokeWidth={2.5} fill="#3f9b4a" d={`M${x - 8} ${y} q8 -10 16 0 q-8 10 -16 0 Z`} />;
  return i % 3 === 1 ? <circle {...S} strokeWidth={2.5} cx={x} cy={y} r="9" fill="#fffaf0" /> : <circle {...S} strokeWidth={2.5} cx={x} cy={y} r="8" fill="#e5483b" />;
}

function PizzaShape({ selected }: { selected: Option[] }) {
  const flavors = selected.filter(o => o.grupo === 'sabor').map(o => o.nome);
  const size = selected.find(o => o.grupo === 'tamanho')?.nome ?? 'G';
  const stuffed = selected.some(o => o.grupo === 'borda' && norm(o.nome).includes('catupiry'));
  const extras = selected.filter(o => o.grupo === 'adicional').map(o => norm(o.nome));
  const scale = size === 'P' ? 0.78 : size === 'M' ? 0.9 : 1;
  const left = flavors[0];
  const right = flavors[1] ?? flavors[0];
  return <g transform={`translate(110 100) scale(${scale})`}>
    <ellipse cx="0" cy="92" rx="80" ry="8" fill="#2a130822" />
    <circle {...S} r="88" fill="#e9a645" />
    {stuffed && <circle r="80" fill="none" stroke="#fffaf0" strokeWidth="7" strokeDasharray="10 7" />}
    <circle {...S} r="74" fill="#d9472b" />
    <path {...S} strokeWidth={2.5} fill="#ffd36b" d="M0 -68 C30 -70 58 -46 64 -18 C72 14 56 48 26 62 C-2 72 -38 64 -56 40 C-74 14 -68 -26 -46 -50 C-32 -64 -16 -68 0 -68 Z" />
    {left && LEFT.map(([x, y], i) => <Topping key={`l${i}`} flavor={left} x={x} y={y} i={i} />)}
    {right && RIGHT.map(([x, y], i) => <Topping key={`r${i}`} flavor={right} x={x} y={y} i={i + 1} />)}
    {flavors.length === 2 && <line x1="0" y1="-86" x2="0" y2="86" stroke={INK} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />}
    {extras.includes('bacon') && [[-30, -60], [40, -40], [-52, 26], [22, 50], [0, 6]].map(([x = 0, y = 0]) => <rect key={`b${x}`} {...S} strokeWidth={2} x={x - 7} y={y - 3} width="14" height="6" rx="3" fill="#c2412d" />)}
    {extras.includes('azeitona') && [[-8, -40], [46, 10], [-40, -4], [12, 30], [-24, 52]].map(([x = 0, y = 0]) => <circle key={`a${x}`} cx={x} cy={y} r="4.5" fill="none" stroke={INK} strokeWidth="3.5" />)}
    {extras.includes('cebola') && [[30, -14], [-14, 24], [54, 36], [-46, -44]].map(([x = 0, y = 0]) => <ellipse key={`c${x}`} cx={x} cy={y} rx="8" ry="4" fill="none" stroke="#9b6bcf" strokeWidth="3" />)}
  </g>;
}
