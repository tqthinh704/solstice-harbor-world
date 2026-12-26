export const WORLD_SIZE = 2400;
export const LANDMARKS = [
  { id: 'harbor', name: 'Harbor Town', x: 420, y: 1760, icon: 'anchor', core: { x: 447, y: 1760 } },
  { id: 'cape', name: 'Lighthouse Cape', x: 460, y: 560, icon: 'light', relay: { x: 523, y: 608 } },
  { id: 'ridge', name: 'Windmill Ridge', x: 1180, y: 620, icon: 'wind', relay: { x: 1165, y: 669 }, core: { x: 1090, y: 720 } },
  { id: 'pass', name: 'Pine Pass Bridge', x: 1180, y: 1320, icon: 'bridge', core: { x: 1067, y: 1282 } },
  { id: 'salt', name: 'Amber Salt Flats', x: 1920, y: 1680, icon: 'sun', core: { x: 1810, y: 1617 } },
  { id: 'sky', name: 'Sky Observatory', x: 1940, y: 520, icon: 'star', relay: { x: 1838, y: 600 } }
];

export function mulberry32(seed) {
  return function () {
    let value = seed += 0x6d2b79f5;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const smooth = t => t * t * (3 - 2 * t);
const point = ([x, y]) => ({ x, y });

const ISLANDS = [
  [434, 555, 278, 313, -.35], [654, 752, 305, 246, .25],
  [1004, 705, 387, 296, -.28], [1188, 696, 320, 263, .22],
  [1003, 1019, 272, 340, .23], [1140, 1258, 286, 323, -.27],
  [807, 1480, 326, 218, -.45], [535, 1638, 345, 241, -.32],
  [438, 1791, 291, 234, .29], [874, 1672, 241, 186, .3],
  [1930, 543, 332, 337, .18], [1742, 694, 229, 195, .27],
  [2011, 711, 216, 194, -.4], [1937, 1636, 365, 280, -.58],
  [2038, 1826, 286, 234, .31], [1780, 1754, 267, 205, -.42],
  [281, 1103, 100, 53, -.43], [136, 1160, 50, 26, -.45],
  [326, 1262, 62, 35, .32], [855, 2143, 142, 70, -.44],
  [950, 2231, 71, 34, -.4], [1532, 2028, 80, 43, .23],
  [2179, 1127, 109, 72, -.26], [2070, 1062, 47, 27, .2],
  [1526, 284, 101, 50, -.35], [1676, 204, 51, 26, .25]
].map(([x, y, rx, ry, a]) => ({ x, y, rx, ry, c: Math.cos(a), s: Math.sin(a) }));

const ROAD_DEFINITIONS = [
  ['harbor', 'overlook', 'road', [[420,1760],[512,1748],[588,1699],[652,1601],[733,1538],[834,1496]]],
  ['overlook', 'passWest', 'road', [[834,1496],[924,1471],[1005,1431],[1055,1368],[1090,1320]]],
  ['passWest', 'passEast', 'bridge', [[1090,1320],[1180,1320],[1262,1320]]],
  ['passWest', 'crossroads', 'road', [[1090,1320],[1069,1246],[1026,1178],[1004,1097],[1013,1011],[1028,916]]],
  ['crossroads', 'cape', 'road', [[1028,916],[948,869],[827,866],[733,841],[642,786],[582,710],[523,608],[460,560]]],
  ['crossroads', 'ridge', 'road', [[1028,916],[1105,858],[1129,798],[1090,720],[1165,669],[1180,620]]],
  ['ridge', 'summitWest', 'road', [[1180,620],[1261,661],[1337,718],[1403,743]]],
  ['summitWest', 'summitEast', 'bridge', [[1403,743],[1505,756],[1588,744],[1650,717]]],
  ['summitEast', 'sky', 'road', [[1650,717],[1711,738],[1783,733],[1845,690],[1871,640],[1838,600],[1857,550],[1940,520]]],
  ['passEast', 'bayWest', 'road', [[1262,1320],[1325,1369],[1346,1420],[1324,1474],[1360,1515]]],
  ['bayWest', 'bayEast', 'causeway', [[1360,1515],[1435,1525],[1515,1557],[1580,1586],[1655,1605],[1718,1614]]],
  ['bayEast', 'salt', 'road', [[1718,1614],[1810,1617],[1864,1641],[1920,1680]]],
  ['salt', 'testLoop', 'road', [[1920,1680],[2021,1650],[2117,1673],[2168,1737],[2136,1808]]],
  ['testLoop', 'salt', 'road', [[2136,1808],[2070,1840],[1987,1844],[1937,1811],[1910,1749],[1920,1680]]],
  ['harbor', 'harborLoop', 'road', [[420,1760],[366,1721],[373,1656],[439,1619],[514,1631],[588,1699]]]
];

export const STREAM = [[1251,1055],[1246,1101],[1234,1151],[1211,1204],[1177,1258],[1161,1297],
  [1172,1335],[1215,1380],[1281,1424],[1372,1465],[1450,1495]].map(point);
export const SALT_POOLS = [[1814,1530,48],[1891,1518,58],[1981,1536,52],[2062,1568,47],
  [1937,1590,38],[2030,1603,40],[2111,1585,30],[1783,1661,42],[1851,1715,41],[1823,1775,32]];

function smoothRoad(nodes) {
  const result = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[Math.max(0, i - 1)], b = nodes[i], c = nodes[i + 1], d = nodes[Math.min(nodes.length - 1, i + 2)];
    const steps = Math.ceil(distance(b, c) / 10);
    const curve = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      result.push({ x: curve(a.x, b.x, c.x, d.x, t), y: curve(a.y, b.y, c.y, d.y, t) });
    }
  }
  result.push(nodes.at(-1));
  return result;
}

function segmentProjection(x, y, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const fraction = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  const px = a.x + dx * fraction, py = a.y + dy * fraction;
  return { x: px, y: py, squared: (x - px) ** 2 + (y - py) ** 2, fraction, angle: Math.atan2(dy, dx) };
}

function streamDistance(x, y) {
  if (x < 1115 || x > 1500 || y < 1005 || y > 1545) return 100;
  let squared = 10000;
  for (let i = 1; i < STREAM.length; i++) squared = Math.min(squared, segmentProjection(x, y, STREAM[i - 1], STREAM[i]).squared);
  return Math.sqrt(squared);
}

const GRID = 5;
const STRIDE = WORLD_SIZE / GRID + 1;

export function createWorld(seed = 42) {
  const random = mulberry32(seed);
  const phase = random() * 12;
  const roads = ROAD_DEFINITIONS.map(([from, to, kind, nodes]) => ({ from, to, kind, points: smoothRoad(nodes.map(point)) }));
  const shore = new Float32Array(STRIDE ** 2);
  const elevation = new Float32Array(STRIDE ** 2);
  const freshWater = new Float32Array(STRIDE ** 2);
  const bridges = new Float32Array(STRIDE ** 2).fill(-1);
  const roadDistance = new Float32Array(STRIDE ** 2).fill(100);

  function headland(x, y, cx, cy, rx, ry) {
    return smooth(clamp(1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2, 0, 1));
  }
  for (let row = 0; row < STRIDE; row++) {
    for (let col = 0; col < STRIDE; col++) {
      const x = col * GRID, y = row * GRID, i = row * STRIDE + col;
      let edge = -550;
      for (const island of ISLANDS) {
        const dx = x - island.x, dy = y - island.y;
        if (Math.abs(dx) > island.rx + 290 || Math.abs(dy) > island.rx + 290) continue;
        const along = (dx * island.c + dy * island.s) / island.rx;
        const across = (-dx * island.s + dy * island.c) / island.ry;
        const next = (1 - Math.hypot(along, across)) * Math.min(island.rx, island.ry);
        const blend = Math.max(0, 54 - Math.abs(edge - next)) / 54;
        edge = Math.max(edge, next) + blend * blend * 13.5;
      }
      edge += Math.sin(x * .018 + y * .008 + phase) * 13 + Math.cos(y * .028 - x * .011) * 7 +
        Math.sin(x * .073 + y * .052) * 2.9 + Math.cos(y * .11 - x * .09) * 1.6;
      const harborBasin = (Math.hypot((x - 402) / 245, (y - 2015) / 177) - 1) * 155;
      const harborInlet = (Math.hypot((x - 177) / 151, (y - 1798) / 81) - 1) * 77;
      edge = Math.min(edge, harborBasin, harborInlet);
      const cape = headland(x, y, 450, 548, 335, 340);
      const ridge = headland(x, y, 1138, 643, 365, 305);
      const pine = headland(x, y, 1116, 1222, 326, 358);
      const summit = headland(x, y, 1910, 525, 369, 295);
      const shoreRise = smooth(clamp(edge / 45, 0, 1));
      let height = (9 + cape * 46 + ridge * 61 + pine * 47 + summit * 128 +
        Math.sin(x * .021 + y * .013) * 3 + Math.cos(y * .025) * 2.4) * shoreRise;
      if (summit > .12) height += Math.sin(height * .47) * 2.9;
      const river = streamDistance(x, y);
      const riverWidth = 11 + clamp((y - 1120) / 330, 0, 1) * 8;
      if (river < riverWidth + 34 && edge > 0) {
        const ravine = smooth(clamp(1 - (river - riverWidth) / 34, 0, 1));
        const waterHeight = y < 1253 ? 24 : Math.max(0, (1450 - y) * .046);
        height = mix(height, Math.min(height, waterHeight), ravine);
      }
      shore[i] = edge;
      elevation[i] = height;
      freshWater[i] = river - riverWidth;
    }
  }

  for (const road of roads) {
    for (const p of road.points) {
      const col = Math.round(p.x / GRID), row = Math.round(p.y / GRID);
      for (let dy = -8; dy <= 8; dy++) {
        for (let dx = -8; dx <= 8; dx++) {
          const i = (row + dy) * STRIDE + col + dx;
          const d = Math.hypot(p.x - (col + dx) * GRID, p.y - (row + dy) * GRID);
          if (d < roadDistance[i]) roadDistance[i] = d;
          if (road.kind === 'bridge' && d < 14) {
            const rise = road.from === 'passWest' ? 48 - (p.x - 1090) * .095 : 12;
            bridges[i] = Math.max(elevation[i], rise);
          }
          if (road.kind === 'causeway' && d < 13 && shore[i] > -22) bridges[i] = Math.max(elevation[i], 4);
        }
      }
    }
  }

  const world = { seed, phase, roads, shore, elevation, freshWater, bridges, roadDistance, scenery: [] };
  installLandmarks(world);
  plantLandscape(world, random);
  return world;
}

function gridSample(values, x, y) {
  const col = clamp(x / GRID, 0, STRIDE - 1.001), row = clamp(y / GRID, 0, STRIDE - 1.001);
  const ix = Math.floor(col), iy = Math.floor(row);
  const i = iy * STRIDE + ix;
  return mix(mix(values[i], values[i + 1], col - ix), mix(values[i + STRIDE], values[i + STRIDE + 1], col - ix), row - iy);
}

export const shoreDistance = (world, x, y) => gridSample(world.shore, x, y);
export const groundHeight = (world, x, y) => gridSample(world.elevation, x, y);
export const surfaceHeight = (world, x, y) => Math.max(groundHeight(world, x, y), gridSample(world.bridges, x, y));
export const riverDistance = (world, x, y) => gridSample(world.freshWater, x, y);
export const isRoad = (world, x, y) => gridSample(world.roadDistance, x, y) < 13;

export function isWater(world, x, y) {
  if (gridSample(world.bridges, x, y) > 2) return false;
  return shoreDistance(world, x, y) < 0 || riverDistance(world, x, y) < 0;
}

export function sampleBiome(world, x, y) {
  const coast = shoreDistance(world, x, y);
  if (coast < 0) return coast > -35 ? 'shallows' : 'ocean';
  if (riverDistance(world, x, y) < 0) return 'stream';
  if (x > 1490 && y > 1360) return coast < 13 ? 'beach' : 'salt';
  const h = groundHeight(world, x, y);
  if (h > 76) return 'granite';
  if (coast < 14) return 'beach';
  if (coast < 31 && (y < 790 || (x > 900 && y < 1435))) return 'cliff';
  if (x > 900 && x < 1390 && y > 1000 && y < 1440) return 'pine';
  return 'meadow';
}

function installLandmarks(world) {
  const add = (type, x, y, size = 1, variant = 0) => world.scenery.push({ type, x, y, size, variant });
  // Harbor terraces climb away from the working quay.
  add('dock', 375, 1861, 1.12);
  add('dock', 287, 1789, .72, 1);
  add('crane', 361, 1841, 1.04);
  add('boat', 400, 1926, 1.02, 0);
  add('boat', 333, 1896, .86, 1);
  add('boat', 250, 1818, .69, 2);
  add('boat', 528, 1969, .74, 3);
  add('boat', 154, 1663, .62, 2);
  for (const [x, y, scale, tone] of [[352,1729,1.12,0],[397,1694,.75,1],[456,1690,1.08,2],
    [494,1735,.76,0],[427,1814,1.03,1],[483,1811,.9,2],[525,1786,.88,0],[527,1667,.9,2],
    [339,1658,.78,0],[389,1612,.87,1],[459,1589,1.04,0],[493,1598,.63,2],[563,1648,.76,0],[576,1751,.9,1]]) {
    add('cottage', x, y, scale, tone);
  }
  add('depot', 459, 1799, .63);
  add('depot', 435, 1775, .51);
  add('cottage', 657, 1500, .68, 1);
  add('cottage', 690, 1458, .62, 0);

  add('lighthouse', 427, 545, 1.09);
  add('cottage', 495, 564, .95, 1);
  add('cottage', 407, 625, .68, 0);
  add('dock', 179, 584, .56, 1);
  add('boat', 154, 644, .66, 3);

  add('windmill', 1099, 592, .91, 1);
  add('windmill', 1158, 534, 1.09, 0);
  add('windmill', 1259, 602, 1.03, 2);
  add('cottage', 1242, 672, .72, 0);
  add('wall', 1136, 703, 1.4, 0);
  add('wall', 1244, 746, 1.3, 1);
  add('wall', 1059, 634, .94, 1);
  add('wall', 1269, 559, 1.1, 0);

  add('camp', 1050, 1280, 1.09);
  add('camp', 1277, 1281, .83, 1);
  add('waterfall', 1188, 1240, 1);
  add('wall', 1030, 1340, .53, 1);
  add('wall', 1312, 1375, .62, 2);

  for (const [x, y, size] of [[1777,1462,1],[1822,1449,1],[1868,1442,1],[1913,1434,1],
    [1776,1495,.84],[1821,1484,.84],[1867,1475,.84],[1739,1466,.75]]) add('solar', x, y, size);
  add('cottage', 1752, 1547, .83, 3);
  add('cottage', 1964, 1700, .9, 3);
  add('depot', 1792, 1584, .6);
  add('dock', 1608, 1654, .54, 1);
  add('boat', 1564, 1669, .8, 1);

  add('observatory', 1939, 517, 1.18);
  add('cottage', 2006, 577, .82, 3);
  add('cottage', 2018, 480, .72, 1);
  add('wall', 1882, 657, .94, 1);
  add('wall', 1999, 629, .88, 0);
  add('wall', 1807, 567, .74, 1);
  add('wall', 2039, 551, .8, 2);
  add('wall', 1781, 699, .85, 0);
}

function plantLandscape(world, random) {
  const crowd = world.scenery.slice();
  for (let i = 0; i < 4850; i++) {
    const x = 45 + random() * 2310, y = 185 + random() * 2050;
    const biome = sampleBiome(world, x, y);
    if (biome === 'ocean' || biome === 'shallows' || biome === 'stream' || isRoad(world, x, y)) continue;
    if (crowd.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < 35 ** 2) ||
      LANDMARKS.some(p => p.relay && distance(p.relay, { x, y }) < 36)) continue;
    if (Math.hypot(x - 834, y - 1510) < 53) continue;
    const grove = Math.sin(x * .018 + y * .009) + Math.cos(y * .032 - x * .007);
    const roll = random();
    let type;
    if (biome === 'pine') type = roll < .58 ? 'pine' : roll < .72 ? 'rock' : 'flowers';
    if (biome === 'meadow') type = roll < .12 ? 'pine' : roll < .31 && grove > -.25 ? 'cypress' :
      roll < .38 ? 'rock' : 'flowers';
    if (biome === 'granite' || biome === 'cliff') type = roll < .74 ? 'rock' : 'pine';
    if (biome === 'beach' || biome === 'salt') type = roll < .36 ? 'rock' : 'reeds';
    if ((type === 'flowers' || type === 'reeds') && roll > .9) continue;
    if (biome === 'salt' && SALT_POOLS.some(([px, py, r]) => Math.hypot(px - x, (py - y) * 1.2) < r + 5)) continue;
    let size = .45 + random() * .76;
    if (type === 'pine' && biome === 'pine') size *= 1.26;
    world.scenery.push({ type, x, y, size, variant: random() });
  }
  world.scenery.sort((a, b) => a.y - b.y);
}

export function nearestRoad(world, position, allowWater = true) {
  let nearest = { squared: Infinity };
  for (const road of world.roads) {
    for (let index = 0; index < road.points.length - 1; index++) {
      const p = segmentProjection(position.x, position.y, road.points[index], road.points[index + 1]);
      if (p.squared < nearest.squared && (allowWater || !isWater(world, p.x, p.y))) nearest = { ...p, road, index };
    }
  }
  return nearest;
}

export function buildRouteWaypoints(world, start, destination, allowWater = true) {
  const origin = nearestRoad(world, start);
  const target = nearestRoad(world, destination);
  if (!origin.road || !target.road || distance(start, destination) < 22) return [start, destination];
  if (origin.road === target.road) {
    const forward = origin.index <= target.index;
    const section = forward ? origin.road.points.slice(origin.index + 1, target.index + 1) :
      origin.road.points.slice(target.index + 1, origin.index + 1).reverse();
    return [start, origin, ...section, target, destination];
  }
  const graph = new Map();
  const connect = (from, to, points, kind) => {
    const length = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
    const weight = kind === 'causeway' && !allowWater ? length * 3 : length;
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from).push({ to, length: weight, points });
  };
  for (const { from, to, points, kind } of world.roads) {
    connect(from, to, points, kind);
    connect(to, from, points.toReversed(), kind);
  }
  connect('start', origin.road.from, [start, origin, ...origin.road.points.slice(0, origin.index + 1).reverse()], origin.road.kind);
  connect('start', origin.road.to, [start, origin, ...origin.road.points.slice(origin.index + 1)], origin.road.kind);
  connect(target.road.from, 'end', [...target.road.points.slice(0, target.index + 1), target, destination], target.road.kind);
  connect(target.road.to, 'end', [...target.road.points.slice(target.index + 1).reverse(), target, destination], target.road.kind);
  const queue = [{ node: 'start', length: 0, path: [] }];
  const seen = new Set();
  while (queue.length) {
    queue.sort((a, b) => b.length - a.length);
    const current = queue.pop();
    if (current.node === 'end') return current.path;
    if (seen.has(current.node)) continue;
    seen.add(current.node);
    for (const edge of graph.get(current.node) ?? []) {
      if (!seen.has(edge.to)) queue.push({ node: edge.to, length: current.length + edge.length, path: current.path.concat(edge.points) });
    }
  }
  return [start, destination];
}
