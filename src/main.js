import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const tg = window.Telegram?.WebApp;
tg?.ready();
tg?.expand();
// Keep vertical gestures inside the game instead of letting Telegram minimize the Mini App.
try {
  if (typeof tg?.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
} catch (error) {
  console.warn('Telegram vertical swipe lock unavailable:', error);
}
// Ask Telegram to confirm before closing the Mini App (where supported).
tg?.enableClosingConfirmation?.();
// Stop browser/page scrolling gestures from competing with game touch controls.
document.addEventListener('touchmove', (event) => {
  if (event.cancelable && event.target instanceof Element && event.target.closest('#game')) {
    event.preventDefault();
  }
}, { passive: false });
tg?.setHeaderColor?.('#070b13');
tg?.setBackgroundColor?.('#070b13');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b9cc);
scene.fog = new THREE.Fog(0x91b9cc, 38, 125);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 220);
camera.position.set(0, 2.2, 8);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.querySelector('#game').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8f2ff, 0x53616b, 2.1));
const sun = new THREE.DirectionalLight(0xffedcf, 2.4);
sun.position.set(-18, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const mat = (color, roughness=0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180,180), mat(0x667b6a));
ground.rotation.x = -Math.PI/2; ground.position.y = -0.08; ground.receiveShadow = true; scene.add(ground);

function box(w,h,d,x,y,z,color,cast=true){
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(color));
  m.position.set(x,y+h/2,z); m.castShadow=cast; m.receiveShadow=true; scene.add(m); return m;
}
// Main roads and sidewalks
box(12,.12,100,0,0,0,0x303b45,false);
box(100,.12,9,0,0,-12,0x303b45,false);
for(let z=-45;z<48;z+=8) box(.13,.02,3,0,.07,z,0xe8dca8,false);
box(100,.18,2,0,.02,-6,0xb6b8ae,false);
box(100,.18,2,0,.02,-18,0xb6b8ae,false);

// City blocks
const buildingColors=[0x8b9ca4,0xb5a89a,0x778b98,0xc0b8a8,0x657b89];
for(let i=0;i<18;i++){
  const side=i%2===0?-1:1, z=-42+Math.floor(i/2)*10;
  const w=5+Math.random()*3, h=5+Math.random()*12, d=6+Math.random()*3;
  const x=side*(10+Math.random()*5);
  const b=box(w,h,d,x,0,z,buildingColors[i%buildingColors.length]);
  // dark glass front
  box(w*.72,h*.55,.08,x,h*.18,z+d/2+.05,0x294b5a,false);
  // rooftop trim
  box(w+.15,.18,d+.15,x,h,z,0x394b56,false);
  // windows
  for(let yy=1.3;yy<h-1;yy+=2.1) for(let xx=-w*.32;xx<=w*.32;xx+=1.25){
    box(.65,.9,.09,x+xx,yy,z+d/2+.11,0x8ed8e8,false);
  }
}
// Beach, sea and promenade
const sea = new THREE.Mesh(new THREE.PlaneGeometry(90,55), new THREE.MeshStandardMaterial({color:0x238da8,roughness:.35,metalness:.08}));
sea.rotation.x=-Math.PI/2; sea.position.set(0,-.02,-68); scene.add(sea);
box(90,.12,7,0,0,-40,0xd4c19b,false);
for(let i=0;i<12;i++){
  const palm = new THREE.Group(); palm.position.set(-18+i*3.3,0,-37-Math.random()*2); scene.add(palm);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,3,7),mat(0x79563a)); trunk.position.y=1.5; palm.add(trunk);
  for(let j=0;j<6;j++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.32,2.4,5),mat(0x27764d));leaf.position.set(Math.cos(j*Math.PI/3)*.65,3.05+Math.sin(j*Math.PI/3)*.12,Math.sin(j*Math.PI/3)*.65);leaf.rotation.z=-Math.PI/2;leaf.rotation.y=j*Math.PI/3;palm.add(leaf);}
}
// Park trees
for(let i=0;i<15;i++){
  const x=(Math.random()-.5)*36, z=10+Math.random()*35;
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,1.8,7),mat(0x76513a));trunk.position.set(x,.9,z);scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.SphereGeometry(1.25,8,7),mat(0x34744f));crown.position.set(x,2.6,z);crown.castShadow=true;scene.add(crown);
}
// Café and gaming club landmarks
box(8,3,6,-13,0,7,0x4c555b);
box(8.2,.35,6.2,-13,3,7,0x182b3c);
box(5,1.1,.12,-13,1.2,10.05,0x43d7e9,false);
box(8,4,7,14,0,10,0x4c596b);
box(8.2,.3,7.2,14,4,10,0x1b2b40);
box(5,1,.12,14,1.5,13.55,0xa65bff,false);

// Parked car
const car=new THREE.Group(); car.position.set(3,.15,4); scene.add(car);
const body=new THREE.Mesh(new THREE.BoxGeometry(2.1,.65,3.8),mat(0x1c9bc0));body.position.y=.55;body.castShadow=true;car.add(body);
const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.65,.7,1.8),mat(0x243b4c));cabin.position.set(0,1.18,-.15);car.add(cabin);
for(const x of [-1,1])for(const z of [-1.25,1.25]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.22,12),mat(0x11151a));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.35,z);car.add(wheel);}

// Player and simple NPCs
const player=new THREE.Group(); scene.add(player); player.position.set(0,0,5);
const bodyPlayer=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.9,4,8),mat(0x172b48));bodyPlayer.position.y=.95;bodyPlayer.castShadow=true;player.add(bodyPlayer);
const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),mat(0xd6a47e));head.position.y=1.75;player.add(head);
const npcData=[];
function makeNpc(x,z,color,name){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.8,4,8),mat(color));torso.position.y=.88;g.add(torso);
 const h=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),mat(0xc99572));h.position.y=1.62;g.add(h);
 npcData.push({group:g,name,baseX:x,baseZ:z,phase:Math.random()*6});
}
makeNpc(-5,1,0x8b5cf6,'Амина');makeNpc(7,-3,0xe08b47,'Тимур');makeNpc(-10,14,0x3c9b82,'Марк');

let yaw=0, pitch=-.08, moveX=0, moveY=0, dragging=false, lastX=0,lastY=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;yaw-=dx*.004;pitch=clamp(pitch-dy*.003,-.65,.35);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);
renderer.domElement.addEventListener('pointercancel',()=>dragging=false);

const pad=document.querySelector('#movePad'), stick=document.querySelector('#stick');
let padPointer=null;
pad.addEventListener('pointerdown',e=>{padPointer=e.pointerId;pad.setPointerCapture(e.pointerId);updateStick(e);});
pad.addEventListener('pointermove',e=>{if(e.pointerId===padPointer)updateStick(e);});
function updateStick(e){const r=pad.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=34;if(len>max){dx=dx/len*max;dy=dy/len*max;}moveX=dx/max;moveY=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
function resetStick(){padPointer=null;moveX=0;moveY=0;stick.style.transform='translate(0,0)';}
pad.addEventListener('pointerup',resetStick);pad.addEventListener('pointercancel',resetStick);

const toast=document.querySelector('#toast');let toastTimer;
function notify(s){toast.textContent=s;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2300);}

async function authenticateTelegramPlayer(){
  if(!tg?.initData){
    notify('Открой игру через Telegram, чтобы войти в аккаунт.');
    return;
  }
  try{
    const response=await fetch('https://pskczvgjvbkmhldenmxe.supabase.co/functions/v1/pulse-api/telegram-auth',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({initData:tg.initData})
    });
    const result=await response.json();
    if(!response.ok){
      if(result.error==='server_not_configured'){
        notify('Сервер готов. Осталось подключить секрет бота в Supabase.');
      }else if(result.error==='telegram_auth_failed'){
        notify('Telegram не подтвердил вход. Перезапусти игру.');
      }else{
        notify('Не удалось войти. Попробуй ещё раз.');
      }
      return;
    }
    const name=result.player?.display_name||'Игрок';
    const mission=document.querySelector('.mission b');
    if(mission) mission.textContent='Привет, '+name+'!';

    // Load the player's saved world position using freshly verified Telegram initData.
    const stateResponse=await fetch('https://pskczvgjvbkmhldenmxe.supabase.co/functions/v1/pulse-api/player-state',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({initData:tg.initData,action:'load'})
    });
    const stateResult=await stateResponse.json();
    if(!stateResponse.ok||!stateResult.ok||!stateResult.state){
      notify('Вход выполнен, но сохранение пока не загрузилось.');
      return;
    }
    const saved=stateResult.state;
    if(saved.position){
      player.position.set(saved.position.x,saved.position.y,saved.position.z);
    }
    if(Number.isFinite(saved.rotation_y)) yaw=saved.rotation_y;
    const cashLabel=document.querySelector('.stats span:nth-child(2) b');
    if(cashLabel) cashLabel.textContent=Number(saved.cash||0).toLocaleString('ru-RU');
    playerReady=true;
    notify('Добро пожаловать, '+name+'! Прогресс загружен.');
  }catch(error){
    console.error('PULSE player login failed:',error);
    notify('Сервер пока недоступен. Попробуй позже.');
  }
}

let playerReady=false;
let saveInFlight=false;
const playerStateUrl='https://pskczvgjvbkmhldenmxe.supabase.co/functions/v1/pulse-api/player-state';

async function savePlayerState(keepalive=false){
  if(!playerReady||saveInFlight||!tg?.initData)return;
  saveInFlight=true;
  try{
    const response=await fetch(playerStateUrl,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({
        initData:tg.initData,
        action:'save',
        position:{x:player.position.x,y:player.position.y,z:player.position.z},
        rotationY:yaw
      }),
      keepalive
    });
    if(!response.ok){
      console.warn('PULSE player save returned HTTP',response.status);
    }
  }catch(error){
    console.warn('PULSE player save failed:',error);
  }finally{
    saveInFlight=false;
  }
}

// Save periodically and once more when the Mini App is closed or backgrounded.
setInterval(()=>savePlayerState(),7000);
window.addEventListener('pagehide',()=>savePlayerState(true));
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden') savePlayerState(true);
});

// Авторизация запускается только после перехода в альбомную ориентацию.
document.querySelector('#interactBtn').addEventListener('click',()=>{
 let closest=null,dist=Infinity;
 for(const n of npcData){const d=n.group.position.distanceTo(player.position);if(d<dist){dist=d;closest=n;}}
 if(dist<5) notify(`Ты познакомился с ${closest.name}. Скоро здесь появится настоящий ИИ-диалог.`);
 else notify('Подойди поближе к жителю, чтобы взаимодействовать.');
});
document.querySelector('#talkBtn').addEventListener('click',()=>notify('Голосовой ИИ подключим следующим этапом. Кнопка уже на месте.'));

const fullscreenBtn=document.querySelector('#fullscreenBtn');
let isGameFullscreen=Boolean(tg?.isFullscreen);
function syncFullscreenButton(){
  isGameFullscreen=Boolean(tg?.isFullscreen||document.fullscreenElement);
  fullscreenBtn.innerHTML=isGameFullscreen?'⤢ <span>ВЫЙТИ</span>':'⛶ <span>НА ВЕСЬ ЭКРАН</span>';
  fullscreenBtn.setAttribute('aria-label',isGameFullscreen?'Выйти из полноэкранного режима':'Развернуть игру на весь экран');
}
fullscreenBtn.addEventListener('click',async()=>{
  if(!tg){
    notify('Ты открыл игру в Safari. Полный экран для сайтов iPhone включается через «Поделиться» → «На экран Домой». В Telegram игра сможет запросить полноэкранный режим.');
    return;
  }
  if(!tg.isVersionAtLeast?.('8.0')||typeof tg.requestFullscreen!=='function'){
    tg.expand?.();
    notify('Обнови Telegram до последней версии: полноэкранный режим требует Telegram 8.0 или новее.');
    return;
  }
  try{
    if(tg.isFullscreen){
      tg.exitFullscreen();
    }else{
      tg.requestFullscreen();
    }
  }catch(error){
    notify('Telegram не смог включить полный экран на этом устройстве.');
  }
});
tg?.onEvent?.('fullscreenChanged',()=>{
  // Re-apply the gesture setting after Telegram changes the viewport mode.
  try { tg?.disableVerticalSwipes?.(); } catch {}
  syncFullscreenButton();
});
tg?.onEvent?.('fullscreenFailed',(event)=>{
  const reason=event?.error;
  notify(reason==='UNSUPPORTED'
    ?'Полноэкранный режим не поддерживается этой версией Telegram на устройстве.'
    :'Telegram не смог развернуть игру. Попробуй обновить приложение.');
});
document.addEventListener('fullscreenchange',syncFullscreenButton);
syncFullscreenButton();

// Fullscreen is requested only after the player has rotated the device to landscape.
function requestGameFullscreen(){
  if (!tg || typeof tg.requestFullscreen !== 'function' || tg.isFullscreen) return;
  try {
    const request = tg.requestFullscreen();
    request?.catch?.((error) => console.warn('Fullscreen request was rejected:', error));
  } catch (error) {
    console.warn('Fullscreen is unavailable:', error);
  }
}



const clock=new THREE.Clock();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const velocity=forward.multiplyScalar(-moveY).add(right.multiplyScalar(moveX));
 if(velocity.lengthSq()>.001){velocity.normalize();player.position.addScaledVector(velocity,dt*5);player.rotation.y=Math.atan2(velocity.x,velocity.z);}
 player.position.x=clamp(player.position.x,-25,25);player.position.z=clamp(player.position.z,-36,35);
 npcData.forEach(n=>{n.phase+=dt*.45;n.group.position.x=n.baseX+Math.sin(n.phase)*1.2;n.group.position.z=n.baseZ+Math.cos(n.phase*.7)*.7;n.group.rotation.y=Math.sin(n.phase)*.4;});
 const target=new THREE.Vector3(player.position.x,player.position.y+1.55,player.position.z);
 camera.position.set(player.position.x+Math.sin(yaw)*7,player.position.y+3.1+pitch*3,player.position.z+Math.cos(yaw)*7);
 camera.lookAt(target);
 renderer.render(scene,camera);
}
let gameStarted = false;
function startGameInLandscape(){
  // Use the device orientation, not Telegram's resizable viewport dimensions.
  const landscape = window.matchMedia('(orientation: landscape)').matches;
  const gate = document.querySelector('#orientationGate');
  if(!landscape){
    gate?.classList.remove('hidden');
    document.querySelector('#loading')?.classList.remove('fade-out');
    return;
  }
  gate?.classList.add('hidden');
  if(gameStarted) return;
  gameStarted = true;
  requestGameFullscreen();
  document.querySelector('#loading')?.classList.add('fade-out');
  setTimeout(()=>document.querySelector('#loading')?.remove(),550);
  // Login, saved-state loading and the 3D loop start only in landscape.
  authenticateTelegramPlayer();
  animate();
}
addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  startGameInLandscape();
});
addEventListener('orientationchange',startGameInLandscape);\nif (window.screen?.orientation?.addEventListener) screen.orientation.addEventListener('change', startGameInLandscape);
startGameInLandscape();
