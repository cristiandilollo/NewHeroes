(()=>{'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const W=960,H=600,world={w:1600,h:1100};let running=false,dialogueOpen=false,cam={x:0,y:0},keys={},last=0,frame=0;
const player={x:470,y:490,speed:190,dir:'down',moving:false};
const inventory={honey:0,wood:0,berry:0};let collected=new Set(),questDone=false;
const props=[
 {id:'wood1',type:'wood',x:330,y:350},{id:'berry1',type:'berry',x:620,y:290},{id:'honey1',type:'honey',x:780,y:500},
 {id:'wood2',type:'wood',x:1080,y:350},{id:'berry2',type:'berry',x:1250,y:650},{id:'honey2',type:'honey',x:250,y:790},
];
const npc={x:790,y:700};
const trees=[];let seed=44;function rnd(){seed=(seed*9301+49297)%233280;return seed/233280}
for(let i=0;i<155;i++){let x=rnd()*world.w,y=rnd()*world.h;if(Math.hypot(x-470,y-490)>100&&Math.hypot(x-npc.x,y-npc.y)>100)trees.push({x,y,r:24+rnd()*23,t:rnd()});}
const rocks=Array.from({length:42},()=>({x:rnd()*world.w,y:rnd()*world.h,r:8+rnd()*15}));
function rounded(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
const Z=1.45,VW=W/Z,VH=H/Z,dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;
const INK='#1d1a18';
function el(c,x,y,rx,ry,fill,line=2,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=fill;c.fill();if(line){c.lineWidth=line;c.strokeStyle=INK;c.stroke()}}
function path(c,d,color,w){c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d))}
function shape(c,d,fill){const p=new Path2D(d);c.fillStyle=fill;c.fill(p);c.lineWidth=2;c.strokeStyle=INK;c.stroke(p)}
function scarf(c,color){shape(c,'M-10 0Q0 6 10 0L11 4Q0 11 -11 4Z',color);shape(c,'M5 6L12 17L5 16L2 8Z',color)}
// Mickey clásico de 1928: blanco y negro, sin guantes
function mickeyArt(c,step,face){c.save();c.scale(face,1);
path(c,'M-7 14Q-24 18 -20 2Q-18 -4 -25 -6',INK,2);
path(c,`M-4 16L${-5-step} 25M4 16L${5+step} 25`,INK,3.5);el(c,-6-step,27,8,4.5,'#77736d');el(c,7+step,27,8,4.5,'#77736d');
el(c,0,9,9,11,INK);shape(c,'M-9 9H9L10 19H2L0 15L-2 19H-10Z','#a9a59d');el(c,-3,12,1.3,2,'#fff',0);el(c,4,12,1.3,2,'#fff',0);
path(c,`M-7 5Q-15 9 ${-13+step} 15M7 5Q15 8 ${14-step} 13`,INK,3);el(c,-13+step,16,2.8,2.8,INK,0);el(c,14-step,14,2.8,2.8,INK,0);
el(c,-13,-28,9,9,INK);el(c,10,-30,9,9,INK);el(c,0,-13,15,14,INK);
shape(c,'M-8 -15C-9 -27 1 -25 3 -19C6 -26 14 -24 12 -15Q23 -12 19 -7Q14 -4 10 -5Q5 4 -4 -2Q-10 -7 -8 -15Z','#f4f0e6');
el(c,1,-15,2,4.3,INK,0);el(c,8,-15,2,4.3,INK,0);el(c,19,-11,4,3,INK,0);path(c,'M0 -6Q7 1 14 -7',INK,1.6);
scarf(c,'#5aa9d6');c.restore()}
// Pooh según el libro de 1926: oso de peluche, sin remera
function poohArt(c,step,face){c.save();c.scale(face,1);const F='#d9a54e';
el(c,-6-step,24,6,7,F);el(c,7+step,24,6,7,F);el(c,0,11,13,15,F);
el(c,-12+step*.5,9,4.5,10,F,2,.35);el(c,12-step*.5,9,4.5,10,F,2,-.35);
el(c,-9,-23,5,6,F,2,-.4);el(c,8,-24,5,6,F,2,.4);el(c,0,-11,13,13,F);el(c,8,-8,9,6.5,F);
el(c,15,-10,3,2.4,INK,0);el(c,0,-15,1.7,2,INK,0);el(c,8,-16,1.7,2,INK,0);path(c,'M7 -4Q11 -2 14 -5',INK,1.4);path(c,'M-3 -20l5 -1M7 -21l4 1',INK,1.1);
path(c,'M0 14v7',"#a8782f",1);scarf(c,'#3f7a54');c.restore()}
function shadow(x,y,rx){ctx.fillStyle='#14281c44';ctx.beginPath();ctx.ellipse(x,y,rx,rx*.35,0,0,Math.PI*2);ctx.fill()}
let face=1;const pal={x:425,y:505,face:1,moving:false};
function actor(art,x,y,f,moving){shadow(x,y+30,17);ctx.save();ctx.translate(x,y+(moving?-Math.abs(Math.sin(frame/90))*3:Math.sin(frame/450)));art(ctx,moving?Math.sin(frame/90)*4:0,f);ctx.restore()}
const lake={x:1370,y:150,rx:250,ry:150};
const inLake=(x,y,m)=>((x-lake.x)/(lake.rx+m))**2+((y-lake.y)/(lake.ry+m))**2<1;
const trail='M80 520C300 520 350 700 590 650C850 590 790 370 1060 420C1290 460 1330 760 1580 740';
function makeGround(){const g=document.createElement('canvas');g.width=world.w;g.height=world.h;const c=g.getContext('2d');
const gr=c.createLinearGradient(0,0,world.w,world.h);gr.addColorStop(0,'#86ab6b');gr.addColorStop(1,'#5f8c60');c.fillStyle=gr;c.fillRect(0,0,world.w,world.h);
for(let i=0;i<260;i++)el(c,rnd()*world.w,rnd()*world.h,25+rnd()*60,12+rnd()*28,i%2?'#a6c2771f':'#3d6b4a1f',0);
for(let i=0;i<1800;i++){let x=rnd()*world.w,y=rnd()*world.h;path(c,`M${x} ${y}l-3 -7M${x} ${y}v-9M${x} ${y}l4 -6`,i%2?'#4d7a4b88':'#b5cf8288',1.4)}
el(c,lake.x,lake.y,lake.rx+14,lake.ry+12,'#d8c99a',0);el(c,lake.x,lake.y,lake.rx,lake.ry,'#3f91a8',0);el(c,lake.x+20,lake.y-12,lake.rx*.7,lake.ry*.65,'#2f7794',0);
for(let i=0;i<30;i++){let x=lake.x-170+rnd()*340,y=lake.y-90+rnd()*180;path(c,`M${x} ${y}q8 -4 16 0`,'#d5f0ec99',2)}
path(c,trail,'#8f7a52',100);path(c,trail,'#c9ae7c',90);path(c,trail,'#dcc595',64);
for(let i=0;i<700;i++){const x=rnd()*world.w,y=rnd()*world.h;el(c,x,y,2,2,['#fff6d8','#f2c14e','#c77fb4','#e9806e'][i%4],0)}
rocks.forEach(r=>{if(inLake(r.x,r.y,0))return;el(c,r.x+4,r.y+6,r.r,r.r*.5,'#14281c44',0);el(c,r.x,r.y,r.r,r.r*.72,'#7d8884');el(c,r.x-r.r*.2,r.y-r.r*.2,r.r*.55,r.r*.3,'#b7bfb2',0,-.3)});return g}
let ground;
function drawTree(t){const{x,y,r}=t;shadow(x+6,y+22,r);ctx.fillStyle='#6e4d36';ctx.fillRect(x-5,y-2,10,24);const c=t.t>.82?['#8f4f32','#b96b38','#d99245']:['#234a38','#2f6145','#44805a'];
c.forEach((col,i)=>{const w=r*(1.15-i*.24),top=y-r*(.7+i*.6),b=y+8-i*r*.55,s=Math.sin(frame/900+x)*i;
ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x+s,top-r*.3);ctx.quadraticCurveTo(x+w*.35,b-r*.4,x+w,b);ctx.quadraticCurveTo(x,b+r*.35,x-w,b);ctx.quadraticCurveTo(x-w*.35,b-r*.4,x+s,top-r*.3);ctx.fill()})}
function drawProp(p){if(collected.has(p.id))return;const b=Math.sin(frame/350+p.x)*3;shadow(p.x,p.y+14,14);
const g=ctx.createRadialGradient(p.x,p.y,2,p.x,p.y,30);g.addColorStop(0,'#fff3a8aa');g.addColorStop(1,'#fff3a800');el(ctx,p.x,p.y,30,30,g,0);
ctx.save();ctx.translate(p.x,p.y+b);if(p.type==='wood'){ctx.rotate(-.3);for(const y of[5,-5]){rounded(-17,y-5,32,11,5,'#8c5a34');el(ctx,15,y+.5,4,5.5,'#e0b47a')}}
else if(p.type==='berry'){el(ctx,-3,-11,9,4,'#4f8a48',1.5,-.4);for(const[x,y]of[[-7,0],[7,0],[0,7]]){el(ctx,x,y,7,7,'#c2364a');el(ctx,x-2,y-2,2,2,'#ffb8b8',0)}}
else{shape(ctx,'M-10 -8Q-18 2 -10 12H10Q18 2 10 -8Z','#e3a02f');rounded(-10,-14,20,7,3,'#f6dc9a');rounded(-9,-2,18,8,2,'#fff4d2')}ctx.restore()}
function drawNPC(){const{x,y}=npc;shadow(x,y+30,18);ctx.save();ctx.translate(x,y);
rounded(-9,16,7,15,3,'#4a3b2c');rounded(2,16,7,15,3,'#4a3b2c');shape(ctx,'M-13 2Q0 -5 13 2L11 21H-11Z','#8a9a5b');el(ctx,0,-10,11,11,'#e9bd91');
el(ctx,-4,-10,1.5,2,INK,0);el(ctx,4,-10,1.5,2,INK,0);path(ctx,'M-5 -4Q0 -1 5 -4','#6b4a30',3);el(ctx,0,-18,19,5,'#a86c3c');shape(ctx,'M-10 -19Q-9 -34 0 -31Q9 -34 10 -19Z','#bd7f47');
rounded(-42,-55,84,17,8,'#203d32dd');ctx.fillStyle='#fff0cb';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('Guardaparque',0,-43);
if(!questDone){const b=Math.sin(frame/250)*3;el(ctx,0,-68+b,9,9,'#f4c34f');ctx.fillStyle=INK;ctx.fillText('!',0,-64+b)}ctx.restore()}
function draw(){ground=ground||makeGround();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.save();ctx.scale(Z,Z);ctx.translate(-cam.x,-cam.y);ctx.drawImage(ground,0,0);
const list=[...trees.filter(t=>!inLake(t.x,t.y,30)).map(t=>[t.y,()=>drawTree(t)]),[npc.y,drawNPC],[pal.y,()=>actor(poohArt,pal.x,pal.y,pal.face,pal.moving)],[player.y,()=>actor(mickeyArt,player.x,player.y,face,player.moving)]];
props.forEach(drawProp);list.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());ctx.restore();
for(let i=0;i<16;i++){const x=(i*211+frame*.02)%(W+20),y=(i*97+frame*.03+Math.sin(frame/600+i)*20)%H;el(ctx,x,y,4,2,i%2?'#e7a648bb':'#f6e6a4bb',0,frame/500+i)}
const v=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,W*.65);v.addColorStop(0,'#0000');v.addColorStop(1,'#0b251b77');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);drawMinimap()}
function portraits(){document.querySelectorAll('canvas[data-who]').forEach(k=>{const c=k.getContext('2d'),full=k.dataset.full,n=full?2.4:2.2;c.clearRect(0,0,k.width,k.height);c.save();c.translate(k.width/2,full?100:74);c.scale(n,n);(k.dataset.who==='mickey'?mickeyArt:poohArt)(c,0,k.dataset.face?-1:1);c.restore()})}
function drawMinimap(){let x=826,y=18,w=112,h=82;rounded(x-5,y-5,w+10,h+10,10,'#f7e9c8');rounded(x,y,w,h,7,'#88a77b');ctx.strokeStyle='#d7c59b';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x+5,y+52);ctx.quadraticCurveTo(x+45,y+48,x+57,y+30);ctx.quadraticCurveTo(x+80,y+12,x+106,y+22);ctx.stroke();ctx.fillStyle='#b94b43';ctx.beginPath();ctx.arc(x+player.x/world.w*w,y+player.y/world.h*h,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 8px sans-serif';ctx.fillText('MAPA',x+5,y+10)}
function update(dt){let dx=0,dy=0;if(keys.ArrowLeft||keys.a)dx--;if(keys.ArrowRight||keys.d)dx++;if(keys.ArrowUp||keys.w)dy--;if(keys.ArrowDown||keys.s)dy++;player.moving=!!(dx||dy);if(dx||dy){let l=Math.hypot(dx,dy);player.x+=dx/l*player.speed*dt;player.y+=dy/l*player.speed*dt;player.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');}player.x=Math.max(35,Math.min(world.w-35,player.x));player.y=Math.max(35,Math.min(world.h-35,player.y));cam.x=Math.max(0,Math.min(world.w-VW,player.x-VW/2));cam.y=Math.max(0,Math.min(world.h-VH,player.y-VH/2));if(dx)face=dx>0?1:-1;const gx=player.x-face*40,gy=player.y+6,d=Math.hypot(gx-pal.x,gy-pal.y);pal.moving=d>6;if(pal.moving){const m=Math.min(d,player.speed*dt*.95);pal.x+=(gx-pal.x)/d*m;pal.y+=(gy-pal.y)/d*m;if(Math.abs(gx-pal.x)>2)pal.face=gx>pal.x?1:-1}frame+=dt*1000;}
function loop(t){if(!running)return;let dt=Math.min((t-last)/1000||0,.035);last=t;if(!dialogueOpen)update(dt);draw();requestAnimationFrame(loop)}
function updateUI(){document.getElementById('honey-count').textContent=inventory.honey;document.getElementById('wood-count').textContent=inventory.wood;document.getElementById('berry-count').textContent=inventory.berry;let n=Object.values(inventory).reduce((a,b)=>a+b,0);document.getElementById('quest-count').textContent=Math.min(n,3)+' / 3';document.getElementById('quest-meter').style.width=Math.min(n/3*100,100)+'%';if(n>=3){document.getElementById('quest-list').innerHTML='<li>✓ Reunir 3 provisiones</li><li>◯ Hablar con el guardaparque</li>';document.getElementById('quest-desc').textContent='¡Ya tienen provisiones! Volvé con el guardaparque para abrir el sendero.'}}
function showDialogue(speaker,text){dialogueOpen=true;document.getElementById('speaker').textContent=speaker;document.getElementById('dialogue-text').textContent=text;document.getElementById('dialogue').classList.remove('hidden')}
function interact(){if(dialogueOpen){closeDialogue();return}let near=props.find(p=>!collected.has(p.id)&&Math.hypot(p.x-player.x,p.y-player.y)<48);if(near){collected.add(near.id);inventory[near.type]++;updateUI();let names={wood:'Encontraste madera seca. Puede servir para el campamento.',berry:'Encontraste frutos patagónicos. ¡Pooh los guarda con cuidado!',honey:'¡Un pequeño tarro de miel! Pooh está encantado.'};showDialogue(near.type==='honey'?'POOH':'MICKEY',names[near.type]);return}if(Math.hypot(npc.x-player.x,npc.y-player.y)<65){let n=Object.values(inventory).reduce((a,b)=>a+b,0);if(n>=3&&!questDone){questDone=true;document.getElementById('quest-list').innerHTML='<li>✓ Reunir 3 provisiones</li><li>✓ Hablar con el guardaparque</li>';document.getElementById('quest-title').textContent='¡Sendero habilitado!';document.getElementById('quest-desc').textContent='El camino hacia Villa La Angostura está abierto. La aventura recién empieza.';showDialogue('GUARDAPARQUE','¡Buen trabajo, viajeros! El sendero está despejado. Sigan hacia el sur: los lagos y las montañas los esperan. Próxima parada: Villa La Angostura.');}else showDialogue('GUARDAPARQUE','¡Bienvenidos a la cordillera! Estoy preparando el sendero. ¿Me ayudan a reunir tres provisiones que quedaron dispersas por el bosque?');return}showDialogue('MICKEY','Exploremos un poco más. Tiene que haber algo útil por acá.')}
function closeDialogue(){dialogueOpen=false;document.getElementById('dialogue').classList.add('hidden')}
document.getElementById('start').addEventListener('click',()=>{document.getElementById('start-screen').classList.add('hidden');running=true;last=performance.now();requestAnimationFrame(loop);showDialogue('GUARDAPARQUE','¡Qué bueno verlos! Están en los bosques de San Martín de los Andes. El viaje hacia el sur será largo. Antes de partir, necesito una mano con unas provisiones.')});document.getElementById('dialogue-next').addEventListener('click',closeDialogue);document.getElementById('action').addEventListener('click',interact);window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[e.key]=true;keys[k]=true;if((k==='e'||k===' ')&&running&&!e.repeat){e.preventDefault();interact()}});window.addEventListener('keyup',e=>{keys[e.key]=false;keys[e.key.toLowerCase()]=false});document.querySelectorAll('.mobile-pad button').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});document.getElementById('sound').addEventListener('click',()=>{document.getElementById('sound').textContent=document.getElementById('sound').textContent==='♫'?'♪':'♫'});cam.x=player.x-VW/2;cam.y=player.y-VH/2;portraits();draw();window.addEventListener('blur',()=>keys={});
})();
