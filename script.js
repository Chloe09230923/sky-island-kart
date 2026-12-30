(() => {
const $ = id => document.getElementById(id);
const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
const W=1200,H=720, colors=['#ff647c','#54c8ff','#ffd34f','#bd83ff','#ff9c50','#62e6a2','#f278bd','#6be3dc','#d5e2f7','#f4f4f4'];
const names=['YOU','NOVA','BOLT','PIXEL','ROCKET','COMET','FLASH','SHADOW','SPARK','WAVE'];
let running=false,finished=false,last=0,elapsed=0,frame=0,speed=0,steer=0,throttle=false,lap=0,progress=0,trackDistance=0,hasItem=false,boost=0,slip=0,playerLane=0, racers=[],particles=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function makeRacers(){racers=names.map((name,i)=>({name,color:colors[i],p:i===0?0:Math.random()*.035,lane:i===0?0:(i%3-1)*.33,pace:i===0?0:.00017+Math.random()*.00010,stun:0,finishedAt:null}));}
function curve(t){return Math.sin(t*Math.PI*2)*.52+Math.sin(t*Math.PI*6)*.16+Math.sin(t*Math.PI*10)*.065;}
function road(z,offset=0){const t=(trackDistance/3+z*.83)%1;return {x:W/2+curve(t)*330*z+offset*330*z,y:125+z*535,w:45+z*405};}
function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.fill();}
function drawBackground(){
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#53b9f5');sky.addColorStop(.55,'#b4e9fa');sky.addColorStop(1,'#e1f8ff');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // distant floating islands
 for(let i=0;i<7;i++){let x=(i*211+80)%1300-40,y=145+(i%3)*45;ctx.fillStyle='#4e9d73';ctx.beginPath();ctx.ellipse(x,y,70,22,0,0,Math.PI*2);ctx.fill();polygon([[x-38,y+7],[x+38,y+7],[x+13,y+68],[x-10,y+53]],'#956b4c');}
 // castle silhouette
 ctx.fillStyle='#f7e9d3';ctx.fillRect(820,110,145,90);ctx.fillRect(845,78,35,125);ctx.fillRect(905,55,42,145);ctx.fillStyle='#db667b';polygon([[840,80],[862,35],[885,80]],'#d75d70');polygon([[900,58],[926,13],[952,58]],'#d75d70');
 // waterfall
 ctx.fillStyle='#d7f8ff';ctx.fillRect(70,195,52,160);ctx.fillStyle='#83e4fa';ctx.fillRect(78,195,10,150);ctx.fillRect(103,195,8,160);
}
function drawKart(x,y,s,color,isPlayer=false){
 ctx.save();ctx.translate(x,y);ctx.fillStyle='#172033';ctx.beginPath();ctx.ellipse(0,s*.45,s*.78,s*.28,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#17202b';ctx.fillRect(-s*.8,-s*.08,s*.25,s*.65);ctx.fillRect(s*.55,-s*.08,s*.25,s*.65);
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-s*.72,s*.35);ctx.lineTo(-s*.58,-s*.35);ctx.quadraticCurveTo(0,-s*.9,s*.58,-s*.35);ctx.lineTo(s*.72,s*.35);ctx.closePath();ctx.fill();
 ctx.fillStyle='#c8f3ff';ctx.beginPath();ctx.ellipse(0,-s*.38,s*.34,s*.23,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#fff3a4';ctx.fillRect(-s*.55,s*.12,s*.22,s*.1);ctx.fillRect(s*.33,s*.12,s*.22,s*.1);
 if(isPlayer){ctx.fillStyle='#fff';ctx.font=`900 ${Math.max(13,s*.34)}px sans-serif`;ctx.textAlign='center';ctx.fillText('YOU',0,-s*.98);}
 ctx.restore();
}
function drawTrack(){
 // track ribbon segments, horizon to foreground
 for(let i=0;i<48;i++){let z1=i/48,z2=(i+1)/48,a=road(z1),b=road(z2);
 polygon([[a.x-a.w,a.y],[a.x+a.w,a.y],[b.x+b.w,b.y],[b.x-b.w,b.y]],i%2?'#626d7d':'#707c8d');
 polygon([[a.x-a.w,a.y],[a.x-a.w+10*z1+3,a.y],[b.x-b.w+10*z2+3,b.y],[b.x-b.w,b.y]],i%2?'#f8f4ed':'#ed5360');
 polygon([[a.x+a.w,a.y],[a.x+a.w-10*z1-3,a.y],[b.x+b.w-10*z2-3,b.y],[b.x+b.w,b.y]],i%2?'#f8f4ed':'#ed5360');
 if(i%3===0)polygon([[a.x-3*z1,a.y],[a.x+3*z1,a.y],[b.x+3*z2,b.y],[b.x-3*z2,b.y]],'#e7edf2');
 }
 // roadside trees and neon arrow boards
 for(let i=0;i<19;i++){let z=(i/19+frame*.000025)%1,p=road(z);for(const side of [-1,1]){let x=p.x+side*(p.w+35+z*30),y=p.y,s=7+z*23;ctx.fillStyle='#79543d';ctx.fillRect(x-s*.16,y-s*1.2,s*.32,s*1.2);ctx.fillStyle=i%2?'#239b61':'#35b86b';ctx.beginPath();ctx.arc(x,y-s*1.3,s*.65,0,Math.PI*2);ctx.fill();}}
 // item boxes
 for(let i=0;i<8;i++){let z=(i/8+0.18-trackDistance*.035+1)%1;if(z>.08&&z<.86){let p=road(z,(i%2?-.48:.48)),s=9+z*24;ctx.save();ctx.translate(p.x,p.y-22*z);ctx.rotate(frame*.012);ctx.shadowColor='#75eaff';ctx.shadowBlur=20;ctx.fillStyle='#62dff5';ctx.fillRect(-s/2,-s/2,s,s);ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.font=`900 ${s*.8}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',0,1);ctx.restore();}}
 // start arch in far background
 const arch=road(.16);ctx.strokeStyle='#253c69';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(arch.x-100,arch.y);ctx.lineTo(arch.x-100,arch.y-70);ctx.lineTo(arch.x+100,arch.y-70);ctx.lineTo(arch.x+100,arch.y);ctx.stroke();ctx.fillStyle='#ffdf70';ctx.font='900 24px sans-serif';ctx.textAlign='center';ctx.fillText('GO!',arch.x,arch.y-76);
}
function draw(){
 drawBackground();drawTrack();
 const others=racers.slice(1).sort((a,b)=>b.p-a.p);
 others.forEach(r=>{let rel=(r.p-racers[0].p+1)%1;if(rel<.018||rel>.9)return;let z=clamp(1-rel,.05,.83),p=road(z,r.lane);drawKart(p.x,p.y-12*z,12+z*35,r.color);});
 const p=road(.87,playerLane);drawKart(p.x,p.y-8,43,colors[0],true);
 // vignette
 const v=ctx.createLinearGradient(0,0,0,H);v.addColorStop(0,'#06172a00');v.addColorStop(1,'#06172a55');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}
function ranking(){return [...racers].sort((a,b)=>b.p-a.p);}
function renderUI(){
 const order=ranking(),rank=order.findIndex(r=>r.name==='YOU')+1;
 $('rank').textContent=`${rank} / 10`;$('lap').textContent=`${Math.min(3,Math.floor(progress)+1)} / 3`;$('speed').textContent=Math.round(speed);
 $('leaderboard').innerHTML=order.map((r,i)=>`<li><span class="pos">${String(i+1).padStart(2,'0')}</span><span class="car-dot" style="background:${r.color};color:${r.color}"></span><span class="driver">${r.name==='YOU'?'你':r.name}</span><span class="progress">${Math.min(3,Math.floor(r.p/1)+1)} 圈</span></li>`).join('');
 $('itemStatus').textContent=hasItem?'🎁 已取得道具':'尚未取得';
}
function endRace(){running=false;finished=true;const order=ranking(),rank=order.findIndex(r=>r.name==='YOU')+1; $('finishTitle').textContent=rank<=5?'🎉 成功晉級前五名！':'比賽結束';$('finishSubtitle').textContent=`你的最終名次：第 ${rank} 名。前五名獲得晉級資格。`;$('podium').innerHTML=order.slice(0,5).map((r,i)=>`<div><b>${['🥇','🥈','🥉','4','5'][i]}</b>${r.name==='YOU'?'你':r.name}</div>`).join('');$('finishOverlay').classList.remove('hidden');$('raceState').textContent='比賽結束';}
function update(dt){
 if(!running)return;frame+=dt;elapsed+=dt;
 let target=throttle?145:0;if(boost>0){target=205;boost-=dt;}if(slip>0){slip-=dt;target*=.65;}
 speed+=(target-speed)*Math.min(1,dt*.0025);playerLane=clamp(playerLane+steer*dt*.00125*(speed/100),-.8,.8);
 const move=speed*dt*.0000023;racers[0].p+=move;trackDistance+=move;progress=racers[0].p;
 racers.slice(1).forEach(r=>{if(r.stun>0)r.stun-=dt;else r.p+=r.pace*dt;});
 // collect items as player passes the visual item lane
 if(!hasItem&&Math.random()<dt*.00018&&speed>35){hasItem=true;$('raceState').textContent='取得道具！';}
 if(progress>=3){racers[0].p=3;endRace();}
 renderUI();
}
function loop(t){const dt=Math.min(40,t-last||16);last=t;update(dt);draw();requestAnimationFrame(loop);}
function reset(){running=false;finished=false;frame=0;elapsed=0;speed=0;steer=0;throttle=false;lap=0;progress=0;trackDistance=0;hasItem=false;boost=0;slip=0;playerLane=0;makeRacers();$('finishOverlay').classList.add('hidden');$('startOverlay').classList.remove('hidden');$('raceState').textContent='等待起跑';renderUI();draw();}
function start(){if(finished)reset();running=true;$('startOverlay').classList.add('hidden');$('raceState').textContent='比賽進行中';}
$('startBtn').addEventListener('click',start);$('againBtn').addEventListener('click',()=>{reset();start();});
$('itemBtn').addEventListener('pointerdown',e=>{e.preventDefault();if(!running)return;if(!hasItem){$('raceState').textContent='還沒有道具，繼續收集！';return;}hasItem=false;boost=1300;const target=racers.slice(1).sort((a,b)=>b.p-a.p)[0];if(target)target.stun=1800;$('raceState').textContent='道具發動！加速衝刺！';renderUI();});
const gas=$('throttleBtn');gas.addEventListener('pointerdown',e=>{e.preventDefault();throttle=true;gas.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>gas.addEventListener(ev,()=>throttle=false));
const joy=$('joystick'),knob=$('joystickKnob');let joyActive=false;
function joyMove(e){const r=joy.getBoundingClientRect();let x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=26,l=Math.hypot(x,y);if(l>m){x=x/l*m;y=y/l*m;}knob.style.transform=`translate(${x}px,${y}px)`;steer=x/m;}
joy.addEventListener('pointerdown',e=>{e.preventDefault();joyActive=true;joy.setPointerCapture(e.pointerId);joyMove(e);});joy.addEventListener('pointermove',e=>{if(joyActive)joyMove(e);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>joy.addEventListener(ev,()=>{joyActive=false;steer=0;knob.style.transform='translate(0,0)';}));
window.addEventListener('keydown',e=>{if(['ArrowUp','w','W'].includes(e.key))throttle=true;if(['ArrowLeft','a','A'].includes(e.key))steer=-1;if(['ArrowRight','d','D'].includes(e.key))steer=1;if(e.code==='Space')$('itemBtn').dispatchEvent(new PointerEvent('pointerdown'));});window.addEventListener('keyup',e=>{if(['ArrowUp','w','W'].includes(e.key))throttle=false;if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key))steer=0;});
$('consoleLink').addEventListener('click',()=>window.open(location.pathname+'?console=1','_blank'));
if(new URLSearchParams(location.search).has('console')){document.body.innerHTML=`<div style="max-width:1000px;margin:35px auto;padding:25px;color:#fff;font-family:system-ui;background:#0b1930;border:1px solid #345;border-radius:18px"><h1>🏁 天空島嶼賽車｜賽事控制台</h1><p>展示原型控制台。正式多人版需串接即時遊戲伺服器。</p><div style="display:flex;gap:12px;flex-wrap:wrap"><div style="padding:20px;background:#172a48;border-radius:12px">參賽車手<br><b style="font-size:28px">10</b></div><div style="padding:20px;background:#172a48;border-radius:12px">比賽圈數<br><b style="font-size:28px">3</b></div><div style="padding:20px;background:#172a48;border-radius:12px">晉級名額<br><b style="font-size:28px;color:#ffd45a">前 5 名</b></div></div><p style="margin-top:25px">控制台預留功能：開始／暫停比賽、即時排名、車手狀態、最終前五名成績。</p><button onclick="location.href=location.pathname" style="padding:12px 20px;border-radius:8px;background:#ffd45a;border:0;font-weight:bold">返回玩家畫面</button></div>`;return;}
reset();requestAnimationFrame(loop);
})();