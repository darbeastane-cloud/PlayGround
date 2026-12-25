(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=s=>document.querySelector(s),hud=$('#hud'),menu=$('#menu'),result=$('#result');
const ui={speed:$('#speed'),distance:$('#distance'),best:$('#best'),dodges:$('#dodges'),gear:$('#gear'),nitro:$('#nitroFill'),nitroPct:$('#nitroPct')};
let W=innerWidth,H=innerHeight,dpr=1,gameState='menu',last=0,elapsed=0,spawnClock=0,playerX=0,speed=0,nitro=100,distance=0,dodges=0,shake=0,flash=0;
let traffic=[],particles=[],keys={},best=Number(localStorage.getItem('tehranRunBest')||0),roadPhase=0;
const lanes=[-.67,0,.67],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a);
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
function reset(){gameState='playing';last=performance.now();elapsed=0;spawnClock=.3;playerX=0;speed=0;nitro=100;distance=0;dodges=0;shake=0;flash=0;traffic=[];particles=[];roadPhase=0;menu.classList.add('hide');result.style.display='none';hud.classList.remove('hide');ui.best.innerHTML=`${best.toFixed(1)} <em>KM</em>`}
function endRun(){if(gameState!=='playing')return;gameState='crash';speed=0;flash=1;setTimeout(()=>{if(gameState!=='crash')return;gameState='result';hud.classList.add('hide');$('#finalDistance').textContent=distance.toFixed(1);$('#finalDodges').textContent=`${dodges} CARS DODGED`;$('#resultTitle').textContent=distance>best?'NEW RECORD':'WIPED OUT';if(distance>best){best=distance;localStorage.setItem('tehranRunBest',best)}result.style.display='flex'},650)}
$('#startBtn').addEventListener('click',reset);$('#againBtn').addEventListener('click',reset);
function keyDown(e){if(e.key==='Enter'&&(gameState==='menu'||gameState==='result')){e.preventDefault();reset();return}if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Space'].includes(e.key)){e.preventDefault();keys[e.code==='Space'?'Space':e.key]=true;if(gameState==='menu'&&e.key===' ')reset()}}
function keyUp(e){keys[e.code==='Space'?'Space':e.key]=false}
addEventListener('keydown',keyDown);addEventListener('keyup',keyUp);addEventListener('blur',()=>keys={});
document.querySelectorAll('.touch-btn').forEach(btn=>{const k=btn.dataset.key;const down=e=>{e.preventDefault();keys[k]=true;btn.setPointerCapture?.(e.pointerId)};const up=e=>{e.preventDefault();keys[k]=false};btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up)});
function curveAt(p){return Math.sin(roadPhase*.00065+p*2.2)*.33+Math.sin(roadPhase*.00028+p*4.4)*.13}
function roadCenter(p){return W*.5+curveAt(p)*W*.27}
function roadHalf(p){return W*(.055+.445*Math.pow(p,1.05))}
function project(z,lane=0){const p=1-clamp(z,0,1),y=H*.365+Math.pow(p,1.63)*H*.69,half=roadHalf(p),center=roadCenter(p);return{x:center+lane*half*.82,y,p,half,scale:.15+p*1.5}}
function poly(points,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fill()}
function drawSky(){let g=ctx.createLinearGradient(0,0,0,H*.61);g.addColorStop(0,'#111b2b');g.addColorStop(.55,'#46536b');g.addColorStop(1,'#dd8666');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // soft moon and distant Alborz range
 ctx.fillStyle='#f2d9b5';ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(W*.77,H*.19,Math.max(15,W*.018),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 poly([[0,H*.365],[0,H*.31],[W*.08,H*.28],[W*.15,H*.315],[W*.23,H*.235],[W*.29,H*.29],[W*.37,H*.22],[W*.44,H*.31],[W*.52,H*.255],[W*.62,H*.32],[W*.7,H*.26],[W*.79,H*.31],[W*.87,H*.23],[W,H*.30],[W,H*.39]],'#697789');
 poly([[W*.16,H*.29],[W*.23,H*.235],[W*.29,H*.29],[W*.25,H*.272],[W*.23,H*.283],[W*.21,H*.27]],'#d9d6d0');poly([[W*.31,H*.27],[W*.37,H*.22],[W*.44,H*.31],[W*.39,H*.273],[W*.37,H*.281],[W*.35,H*.26]],'#e1dcd2');poly([[W*.77,H*.29],[W*.87,H*.23],[W,H*.30],[W*.9,H*.278],[W*.87,H*.286],[W*.84,H*.26]],'#dedbd5');
 // distant city glow
 let glow=ctx.createRadialGradient(W*.52,H*.39,0,W*.52,H*.39,W*.48);glow.addColorStop(0,'#ffbf7b55');glow.addColorStop(1,'#ffbf7b00');ctx.fillStyle=glow;ctx.fillRect(0,H*.25,W,H*.3);
}
function drawCity(){const horizon=H*.365;ctx.fillStyle='#252b35';ctx.fillRect(0,horizon,W,H*.12);let step=Math.max(37,W*.055);let off=((roadPhase*.026)%step);for(let i=-1;i<W/step+2;i++){let x=i*step-off;let seed=((i+101)*92821)%997/997;let bw=step*(.58+seed*.35),bh=H*(.045+seed*.12);let y=horizon-bh+H*.018;ctx.fillStyle=['#303744','#29323e','#39404b','#252d38'][Math.floor(seed*4)];ctx.fillRect(x,y,bw,bh+H*.025);ctx.fillStyle='#ffcf8a';for(let wx=x+5;wx<x+bw-3;wx+=Math.max(8,bw*.23))for(let wy=y+7;wy<y+bh;wy+=9){if(((Math.floor(wx+wy+i*7)*13)%9)>3){ctx.globalAlpha=.3+seed*.35;ctx.fillRect(wx,wy,2,3)}}ctx.globalAlpha=1}
 // luminous avenue and boulevard margins
 ctx.fillStyle='#f2b784';ctx.globalAlpha=.1;ctx.fillRect(0,horizon+H*.055,W,H*.08);ctx.globalAlpha=1;
}
function drawRoad(){const horizon=H*.365;ctx.fillStyle='#55594d';ctx.fillRect(0,horizon,W,H-horizon);
 // asphalt field / shoulder polygon
 const roadPoints=[];for(let i=0;i<=100;i++){const p=i/100;roadPoints.push([roadCenter(p)-roadHalf(p),horizon+Math.pow(p,1.63)*H*.69])}for(let i=100;i>=0;i--){const p=i/100;roadPoints.push([roadCenter(p)+roadHalf(p),horizon+Math.pow(p,1.63)*H*.69])}poly(roadPoints,'#30383e');
 const slices=100;for(let i=0;i<slices;i++){const p1=i/slices,p2=(i+1)/slices;const y1=horizon+Math.pow(p1,1.63)*H*.69,y2=horizon+Math.pow(p2,1.63)*H*.69;const c1=roadCenter(p1),c2=roadCenter(p2),h1=roadHalf(p1),h2=roadHalf(p2);
 // lane separators dashed, solid edge line
 for(let line=-1;line<=1;line++){if(line===0)continue;let dash=(roadPhase*.0012+i/12)%1;if(dash<.46){ctx.strokeStyle='#c7c8b8';ctx.globalAlpha=.25+p1*.42;ctx.lineWidth=Math.max(.7,p1*2.2);ctx.beginPath();ctx.moveTo(c1+line*h1*.335,y1);ctx.lineTo(c2+line*h2*.335,y2);ctx.stroke();ctx.globalAlpha=1}}
 }
 // painted outer lane edges
 ctx.strokeStyle='#d9cdb8';ctx.globalAlpha=.6;ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=50;i++){let p=i/50,x=roadCenter(p)-roadHalf(p)*.95,y=horizon+Math.pow(p,1.63)*H*.69;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();ctx.beginPath();for(let i=0;i<=50;i++){let p=i/50,x=roadCenter(p)+roadHalf(p)*.95,y=horizon+Math.pow(p,1.63)*H*.69;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();ctx.globalAlpha=1;
}
function drawAzadi(){const x=W*.19,y=H*.367,s=Math.min(W,H)*.18;ctx.save();ctx.translate(x,y);ctx.scale(s/180,s/180);ctx.shadowColor='#ffbd82';ctx.shadowBlur=18;poly([[-56,0],[-43,-33],[-33,-55],[-21,-67],[0,-74],[21,-67],[33,-55],[43,-33],[56,0],[35,0],[26,-31],[15,-45],[0,-50],[-15,-45],[-26,-31],[-35,0]],'#babbb7');ctx.shadowBlur=0;poly([[-55,0],[-46,-8],[-31,-8],[-23,-35],[-15,-45],[0,-49],[15,-45],[23,-35],[31,-8],[46,-8],[55,0],[0,5]],'#d5d1c3');ctx.fillStyle='#7f8583';ctx.fillRect(-4,-45,8,35);poly([[-41,-11],[-33,-26],[-29,-10],[0,-8],[29,-10],[33,-26],[41,-11],[0,-4]],'#e5d7be');ctx.restore()}
function drawStreet(){const horizon=H*.365;
 for(let side of [-1,1])for(let n=0;n<9;n++){let z=((n/9+((roadPhase*.00013)%1))%1);let p=1-z;if(p<.1)continue;let y=horizon+Math.pow(p,1.63)*H*.69;let x=roadCenter(p)+side*roadHalf(p)*1.08;let s=.18+p*1.7;ctx.lineCap='round';ctx.strokeStyle='#222930';ctx.lineWidth=Math.max(1,s*2.1);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-34*s);ctx.lineTo(x+side*13*s,y-39*s);ctx.stroke();ctx.strokeStyle='#f9c98c';ctx.lineWidth=Math.max(2,s*3);ctx.beginPath();ctx.moveTo(x+side*9*s,y-39*s);ctx.lineTo(x+side*17*s,y-39*s);ctx.stroke();ctx.fillStyle='#ffd69b';ctx.globalAlpha=.14;ctx.beginPath();ctx.arc(x+side*17*s,y-39*s,15*s,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 if(n%3===1){ctx.strokeStyle='#3b3b32';ctx.lineWidth=Math.max(1,s*4);ctx.beginPath();ctx.moveTo(x+side*27*s,y);ctx.lineTo(x+side*27*s,y-27*s);ctx.stroke();ctx.strokeStyle='#485442';ctx.lineWidth=Math.max(1,s*3);for(let k=0;k<5;k++){ctx.beginPath();ctx.moveTo(x+side*27*s,y-27*s);ctx.quadraticCurveTo(x+side*(32+k*2)*s,y-(36-k%2*4)*s,x+side*(37+k*2)*s,y-27*s);ctx.stroke()}}
 }
 drawAzadi();
 for(let side of [-1,1])for(let n=0;n<4;n++){let z=((n/4+((roadPhase*.0002+.3)%1))%1),p=1-z;if(p<.2)continue;let y=horizon+Math.pow(p,1.63)*H*.69,x=roadCenter(p)+side*roadHalf(p)*1.28,s=.4+p*1.3;ctx.fillStyle='#252d32';ctx.fillRect(x-25*s,y-30*s,50*s,22*s);ctx.fillStyle=n%2?'#dc493d':'#d9ff36';ctx.globalAlpha=.8;ctx.fillRect(x-21*s,y-26*s,42*s,2*s);ctx.globalAlpha=1;ctx.fillStyle='#eee';ctx.font=`700 ${Math.max(6,6*s)}px Rajdhani`;ctx.textAlign='center';ctx.fillText(n%2?'TEHRAN':'آزادی',x,y-16*s)}
}
function drawCar(x,y,w,h,color,player=false,tilt=0){ctx.save();ctx.translate(x,y);ctx.rotate(tilt);let s=w/78;ctx.scale(s,s);ctx.translate(-39,-88);ctx.fillStyle='#0009';ctx.beginPath();ctx.ellipse(39,87,40,10,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#111518';for(const [tx,ty] of [[5,35],[62,35],[5,67],[62,67]]){ctx.beginPath();ctx.roundRect(tx,ty,11,20,3);ctx.fill()}
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(10,76);ctx.lineTo(7,63);ctx.lineTo(12,48);ctx.lineTo(18,36);ctx.lineTo(22,19);ctx.quadraticCurveTo(25,10,34,8);ctx.lineTo(49,8);ctx.quadraticCurveTo(57,10,60,20);ctx.lineTo(66,39);ctx.lineTo(72,51);ctx.lineTo(75,66);ctx.lineTo(70,78);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(255,255,255,.2)';ctx.beginPath();ctx.moveTo(12,61);ctx.lineTo(22,58);ctx.lineTo(23,72);ctx.lineTo(13,72);ctx.fill();ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.moveTo(66,58);ctx.lineTo(72,62);ctx.lineTo(69,73);ctx.lineTo(62,72);ctx.fill();
 poly([[22,35],[27,17],[33,13],[48,13],[55,19],[61,36],[53,40],[27,40]],'#192831');poly([[29,33],[33,17],[47,17],[53,34]],'#344750');ctx.strokeStyle='#82939a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(39,15);ctx.lineTo(39,38);ctx.stroke();ctx.fillStyle='rgba(255,255,255,.13)';poly([[18,43],[60,43],[66,59],[13,59]],ctx.fillStyle);ctx.fillStyle='#101619';ctx.fillRect(29,67,20,5);ctx.fillStyle=player?'#ff3347':'#ff4a31';ctx.shadowColor=player?'#ff354b':'#fa523a';ctx.shadowBlur=player?14:6;ctx.fillRect(13,70,13,5);ctx.fillRect(53,70,13,5);ctx.shadowBlur=0;ctx.fillStyle='#fff1c8';ctx.fillRect(15,45,10,4);ctx.fillRect(53,45,10,4);
 if(player){ctx.fillStyle='#d9ff36';ctx.fillRect(36,56,7,3);ctx.fillStyle='#fff';ctx.globalAlpha=.85;ctx.font='bold 5px sans-serif';ctx.textAlign='center';ctx.fillText('TEHRAN',39,65);ctx.globalAlpha=1}ctx.restore()}
function drawTraffic(){for(const car of traffic){let q=project(car.z,car.lane),width=Math.max(10,q.scale*43);drawCar(q.x,q.y,width,width*1.6,car.color,false,car.tilt||0)}}
function drawPlayer(){const x=roadCenter(.98)+playerX*roadHalf(.98)*.8,y=H*.89,w=Math.min(112,W*.13);if(keys.Space&&nitro>0&&gameState==='playing'){for(let side of [-1,1]){ctx.globalAlpha=.75;poly([[x+side*w*.19,y-8],[x+side*w*.35,y-4],[x+side*w*.29,y+rand(10,28)],[x+side*w*.16,y+6]],'#78ddff')}ctx.globalAlpha=1}drawCar(x,y,w,w*1.6,'#e8e9e3',true,clamp(-playerX*.05,-.09,.09))}
function update(dt){if(gameState==='playing'){
 elapsed+=dt;const accelerating=keys.ArrowUp||keys.KeyW,braking=keys.ArrowDown||keys.KeyS,boost=(keys.Space||keys.ShiftLeft||keys.ShiftRight)&&nitro>0;
 speed+= (accelerating?88: -20)*dt;if(braking)speed-=125*dt;if(boost){speed+=105*dt;nitro=Math.max(0,nitro-32*dt)}else nitro=Math.min(100,nitro+8*dt);speed=clamp(speed,0,boost?270:220);
 let steer=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);playerX+=steer*dt*(.85+speed/145);playerX=clamp(playerX,-1.35,1.35);if(Math.abs(playerX)>1.08){speed=Math.max(0,speed-65*dt);if(Math.abs(playerX)>1.31&&speed>45)endRun()}
 distance+=speed*dt/3600;roadPhase+=speed*dt*3.4;spawnClock-=dt;
 if(spawnClock<=0){let lane=lanes[Math.floor(Math.random()*lanes.length)];if(Math.random()<.25)lane=lanes[Math.floor(Math.random()*lanes.length)];traffic.push({z:1,lane,speed:rand(70,145),color:['#c94d3c','#4e8fc4','#d4a444','#709071','#ddd9cc','#8964a8'][Math.floor(Math.random()*6)],passed:false});spawnClock=rand(.6,1.02)*Math.max(.52,1-speed/500)}
 for(const car of traffic){car.z-=dt*(.09+speed/230*.42)*(1-car.speed/570);if(!car.passed&&car.z<.1){car.passed=true;if(Math.abs(playerX*.8-car.lane*.82)<.34){endRun()}else{dodges++;particles.push({text:'+1',x:W*.5,y:H*.55,life:.8})}}}traffic=traffic.filter(c=>c.z>-.08);
 if(speed<10&&accelerating===false){} }
 for(const p of particles)p.life-=dt;particles=particles.filter(p=>p.life>0);shake=Math.max(0,shake-dt*18);flash=Math.max(0,flash-dt*1.7);
}
function draw(){ctx.save();if(shake)ctx.translate(rand(-shake,shake),rand(-shake,shake));drawSky();drawCity();drawRoad();drawStreet();drawTraffic();drawPlayer();
 // speed glow, subtle edge vignette
 if(speed>150&&gameState==='playing'){ctx.strokeStyle='#c8edff';ctx.globalAlpha=(speed-150)/700;ctx.lineWidth=2;for(let i=0;i<8;i++){let x=((i*137+roadPhase*.16)%(W+100))-50;ctx.beginPath();ctx.moveTo(x,H*.55);ctx.lineTo(x-8,H*.8);ctx.stroke()}ctx.globalAlpha=1}
 let vg=ctx.createRadialGradient(W*.5,H*.52,H*.12,W*.5,H*.52,H*.78);vg.addColorStop(0,'transparent');vg.addColorStop(1,'#080d16aa');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 if(flash){ctx.fillStyle=`rgba(255,246,221,${flash*.55})`;ctx.fillRect(0,0,W,H)}for(const p of particles){ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle='#d9ff36';ctx.font='800 24px Rajdhani';ctx.textAlign='center';ctx.fillText(p.text,p.x,p.y-(.8-p.life)*30)}ctx.globalAlpha=1;ctx.restore();
}
function loop(now){let dt=Math.min(.04,(now-(last||now))/1000);last=now;if(gameState==='playing')update(dt);else{roadPhase+=dt*95;if(gameState==='crash'){shake=Math.max(shake,4);flash=Math.max(flash,.5)}}draw();if(gameState==='playing'){ui.speed.textContent=String(Math.round(speed)).padStart(3,'0');ui.distance.innerHTML=`${distance.toFixed(1)} <em>KM</em>`;ui.dodges.textContent=dodges;ui.gear.textContent=String(clamp(Math.floor(speed/48)+1,1,6));ui.nitro.style.width=nitro+'%';ui.nitroPct.textContent=Math.round(nitro)+'%'}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();
