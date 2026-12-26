import { mulberry32 } from './world.js';

const TAU = Math.PI * 2;
const INK = '#273f3b';

export function polygon(ctx, color, points, outline, width = 1) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function stroke(ctx, color, width, ...points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function oval(ctx, x, y, rx, ry, color, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(.05, rx), Math.max(.05, ry), rotation, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function roundRect(ctx, x, y, width, height, radius, color, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = color;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
}

export function groundShadow(ctx, x, y, rx, ry, strength = .35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(.15);
  ctx.scale(rx, ry);
  const shadow = ctx.createRadialGradient(0, 0, .08, 0, 0, 1);
  shadow.addColorStop(0, 'rgba(18,43,40,' + strength + ')');
  shadow.addColorStop(.61, 'rgba(25,54,47,' + strength * .61 + ')');
  shadow.addColorStop(1, '#25424000');
  oval(ctx, 0, 0, 1, 1, shadow);
  ctx.restore();
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const paint = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) paint.addColorStop(at, color);
  return paint;
}

function windowPane(ctx, x, y, w = 9, h = 11, shutters = true) {
  if (shutters) {
    ctx.fillStyle = '#52716a';
    ctx.fillRect(x - 3, y + 1, w + 6, h - 1);
  }
  ctx.fillStyle = '#f7db9f';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 3);
  ctx.fillStyle = '#2b535a';
  ctx.fillRect(x, y, w, h);
  polygon(ctx, '#6e9a96', [[x, y], [x + w, y], [x, y + h * .74]]);
  stroke(ctx, '#e5cba4', .75, [x + w * .5, y], [x + w * .5, y + h]);
  stroke(ctx, '#e5cba4', .75, [x, y + h * .49], [x + w, y + h * .49]);
}

function paintCottage(ctx, variant) {
  const colors = [
    ['#ffe0ac','#c6a27d','#b75a40','#df8954','#713e39'],
    ['#fff0c7','#d7b690','#a55246','#cf7761','#77433b'],
    ['#f3ce94','#b88b63','#8f4c40','#c17950','#653b37'],
    ['#f5e5b3','#a99d80','#537b78','#7fa29a','#3b5655']
  ][variant % 4];
  const [walls, side, roof, sun, trim] = colors;
  groundShadow(ctx, 18, 3, 56, 22, .49);
  polygon(ctx, '#a0916e', [[-31,-4],[24,-4],[45,-19],[44,-14],[22,3],[-34,3]]);
  polygon(ctx, walls, [[-29,-32],[22,-32],[22,-1],[-29,-1]], '#746956');
  polygon(ctx, side, [[22,-32],[42,-45],[42,-16],[22,-1]], '#756557');
  for (let i = 0; i < 3; i++) stroke(ctx, '#9e835464', 1, [-27 + i * 23,-5], [-20 + i * 22,-5]);
  const roofFace = [[-35,-30],[-22,-56],[23,-56],[29,-30]];
  polygon(ctx, sun, roofFace, trim, 2);
  polygon(ctx, roof, [[23,-56],[47,-45],[29,-30]]);
  polygon(ctx, trim, [[23,-56],[39,-52],[47,-45],[42,-42],[27,-51]]);
  ctx.save();
  polygon(ctx, null, roofFace);
  ctx.clip();
  for (let j = 0; j < 5; j++) {
    const y = -54 + j * 5.4;
    stroke(ctx, '#733c3668', 1, [-36,y],[32,y]);
    stroke(ctx, '#ffbb7c99', 1, [-36,y + 1.3],[32,y + 1.3]);
    for (let k = -32; k < 30; k += 5) stroke(ctx, '#7d49354d', .7, [k + j % 2 * 2,y],[k + j % 2 * 2 - .8,y + 5]);
  }
  ctx.restore();
  stroke(ctx, '#ffe0a3', 1.6, [-34,-31], [-22,-55], [23,-55]);
  polygon(ctx, '#d1a485', [[7,-55],[7,-66],[13,-69],[18,-67],[18,-55]]);
  polygon(ctx, '#f9d8a2', [[5,-65],[5,-68],[14,-71],[20,-68],[19,-65]]);
  polygon(ctx, '#8b6b52', [[8,-68],[14,-70],[17,-68],[12,-67]]);
  windowPane(ctx, -23, -25);
  windowPane(ctx, 8, -25, 8, 10);
  polygon(ctx, '#544d3d', [[-10,-2],[-10,-20],[-3,-22],[2,-19],[2,-2]]);
  stroke(ctx, '#b68558', 1.3, [-7,-2], [-7,-18], [-2,-19]);
  oval(ctx, -1, -10, 1, 1, '#f6ca6e');
  polygon(ctx, '#4d6863', [[28,-26],[37,-32],[37,-21],[28,-15]], '#e4bb8b');
  stroke(ctx, '#bb9d73', .9, [32.5,-29], [32.5,-18]);
  polygon(ctx, '#a6513c', [[-24,-12],[-12,-12],[-14,-9],[-23,-9]]);
  for (let i = 0; i < 6; i++) oval(ctx, -23 + i * 1.8, -13 - i % 2, 1.2, 1.3, i % 2 ? '#d97753' : '#e7b46b');
  if (variant % 2 === 0) {
    polygon(ctx, '#eed8a8', [[-11,-23],[5,-23],[10,-16],[-16,-16]], trim);
    for (let i = 0; i < 4; i++) polygon(ctx, '#ae6651', [[-11+i*4,-23],[-9+i*4,-23],[-13+i*6,-16],[-16+i*6,-16]]);
  }
}

function paintLighthouse(ctx, time) {
  groundShadow(ctx, 29, 11, 78, 27, .44);
  polygon(ctx, '#b1a38a', [[-29,-3],[20,-6],[32,4],[11,12],[-29,9],[-37,4]]);
  oval(ctx, 0, 1, 26, 10, '#d4c19b');
  const shaft = [[-17,2],[-11,-93],[12,-93],[19,2],[10,8],[-9,8]];
  ctx.save();
  polygon(ctx, '#f3e7bf', shaft);
  ctx.clip();
  for (const y of [-17,-49,-80]) {
    ctx.beginPath();
    ctx.moveTo(-21,y - 7);
    ctx.quadraticCurveTo(0,y + 3,22,y - 7);
    ctx.lineTo(23,y + 10);
    ctx.quadraticCurveTo(0,y + 18,-22,y + 10);
    ctx.closePath();
    ctx.fillStyle = '#b44b3d';
    ctx.fill();
    stroke(ctx, '#f28460', 1, [-16,y-3], [-6,y], [7,y], [19,y-3]);
  }
  ctx.fillStyle = gradient(ctx, -18,0,18,0,[[0,'#fff0bd74'],[.32,'#fff0af25'],[.74,'#603d3c33'],[1,'#493b435a']]);
  ctx.fillRect(-20,-95,42,107);
  ctx.restore();
  polygon(ctx, null, shaft, '#745f53', 1);
  for (const y of [-28,-60]) windowPane(ctx, 4, y, 5, 8, false);
  roundRect(ctx, -7, -11, 11, 17, 3, '#546565');
  stroke(ctx, '#f2ce91', .9, [-3,-8],[-3,4]);
  oval(ctx, 0, -90, 24, 8, '#743f38');
  oval(ctx, 0, -93, 24, 6.7, '#e3cd97');
  roundRect(ctx, -13, -114, 26, 21, 3, '#497478', '#713f37');
  const lamp = gradient(ctx,-11,0,12,0,[[0,'#d5b66c'],[.46,'#fff4be'],[.7,'#ffdd88'],[1,'#638b82']]);
  roundRect(ctx, -10, -112, 20, 16, 1, lamp);
  for (const x of [-12,-5,4,12]) stroke(ctx, '#783f35', 1.3,[x,-114],[x,-95]);
  for (const x of [-20,-13,-6,3,12,20]) stroke(ctx, '#795d47', 1, [x,-91],[x,-99]);
  stroke(ctx, '#725447', 1.3, [-22,-98],[-15,-95],[0,-93],[16,-95],[22,-98]);
  polygon(ctx, '#a1453b', [[-17,-112],[-8,-122],[0,-127],[8,-122],[17,-112],[12,-111],[-12,-111]]);
  polygon(ctx, '#e1845d', [[-17,-112],[-8,-122],[0,-127],[-2,-115]]);
  stroke(ctx, '#e7c778', 1.6,[0,-124],[0,-135]);
  oval(ctx, 0, -135, 2.3, 2.3, '#f6d988');
  oval(ctx, Math.sin(time * .7) * 5, -105, 4.4, 3.6, '#ffffd5');
}

function paintWindmill(ctx, variant, time) {
  groundShadow(ctx, 23, 4, 49, 16, .44);
  oval(ctx, 0, 4, 24, 8, '#a89c70');
  polygon(ctx, '#e5c896', [[-19,0],[-13,-58],[12,-59],[19,0],[8,6],[-7,6]], '#6d7059');
  polygon(ctx, '#b0956a', [[8,6],[5,-58],[12,-59],[19,0]]);
  for (let i = 0; i < 9; i++) {
    const y = -i * 6;
    stroke(ctx, '#8a7b5a65', 1, [-18 + i * .67,y],[1,y+3],[17-i*.55,y]);
    if (i % 2) stroke(ctx, '#8c765761', .9, [-4,y+2],[-5,y-3]);
  }
  polygon(ctx, '#834c36', [[-17,-55],[-14,-64],[-7,-72],[4,-76],[15,-66],[18,-56],[3,-53]]);
  polygon(ctx, '#d19b57', [[-17,-55],[-14,-64],[-7,-72],[4,-76],[2,-63],[-5,-56]]);
  polygon(ctx, '#574f3b', [[-8,3],[-8,-10],[-3,-15],[3,-13],[6,-8],[6,5]]);
  windowPane(ctx, 8, -35, 5, 8, false);
  ctx.save();
  ctx.translate(-6,-54);
  ctx.rotate(time * (.62 + variant * .1) + variant * .73);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    polygon(ctx, '#6d6346', [[-2,3],[-2,-53],[1,-54],[2,3]]);
    polygon(ctx, '#e0c28a', [[1,-15],[2,-53],[13,-51],[12,-19]], '#786748', 1.1);
    polygon(ctx, '#f6dea1', [[4,-21],[4,-50],[10,-49],[9,-22]]);
    for (let y = -47; y < -17; y += 6) stroke(ctx, '#a1845f', .85, [2,y],[12,y + 1]);
    stroke(ctx, '#987d56', .7,[7,-51],[6,-20]);
  }
  oval(ctx, 0, 0, 6, 6, '#725941');
  oval(ctx, -1, -1, 3.6, 3.6, '#d8ab68');
  ctx.restore();
}

function paintObservatory(ctx) {
  groundShadow(ctx, 53, 13, 134, 39, .6);
  oval(ctx, 0, 6, 66, 24, '#aba08c');
  oval(ctx, 0, 1, 63, 22, '#e0c796');
  const base = gradient(ctx,-57,0,59,0,[[0,'#faf1ce'],[.34,'#e8d4ad'],[.7,'#c0a481'],[1,'#8e8270']]);
  ctx.beginPath();
  ctx.moveTo(-56,-45);
  ctx.lineTo(56,-45);
  ctx.lineTo(56,-6);
  ctx.bezierCurveTo(52,20,-50,20,-56,-6);
  ctx.closePath();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.strokeStyle = '#817461';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const y of [-17,-6,3]) {
    ctx.beginPath();
    ctx.moveTo(-55,y-8);
    ctx.quadraticCurveTo(0,y+18,55,y-8);
    ctx.strokeStyle = '#82746275';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (const [x,y] of [[-44,-29],[-27,-23],[25,-23],[42,-29]]) windowPane(ctx,x,y,9,15,false);
  polygon(ctx, '#b4a082', [[-15,-21],[14,-21],[19,14],[-20,14]], '#9a8469');
  roundRect(ctx,-11,-25,22,37,6,'#514f45','#f5d9a3');
  roundRect(ctx,-7,-21,14,33,3,'#74644a','#aa8d5e');
  stroke(ctx,'#d3b67a',1,[0,-20],[0,10]);
  oval(ctx, 4, -3, 1.3, 1.3, '#eed98e');
  for (let i = 0; i < 4; i++) {
    const y = 13 + i * 3, w = 19 + i * 2;
    polygon(ctx, i % 2 ? '#b4a487' : '#e6d3a9', [[-w,y],[w,y],[w+2,y+3],[-w-2,y+3]]);
  }
  oval(ctx, 0,-47,61,18,'#7f693d');
  oval(ctx, 0,-51,60,16,'#deb866');
  const brass = gradient(ctx,-58,-97,54,-46,[[0,'#fbe6a4'],[.28,'#ebbb63'],[.43,'#f4cc70'],[.7,'#b37839'],[1,'#785036']]);
  ctx.beginPath();
  ctx.moveTo(-56,-53);
  ctx.bezierCurveTo(-53,-126,47,-131,56,-53);
  ctx.quadraticCurveTo(0,-22,-56,-53);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.strokeStyle = '#8a633c';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  for (const x of [-46,-34,-19,1,20,37,48]) {
    ctx.beginPath();
    ctx.moveTo(0,-107);
    ctx.quadraticCurveTo(x * 1.02,-88,x,-40 - Math.abs(x)*.25);
    ctx.strokeStyle = '#805c3d91';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1.5,-108);
    ctx.quadraticCurveTo(x * 1.02 + 2,-88,x + 2,-40 - Math.abs(x)*.25);
    ctx.strokeStyle = '#fff0ad7f';
    ctx.lineWidth = .8;
    ctx.stroke();
  }
  polygon(ctx,'#514b3b',[[-24,-65],[-26,-94],[-15,-109],[2,-112],[9,-93],[10,-67],[-4,-58]],'#f0ca74',3);
  ctx.save();
  ctx.translate(-3,-91);
  ctx.rotate(.67);
  roundRect(ctx,-58,-9,64,18,3,gradient(ctx,0,-9,0,9,[[0,'#eac881'],[.3,'#fbe0a1'],[.7,'#b18553'],[1,'#836344']]),'#554839');
  roundRect(ctx,-63,-12,10,24,3,'#aa7d49','#f0ca76');
  oval(ctx,-62,0,2.8,8,'#436a6c');
  stroke(ctx,'#87623c',2,[-24,-8],[-24,8]);
  roundRect(ctx,1,-6,13,12,2,'#725a43');
  ctx.restore();
  stroke(ctx,'#f5d585',2,[-53,-51],[-38,-44],[-18,-39],[8,-38],[34,-44],[53,-51]);
  for (let i = -48; i <= 48; i += 8) oval(ctx,i,-41 - Math.abs(i)*.19,1,1,'#765d41');
}

function paintPine(ctx, variant, cypress) {
  const random = mulberry32(83 + Math.floor(variant * 29));
  const crown = cypress ? 46 : 59;
  const lean = random() * 8 - 3;
  groundShadow(ctx, cypress ? 12 : 22, 4, cypress ? 28 : 37, 12, .47);
  stroke(ctx,'#685c43',cypress ? 3 : 4,[0,4],[lean,-crown * .72]);
  stroke(ctx,'#c2a46a',1,[-1,3],[lean-1,-25]);
  const greens = cypress ? ['#2c5d4c','#487c4f','#7e9852','#a0ae68'] :
    ['#235547','#387354','#598550','#89a15e'];
  for (let layer = 0; layer < 5; layer++) {
    const y = -10 - layer * 8.2;
    const span = (cypress ? 11 : 24) * (1 - layer * .15) * (.84 + random() * .25);
    const mid = lean * layer / 4;
    const top = y - (layer === 4 ? 19 : 15);
    polygon(ctx,greens[0],[[mid,top],[mid+span*.46,y-9],[mid+span,y-2],[mid+span*.63,y+1],
      [mid+span*.79,y+4],[mid+span*.31,y+4.9],[mid,y+8],[mid-span*.47,y+5],[mid-span,y+2],[mid-span*.53,y-5]]);
    polygon(ctx,greens[1],[[mid,top],[mid+span*.24,y-7],[mid+span*.58,y-3],[mid,y],[mid-span*.55,y+2],[mid-span*.91,y+1],[mid-span*.36,y-8]]);
    polygon(ctx,greens[2],[[mid-.2,top],[mid-span*.2,y-6],[mid-span*.71,y-.2],[mid-span*.48,y-5],[mid-span*.22,y-12]]);
    for (let i = 0; i < 7; i++) {
      const x = mid - span * random() * .76;
      const gy = y - random()*5 + 1;
      stroke(ctx,greens[i % 3 === 0 ? 3 : 2],.7,[x,gy],[x+1+random()*3,gy-1.7-random()*2]);
    }
  }
}

function paintRock(ctx, variant) {
  const tone = variant > .5;
  groundShadow(ctx, 8,3,24,10,.46);
  polygon(ctx,tone ? '#b1a285' : '#888b7e',[[-19,0],[-16,-9],[-4,-18],[10,-17],[19,-9],[22,-2],[10,5],[-11,5]],'#59685b');
  polygon(ctx,tone ? '#dcc399' : '#c0b79e',[[-16,-9],[-4,-18],[10,-17],[15,-10],[0,-8],[-6,-3]]);
  polygon(ctx,tone ? '#81745d' : '#596d69',[[0,-8],[15,-10],[19,-9],[22,-2],[10,5],[0,3]]);
  stroke(ctx,'#fff0b66f',.85,[-15,-9],[-4,-16],[8,-16]);
  stroke(ctx,'#ddd2aa6e',.75,[0,-6],[8,-9],[16,-7]);
  stroke(ctx,'#687556',1,[-15,1],[-4,0],[1,3]);
}

function paintFlowers(ctx, variant, reeds) {
  const random = mulberry32(1441 + Math.floor(variant * 15));
  groundShadow(ctx,4,1,16,6,.22);
  for (let i = 0; i < (reeds ? 10 : 13); i++) {
    const x = (random() - .5) * 24, y = (random() - .5) * 7;
    const h = 2 + random() * (reeds ? 10 : 5), tilt = 2 + random() * 3;
    stroke(ctx,reeds ? '#9f8954' : '#4f7848',1,[x,y],[x+tilt*.6,y-h*.65],[x+tilt,y-h]);
    if (i % 2) oval(ctx,x+tilt,y-h,reeds ? 1 : 1.65,reeds ? 1.9 : 1.35,
      reeds ? '#e2c684' : ['#eed889','#fff0c3','#d98b82'][i % 3]);
  }
}

function paintWall(ctx, variant) {
  ctx.rotate([-.12,.3,-.52][variant % 3]);
  groundShadow(ctx,8,4,43,8,.49);
  roundRect(ctx,-34,-10,68,13,2,'#877f69','#756d57');
  for (let i = 0; i < 12; i++) {
    const x = -34 + i * 5.7;
    polygon(ctx,i % 3 ? '#c2b18d' : '#ddd0a1',[[x,-10],[x+5,-12],[x+6,-8],[x+3,-6],[x,-6]]);
    stroke(ctx,'#584f4a7a',.7,[x+1,-6],[x+1,-2],[x+4,-1],[x+5,3]);
  }
  stroke(ctx,'#aa997d',.8,[-34,-3],[34,-3]);
}

function paintSolar(ctx) {
  groundShadow(ctx,10,7,29,11,.51);
  stroke(ctx,'#5d6660',2.4,[-17,5],[-15,-11]);
  stroke(ctx,'#6c6f60',2.4,[15,5],[15,-12]);
  const face = [[-23,0],[-18,-20],[18,-23],[24,-6]];
  polygon(ctx,'#315d70',face,'#e1d6ac',1.4);
  polygon(ctx,'#497f88',[[-21,-2],[-16,-18],[16,-21],[19,-19]]);
  for (let i = 1; i < 5; i++) stroke(ctx,'#91abb1c7',.7,[-23+i*9.4,-i*1.2],[-18+i*7.2,-20-i*.6]);
  for (const i of [1,2]) stroke(ctx,'#a2b8b6b5',.6,[-23+i*1.7,-i*6.6],[24-i*2,-6-i*5.7]);
  stroke(ctx,'#a48e67',2,[12,5],[-17,5]);
}

function paintCamp(ctx, variant) {
  groundShadow(ctx,8,4,36,13,.44);
  polygon(ctx,variant ? '#d2a54d' : '#bf633e',[[-29,1],[-14,-24],[12,-27],[31,-4],[19,5],[-16,8]],'#5e5f45');
  polygon(ctx,'#ecb46f',[[-29,1],[-14,-24],[12,-27],[-9,-2]]);
  polygon(ctx,'#575941',[[-11,-1],[11,-23],[18,1]]);
  stroke(ctx,'#f4d39c',1,[-27,1],[-13,-23],[12,-26]);
  stroke(ctx,'#d1c798',.9,[12,-26],[32,6]);
  stroke(ctx,'#d1c798',.9,[-14,-23],[-34,6]);
  oval(ctx,-19,10,8,4,'#786c51');
  oval(ctx,-19,9,4.4,2.5,'#e2934d');
  polygon(ctx,'#ffd487',[[-22,9],[-21,4],[-19,5],[-17,1],[-16,9]]);
}

function paintDepot(ctx) {
  groundShadow(ctx,7,4,25,9,.44);
  for (const [x,y] of [[-13,0],[7,2],[-1,-13]]) {
    polygon(ctx,'#bd8b50',[[x-10,y-12],[x+7,y-12],[x+7,y+2],[x-10,y+2]],'#775c42');
    polygon(ctx,'#dfb677',[[x-10,y-12],[x-5,y-18],[x+11,y-18],[x+7,y-12]],'#967348');
    polygon(ctx,'#8e6945',[[x+7,y-12],[x+11,y-18],[x+11,y-4],[x+7,y+2]]);
    stroke(ctx,'#e4b875',1,[x-8,y-10],[x+5,y],[x-8,y]);
  }
}

const staticPainters = {
  cottage: paintCottage, observatory: paintObservatory,
  pine: (ctx, v) => paintPine(ctx,v,false), cypress: (ctx, v) => paintPine(ctx,v,true),
  rock: paintRock, flowers: (ctx,v) => paintFlowers(ctx,v,false), reeds: (ctx,v) => paintFlowers(ctx,v,true),
  wall: paintWall, solar: paintSolar, camp: paintCamp, depot: paintDepot
};

export function createSceneryPainter() {
  const cache = new Map();
  return (ctx, object, time) => {
    if (object.type === 'lighthouse') return paintLighthouse(ctx, time);
    if (object.type === 'windmill') return paintWindmill(ctx, object.variant, time);
    const painter = staticPainters[object.type];
    if (!painter) return;
    const variable = ['pine','cypress','flowers','reeds','rock'].includes(object.type);
    const variant = variable ? Math.floor(object.variant * 8) / 8 : object.variant;
    const key = object.type + variant;
    if (!cache.has(key)) {
      const sprite = document.createElement('canvas');
      sprite.width = 520;
      sprite.height = 330;
      const art = sprite.getContext('2d');
      art.translate(180, 254);
      art.scale(2, 2);
      art.lineJoin = 'round';
      painter(art, variant);
      cache.set(key, sprite);
    }
    ctx.drawImage(cache.get(key), -90, -127, 260, 165);
  };
}

export function paintBoat(ctx, variant, time) {
  ctx.translate(0, Math.sin(time * 1.5 + variant) * 1.4);
  ctx.rotate(Math.sin(time * 1.06 + variant) * .04 + (variant % 2 ? -.22 : .14));
  groundShadow(ctx,8,7,35,11,.36);
  oval(ctx,-1,1,26,7,'#c9f3d873');
  polygon(ctx,'#eee0b3',[[-28,-3],[-17,-10],[12,-10],[30,-2],[21,6],[-11,8],[-24,3]],'#3f6c6a');
  polygon(ctx,['#b74742','#d6a650','#3c7280','#9c593d'][variant % 4],[[-25,0],[-12,3],[21,2],[29,-1],[21,5],[-11,8],[-23,4]]);
  polygon(ctx,'#927654',[[-21,-3],[-14,-7],[10,-7],[23,-2],[11,1],[-12,0]]);
  stroke(ctx,'#dace9f',.9,[-19,-3],[19,-3]);
  stroke(ctx,'#524f3d',2,[1,1],[1,-47]);
  polygon(ctx,'#f7eac3',[[0,-44],[-19,-7],[-1,-10]],'#d3c7a2',.75);
  polygon(ctx,'#c9c4a1',[[-1,-40],[-4,-17],[-18,-8],[-2,-10]]);
  polygon(ctx,variant % 2 ? '#df9a72' : '#f3d7a3',[[3,-36],[20,-10],[3,-11]],'#d9c69d',.7);
  stroke(ctx,'#f6d49e',1,[-4,-10],[10,-11]);
  polygon(ctx,'#b45746',[[1,-47],[12,-46],[8,-43],[1,-43]]);
  stroke(ctx,'#164e5161',.75,[22,1],[38,5],[50,4]);
}

export function paintCrane(ctx, time) {
  const swing = Math.cos(time * .52) * 29;
  groundShadow(ctx,19,5,50,17,.51);
  polygon(ctx,'#837562',[[-13,2],[4,-3],[23,3],[7,10],[-10,8]],'#5d6050');
  const top = [-3,-59], tip = [42 + swing,-57 + swing * .16];
  stroke(ctx,'#75583c',10,[-5,2],top);
  stroke(ctx,'#e0ae54',6,[-7,0],[-5,-60]);
  stroke(ctx,'#f1c274',1.5,[-9,0],[-7,-60]);
  stroke(ctx,'#7c6345',2.5,[4,3],[0,-61]);
  for (let i = 0; i < 5; i++) stroke(ctx,'#bb924e',1.5,[-9,-9-i*10],[2,-16-i*10]);
  stroke(ctx,'#8b6240',5,[-21,-51],top,tip);
  stroke(ctx,'#ebba62',3,[-19,-52],[-5,-61],[tip[0],tip[1]-1]);
  stroke(ctx,'#b0834b',1,[-1,-67],[tip[0],tip[1]-1],[tip[0],tip[1]+31]);
  stroke(ctx,'#7a593e',1.7,[tip[0],tip[1]+31],[tip[0]+3,tip[1]+34],[tip[0]+5,tip[1]+32]);
  roundRect(ctx,-18,-51,16,10,2,'#c78c47','#9f7547');
}
