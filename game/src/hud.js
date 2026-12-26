import { oval, polygon, roundRect, stroke } from './art.js';
import { activePawn, interactionHint, litCount, objective } from './entities.js';
import { LANDMARKS, WORLD_SIZE, clamp, distance } from './world.js';

const GOLD = '#ffd486';
const IVORY = '#fff3d7';
const QUIET = '#b6cbc5';
const SERIF = 'Georgia, serif';
const SANS = 'system-ui, sans-serif';

export function createHUD(ctx, atlas) {
  let layout;
  const mapTexture = document.createElement('canvas');
  mapTexture.width = mapTexture.height = 760;
  const chart = mapTexture.getContext('2d');
  chart.drawImage(atlas, 0, 0, 760, 760);
  chart.fillStyle = '#143e4a30';
  chart.fillRect(0, 0, 760, 760);

  const text = (value, x, y, size, color = IVORY, weight = 500, family = SANS) => {
    ctx.font = weight + ' ' + size + 'px ' + family;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  };
  const caps = (value, x, y, size = 11, color = GOLD) => {
    ctx.letterSpacing = '1.5px';
    text(value, x, y, size, color, 720);
    ctx.letterSpacing = '0px';
  };
  const panel = (x, y, w, h, opacity = '#152f38e9') => {
    ctx.save();
    ctx.shadowColor = '#10293166';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, x, y, w, h, 13, opacity, '#e7e1b15c');
    ctx.restore();
  };

  function icon(name, x, y, color = GOLD, scale = 1) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    const line = points => stroke(ctx,color,1.6,...points);
    if (name === 'anchor') {
      line([[0,-5],[0,6]]); line([[-4,-1],[4,-1]]); line([[-7,1],[-5,5],[0,7],[5,5],[7,1]]);
      oval(ctx,0,-6,1.7,1.7,color);
    } else if (name === 'light') {
      polygon(ctx,null,[[-4,6],[-2,-3],[2,-3],[4,6]],color,1.4);
      line([[-4,-4],[0,-8],[4,-4]]); line([[-5,0],[-8,2]]); line([[5,0],[8,2]]);
    } else if (name === 'wind') {
      line([[0,1],[0,8]]);
      for (let i=0;i<4;i++) {
        line([[0,0],[-2,-3],[-2,-7],[0,-7],[0,0]]);
        ctx.rotate(Math.PI/2);
      }
    } else if (name === 'bridge') {
      line([[-8,5],[-8,0],[-4,-4],[4,-4],[8,0],[8,5]]);
      line([[-8,1],[8,1]]); line([[-5,-3],[-5,7]]); line([[5,-3],[5,7]]);
    } else if (name === 'sun') {
      polygon(ctx,null,[[0,-5],[5,-2],[5,3],[0,6],[-5,3],[-5,-2]],color,1.4);
      line([[-7,-5],[-9,-7]]); line([[7,-5],[9,-7]]); line([[0,-8],[0,-10]]);
    } else if (name === 'star') {
      polygon(ctx,color,[[0,-9],[2,-2],[8,0],[2,2],[0,9],[-2,2],[-8,0],[-2,-2]]);
    } else {
      roundRect(ctx,-7,-5,14,10,2,color);
      roundRect(ctx,-3,-3,6,6,1,'#325265');
      line([[-6,-7],[-6,7]]); line([[6,-7],[6,7]]);
    }
    ctx.restore();
  }

  function drawMap(state, x, y, w, h, large) {
    const pos = p => [x + p.x/WORLD_SIZE*w, y + p.y/WORLD_SIZE*h];
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,large ? 9 : 6);
    ctx.clip();
    ctx.drawImage(mapTexture,x,y,w,h);
    ctx.strokeStyle = '#c4e1ca32';
    ctx.lineWidth = .8;
    for (let i=1;i<8;i++) {
      stroke(ctx,'#c4e1ca32',.8,[x+w*i/8,y],[x+w*i/8,y+h]);
      stroke(ctx,'#c4e1ca32',.8,[x,y+h*i/8],[x+w,y+h*i/8]);
    }
    for (const road of state.world.roads) stroke(ctx,'#e7d8a896',large?1.4:.65,...road.points.map(pos));
    if (state.route.length > 1) {
      ctx.save();
      ctx.shadowColor = '#ffb43b';
      ctx.shadowBlur = 8;
      stroke(ctx,'#594323a6',large?6:3.6,...state.route.map(pos));
      stroke(ctx,'#ffdc74',large?2.7:1.65,...state.route.map(pos));
      ctx.restore();
    }
    for (const site of LANDMARKS) {
      const [sx,sy] = pos(site);
      oval(ctx,sx,sy,large?12:6,large?12:6,'#223d3eee');
      icon(site.icon,sx,sy,IVORY,large?.86:.49);
      const relay = state.relays.find(r => r.id === site.id);
      if (relay) {
        const offset = large ? 9 : 4.5;
        oval(ctx,sx+offset,sy-offset,large?4.2:2.7,large?4.2:2.7,'#213c42');
        oval(ctx,sx+offset,sy-offset,large?2.85:1.65,large?2.85:1.65,relay.state==='lit'?GOLD:'#8fac9e');
      }
      if (large) {
        ctx.font = '650 13px '+SANS;
        const label = ctx.measureText(site.name).width + 15;
        const across = site.id === 'sky' || site.id === 'salt' ? sx-label-16 : sx+15;
        roundRect(ctx,across,sy-10,label,21,5,'#163842ed');
        text(site.name,across+7,sy+4.5,13,IVORY,650);
      }
    }
    if (state.waypoint) {
      const [wx,wy]=pos(state.waypoint);
      oval(ctx,wx,wy,large?10:5,large?10:5,'#174b57bd');
      polygon(ctx,GOLD,[[wx,wy-6],[wx+5,wy],[wx,wy+6],[wx-5,wy]],'#fff4c0');
    }
    const [rx,ry]=pos(state.rover);
    icon('rover',rx+(state.rover.driven?8:0),ry+(state.rover.driven?6:0),'#ffdda0',large?.83:.56);
    const pawn=activePawn(state);
    const [px,py]=pos(pawn);
    ctx.save();
    ctx.translate(px,py);
    ctx.rotate(pawn.angle+Math.PI/2);
    if (!large) ctx.scale(.65,.65);
    polygon(ctx,'#f6faf0',[[0,-10],[6,7],[0,4],[-6,7]],'#225265',2);
    ctx.restore();
    ctx.restore();
  }

  function drawQuest(state,w) {
    const x=w-320, y=28, count=litCount(state), goal=objective(state);
    panel(x,y,292,state.routeNeedsRover?132:109);
    caps('SOLSTICE RELAY NETWORK',x+17,y+23);
    text(count+'/3 Relays Lit',x+17,y+52,25,IVORY,700,SERIF);
    for (let i=0;i<3;i++) {
      roundRect(ctx,x+202+i*22,y+37,16,5,2,i<count?GOLD:'#69837d');
    }
    stroke(ctx,'#b8d4c647',1,[x+17,y+64],[x+275,y+64]);
    if (goal) {
      const pawn=activePawn(state), angle=Math.atan2(goal.y-pawn.y,goal.x-pawn.x);
      const bearing=['E','SE','S','SW','W','NW','N','NE'][(Math.round(angle/(Math.PI/4))+8)%8];
      text((goal.pickup?'Core · ':'')+goal.name,x+17,y+87,13,IVORY,650);
      ctx.textAlign='right';
      text(Math.round(distance(goal,pawn))+' m  '+bearing,x+275,y+87,12,GOLD,650);
      ctx.textAlign='left';
    } else text('All coastal stations online',x+17,y+87,13,QUIET,650);
    if (state.routeNeedsRover) text('Rover required for water',x+17,y+113,12,GOLD,700);
  }

  function title(state, shot, idle) {
    if (!idle && shot !== 'cover') return;
    const x=30,y=29;
    const titleText='SOLSTICE HARBOR';
    const titleSize=25;
    ctx.font='700 '+titleSize+'px '+SERIF;
    const textWidth=ctx.measureText(titleText).width;
    const cardWidth=Math.max(310,textWidth+56);
    panel(x,y,cardWidth,idle?120:87,'#1a343cdd');
    caps('THE SOLSTICE COAST',x+17,y+22,10);
    text(titleText,x+(cardWidth-textWidth)/2,y+55,titleSize,IVORY,700,SERIF);
    stroke(ctx,'#f3c87c96',1,[x+17,y+68],[x+cardWidth-17,y+68]);
    if (idle) {
      text('Restore the Solstice Relay Network',x+17,y+88,12,IVORY,600);
      text('WASD  Move      E  Interact      M  Map',x+17,y+106,11,QUIET,550);
    }
  }

  function sceneLabels(state,renderer,shot,w,h) {
    const idList=shot==='cover'?['cape','pass','harbor']:shot==='vehicle'?['salt']:
      shot==='landmark'?['sky']:LANDMARKS.filter(site=>distance(site,activePawn(state))<155).map(site=>site.id);
    for (const id of idList) {
      const site=LANDMARKS.find(item=>item.id===id);
      const lift={cape:-24,pass:-40,harbor:-30,salt:74,sky:8}[id] ?? 36;
      const p=renderer.screenPoint(site.x,site.y,lift);
      if (p.x<140||p.x>w-155||p.y<(id==='cape'?105:129)||p.y>h-77) continue;
      ctx.font='650 12px '+SANS;
      const width=ctx.measureText(site.name).width+37;
      roundRect(ctx,p.x-width/2,p.y-15,width,25,8,'#203c41d8','#f5de9972');
      icon(site.icon,p.x-width/2+14,p.y-2,GOLD,.62);
      text(site.name,p.x-width/2+26,p.y+2,12,IVORY,650);
    }
  }

  function worldMap(state,w,h) {
    ctx.fillStyle='#102d36a8';
    ctx.fillRect(0,0,w,h);
    const height=Math.min(h-46,662);
    const width=Math.min(w-34,1050);
    const x=(w-width)/2,y=(h-height)/2;
    panel(x,y,width,height,'#112d38f7');
    caps('SOLSTICE HARBOR',x+24,y+29,10);
    text('World map',x+23,y+70,36,IVORY,700,SERIF);
    ctx.textAlign='right';
    caps('M  CLOSE MAP',x+width-25,y+31,10);
    ctx.textAlign='left';
    const sidebar=width*.32;
    const map={x:x+24,y:y+87,w:width-sidebar-41,h:height-112};
    layout=map;
    drawMap(state,map.x,map.y,map.w,map.h,true);
    oval(ctx,map.x+21,map.y+22,12,12,'#173845ee');
    text('N',map.x+17,map.y+26,11,IVORY,800);
    const lx=map.x+map.w+22;
    const lxMax=x+width-22;
    caps('RELAY NETWORK',lx,y+104,10);
    text(litCount(state)+'/3 LIT',lx,y+138,28,GOLD,700,SERIF);
    stroke(ctx,'#b6cbc550',1,[lx,y+154],[lxMax,y+154]);
    caps('LANDMARKS',lx,y+177,10);
    const rowHeight=Math.min(40,(height-272)/6);
    for (const [i,site] of LANDMARKS.entries()) {
      const row=y+200+i*rowHeight;
      icon(site.icon,lx+9,row-3,GOLD,.85);
      text(site.name,lx+26,row+1,width<810?11:14,IVORY,650);
      const relay=state.relays.find(r=>r.id===site.id);
      if (relay && width>=810) {
        const online=relay.state==='lit';
        const bx=lxMax-51;
        roundRect(ctx,bx,row-13,51,19,5,online?'#92734483':'#4866648c');
        text(online?'LIT':'DORMANT',bx+(online?16:5),row,9,online?GOLD:QUIET,750);
      }
    }
    const bottom=y+height-60;
    stroke(ctx,'#b6cbc550',1,[lx,bottom-11],[lxMax,bottom-11]);
    text('Click terrain to set a waypoint',lx,bottom+7,width<810?10:13,IVORY,600);
    text(state.waypoint?'Right-click to clear waypoint':'Gold line · GPS route',lx,bottom+26,width<810?10:12,GOLD,550);
  }

  return {
    render(state,renderer,width,height,shot,idle) {
      const scale=Math.min(width/1000,height/620,1);
      const w=width/scale,h=height/scale;
      ctx.save();
      ctx.scale(scale,scale);
      const scaledRenderer={
        screenPoint(x,y,lift) {const p=renderer.screenPoint(x,y,lift);return {x:p.x/scale,y:p.y/scale};}
      };
      layout=null;
      if (state.mapOpen) worldMap(state,w,h);
      else {
        sceneLabels(state,scaledRenderer,shot,w,h);
        title(state,shot,idle);
        drawQuest(state,w);
        const mx=w-215,my=h-190;
        panel(mx,my,187,162,'#193741ed');
        caps('COAST CHART',mx+12,my+21,10);
        text('M  Map',mx+129,my+21,10,QUIET,650);
        drawMap(state,mx+10,my+31,167,121,false);
        const mode=state.rover.driven?'ROVER':'ON FOOT';
        const speed=Math.round(state.rover.speed*.36);
        const line=state.rover.driven?speed+' km/h'+(state.rover.water?'  ·  AMPHIBIOUS':'  ·  '+interactionHint(state)):interactionHint(state);
        const modeWidth=state.rover.driven?256:216;
        panel(29,h-85,modeWidth,57);
        caps(mode,43,h-63,10);
        text(line,43,h-42,15,IVORY,700);
        if (!state.rover.driven) {
          roundRect(ctx,170,h-69,58,4,2,'#587469');
          roundRect(ctx,170,h-69,Math.max(1,58*state.explorer.stamina),4,2,GOLD);
        }
        panel(29,h-124,105,29,'#1a353de0');
        icon('sun',44,h-109,GOLD,.67);
        text(state.inventory+' '+(state.inventory===1?'solar core':'solar cores'),58,h-105,11,IVORY,600);
        if (state.victoryAge) {
          const bw=410,bx=(w-bw)/2,by=h-94;
          panel(bx,by,bw,60,'#213c40f2');
          ctx.textAlign='center';
          caps('NETWORK RESTORED',w/2,by+25,14);
          text('3/3 RELAYS LIT',w/2,by+45,12,IVORY,750);
          ctx.textAlign='left';
        } else if (state.noticeClock>0 && !shot) {
          ctx.font='650 13px '+SANS;
          const bw=ctx.measureText(state.notice).width+38;
          const bx=(w-bw)/2,by=h-60;
          panel(bx,by,bw,32);
          text(state.notice,bx+19,by+21,13,IVORY,650);
        }
      }
      ctx.restore();
      if (layout) layout={x:layout.x*scale,y:layout.y*scale,w:layout.w*scale,h:layout.h*scale};
    },
    waypointAt(x,y) {
      if (!layout || x<layout.x || y<layout.y || x>layout.x+layout.w || y>layout.y+layout.h) return null;
      const margin=36;
      return {
        x:clamp((x-layout.x)/layout.w*WORLD_SIZE,margin,WORLD_SIZE-margin),
        y:clamp((y-layout.y)/layout.h*WORLD_SIZE,margin,WORLD_SIZE-margin)
      };
    }
  };
}

