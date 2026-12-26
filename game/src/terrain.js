import { WORLD_SIZE, SALT_POOLS, clamp, groundHeight, mix, mulberry32, riverDistance, sampleBiome, shoreDistance, surfaceHeight } from './world.js';

export const FORESHORTEN = .55;
export const TERRAIN_MARGIN = 144;

const PALETTE = {
  ocean: [18, 102, 131], shelf: [27, 155, 164], shallow: [76, 199, 180], surf: [162, 217, 182],
  sand: [226, 190, 129], drySand: [205, 170, 108], grass: [123, 157, 65],
  darkGrass: [62, 118, 76], lightGrass: [176, 186, 81], rock: [149, 143, 118], cliff: [112, 109, 101],
  pine: [69, 119, 69], salt: [208, 162, 98], saltWhite: [241, 201, 132], fresh: [54, 161, 156]
};

function canvas(width, height) {
  const result = document.createElement('canvas');
  result.width = width;
  result.height = height;
  return result;
}

function writeColor(buffer, index, a, b, amount, light) {
  const t = clamp(amount, 0, 1);
  buffer[index] = mix(a[0], b[0], t) + light;
  buffer[index + 1] = mix(a[1], b[1], t) + light;
  buffer[index + 2] = mix(a[2], b[2], t) + light * .76;
  buffer[index + 3] = 255;
}

function paintSurface(world, ctx) {
  const half = WORLD_SIZE / 2;
  const image = ctx.createImageData(half, half);
  const data = image.data;
  const random = mulberry32(world.seed ^ 0x44f39d);
  const p = PALETTE;
  for (let iy = 0; iy < half; iy++) {
    const y = iy * 2;
    for (let ix = 0; ix < half; ix++) {
      const x = ix * 2;
      const index = (iy * half + ix) * 4;
      const coast = shoreDistance(world, x, y);
      const height = groundHeight(world, x, y);
      const grain = (random() - .5) * 12;
      const broad = Math.sin(x * .018 + y * .013) * .29 + Math.sin(x * .043 - y * .017) * .13 +
        Math.cos(y * .049 + x * .015) * .08;
      const fleck = Math.sin(x * .194 + Math.cos(y * .19) * 1.74) * Math.cos(y * .138 - x * .045) * 3;
      if (coast < 0) {
        const current = Math.sin(x * .031 + y * .038 + Math.sin(x * .016 - y * .009) * 2.7) *
          Math.cos(x * .022 - y * .033 + Math.sin(y * .019) * 2);
        const caustic = Math.max(0, current - .54) * Math.max(0, 1 + coast / 76) * 34;
        const light = grain * .34 + broad * 13 + caustic - y * .0045;
        if (coast < -48) writeColor(data, index, p.ocean, p.shelf, .9 + (coast + 48) / 175, light);
        else if (coast < -9) writeColor(data, index, p.shelf, p.shallow, (coast + 48) / 39, light);
        else writeColor(data, index, p.shallow, p.surf, (coast + 9) / 9, light + (coast > -2 ? 17 : 0));
        continue;
      }
      const river = riverDistance(world, x, y);
      if (river < 0) {
        writeColor(data, index, p.fresh, p.shallow, .5 + broad, 11 * Math.sin(y * .26 + x * .14) + grain);
        continue;
      }
      const sx = height - groundHeight(world, x + 5, y);
      const sy = height - groundHeight(world, x, y + 5);
      const slope = Math.hypot(sx, sy);
      const light = clamp((-sx - sy * .44) * 3.5, -28, 23) + grain + fleck;
      const strata = Math.sin(height * .57 + x * .016 + Math.sin(y * .047) * .6);
      if (river < 9 || (slope > 3.1 && height > 14)) {
        writeColor(data, index, p.cliff, p.rock, .43 + broad + strata * .24, light);
      } else if (coast < 15) {
        writeColor(data, index, p.sand, p.drySand, .16 + broad + (coast < 3 ? .38 : 0), light);
      } else if (x > 1490 && y > 1360) {
        const crests = Math.sin((y + x * .41) * .125 + Math.sin(x * .054 - y * .011) * 2.1);
        writeColor(data, index, p.salt, p.saltWhite, .46 + broad + crests * .11, light + Math.max(0, crests - .68) * 10);
      } else if (height > 76) {
        const slabs = Math.sin(x * .19 + y * .045 + broad * 4) * Math.sin(y * .083);
        writeColor(data, index, p.cliff, p.rock, .72 + broad * .66 + strata * .24 + slabs * .16, light + 17);
      } else if (x > 930 && x < 1390 && y > 1000 && y < 1420) {
        writeColor(data, index, p.pine, p.grass, .37 + broad, light + strata * 3);
      } else if (y < 900 && x > 800 && x < 1400) {
        const terraces = Math.sin(height * .66 + x * .013);
        writeColor(data, index, p.grass, p.lightGrass, .44 + broad + terraces * .18, light + Math.min(0, terraces + .7) * 28);
      } else if (coast < 30 && y < 755) {
        writeColor(data, index, p.cliff, p.rock, .5 + broad + strata * .2, light);
      } else {
        writeColor(data, index, p.darkGrass, p.grass, .73 + broad, light + 7);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

function traceWorldLine(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
}

function paintSaltPools(ctx) {
  const shades = [['#429c9f','#a7d9b1'],['#3196a6','#91d7bb'],['#588e8c','#c3dca9'],['#4ca5b5','#92dacc']];
  for (const [i, [x, y, r]] of SALT_POOLS.entries()) {
    const hex = radius => {
      ctx.beginPath();
      for (let j = 0; j < 6; j++) {
        const angle = Math.PI / 3 * j;
        const px = x + Math.cos(angle) * radius, py = y + Math.sin(angle) * radius * .82;
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    hex(r + 4);
    ctx.fillStyle = '#b78b60';
    ctx.fill();
    hex(r + 1);
    ctx.fillStyle = '#ead6a1';
    ctx.fill();
    hex(r - 4);
    const gradient = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    gradient.addColorStop(0, shades[i % 4][0]);
    gradient.addColorStop(.55, shades[i % 4][1]);
    gradient.addColorStop(1, '#d7e5b1');
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let j = 0; j < 26; j++) {
      const px = x + Math.sin(j * 738.4) * r, py = y + Math.sin(j * 92.7) * r;
      ctx.fillStyle = j % 3 ? '#f3f5c562' : '#fff2cfb0';
      ctx.fillRect(px, py, 2 + j % 10, 1.4);
    }
    ctx.restore();
    hex(r - 8);
    ctx.strokeStyle = '#eaf0c488';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function paintGroundDetails(world, ctx) {
  const random = mulberry32(world.seed ^ 13271);
  ctx.save();
  ctx.scale(.5, .5);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 11400; i++) {
    const x = random() * WORLD_SIZE, y = random() * WORLD_SIZE;
    const biome = sampleBiome(world, x, y);
    const colors = {
      meadow: ['#e3dc884a','#2e67433a','#c2cf7a6a'], pine: ['#c8cc8054','#2b5f475f','#98ad625f'],
      granite: ['#f2d5a085','#605f5965','#d9bf8c7a'], cliff: ['#f1d09a85','#715f5d75','#bfac8f8a'],
      beach: ['#ffdfaa7b','#b891676a','#ebc89168'], salt: ['#f7d99682','#af805867','#ffe8b381']
    }[biome];
    if (!colors) continue;
    const length = 2 + random() * (biome === 'granite' ? 21 : 11);
    ctx.strokeStyle = colors[i % 3];
    ctx.lineWidth = .8 + random() * 1.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length * .45, y - length * .22, x + length, y + Math.sin(i * 13.1) * length * .36);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9b990';
  ctx.strokeStyle = '#e5d3a5';
  ctx.lineWidth = 4;
  for (const [x, y, rx, ry] of [[1885,567,101,80],[455,1721,51,27],[1179,665,34,37],[481,582,66,52]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.lineWidth = 1.35;
    ctx.strokeStyle = '#92897785';
    for (let row = -ry; row < ry; row += 12) {
      traceWorldLine(ctx, [{ x: x - rx, y: y + row }, { x: x + rx, y: y + row - 12 }]);
      ctx.stroke();
      for (let col = -rx; col < rx; col += 19) {
        const shift = ((row + ry) % 24) * .7;
        traceWorldLine(ctx, [{ x: x + col + shift, y: y + row - (col + rx) / rx * 6 },
          { x: x + col + shift, y: y + row + 12 - (col + rx) / rx * 6 }]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  paintSaltPools(ctx);
  for (const road of world.roads) {
    if (road.kind === 'bridge') continue;
    const causeway = road.kind === 'causeway';
    const roadPaint = causeway ? [
      [40, '#9ea79392'], [30, '#b3bb9aa6'], [21, '#d4c2a2c9'], [14, '#b3a78b9c']
    ] : [[30, '#71684989'], [25, '#d5c39b'], [19, '#a49475'], [15, '#8b8674'], [9, '#96907a']];
    traceWorldLine(ctx, road.points);
    for (const [width, color] of roadPaint) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.setLineDash(causeway ? [6, 11] : [10, 13]);
    ctx.strokeStyle = causeway ? '#e5d5b470' : '#f9e4acbd';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function buildTerrainTiles(world) {
  const atlas = canvas(WORLD_SIZE / 2, WORLD_SIZE / 2);
  const atlasCtx = atlas.getContext('2d', { willReadFrequently: true });
  paintSurface(world, atlasCtx);
  paintGroundDetails(world, atlasCtx);
  const width = WORLD_SIZE, height = Math.ceil(WORLD_SIZE * FORESHORTEN + TERRAIN_MARGIN);
  const terrain = canvas(width, height);
  const ctx = terrain.getContext('2d');
  const result = ctx.createImageData(width, height);
  const pixels = new Uint32Array(result.data.buffer);
  const source = new Uint32Array(atlasCtx.getImageData(0, 0, atlas.width, atlas.height).data.buffer);
  pixels.fill(0xff795d18);
  for (let x = 0; x < width; x++) {
    let previous = 0;
    const col = x >> 1;
    for (let y = 0; y < WORLD_SIZE; y++) {
      const projected = Math.round(y * FORESHORTEN + TERRAIN_MARGIN - groundHeight(world, x, y));
      const pixel = source[(y >> 1) * atlas.width + col];
      if (projected < 0 || projected >= height) continue;
      for (let dy = Math.min(projected, previous + 1); dy <= projected; dy++) pixels[dy * width + x] = pixel;
      previous = projected;
    }
  }
  ctx.putImageData(result, 0, 0);
  return { terrain, atlas };
}

export function projectPoint(world, x, y, lift = 0, onGround = false) {
  const height = onGround ? groundHeight(world, x, y) : surfaceHeight(world, x, y);
  return { x, y: y * FORESHORTEN + TERRAIN_MARGIN - height - lift };
}
