import { createSceneryPainter, groundShadow, oval, paintBoat, paintCrane, polygon, roundRect, stroke } from './art.js';
import { buildTerrainTiles, FORESHORTEN, projectPoint, TERRAIN_MARGIN } from './terrain.js';
import { clamp, distance, groundHeight, mix, mulberry32, shoreDistance, surfaceHeight, WORLD_SIZE } from './world.js';

const TAU = Math.PI * 2;

export function createRenderer(ctx, world) {
  const { terrain, atlas } = buildTerrainTiles(world);
  const scenery = createSceneryPainter();
  const random = mulberry32(world.seed ^ 0x7e01f);
  const waves = [];
  for (let i = 0; i < 7750; i++) {
    const x = random() * WORLD_SIZE, y = random() * WORLD_SIZE;
    const shore = shoreDistance(world,x,y);
    if (shore > -1) continue;
    const phase = random() * TAU, size = 4 + random() * 29;
    if (shore < -100 && i % 2) continue;
    const dx = shoreDistance(world,x+6,y) - shoreDistance(world,x-6,y);
    const dy = shoreDistance(world,x,y+6) - shoreDistance(world,x,y-6);
    const angle = shore > -14 ? Math.atan2(dx * FORESHORTEN, -dy) : -.12 + Math.sin(y*.012+x*.01)*.22;
    waves.push({ x, y, shore, phase, size, angle, weight: random() });
  }
  const clouds = Array.from({ length: 15 }, () => ({
    x: random() * 2600 - 120, y: random() * 1700, size: 65 + random() * 150, phase: random() * TAU
  }));
  const gulls = [
    [342,1140,29],[415,1190,24],[477,1105,27],[630,1490,15],[1367,1414,35],
    [1543,1501,23],[1667,1468,31],[1790,594,39],[1685,654,44],[249,1816,27],
    [489,468,30],[1886,888,24]
  ].map(([x,y,lift]) => ({ x,y,lift,phase: random() * TAU }));
  const project = (x, y, lift = 0, ground = false) => projectPoint(world, x, y, lift, ground);
  const viewport = { x: 0, y: 0, w: 0, h: 0, zoom: 1 };

  function water(time, visible) {
    for (const wave of waves) {
      const { x,y,shore,phase,size,angle,weight } = wave;
      const py = y * FORESHORTEN + TERRAIN_MARGIN;
      if (!visible(x,py,40)) continue;
      const t = time * (1.44 + weight * .74) + phase;
      const pulse = .5 + Math.sin(t) * .5;
      const foam = shore > -14;
      if (pulse < (foam ? .11 : .25)) continue;
      const length = size * (foam ? .66 : 1) * (.55 + pulse * .5);
      const sx = x + Math.sin(t*.7)*3, sy = py + Math.sin(t)*2.3;
      const tx = Math.cos(angle)*length, ty = Math.sin(angle)*length;
      ctx.beginPath();
      ctx.moveTo(sx-tx*.61,sy-ty*.61);
      ctx.quadraticCurveTo(sx-tx*.02,sy-ty*.11-(1.2+weight*3),sx+tx*.57,sy+ty*.57);
      ctx.strokeStyle = foam ? '#ecf4cb' : shore > -83 ? '#b8ecd4' : '#a5dfe3';
      ctx.globalAlpha = pulse * (foam ? .81 : shore > -83 ? .33 : .19);
      ctx.lineWidth = foam ? 1.1 + weight * 1.6 : .65 + weight * 1.1;
      ctx.stroke();
      if (!foam && weight > .75 && pulse > .82) {
        ctx.globalAlpha = .31 * pulse;
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#d5f4da';
        ctx.beginPath();
        ctx.moveTo(sx-tx*.21,sy-ty*.21-1.5);
        ctx.lineTo(sx+tx*.17,sy+ty*.17-1.4);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function cloudShade(time, visible) {
    for (const cloud of clouds) {
      const x = (cloud.x + time * 3.3 + 210) % 2870 - 210;
      const y = cloud.y + Math.sin(time * .14 + cloud.phase) * 23;
      if (!visible(x,y,cloud.size * 2)) continue;
      groundShadow(ctx,x,y,cloud.size,cloud.size*.21,.125);
      groundShadow(ctx,x+cloud.size*.38,y+12,cloud.size*.73,cloud.size*.19,.095);
    }
  }

  function routeGuide(state, visible) {
    const route = state.route;
    if (route.length < 2) return;
    ctx.save();
    strokeRouteLine(ctx, route, project);
    const interval = 28;
    let next = 4;
    for (let i = 1; i < route.length; i++) {
      const a = route[i-1], b = route[i], length = distance(a,b);
      if (length < .01) continue;
      while (next <= length) {
        const x = mix(a.x,b.x,next/length), y = mix(a.y,b.y,next/length);
        const p = project(x,y,1.5);
        if (visible(p.x,p.y,22)) {
          const angle = Math.atan2((b.y-a.y)*FORESHORTEN,b.x-a.x);
          const phase = .68 + Math.sin(i*.48-state.time*3.8)*.31;
          ctx.save();
          ctx.translate(p.x,p.y);
          ctx.rotate(angle);
          ctx.globalAlpha = phase;
          stroke(ctx,'#614423a1',7,[-6,-4],[4,0],[-6,4]);
          stroke(ctx,'#ed9d4665',8,[-6,-4],[4,0],[-6,4]);
          stroke(ctx,'#ffc858',3.4,[-6,-4],[4,0],[-6,4]);
          stroke(ctx,'#fff3a4',1.3,[-6,-4],[4,0],[-6,4]);
          ctx.restore();
        }
        next += interval;
      }
      next -= length;
    }
    const end = route.at(-1);
    if (state.waypoint) {
      const p = project(end.x,end.y);
      const radius = 13 + (state.time % 1.3) * 10;
      ctx.beginPath();
      ctx.ellipse(p.x,p.y,radius,radius*.55,0,0,TAU);
      ctx.strokeStyle = '#ffe49b';
      ctx.lineWidth = 2;
      ctx.stroke();
      polygon(ctx,'#f9ca6d',[[p.x,p.y-28],[p.x+8,p.y-18],[p.x,p.y-6],[p.x-8,p.y-18]],'#fff0a1');
    }
    ctx.restore();
  }

  function render(state, camera, width, height) {
    const center = project(camera.x,camera.y);
    const zoom = camera.zoom * Math.max(width / 1280, height / 720);
    Object.assign(viewport,{ x:center.x-width/(2*zoom),y:center.y-height/(2*zoom),w:width/zoom,h:height/zoom,zoom });
    const visible = (x,y,pad=0) => x >= viewport.x-pad && x <= viewport.x+viewport.w+pad &&
      y >= viewport.y-pad && y <= viewport.y+viewport.h+pad;
    ctx.fillStyle = '#166580';
    ctx.fillRect(0,0,width,height);
    ctx.save();
    ctx.scale(zoom,zoom);
    ctx.translate(-viewport.x,-viewport.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (viewport.x < 0) ctx.drawImage(terrain,0,0,1,terrain.height,viewport.x,0,-viewport.x+1,terrain.height);
    const overhang = viewport.x + viewport.w - terrain.width;
    if (overhang > 0) ctx.drawImage(terrain,terrain.width-1,0,1,terrain.height,terrain.width-1,0,overhang+2,terrain.height);
    ctx.drawImage(terrain,0,0);
    water(state.time,visible);
    cloudShade(state.time,visible);
    const bridges = world.roads.filter(road => road.kind === 'bridge');
    for (const road of bridges) {
      const mid = road.points[road.points.length >> 1];
      const p = project(mid.x,mid.y);
      if (visible(p.x,p.y,205)) drawTrestle(ctx,road,world,project);
    }
    const items = world.scenery.filter(object => {
      const p = project(object.x,object.y,0,true);
      return visible(p.x,p.y,object.type === 'observatory' ? 170 : 112);
    });
    for (const object of items) {
      if (object.type === 'dock') drawDock(ctx,object,project);
      if (object.type === 'waterfall') drawFalls(ctx,object,state.time,world);
      if (object.type === 'lighthouse') drawLighthouseBeam(ctx,object,state.time,project);
    }
    routeGuide(state,visible);
    for (const print of state.explorer.prints) {
      const p = project(print.x,print.y);
      ctx.globalAlpha = (1-print.age/8)*.33;
      oval(ctx,p.x,p.y,3,1.55,'#394e3c',print.angle);
    }
    ctx.globalAlpha = 1;
    drawTrails(ctx,state,project);
    const objects = items.filter(object => !['dock','waterfall'].includes(object.type));
    objects.push(...state.relays.map(relay => ({...relay,type:'relay'})),
      ...state.cores.filter(core => !core.taken).map(core => ({...core,type:'core'})),
      {...state.rover,type:'rover'});
    if (!state.rover.driven) objects.push({...state.explorer,type:'explorer'});
    objects.sort((a,b) => a.y-b.y);
    for (const object of objects) {
      const p = project(object.x,object.y,0,!['relay','core','rover','explorer'].includes(object.type));
      if (!visible(p.x,p.y,172)) continue;
      ctx.save();
      ctx.translate(p.x,p.y);
      if (object.size) ctx.scale(object.size,object.size);
      if (object.type === 'rover') drawRover(ctx,object,state.time);
      else if (object.type === 'explorer') drawExplorer(ctx,object,state.time);
      else if (object.type === 'relay') drawRelay(ctx,object,state.time);
      else if (object.type === 'core') drawSolarCore(ctx,state.time);
      else if (object.type === 'boat') paintBoat(ctx,object.variant,state.time);
      else if (object.type === 'crane') paintCrane(ctx,state.time);
      else {
        if (object.type === 'pine' || object.type === 'cypress') ctx.transform(1,0,Math.sin(state.time*1.15+object.x*.07)*.025,1,0,0);
        scenery(ctx,object,state.time);
      }
      ctx.restore();
    }
    for (const gull of gulls) drawGull(ctx,gull,state.time,project,visible);
    ctx.restore();
    drawSunlight(ctx,width,height,state.time);
  }
  return {
    atlas, render,
    screenPoint(x,y,lift=0) {
      const p = project(x,y,lift);
      return { x:(p.x-viewport.x)*viewport.zoom,y:(p.y-viewport.y)*viewport.zoom };
    }
  };
}

function strokeRouteLine(ctx, route, project) {
  ctx.beginPath();
  route.forEach((point,i) => {
    const p = project(point.x,point.y,1);
    if (i) ctx.lineTo(p.x,p.y); else ctx.moveTo(p.x,p.y);
  });
  ctx.strokeStyle = '#ffe67b34';
  ctx.lineWidth = 5;
  ctx.stroke();
}

function drawDock(ctx, object, project) {
  const {x,y,size,variant} = object;
  const angle = variant ? 2.93 : 1.38;
  const base = project(x,y,3,true);
  const length = 125 * size, width = 34 * size;
  const along = [Math.cos(angle),Math.sin(angle)*FORESHORTEN];
  const across = [-Math.sin(angle),Math.cos(angle)*FORESHORTEN];
  const p = (a,b,z=0) => [base.x+along[0]*a+across[0]*b,base.y+along[1]*a+across[1]*b-z];
  const a = -30, b = length * .73, c = width / 2;
  polygon(ctx,'#20555368',[p(a,-c,0),p(b+9,-c,-7),p(b+9,c,-7),p(a,c,-7)]);
  for (let row = a; row <= b+1; row += 19*size) {
    for (const side of [-1,1]) {
      stroke(ctx,'#604e37',4.7*size,p(row,c*side,-11),p(row,c*side,6));
      stroke(ctx,'#be9f69',1.5*size,p(row,c*side,-7),p(row,c*side,7));
    }
  }
  polygon(ctx,'#75573d',[p(a,-c,-4),p(b,-c,-4),p(b,c,-4),p(a,c,-4)]);
  polygon(ctx,'#b69563',[p(a,-c),p(b,-c),p(b,c),p(a,c)],'#694f3c',1.3);
  for (let row = a; row <= b; row += 4.6*size) {
    stroke(ctx,'#735a40',.85,p(row,-c),p(row,c));
    stroke(ctx,'#e5bf79',.7,p(row+.9,-c+1),p(row+.9,c-1));
  }
  for (let row = a; row <= b+1; row += 19*size) {
    for (const side of [-1,1]) {
      const [x,y] = p(row,c*side,6);
      stroke(ctx,'#655039',4.2*size,p(row,c*side),[x,y]);
      oval(ctx,x,y,2.5*size,1.25*size,'#ebc17c');
    }
  }
}

function drawTrestle(ctx, road, world, project) {
  const points = road.points;
  const width = 14;
  const edges = points.map((p,i) => {
    const last = points[Math.max(0,i-1)], next = points[Math.min(points.length-1,i+1)];
    const length = distance(last,next) || 1;
    const nx = (last.y-next.y)/length, ny = (next.x-last.x)/length;
    const deck = road.from === 'passWest' ?
      Math.max(48 - (p.x-1090)*.095,groundHeight(world,p.x,p.y)) : surfaceHeight(world,p.x,p.y);
    return [-1,1].map(sign => {
      const x = p.x+nx*width*sign, y = p.y+ny*width*sign;
      return [x,y*FORESHORTEN+TERRAIN_MARGIN-deck];
    });
  });
  for (let i = 1; i < points.length; i += 3) {
    const [front,back] = edges[i];
    const p = points[i], dirt = project(p.x,p.y,0,true);
    const depth = Math.max(8,dirt.y-(front[1]+back[1])*.5);
    groundShadow(ctx,dirt.x+6,dirt.y+4,18,7,.38);
    for (const endpoint of [front,back]) {
      const [x,y] = endpoint;
      stroke(ctx,'#59493d',6,[x,y],[x+2,y+depth+2]);
      stroke(ctx,'#bc905b',2,[x-1,y+2],[x+1,y+depth]);
    }
    if (i + 3 < edges.length) stroke(ctx,'#785940',3,back,[edges[i+3][1][0],edges[i+3][1][1]+depth*.75]);
  }
  const loop = side => edges.map(pair=>pair[side]);
  polygon(ctx,'#b4915c',[...loop(0),...loop(1).reverse()],'#654e38',2.5);
  for (let i = 1; i < edges.length; i++) {
    const [la,ra] = edges[i-1], [lb,rb] = edges[i];
    for (const t of [0,.49]) {
      stroke(ctx,'#72553f',1,[mix(la[0],lb[0],t),mix(la[1],lb[1],t)],[mix(ra[0],rb[0],t),mix(ra[1],rb[1],t)]);
      stroke(ctx,'#ddbd80',.8,[mix(la[0],lb[0],t)+1,mix(la[1],lb[1],t)+.5],[mix(ra[0],rb[0],t)+1,mix(ra[1],rb[1],t)+.5]);
    }
  }
  for (const side of [0,1]) {
    const rail = loop(side);
    for (let i = 0; i < rail.length; i += 2) {
      const [x,y] = rail[i];
      stroke(ctx,'#6d513b',3.2,[x,y+1],[x,y-9]);
      stroke(ctx,'#d3ab6e',1.2,[x-1,y],[x-1,y-9]);
    }
    stroke(ctx,'#674f3b',3.5,...rail.map(([x,y]) => [x,y-8]));
    stroke(ctx,'#d2a66b',1.2,...rail.map(([x,y]) => [x,y-9]));
  }
}

function drawFalls(ctx, object, time, world) {
  const y = object.y;
  const base = (x,y) => y*FORESHORTEN+TERRAIN_MARGIN-groundHeight(world,x,y);
  for (let i = 0; i < 12; i++) {
    const x = object.x-10+i*2.1;
    const top = base(x,y-11), bottom = base(x-8,y+34);
    ctx.beginPath();
    ctx.moveTo(x+4,top);
    ctx.bezierCurveTo(x,top+9,x-5,bottom-8,x-9,bottom+4);
    ctx.strokeStyle = i % 3 ? '#a6e5d3ad' : '#e9f7d9da';
    ctx.lineWidth = i % 3 ? 2 : 3;
    ctx.stroke();
    const t = (time*1.9+i*.17)%1;
    oval(ctx,x-8*t,mix(top,bottom,t),.9,2.1,'#f4f6d9ad');
  }
  for (let i = 0; i < 10; i++) {
    const t = (time*.83+i*.101)%1;
    const x = object.x-9+Math.sin(i*2.7)*t*23;
    ctx.globalAlpha = (1-t)*.54;
    oval(ctx,x,base(x,y+31)+t*13,3+t*8,2+t*3,'#e2f5d8');
  }
  ctx.globalAlpha = 1;
}

function drawLighthouseBeam(ctx, object, time, project) {
  const p = project(object.x,object.y,105*object.size,true);
  const angle = time*.55+2.5, reach = 218;
  const end = [p.x+Math.cos(angle)*reach,p.y+Math.sin(angle)*reach*.48];
  const light = ctx.createLinearGradient(p.x,p.y,end[0],end[1]);
  light.addColorStop(0,'#fff6ba85');
  light.addColorStop(.37,'#fff1a13d');
  light.addColorStop(1,'#fff0a700');
  polygon(ctx,light,[[p.x,p.y-3],[end[0]-Math.sin(angle)*16,end[1]+Math.cos(angle)*18],
    [end[0]+Math.sin(angle)*16,end[1]-Math.cos(angle)*18],[p.x,p.y+3]]);
}

function drawTrails(ctx,state,project) {
  for (const particle of state.particles) {
    const t = particle.age / particle.life;
    const p = project(particle.x,particle.y,particle.kind === 'spray' ? Math.sin(t*Math.PI)*15 : 0);
    if (particle.kind === 'wake') {
      const long = particle.size + t*17;
      ctx.globalAlpha = (1-t)*.84;
      const angle = Math.atan2(Math.sin(particle.angle)*FORESHORTEN,Math.cos(particle.angle));
      oval(ctx,p.x,p.y,long,2+t*3,'#e7f8e1',angle+particle.side*.24);
      oval(ctx,p.x-3,p.y+1,long*.72,1.2,'#f9fff1',angle+particle.side*.28);
      ctx.globalAlpha *= .65;
      oval(ctx,p.x+particle.side*(8+t*8),p.y+t*5,2+t*4,1+t*.8,'#edfae3');
    } else if (particle.kind === 'dust') {
      ctx.globalAlpha = (1-t)*.35;
      oval(ctx,p.x,p.y,particle.size+t*12,2.5+t*6,'#efd091',-.2);
    } else {
      ctx.globalAlpha = (1-t)*.79;
      oval(ctx,p.x,p.y,particle.size*.62,particle.size*.4,'#fff9de');
    }
  }
  ctx.globalAlpha = 1;
}

function drawRover(ctx, rover, time) {
  const { angle,water,wheel,steer } = rover;
  const c = Math.cos(angle), s = Math.sin(angle);
  const bounce = rover.speed ? Math.sin(wheel*1.6)*.9 : 0;
  const p = (u,v,h=0) => [u*c-v*s,(u*s+v*c)*FORESHORTEN-h+bounce];
  const map = corners => corners.map(([u,v,h])=>p(u,v,h));
  const face = (color,corners,outline=undefined) => polygon(ctx,color,map(corners),outline,1.25);
  groundShadow(ctx,8,6,54,24,water ? .35 : .65);
  if (water) {
    oval(ctx,1,1,41,19,'#e3fae064',angle*.23);
    oval(ctx,1,0,37,15,'#2a8c8679',angle*.23);
  }
  const wheels = [-1,1].flatMap(side => [-22,24].map(u => ({u, v:side*20, groundY:p(u,side*20)[1]}))).sort((a,b)=>a.groundY-b.groundY);
  for (const {u,v} of wheels) {
    const [x,y] = p(u,v,water ? 5 : 7);
    const tilt = Math.sin(angle+(u>0 ? steer : 0))*.45;
    oval(ctx,x,y,11,8,'#1b2e30',tilt);
    oval(ctx,x-1,y-1,9,7.4,'#303e3e',tilt);
    oval(ctx,x,y,5.6,5,'#6e7563',tilt);
    oval(ctx,x+.4,y-.3,3.75,3.3,'#ac9d76',tilt);
    oval(ctx,x+.4,y-.3,1.6,1.6,'#394848');
    for (let i=0;i<6;i++) {
      const a=i*TAU/6+wheel;
      oval(ctx,x+Math.cos(a)*7.8,y+Math.sin(a)*6.25,1.3,1,'#a899734c',a);
    }
  }
  const hull = [[-36,-15,9],[34,-15,9],[37,-11,9],[37,12,9],[30,16,9],[-34,16,9],[-38,10,9],[-38,-11,9]];
  const deck = hull.map(([u,v])=>[u,v,20]);
  const hullPanels = hull.map((a,i)=>[a,hull[(i+1)%hull.length],deck[(i+1)%hull.length],deck[i]]);
  hullPanels.sort((a,b)=>a.reduce((sum,v)=>sum+p(...v)[1],0)-b.reduce((sum,v)=>sum+p(...v)[1],0));
  for (const [i,panel] of hullPanels.entries()) face(i<4?'#776247':'#9b653e',panel,'#333c36');
  face('#e3a64f',deck,'#514936');
  face('#f2c773',[[17,-15,21],[34,-14,20],[34,14,20],[17,15,21]]);
  face('#fed996',[[17,-14,22],[33,-12,21],[31,-8,21],[19,-8,22]]);
  face('#544d3b',[[37,-11,15],[37,11,15],[37,11,10],[37,-11,10]]);
  for (let i=-9;i<=9;i+=3) stroke(ctx,'#ad9971',.8,p(37,i,11),p(37,i,14));
  const distantSide = c > 0 ? -1 : 1;
  const nearSide = -distantSide;
  const sideCab = (side,color) => face(color,[[-20,side*14,19],[20,side*14,19],[10,side*11,39],[-18,side*11,39]],'#504b3d');
  sideCab(distantSide,'#b29163');
  face('#6c9b99',[[20,-14,20],[20,14,20],[10,11,39],[10,-11,39]],'#ede1b2');
  face('#c8e4cb',[[18,-12,22],[18,1,22],[11,-10,36]]);
  stroke(ctx,'#485d57',1.45,p(11,0,38),p(20,0,21));
  face('#4e6e70',[[-20,-14,19],[-20,14,19],[-18,11,38],[-18,-11,38]],'#cfb982');
  sideCab(nearSide,'#bd975e');
  face('#487275',[[17,nearSide*14,23],[12,nearSide*11.7,35],[-4,nearSide*11.7,35],[-4,nearSide*14,23]],'#ebcf95');
  face('#5a8580',[[-7,nearSide*14,23],[-7,nearSide*11.7,35],[-17,nearSide*11.7,35],[-18,nearSide*14,23]],'#d7bc82');
  stroke(ctx,'#ede2b2',1.4,p(-9,nearSide*14.1,21),p(-13,nearSide*14.1,21));
  face('#f0d28c',[[-20,-12,38],[11,-12,38],[12,12,38],[-19,12,38]],'#5e5944');
  face('#fff0b8',[[-18,-12,39],[10,-12,39],[8,-8,39],[-18,-8,39]]);
  for (const v of [-9,0,9]) stroke(ctx,'#b59866',.75,p(-18,v,39),p(9,v,39));
  face('#946a42',[[-35,-11,21],[-22,-11,21],[-22,11,21],[-35,11,21]],'#524936');
  face('#747d5a',[[-34,-10,26],[-23,-10,26],[-23,8,26],[-34,8,26]],'#b6a26e');
  stroke(ctx,'#d4b96e',1.4,p(-31,-10,27),p(-31,10,27));
  stroke(ctx,'#e3c174',1.4,p(-25,-10,27),p(-25,10,27));
  for (const v of [-15,15]) {
    const [x,y] = p(37,v,14);
    const g = ctx.createRadialGradient(x,y,0,x,y,rover.driven ? 16 : 8);
    g.addColorStop(0,'#fff1aa9f');
    g.addColorStop(1,'#ffe49100');
    oval(ctx,x,y,rover.driven?16:8,rover.driven?11:6,g);
    oval(ctx,x,y,3.7,2.6,'#fff4b2');
    const rear = p(-38,v,13);
    oval(ctx,rear[0],rear[1],2.7,1.9,'#c95e4c');
  }
  stroke(ctx,'#726f56',1.2,p(-22,-11,36),p(-24,-13,52));
  oval(ctx,...p(-24,-13,52),1.4,1.45,'#f8d279');
  if (water) {
    for (const v of [-22,22]) {
      const [x,y] = p(28,v,1);
      for (let i=0;i<6;i++) {
        const t=(time*2.3+i*.17)%1;
        oval(ctx,x+c*t*14-v*.05,y+v*.09*t-Math.sin(t*Math.PI)*8,1.1+t*1.5,1,'#f6f9ddbd');
      }
    }
  }
}

function drawExplorer(ctx, explorer, time) {
  const stride = explorer.moving ? Math.sin(explorer.stride) : 0;
  const facing = Math.cos(explorer.angle) >= 0 ? 1 : -1;
  const bob = explorer.moving ? Math.abs(stride)*1.8 : Math.sin(time*2.1)*.55;
  const rear = Math.sin(explorer.angle) < -.28;
  groundShadow(ctx,8,4,25,10,.58);
  ctx.save();
  ctx.scale(facing,1);
  for (const side of [-1,1]) {
    const x = side*4+stride*side*5.5;
    stroke(ctx,side===-1 ? '#334b49' : '#506665',5,[side*3,-14+bob],[x,-2]);
    stroke(ctx,'#4a4638',4.6,[x-1,-2],[x+3,0]);
    stroke(ctx,'#bd9466',1.35,[x-1,-1.1],[x+3,.5]);
  }
  const wind = Math.sin(time*4.9+explorer.stride*.6)*3;
  polygon(ctx,'#853e35',[[-7,-33],[5,-33],[10,-17],[6,-11],[-5,-12],[-15+wind,-8],[-13+wind,-22]],'#643f37');
  polygon(ctx,'#cb6446',[[-6,-32],[-1,-30],[-2,-15],[-13+wind,-10],[-11+wind,-22]]);
  polygon(ctx,'#e58a55',[[0,-31],[6,-32],[9,-18],[4,-15],[1,-19]]);
  stroke(ctx,'#f0ac6d',1,[-4,-31],[-8,-20],[-13+wind,-11]);
  stroke(ctx,'#e08f5e',4.8,[5,-29],[9+stride*2,-19]);
  oval(ctx,10+stride*2,-17,2.2,2.8,'#deb184');
  roundRect(ctx,rear?-9:-11,-32+bob,rear?15:9,13,3,'#897653','#5a5442');
  roundRect(ctx,rear?-8:-10,-31+bob,rear?12:7,5,2,'#c4a96d','#6e5d45');
  stroke(ctx,'#e1bc79',1,[-6,-27+bob],[-6,-20+bob]);
  if (!rear) {
    oval(ctx,3,-34+bob,5.4,6,'#d5a17b');
    oval(ctx,6,-33+bob,2.4,3.2,'#efbe8d');
    oval(ctx,7,-35+bob,.9,.8,'#52453b');
    oval(ctx,5,-24+bob,2.8,2.3,'#eac16b');
    oval(ctx,5,-24+bob,1.6,1.4,'#5d776f');
  } else oval(ctx,2,-34+bob,6,5.7,'#625446');
  oval(ctx,1,-38+bob,11,3.8,'#8a6e4f',-.06);
  oval(ctx,0,-39+bob,10.4,3.25,'#ecd29b',-.06);
  roundRect(ctx,-6,-47+bob,13,8.5,3,'#eacb8f','#917451');
  stroke(ctx,'#ffedb3',1.3,[-5,-45+bob],[-1,-47+bob],[4,-46+bob]);
  stroke(ctx,'#9c6550',2,[-6,-40+bob],[6,-41+bob]);
  ctx.restore();
}

function drawSolarCore(ctx,time) {
  groundShadow(ctx,3,3,15,7,.52);
  oval(ctx,0,0,9,4,'#686c54');
  oval(ctx,0,-1,7,2.8,'#e0b56a');
  const y = -14+Math.sin(time*3)*2.2;
  const halo = ctx.createRadialGradient(0,y,1,0,y,22);
  halo.addColorStop(0,'#ffec99a3');
  halo.addColorStop(1,'#ffd66c00');
  oval(ctx,0,y,22,22,halo);
  polygon(ctx,'#e89d4f',[[0,y-8],[6,y-1],[0,y+8],[-6,y-1]],'#ffe7a1');
  polygon(ctx,'#fff2b7',[[0,y-7],[0,y+6],[-5,y-1]]);
}

function drawRelay(ctx,relay,time) {
  const lit = relay.state !== 'dormant';
  const burst = lit && relay.age < 4.8;
  groundShadow(ctx,14,6,40,15,.48);
  oval(ctx,0,3,26,13,'#888370');
  oval(ctx,0,0,24,11,'#d7be90');
  oval(ctx,0,-2,19,8,'#a39171');
  oval(ctx,0,-3,16,6,lit?'#ffe19c':'#536d62');
  for (const side of [-1,1]) {
    polygon(ctx,'#786e56',[[side*9,-6],[side*16,-8],[side*16,-30],[side*12,-37],[side*7,-22]]);
    polygon(ctx,'#e2ca91',[[side*9,-6],[side*12,-8],[side*12,-33],[side*10,-32],[side*7,-22]]);
  }
  polygon(ctx,'#655f50',[[-5,-3],[-6,-35],[0,-49],[6,-35],[5,-3]],'#e0c290');
  const color = lit ? '#fff0a0' : '#74a79a';
  polygon(ctx,color,[[0,-48],[5,-36],[0,-28],[-5,-36]]);
  stroke(ctx,color,1.5,[0,-27],[0,-9]);
  if (!lit) return;
  const top = burst ? -440 : -143;
  const beam = ctx.createLinearGradient(0,top,0,-24);
  beam.addColorStop(0,'#fff8b700');
  beam.addColorStop(.4,burst?'#ffdf693d':'#fff4b71c');
  beam.addColorStop(1,burst?'#fff2afc2':'#ffe4908e');
  const radius = burst ? 18+Math.sin(time*8)*2 : 8;
  polygon(ctx,beam,[[-6,-29],[-radius,top],[radius,top],[6,-29]]);
  polygon(ctx,beam,[[-2.1,-27],[-4,top],[4,top],[2.1,-27]]);
  const halo = ctx.createRadialGradient(0,-40,2,0,-40,burst?55:23);
  halo.addColorStop(0,'#ffffcfcc');
  halo.addColorStop(.28,'#ffe49954');
  halo.addColorStop(1,'#ffea8700');
  oval(ctx,0,-40,burst?55:23,burst?55:23,halo);
  for (let i=0;i<(burst?38:10);i++) {
    const t=(time*(burst?.67:.31)+i*.079)%1;
    const angle=i*2.398+t*4.2;
    const r=(8+t*(burst?51:10))*(.66+.34*Math.sin(i*17.3));
    ctx.globalAlpha=(1-t)*.9;
    oval(ctx,Math.cos(angle)*r,-17-t*(burst?195:52),1.05+t,1.3,'#fff9c9');
  }
  ctx.globalAlpha=1;
  for (let i=0;i<(burst?4:2);i++) {
    const t=(time*(burst?.67:.4)+i*.27)%1;
    const r=14+t*(burst?143:37);
    ctx.globalAlpha=(1-t)*(burst?.95:.54);
    ctx.beginPath();
    ctx.ellipse(0,0,r,r*.47,0,0,TAU);
    ctx.strokeStyle='#fff2a7';
    ctx.lineWidth=burst?2.4:1.4;
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}

function drawGull(ctx,gull,time,project,visible) {
  const x = gull.x+Math.cos(time*.37+gull.phase)*70;
  const y = gull.y+Math.sin(time*.39+gull.phase)*41;
  const p = project(x,y,gull.lift,true);
  if (!visible(p.x,p.y,20)) return;
  const beat = Math.sin(time*4.7+gull.phase)*3.7;
  ctx.save();
  ctx.translate(p.x,p.y);
  ctx.rotate(Math.cos(time*.37+gull.phase)*.35);
  ctx.beginPath();
  ctx.moveTo(-11,-2+beat);
  ctx.quadraticCurveTo(-5,-5+beat,-.5,1);
  ctx.quadraticCurveTo(4,-5+beat,11,-2+beat);
  ctx.strokeStyle='#344b4d8a';
  ctx.lineWidth=2.8;
  ctx.stroke();
  ctx.strokeStyle='#f7eed2';
  ctx.lineWidth=1.6;
  ctx.stroke();
  ctx.restore();
}

function drawSunlight(ctx,width,height,time) {
  const sun=ctx.createRadialGradient(width*.25,-height*.18,0,width*.25,-height*.18,width*.78);
  sun.addColorStop(0,'#fff1b848');
  sun.addColorStop(.52,'#ffdd8830');
  sun.addColorStop(1,'#ffdf8900');
  ctx.fillStyle=sun;
  ctx.fillRect(0,0,width,height);
  const edge=ctx.createLinearGradient(0,0,0,height);
  edge.addColorStop(0,'#1b414e23');
  edge.addColorStop(.28,'#29474e00');
  edge.addColorStop(.73,'#29474e00');
  edge.addColorStop(1,'#1e414134');
  ctx.fillStyle=edge;
  ctx.fillRect(0,0,width,height);
  const shimmer=ctx.createRadialGradient(width*.22,height*.33,0,width*.22,height*.33,width*.34);
  shimmer.addColorStop(0,'rgba(255,233,176,'+(.04+Math.sin(time*.47)*.012)+')');
  shimmer.addColorStop(1,'#ffedb000');
  ctx.fillStyle=shimmer;
  ctx.fillRect(0,0,width,height);
}
