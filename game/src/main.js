import { createSoundEngine } from './audio.js';
import { activePawn, announce, createGame, interact, recallRover, stepSimulation, updateRoute } from './entities.js';
import { createHUD } from './hud.js';
import { createRenderer } from './renderer.js';
import { LANDMARKS, buildRouteWaypoints, clamp, createWorld, mix } from './world.js';

const canvas=document.querySelector('#harbor');
const ctx=canvas.getContext('2d',{alpha:false});
const params=new URLSearchParams(location.search);
const requested=params.get('shot');
const shot=['cover','vehicle','worldmap','landmark'].includes(requested)?requested:'';
const seedText=params.get('seed');
const seed=seedText && Number.isFinite(Number(seedText)) ? Number(seedText) >>> 0 : 42;
const world=createWorld(seed);
const state=createGame(world);
const sound=createSoundEngine(params.has('shot'));
const renderer=createRenderer(ctx,world);
const hud=createHUD(ctx,renderer.atlas);
const keys=new Set();
const pointer={x:0,y:0,active:false};
const camera={x:state.explorer.x+40,y:state.explorer.y-67,zoom:1.23};
let idle=!shot, preview=Boolean(shot), width, height, dpr;

function primeScreenshot(mode) {
  const wait=(frames,input={})=>{
    for (let i=0;i<frames;i++) stepSimulation(state,input,1/60);
  };
  const light=(...indices)=>{
    for (const i of indices) {
      state.relays[i].state='lit';
      state.relays[i].age=14;
    }
    for (const core of state.cores.slice(0,indices.length+1)) core.taken=true;
    state.inventory=1;
  };
  if (mode==='cover') {
    light(0);
    Object.assign(state.explorer,{x:806,y:1540,angle:-.76});
    Object.assign(state.rover,{x:856,y:1498,angle:-.43});
    Object.assign(camera,{x:758,y:1004,zoom:.745});
    wait(238);
  } else if (mode==='vehicle') {
    light(0);
    const angle=.41;
    const approach={direction:{x:Math.cos(angle),y:Math.sin(angle),angle},cruiseSpeed:105.56};
    Object.assign(state.rover,{x:1266,y:1453,angle,driven:true,speed:105.56});
    state.waypoint={x:1920,y:1680};
    wait(143,approach);
    Object.assign(camera,{x:1715,y:1556,zoom:1.39});
  } else if (mode==='worldmap') {
    light(0,1);
    Object.assign(state.explorer,{x:421,y:1770,angle:-1.05});
    Object.assign(state.rover,{x:510,y:1645,angle:-.56});
    const itinerary=[LANDMARKS[0],LANDMARKS[1],LANDMARKS[2],LANDMARKS[5]];
    wait(200);
    state.route=itinerary.slice(1).flatMap((site,i)=>buildRouteWaypoints(world,itinerary[i],site));
    state.mapOpen=true;
    Object.assign(camera,{x:650,y:1320,zoom:.86});
  } else if (mode==='landmark') {
    light(0,1);
    Object.assign(state.explorer,{x:1804,y:627,angle:-.62});
    Object.assign(state.rover,{x:1757,y:693,angle:-.55});
    Object.assign(camera,{x:1830,y:618,zoom:1.43});
    wait(113);
    interact(state);
    wait(99);
  }
}


function resize() {
  const rect=canvas.getBoundingClientRect();
  width=Math.max(1,rect.width);
  height=Math.max(1,rect.height);
  dpr=Math.min(window.devicePixelRatio || 1,2);
  canvas.width=Math.round(width*dpr);
  canvas.height=Math.round(height*dpr);
}

function dismiss() {
  if (preview) {
    preview=false;
    updateRoute(state);
  }
  idle=false;
  void sound.unlock();
}

function openMap() {
  state.mapOpen=!state.mapOpen;
  sound.click();
}

const movementKeys=new Set(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright','shift']);
window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();
  if (movementKeys.has(key)||['m','e','r','escape',' '].includes(key)) event.preventDefault();
  dismiss();
  keys.add(key);
  if (event.repeat) return;
  if (key==='m'||(key==='escape' && state.mapOpen)) openMap();
  else if (!state.mapOpen && key==='e') interact(state,sound);
  else if (!state.mapOpen && key==='r') recallRover(state,sound);
});
window.addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>{
  keys.clear();
  pointer.active=false;
});
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {
    keys.clear();
    sound.silence();
  }
});
canvas.addEventListener('pointermove',event=>{
  const rect=canvas.getBoundingClientRect();
  Object.assign(pointer,{x:event.clientX-rect.left,y:event.clientY-rect.top,active:true});
});
canvas.addEventListener('pointerleave',()=>{pointer.active=false;});
canvas.addEventListener('pointerdown',event=>{
  dismiss();
  if (!state.mapOpen || event.button!==0) return;
  const rect=canvas.getBoundingClientRect();
  const waypoint=hud.waypointAt(event.clientX-rect.left,event.clientY-rect.top);
  if (!waypoint) return;
  state.waypoint=waypoint;
  updateRoute(state);
  sound.click();
});
canvas.addEventListener('contextmenu',event=>{
  event.preventDefault();
  if (!state.mapOpen || !state.waypoint) return;
  state.waypoint=null;
  updateRoute(state);
  sound.click();
});

function controls() {
  const held=(a,b)=>keys.has(a)||keys.has(b);
  const x=Number(held('d','arrowright'))-Number(held('a','arrowleft'));
  const y=Number(held('s','arrowdown'))-Number(held('w','arrowup'));
  const length=Math.hypot(x,y);
  return {
    direction:length ? {x:x/length,y:y/length,angle:Math.atan2(y,x)} : null,
    boost:keys.has('shift')
  };
}

function updateCamera(dt) {
  const pawn=activePawn(state);
  const lead=state.rover.driven?65:32;
  const easing=1-Math.exp(-dt*3.8);
  camera.x=mix(camera.x,clamp(pawn.x+Math.cos(pawn.angle)*lead,285,2115),easing);
  camera.y=mix(camera.y,clamp(pawn.y-48+Math.sin(pawn.angle)*lead,240,2170),easing);
  camera.zoom=mix(camera.zoom,state.rover.driven?1.14:1.24,easing*.7);
}

function update(dt) {
  if (preview) return;
  if (state.mapOpen) {
    sound.update(0,false);
    return;
  }
  const input=controls();
  if (!state.rover.driven && !input.direction && pointer.active && !idle) {
    const p=renderer.screenPoint(state.explorer.x,state.explorer.y,18);
    const dx=pointer.x-p.x, dy=pointer.y-p.y;
    if (Math.hypot(dx,dy)>10) state.explorer.angle=Math.atan2(dy/.55,dx);
  }
  stepSimulation(state,input,dt,sound);
  if (state.waypoint && Math.hypot(activePawn(state).x-state.waypoint.x,activePawn(state).y-state.waypoint.y)<26) {
    state.waypoint=null;
    announce(state,'Waypoint reached');
    updateRoute(state);
  }
  updateCamera(dt);
}

let last;
function frame(now) {
  update(clamp((now-(last??now))/1000,0,1/24));
  last=now;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  renderer.render(state,camera,width,height);
  hud.render(state,renderer,width,height,preview?shot:'',idle);
  if (!canvas.dataset.ready) canvas.dataset.ready='true';
  requestAnimationFrame(frame);
}

if (shot) primeScreenshot(shot);
resize();
window.addEventListener('resize',resize);
requestAnimationFrame(frame);

