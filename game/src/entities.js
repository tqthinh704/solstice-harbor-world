import { LANDMARKS, WORLD_SIZE, buildRouteWaypoints, clamp, distance, isRoad, isWater, mix, mulberry32, nearestRoad, shoreDistance } from './world.js';

export function createExplorer(x, y) {
  return { x, y, angle: -.8, stride: 0, stamina: 1, moving: false, stepClock: 0, prints: [] };
}

export function createSolsticeRover(x, y) {
  return { x, y, angle: -.46, steer: 0, speed: 0, wheel: 0, water: false, driven: false, trailClock: 0 };
}

export function createRelayBeacons() {
  return LANDMARKS.filter(site => site.relay).map(site => ({
    ...site.relay, id: site.id, name: site.name, state: 'dormant', age: 0
  }));
}

export function createGame(world) {
  const state = {
    world, explorer: createExplorer(420, 1760), rover: createSolsticeRover(472, 1750),
    relays: createRelayBeacons(),
    cores: LANDMARKS.filter(site => site.core).map(site => ({ ...site.core, id: site.id, taken: false })),
    random: mulberry32(world.seed ^ 0x371aa9), time: 0, inventory: 0, particles: [],
    mapOpen: false, waypoint: null, route: [], routeClock: 0, notice: '', noticeClock: 0,
    victoryAge: 0, moved: false, visited: new Set(['harbor']), location: 'Harbor Town'
  };
  updateRoute(state);
  return state;
}

export const activePawn = state => state.rover.driven ? state.rover : state.explorer;
export const litCount = state => state.relays.filter(relay => relay.state === 'lit').length;
export const nextRelay = state => state.relays.find(relay => relay.state !== 'lit');

export function objective(state) {
  if (state.waypoint) return { ...state.waypoint, name: 'Custom waypoint' };
  const relay = nextRelay(state);
  if (!relay || state.inventory > 0 || relay.state === 'charging') return relay;
  const pawn = activePawn(state);
  const core = state.cores.filter(item => !item.taken)
    .sort((a, b) => distance(a, pawn) - distance(b, pawn))[0];
  if (!core) return relay;
  return { ...core, name: LANDMARKS.find(site => site.id === core.id).name, pickup: true };
}

export function updateRoute(state) {
  const goal = objective(state);
  const pawn = activePawn(state);
  state.route = goal ? buildRouteWaypoints(state.world, { x: pawn.x, y: pawn.y }, goal, state.rover.driven) : [];
  state.routeNeedsRover = !state.rover.driven && state.route.some((end, i) => {
    if (i === 0) return false;
    const start = state.route[i - 1];
    const steps = Math.max(1, Math.ceil(distance(start, end) / 4));
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      if (isWater(state.world, mix(start.x, end.x, t), mix(start.y, end.y, t))) return true;
    }
    return false;
  });
  state.routeClock = .4;
}

export function announce(state, text, seconds = 2.8) {
  state.notice = text;
  state.noticeClock = seconds;
}

function movePawn(world, pawn, dx, dy, amphibious) {
  const canEnter = (x, y) => amphibious || !isWater(world, x, y) || shoreDistance(world, x, y) > -6 && shoreDistance(world, x, y) < 0;
  const x = clamp(pawn.x + dx, 20, WORLD_SIZE - 20);
  const y = clamp(pawn.y + dy, 20, WORLD_SIZE - 20);
  if (canEnter(x, y)) {
    pawn.x = x;
    pawn.y = y;
  } else {
    if (canEnter(x, pawn.y)) pawn.x = x;
    if (canEnter(pawn.x, y)) pawn.y = y;
  }
}

const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function emitTracks(state, rover, dt) {
  if (rover.speed < 22) return;
  rover.trailClock -= dt;
  if (rover.trailClock > 0) return;
  rover.trailClock = rover.water ? .028 : .062;
  const { random } = state;
  const cx = Math.cos(rover.angle), cy = Math.sin(rover.angle);
  for (const side of [-1, 1]) {
    const saltMist = !rover.water && state.rover.x > 1550 && shoreDistance(state.world, rover.x, rover.y) < 29;
    const kind = rover.water ? 'wake' : 'dust';
    const spread = 21 + random() * 3;
    const x = rover.x - cx * 27 - cy * side * spread, y = rover.y - cy * 27 + cx * side * spread;
    const velocity = rover.water ? 19 : 11;
    state.particles.push({
      x, y, vx: -cx * 11 - cy * side * velocity, vy: -cy * 11 + cx * side * velocity,
      kind, side, angle: rover.angle, size: 3 + random() * 6, age: 0,
      life: rover.water ? 1.05 + random() * .65 : .5 + random() * .65
    });
    if (rover.water || saltMist) state.particles.push({
      x, y, vx: -cx * 26 - cy * side * 34, vy: -cy * 26 + cx * side * 34,
      kind: 'spray', side, angle: rover.angle, size: 1 + random() * 3, age: 0, life: .38 + random() * .32
    });
  }
}

export function advanceRover(state, direction, boost, dt, cruiseSpeed) {
  const { rover, world } = state;
  const speedBefore = rover.speed;
  rover.water = isWater(world, rover.x, rover.y);
  const onRoad = isRoad(world, rover.x, rover.y);
  const limit = cruiseSpeed ?? (rover.water ? (boost ? 148 : 108) : onRoad ?
    (boost ? 273 : 196) : (boost ? 184 : 146));
  if (direction) {
    const turn = angleDelta(rover.angle, direction.angle);
    const turnRate = (speedBefore < 20 ? 7 : rover.water ? 2.5 : 3.65) * dt;
    rover.angle += clamp(turn, -turnRate, turnRate);
    rover.steer = mix(rover.steer, clamp(turn * .72, -.52, .52), dt * 11);
    rover.speed = mix(speedBefore, limit * (1 - Math.min(.65, Math.abs(turn) * .21)), Math.min(1, dt * 3.1));
  } else {
    rover.speed *= Math.exp(-dt * 5);
    rover.steer *= Math.exp(-dt * 8);
  }
  if (rover.speed < .45) rover.speed = 0;
  movePawn(world, rover, Math.cos(rover.angle) * rover.speed * dt, Math.sin(rover.angle) * rover.speed * dt, true);
  rover.wheel += rover.speed * dt / 8;
  rover.water = isWater(world, rover.x, rover.y);
  state.explorer.x = rover.x;
  state.explorer.y = rover.y;
  emitTracks(state, rover, dt);
}

function walk(state, direction, boost, dt, sound) {
  const { explorer, world } = state;
  explorer.moving = false;
  const running = Boolean(direction && boost && explorer.stamina > .06);
  explorer.stamina = clamp(explorer.stamina + (running ? -.26 : .29) * dt, 0, 1);
  if (!direction) return;
  const start = { x: explorer.x, y: explorer.y };
  const speed = running ? 140 : 82;
  movePawn(world, explorer, direction.x * speed * dt, direction.y * speed * dt, false);
  explorer.angle += angleDelta(explorer.angle, direction.angle) * Math.min(1, 14 * dt);
  const traveled = distance(start, explorer);
  explorer.moving = traveled > .01;
  explorer.stride += traveled * .132;
  explorer.stepClock -= traveled;
  if (explorer.moving && explorer.stepClock <= 0) {
    explorer.foot = -(explorer.foot ?? -1);
    explorer.stepClock = running ? 16 : 13;
    explorer.prints.push({ x: explorer.x - direction.y * 3 * explorer.foot, y: explorer.y + direction.x * 3 * explorer.foot,
      angle: explorer.angle, age: 0 });
    sound?.step();
  }
}

export function interactionHint(state) {
  const { explorer, rover } = state;
  if (rover.driven) return rover.water ? 'Find shore to exit' : 'E  Exit rover';
  const relay = state.relays.find(item => distance(explorer, item) < 64);
  if (relay && relay.state === 'dormant') return state.inventory ? 'E  Install solar core' : 'Solar core required';
  if (distance(explorer, rover) < 84) return 'E  Board rover';
  return 'E  Board';
}

export function interact(state, sound) {
  const { world, explorer, rover } = state;
  if (rover.driven) {
    if (rover.water) {
      announce(state, 'Reach dry ground to step out.');
      return;
    }
    const side = rover.angle + Math.PI / 2;
    rover.driven = false;
    rover.speed = 0;
    explorer.angle = side;
    movePawn(world, explorer, Math.cos(side) * 36, Math.sin(side) * 36, false);
    updateRoute(state);
    return;
  }
  const relay = state.relays.find(item => item.state === 'dormant' && distance(explorer, item) < 64);
  if (relay) {
    if (!state.inventory) {
      announce(state, 'Follow the route to a solar core.');
      return;
    }
    state.inventory--;
    relay.state = 'charging';
    relay.age = 0;
    sound?.chime(false);
    return;
  }
  if (distance(explorer, rover) < 84) {
    rover.driven = true;
    rover.speed = 0;
    explorer.moving = false;
    announce(state, 'Solstice Rover ready', 1.8);
    updateRoute(state);
  } else {
    announce(state, 'Move closer to the rover, or press R to recall it.');
  }
}

export function recallRover(state, sound) {
  const pawn = activePawn(state);
  const first = nearestRoad(state.world, pawn, false);
  if (!first.road) return;
  const ideal = { x: first.x + Math.cos(first.angle) * 37, y: first.y + Math.sin(first.angle) * 37 };
  const road = nearestRoad(state.world, ideal, false);
  Object.assign(state.rover, { x: road.x, y: road.y, angle: road.angle, speed: 0, water: false });
  if (state.rover.driven) Object.assign(state.explorer, { x: road.x, y: road.y });
  sound?.click();
  announce(state, 'Rover recalled to the nearest road.');
  updateRoute(state);
}

export function stepSimulation(state, input, dt, sound) {
  state.time += dt;
  state.noticeClock = Math.max(0, state.noticeClock - dt);
  if (state.victoryAge > 0) state.victoryAge += dt;
  if (state.rover.driven) advanceRover(state, input.direction, input.boost, dt, input.cruiseSpeed);
  else walk(state, input.direction, input.boost, dt, sound);
  const pawn = activePawn(state);
  for (const item of state.cores) {
    if (item.taken || distance(pawn, item) > 29) continue;
    item.taken = true;
    state.inventory++;
    announce(state, 'Solar core collected', 2.5);
    sound?.pickup();
    updateRoute(state);
  }
  for (const relay of state.relays) {
    if (relay.state === 'dormant') continue;
    relay.age += dt;
    if (relay.state === 'charging' && relay.age > .86) {
      relay.state = 'lit';
      const complete = litCount(state) === state.relays.length;
      if (complete) state.victoryAge = .001;
      else announce(state, relay.name + ' relay lit');
      sound?.chime(complete);
      updateRoute(state);
    }
  }
  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
  state.particles = state.particles.filter(p => p.age < p.life);
  for (const print of state.explorer.prints) print.age += dt;
  state.explorer.prints = state.explorer.prints.filter(print => print.age < 8);
  const site = LANDMARKS.find(item => distance(item, pawn) < 135);
  if (site) {
    state.location = site.name;
    if (!state.visited.has(site.id)) {
      state.visited.add(site.id);
      if (state.noticeClock === 0) announce(state, site.name, 2.1);
    }
  }
  state.routeClock -= dt;
  if (state.routeClock <= 0) updateRoute(state);
  sound?.update(state.rover.driven ? state.rover.speed : 0, state.rover.water);
}
