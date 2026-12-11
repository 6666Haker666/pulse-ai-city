import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";
import { CharacterAnimationController } from "./character-animation.js";
import { addOpenWorldAssets } from "./open-world-assets.js";

export async function initCityGame(root, selection = {}) {
  if (root.dataset.started === "true") return;
  root.dataset.started = "true";
  root.innerHTML = `
    <div class="game-world-top"><div class="game-brand">PULSE <span>AI CITY</span><small>ВОКЗАЛЬНЫЙ РАЙОН</small></div><div class="game-world-actions"><button id="game-map-toggle" aria-label="Карта">КАРТА</button><button id="game-exit">МЕНЮ</button></div></div>
    <div id="game-loading" class="game-loading">ЗАГРУЖАЕМ ГОРОД…</div>
    <div class="game-crosshair"></div>
    <canvas id="city-minimap" width="180" height="130"></canvas>
    <div class="game-controls">
      <div id="game-joystick" class="game-joystick"><div id="game-stick" class="game-stick"></div></div>
      <div class="game-actions"><button id="game-run" class="game-action run">БЕГ</button><button id="game-jump" class="game-action jump">ПРЫЖОК</button></div><button id="game-vehicle" class="game-action vehicle">АВТО</button>
    </div>
    <div class="game-help">ДЖОЙСТИК — ДВИЖЕНИЕ / ГАЗ • АВТО — СЕСТЬ ЗА РУЛЬ • ПАЛЕЦ — КАМЕРА</div>
  `;

  const THREE_NS = THREE;
  // Disable iOS/WebView double-tap and pinch zoom while the game is open.
  const preventGameZoom = (event) => { if (event.cancelable) event.preventDefault(); };
  let lastTouchTapAt = 0, lastTouchTapX = 0, lastTouchTapY = 0;
  const blockDoubleTapZoom = (event) => {
    if (!event.changedTouches || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const now = performance.now();
    const closeTap = now - lastTouchTapAt < 360 && Math.hypot(touch.clientX-lastTouchTapX,touch.clientY-lastTouchTapY) < 28;
    if (closeTap) { event.preventDefault(); lastTouchTapAt = 0; }
    else { lastTouchTapAt = now; lastTouchTapX = touch.clientX; lastTouchTapY = touch.clientY; }
  };
  root.addEventListener("touchend", blockDoubleTapZoom, { passive: false });
  root.addEventListener("gesturestart", preventGameZoom, { passive: false });
  root.addEventListener("gesturechange", preventGameZoom, { passive: false });
  const scene = new THREE_NS.Scene();
  scene.background = new THREE_NS.Color(0x9ab5c5);
  scene.fog = new THREE_NS.Fog(0x9ab5c5, 95, 235);
  const camera = new THREE_NS.PerspectiveCamera(62, 1, 0.1, 500);
  const renderer = new THREE_NS.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.outputColorSpace = THREE_NS.SRGBColorSpace;
  renderer.toneMapping = THREE_NS.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = false;
  renderer.domElement.className = "city-game-canvas";
  root.insertBefore(renderer.domElement, root.firstChild);

  scene.add(new THREE_NS.HemisphereLight(0xe4f2ff, 0x53606b, 2.0));
  const sun = new THREE_NS.DirectionalLight(0xffe6c8, 2.15);
  sun.position.set(-45, 80, -35);
  scene.add(sun);
  const fill = new THREE_NS.DirectionalLight(0xa6c9ff, 0.55);
  fill.position.set(45, 28, 55);
  scene.add(fill);

  const mat = (color, roughness = 0.88, metalness = 0) => new THREE_NS.MeshStandardMaterial({ color, roughness, metalness });
  const asphalt = mat(0x30363c), concrete = mat(0x858b8e), curb = mat(0xb2b4b1);
  const grass = mat(0x526b4c), white = mat(0xe5e2d9), glass = new THREE_NS.MeshStandardMaterial({ color:0x9dbbc7, roughness:.24, metalness:.25 });
  const darkGlass = new THREE_NS.MeshStandardMaterial({ color:0x243b4c, roughness:.22, metalness:.28 });
  const roadLine = new THREE_NS.MeshBasicMaterial({ color:0xe9e1c9 });
  const ground = new THREE_NS.Mesh(new THREE_NS.PlaneGeometry(230, 230), grass);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.13; scene.add(ground);

  function box(parent, x,y,z,w,h,d, material, cast=false) {
    const mesh = new THREE_NS.Mesh(new THREE_NS.BoxGeometry(w,h,d), material);
    mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function road(x,z,w,d) {
    box(scene,x,-.045,z,w,.12,d,asphalt);
    if (w > d) {
      for(let xx=x-w/2+2; xx<x+w/2-1; xx+=7) box(scene,xx,.022,z,w> d?2:.12,.018,.16,roadLine);
    } else {
      for(let zz=z-d/2+2; zz<z+d/2-1; zz+=7) box(scene,x,.022,zz,.16,.018,2,roadLine);
    }
  }
  // Street grid and sidewalks.
  road(0,20,17,190); road(-52,20,12,190); road(52,20,12,190);
  road(0,-35,150,13); road(0,8,150,13); road(0,52,150,13);
  for(const x of [-43,-9,9,43]) box(scene,x,.02,20,2.4,.16,190,concrete);
  for(const z of [-27,1,15,45,59]) box(scene,0,.02,z,150,.16,2.2,concrete);

  function makeBuilding(x,z,w,d,h,facade,seed=1,style="tower") {
    const g = new THREE_NS.Group(); g.position.set(x,0,z); scene.add(g);
    const bodyMat = mat(facade);
    box(g,0,h/2,0,w,h,d,bodyMat,true);
    box(g,0,h+.22,0,w+.55,.42,d+.55,mat(0x343b43),true);
    // Repeated window panels on the front and both sides, kept in instanced batches.
    const windowMats = [glass,darkGlass];
    const winGeo = new THREE_NS.BoxGeometry(Math.max(.62,w/Math.max(4,Math.floor(w/2.5))*.46),1.05,.10);
    const cols = Math.max(3,Math.floor(w/2.5)), rows = Math.max(2,Math.floor(h/2.8));
    const total = cols*rows*3;
    const windows = new THREE_NS.InstancedMesh(winGeo,windowMats[seed%2],total);
    const dummy = new THREE_NS.Object3D(); let n=0;
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const wx=-w/2+(c+.5)*w/cols, wy=2.1+r*(h-2.6)/rows;
      dummy.position.set(wx,wy,d/2+.065); dummy.scale.set(1,1,1); dummy.updateMatrix(); windows.setMatrixAt(n++,dummy.matrix);
      dummy.position.set(wx,wy,-d/2-.065); dummy.updateMatrix(); windows.setMatrixAt(n++,dummy.matrix);
      if(c < Math.max(2,Math.floor(d/2.8))){
        const sx=-d/2+(c+.5)*d/Math.max(2,Math.floor(d/2.8));
        dummy.position.set(w/2+.065,wy,sx); dummy.rotation.y=Math.PI/2; dummy.updateMatrix(); windows.setMatrixAt(n++,dummy.matrix); dummy.rotation.y=0;
      }
    }
    windows.count=n; g.add(windows);
    if(style==="tower"){
      box(g,0,h+.65,0,w*.45,.45,d*.45,mat(0x687a84),true);
      box(g,0,h*.72,d/2+.08,w*.78,.16,.18,mat(0xb6c1c5));
    } else {
      for(let k=-1;k<=1;k++) box(g,k*w*.27,h*.52,d/2+.12,.18,h*.9,.2,mat(0xd0c8b8));
      box(g,0,h*.78,d/2+.14,w*.92,.18,.2,mat(0xc8c0b2));
    }
    return g;
  }

  // Distinct skyline towers around the central avenue.
  const buildings = [
    [-25,5,17,18,42,0x687780,"tower"],[25,6,18,18,56,0x596a76,"tower"],
    [-25,35,19,18,64,0x737c80,"tower"],[26,36,17,18,48,0x6a737c,"tower"],
    [-72,4,22,22,31,0xb0a99b,"block"],[72,3,22,22,36,0x9a9d98,"block"],
    [-72,37,22,20,28,0x9b9b91,"block"],[72,37,22,20,33,0xb1a995,"block"],
    [-25,70,19,20,38,0x7d8587,"tower"],[25,70,18,20,45,0x697984,"tower"],
    [-72,70,22,20,30,0xa59c8d,"block"],[72,70,22,20,29,0xaaa394,"block"],
    [-25,-18,18,18,24,0xa9a08f,"block"],[25,-18,18,18,26,0x9b9b93,"block"]
  ];
  const proceduralBuildings = buildings.map((b,i)=>makeBuilding(b[0],b[1],b[2],b[3],b[4],b[5],i,b[6]));

  // Station forecourt, main building, glass entrance and platform.
  const station = new THREE_NS.Group(); station.position.set(0,0,-43); scene.add(station);
  box(station,0,4.7,0,42,9.4,13,mat(0xaaa99f),true);
  box(station,0,9.55,0,44,.65,14,mat(0x343d43),true);
  box(station,0,4.2,6.62,31,7.2,.22,glass);
  for(let x=-15;x<=15;x+=5) box(station,x,4.2,6.82,.38,7.6,.38,mat(0x4c5960));
  box(station,0,1.35,6.98,7,2.7,.32,darkGlass);
  box(station,0,10.05,6.9,24,.55,.5,mat(0x273b4a));
  box(station,0,10.1,7.2,20,.14,.08,mat(0xe8e5d7));
  // Sign and clock.
  box(station,-.2,7.9,6.95,12,1.3,.22,mat(0x1d3444));
  const signCanvas=document.createElement("canvas");signCanvas.width=1024;signCanvas.height=128;
  const signCtx=signCanvas.getContext("2d");signCtx.fillStyle="#1d3444";signCtx.fillRect(0,0,1024,128);
  signCtx.fillStyle="#f1dfb7";signCtx.font="bold 66px Arial";signCtx.textAlign="center";signCtx.fillText("ЦЕНТРАЛЬНЫЙ ВОКЗАЛ",512,86);
  const signTexture=new THREE_NS.CanvasTexture(signCanvas);signTexture.colorSpace=THREE_NS.SRGBColorSpace;
  const signFace=new THREE_NS.Mesh(new THREE_NS.PlaneGeometry(11.5,1.15),new THREE_NS.MeshBasicMaterial({map:signTexture}));
  signFace.position.set(-.2,7.9,7.105);station.add(signFace);
  const clockFace = new THREE_NS.Mesh(new THREE_NS.CircleGeometry(.72,32),mat(0xe5e0d1));
  clockFace.position.set(15,7.3,6.9); station.add(clockFace);
  box(station,15,7.3,7.02,.06,.5,.06,mat(0x29343b));
  // Forecourt and platform.
  box(scene,0,.02,-28,56,.18,24,concrete);
  box(scene,0,.12,-54,58,.28,13,concrete);
  for(let x=-28;x<=28;x+=2) box(scene,x,.035,-62,.09,.04,17,mat(0x5b6062));
  // Tracks and sleepers.
  for(const x of [-2.4,2.4]) box(scene,x,.25,-54,180,.16,.16,mat(0x5c6266));
  for(let z=-62;z<=-46;z+=1.3) box(scene,0,.16,z,8,.18,.38,mat(0x51483e));
  // Train standing beside the platform.
  const train = new THREE_NS.Group(); train.position.set(0,0,-54); scene.add(train);
  for(let i=0;i<4;i++){
    const x=-25+i*16;
    box(train,x,2.25,0,15.2,4.2,5.1,mat(i%2?0x344c5c:0x465b68),true);
    box(train,x,3.8,0,15.3,.24,5.2,mat(0xc4c5bd));
    for(let wx=-5;wx<=5;wx+=3.2) box(train,x+wx,2.8,2.59,1.9,1.25,.12,glass);
    for(const wx of [-5,5]) for(const wz of [-2.2,2.2]) {
      const wheel=new THREE_NS.Mesh(new THREE_NS.CylinderGeometry(.55,.55,.28,12),mat(0x24282b));
      wheel.rotation.z=Math.PI/2; wheel.position.set(x+wx,.75,wz); train.add(wheel);
    }
  }
  // Trees, lamps, benches and road furniture.
  function tree(x,z) {
    const trunk=mat(0x5b4737), leaves=mat(0x3f694b);
    const group=new THREE_NS.Group();group.position.set(x,0,z);scene.add(group);
    const t=new THREE_NS.Mesh(new THREE_NS.CylinderGeometry(.18,.26,2.3,7),trunk);t.position.y=1.15;group.add(t);
    const crown=new THREE_NS.Mesh(new THREE_NS.IcosahedronGeometry(1.35,1),leaves);crown.position.y=3;group.add(crown);
  }
  for(const x of [-13,13,-47,47]) for(const z of [-20,-4,20,42,64]) tree(x,z);
  for(const z of [-18,0,20,40,60]) for(const x of [-11,11]) {
    const lamp=new THREE_NS.Group();lamp.position.set(x,0,z);scene.add(lamp);
    box(lamp,0,3.1,0,.16,6.2,.16,mat(0x353c40));
    box(lamp,x<0?-.65:.65,6.05,0,1.4,.14,.14,mat(0x353c40));
    const bulb=new THREE_NS.Mesh(new THREE_NS.BoxGeometry(.48,.16,.22),new THREE_NS.MeshBasicMaterial({color:0xffe2a8}));bulb.position.set(x<0?-.95:.95,5.95,0);lamp.add(bulb);
  }
  for(const x of [-8,8]) for(const z of [-22,-13]) {
    box(scene,x,.55,z,2.8,.18,.8,mat(0x4d565b));
    for(const leg of [-1,1]) box(scene,x+leg*1.1,.25,z,.12,.55,.12,mat(0x343b40));
  }

  // Player spawn point is directly outside the central station entrance.
  const player = new THREE_NS.Group(); player.position.set(0,0,-22); player.rotation.y=Math.PI; scene.add(player);
  let character=null, animator=null, fallback=null, characterBaseY=0;
  const loader=new GLTFLoader();
  const loading=root.querySelector("#game-loading");
  let vehicles=[];
  loading.textContent="ЗАГРУЖАЕМ МОДЕЛИ ГОРОДА…";
  try {
    const imported = await addOpenWorldAssets(THREE_NS, scene, loader, buildings.map(b=>({x:b[0],z:b[1],width:b[2],height:b[4],rotation:0})));
    for (const index of imported.loadedBuildingIndices) proceduralBuildings[index].visible=false;
    vehicles=imported.vehicles || [];
    loading.textContent="ГОРОД: "+imported.loadedBuildingIndices.length+" ЗДАНИЙ • "+imported.carsLoaded+" АВТО";
  } catch (error) {
    console.warn("Open-world assets unavailable; using procedural city.", error);
    loading.textContent="ГОРОД ЗАГРУЖЕН • РЕЗЕРВНЫЕ МОДЕЛИ";
  }
  const modelUrl=selection.model || (selection.gender==="female" ? "https://models.vinish.dev/people/casual-woman.glb" : "https://models.vinish.dev/people/casual-man.glb");
  try {
    const gltf=await loader.loadAsync(modelUrl);
    character=gltf.scene;
    character.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    const bounds=new THREE_NS.Box3().setFromObject(character);
    const height=Math.max(.01,bounds.getSize(new THREE_NS.Vector3()).y);
    const scale=1.106/height; // 30% smaller than the previous 1.58 m target
    character.scale.setScalar(scale);
    character.position.y=-bounds.min.y*scale;
    characterBaseY=character.position.y;
    player.add(character);
    if(gltf.animations?.length){
      animator=new CharacterAnimationController(THREE_NS,character,gltf.animations);
      if(animator.has("idle")) animator.setState("idle");
    }
    loading.textContent="ВОКЗАЛ • ГОРОД ЗАГРУЖЕН";
  } catch(err) {
    console.warn("Player model could not load; using temporary city avatar.",err);
    fallback=new THREE_NS.Group();
    const body= new THREE_NS.Mesh(new THREE_NS.CapsuleGeometry(.34,.85,4,8),mat(0x263e56));body.position.y=1.05;fallback.add(body);
    const head=new THREE_NS.Mesh(new THREE_NS.SphereGeometry(.25,12,10),mat(0xc99c7d));head.position.y=1.78;fallback.add(head);
    player.add(fallback); loading.textContent="ГОРОД ЗАГРУЖЕН • ВРЕМЕННЫЙ ПЕРСОНАЖ";
  }

  const joystick=root.querySelector("#game-joystick"), stick=root.querySelector("#game-stick");
  const runButton=root.querySelector("#game-run"), jumpButton=root.querySelector("#game-jump");
  const vehicleButton=root.querySelector("#game-vehicle");
  let joyX=0,joyY=0,joyActive=false,running=false,jumpVelocity=0,jumpHeight=0,wasAirborne=false;
  let drivingVehicle=null, vehicleSpeed=0;
  const npcPeople=[];
  const npcMaterials=[mat(0x334a63),mat(0x73503e),mat(0x536b4c),mat(0x6a4965),mat(0x8a744f)];
  function createPedestrian(x,z,index){
    const npc=new THREE_NS.Group(); npc.position.set(x,0,z); scene.add(npc);
    const outfit=npcMaterials[index%npcMaterials.length];
    const skin=mat(index%2?0xb98262:0xd3a17d), dark=mat(0x20242a);
    const torso=new THREE_NS.Mesh(new THREE_NS.CapsuleGeometry(.22,.48,3,7),outfit);torso.position.y=.88;npc.add(torso);
    const head=new THREE_NS.Mesh(new THREE_NS.SphereGeometry(.16,9,7),skin);head.position.y=1.38;npc.add(head);
    const legs=[];
    for(const side of [-1,1]){
      const leg=new THREE_NS.Mesh(new THREE_NS.CapsuleGeometry(.075,.38,3,6),dark);leg.position.set(side*.105,.34,0);npc.add(leg);legs.push(leg);
      const arm=new THREE_NS.Mesh(new THREE_NS.CapsuleGeometry(.065,.34,3,6),skin);arm.position.set(side*.27,.92,0);arm.rotation.z=side*.16;npc.add(arm);
    }
    npcPeople.push({group:npc,legs,origin:new THREE_NS.Vector3(x,0,z),phase:index*.8,heading:Math.random()*Math.PI*2,turn:2+Math.random()*4});
  }
  [[-12,-10],[12,-8],[-46,12],[46,12],[-12,32],[12,36],[-46,48],[46,48],[-10,68],[10,68]].forEach((p,i)=>createPedestrian(p[0],p[1],i));
  function nearestVehicle(){
    let best=null,dist=6;
    for(const vehicle of vehicles){const d=player.position.distanceTo(vehicle.group.position);if(d<dist){dist=d;best=vehicle;}}
    return best;
  }
  function toggleVehicle(){
    if(drivingVehicle){
      const car=drivingVehicle.group;
      const side=new THREE_NS.Vector3(Math.cos(car.rotation.y),0,Math.sin(car.rotation.y));
      player.position.copy(car.position).addScaledVector(side,2.2);player.position.y=0;
      player.rotation.y=car.rotation.y;player.visible=true;drivingVehicle=null;vehicleSpeed=0;
      vehicleButton.textContent="АВТО";runButton.textContent="БЕГ";jumpButton.textContent="ПРЫЖОК";
      return;
    }
    const nearest=nearestVehicle();
    if(!nearest){loading.textContent="ПОДОЙДИТЕ К АВТОМОБИЛЮ";return;}
    drivingVehicle=nearest;vehicleSpeed=0;player.visible=false;
    vehicleButton.textContent="ВЫЙТИ";runButton.textContent="ГАЗ";jumpButton.textContent="ТОРМОЗ";
    loading.textContent="ВЫ ЗА РУЛЁМ • WASD / ДЖОЙСТИК";
  }
  vehicleButton.addEventListener("click",toggleVehicle);
  
  const characterBaseScale=character?.scale.y || 1;
  let proceduralWalkTime=0;
  let cameraYaw=Math.PI,cameraPitch=.22,cameraDistance=9.5,lookPointer=null,lastLookX=0,lastLookY=0;
  const keys=new Set();
  function setJoy(x,y){
    const r=joystick.getBoundingClientRect(), dx=(x-(r.left+r.width/2))/(r.width*.42), dy=(y-(r.top+r.height/2))/(r.height*.42);
    const len=Math.hypot(dx,dy), k=len>1?1/len:1;
    joyX=dx*k; joyY=-dy*k;
    stick.style.transform=`translate(calc(-50% + ${joyX*34}px), calc(-50% + ${-joyY*34}px))`;
  }
  joystick.addEventListener("pointerdown",e=>{e.preventDefault();joyActive=true;joystick.setPointerCapture(e.pointerId);setJoy(e.clientX,e.clientY);});
  joystick.addEventListener("pointermove",e=>{if(joyActive){e.preventDefault();setJoy(e.clientX,e.clientY);}});
  const stopJoy=()=>{joyActive=false;joyX=joyY=0;stick.style.transform="translate(-50%,-50%)";};
  joystick.addEventListener("pointerup",stopJoy);joystick.addEventListener("pointercancel",stopJoy);
  runButton.addEventListener("pointerdown",e=>{e.preventDefault();runButton.setPointerCapture(e.pointerId);running=true;runButton.classList.add("active");});
  ["pointerup","pointercancel","pointerleave"].forEach(type=>runButton.addEventListener(type,()=>{running=false;runButton.classList.remove("active");}));
  jumpButton.addEventListener("pointerdown",e=>{e.preventDefault();jumpButton.setPointerCapture(e.pointerId);if(!drivingVehicle && jumpHeight<=.02)jumpVelocity=5.8;jumpButton.classList.add("active");});
  ["pointerup","pointercancel","pointerleave"].forEach(type=>jumpButton.addEventListener(type,()=>jumpButton.classList.remove("active")));
  root.addEventListener("pointerdown",e=>{
    if(e.target.closest(".game-controls,.game-world-actions,#city-minimap,#game-vehicle"))return;
    if(e.pointerType==="mouse" && e.button!==0)return;
    lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;
    try{root.setPointerCapture(e.pointerId);}catch{}
  });
  root.addEventListener("pointermove",e=>{
    if(lookPointer!==e.pointerId)return;
    const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;lastLookX=e.clientX;lastLookY=e.clientY;
    cameraYaw+=dx*.006;cameraPitch=THREE_NS.MathUtils.clamp(cameraPitch+dy*.003,-.02,.62);
  });
  const stopLook=e=>{if(lookPointer===e.pointerId)lookPointer=null;};
  root.addEventListener("pointerup",stopLook);root.addEventListener("pointercancel",stopLook);
  const onKeyDown=e=>{if(["w","a","s","d","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Shift"," ","e","E"].includes(e.key)){keys.add(e.key.toLowerCase());if(e.key===" "&&!drivingVehicle)jumpVelocity=5.8;if(e.key.toLowerCase()==="e")toggleVehicle();}};
  const onKeyUp=e=>keys.delete(e.key.toLowerCase());
  window.addEventListener("keydown",onKeyDown);window.addEventListener("keyup",onKeyUp);
  root.querySelector("#game-exit").addEventListener("click",()=>window.dispatchEvent(new CustomEvent("pulse-city-exit")));
  root.querySelector("#game-map-toggle").addEventListener("click",()=>root.classList.toggle("map-large"));

  const mini=root.querySelector("#city-minimap"),ctx=mini.getContext("2d");
  function drawMap(){
    ctx.clearRect(0,0,180,130);ctx.fillStyle="#18242b";ctx.fillRect(0,0,180,130);
    ctx.fillStyle="#59636a";ctx.fillRect(80,0,20,130);ctx.fillRect(0,52,180,15);
    ctx.fillStyle="#9d9b8e";ctx.fillRect(63,5,54,30);
    ctx.fillStyle="#75818a";for(const [x,y] of [[22,15],[135,14],[22,88],[135,88],[22,108],[135,108]])ctx.fillRect(x,y,24,17);
    ctx.fillStyle="#e9d9b5";ctx.fillRect(85,57,10,8);
    const px=90+player.position.x*.8,pz=65+(player.position.z+20)*.65;
    ctx.fillStyle="#ff4bc8";ctx.beginPath();ctx.arc(Math.max(5,Math.min(175,px)),Math.max(5,Math.min(125,pz)),4,0,Math.PI*2);ctx.fill();
    for(const npc of npcPeople){const nx=90+npc.group.position.x*.8,nz=65+(npc.group.position.z+20)*.65;ctx.fillStyle="#9de0c2";ctx.fillRect(Math.max(1,Math.min(178,nx)),Math.max(1,Math.min(128,nz)),2,2);}
    for(const vehicle of vehicles){const vx=90+vehicle.group.position.x*.8,vz=65+(vehicle.group.position.z+20)*.65;ctx.fillStyle="#e9b65b";ctx.fillRect(Math.max(1,Math.min(178,vx)),Math.max(1,Math.min(128,vz)),3,3);}
    ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px,pz);ctx.lineTo(px+Math.sin(cameraYaw)*10,pz+Math.cos(cameraYaw)*10);ctx.stroke();
  }

  const clock=new THREE_NS.Clock();
  let active=true;
  function animate(){
    if(!active)return;
    requestAnimationFrame(animate);
    const dt=Math.min(clock.getDelta(),.04);
    let x=joyX, y=joyY;
    if(keys.has("a")||keys.has("arrowleft"))x-=1;
    if(keys.has("d")||keys.has("arrowright"))x+=1;
    if(keys.has("w")||keys.has("arrowup"))y+=1;
    if(keys.has("s")||keys.has("arrowdown"))y-=1;
    const mag=Math.hypot(x,y);if(mag>1){x/=mag;y/=mag;}
    const moving=mag>.12;
    const sprint=running||keys.has("shift");
    if(drivingVehicle){
      const gas=running||keys.has("w")||keys.has("arrowup")||y>.15?1:0;
      const brake=keys.has("s")||keys.has("arrowdown")||y<-.15||jumpButton.classList.contains("active");
      const steer=(keys.has("a")||keys.has("arrowleft")?-1:0)+(keys.has("d")||keys.has("arrowright")?1:0)+x;
      vehicleSpeed+=gas*12*dt;
      if(brake)vehicleSpeed-=Math.sign(vehicleSpeed||1)*18*dt;
      if(!gas&&!brake)vehicleSpeed*=Math.max(0,1-1.6*dt);
      vehicleSpeed=THREE_NS.MathUtils.clamp(vehicleSpeed,-5,24);
      const turnFactor=Math.min(1,Math.abs(vehicleSpeed)/5);
      drivingVehicle.group.rotation.y+=steer*1.35*turnFactor*dt*Math.sign(vehicleSpeed||1);
      const forwardX=-Math.sin(drivingVehicle.group.rotation.y),forwardZ=Math.cos(drivingVehicle.group.rotation.y);
      drivingVehicle.group.position.x+=forwardX*vehicleSpeed*dt;
      drivingVehicle.group.position.z+=forwardZ*vehicleSpeed*dt;
      drivingVehicle.group.position.x=THREE_NS.MathUtils.clamp(drivingVehicle.group.position.x,-88,88);
      drivingVehicle.group.position.z=THREE_NS.MathUtils.clamp(drivingVehicle.group.position.z,-72,100);
      player.position.copy(drivingVehicle.group.position);
      cameraYaw=drivingVehicle.group.rotation.y;
    } else if(moving){
      const forwardX=-Math.sin(cameraYaw),forwardZ=Math.cos(cameraYaw);
      const rightX=-Math.cos(cameraYaw),rightZ=-Math.sin(cameraYaw);
      const dx=rightX*x+forwardX*y,dz=rightZ*x+forwardZ*y;
      const speed=sprint?7.2:3.5;
      player.position.x+=dx*speed*dt;
      player.position.z+=dz*speed*dt;
      player.position.x=THREE_NS.MathUtils.clamp(player.position.x,-88,88);
      player.position.z=THREE_NS.MathUtils.clamp(player.position.z,-72,100);
      const target=Math.atan2(dx,dz);
      let diff=(target-player.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI;
      player.rotation.y+=diff*Math.min(1,dt*10);
    }
    for(const npc of npcPeople){
      npc.phase+=dt;
      npc.turn-=dt;
      if(npc.turn<=0){npc.heading+=(Math.random()-.5)*1.8;npc.turn=2+Math.random()*4;}
      const nx=Math.sin(npc.heading),nz=Math.cos(npc.heading);
      npc.group.position.x+=nx*.55*dt;npc.group.position.z+=nz*.55*dt;
      if(Math.abs(npc.group.position.x-npc.origin.x)>5||Math.abs(npc.group.position.z-npc.origin.z)>5){npc.heading=Math.atan2(npc.origin.x-npc.group.position.x,npc.origin.z-npc.group.position.z);}
      npc.group.rotation.y=Math.atan2(nx,nz);
      const step=Math.sin(npc.phase*5)*.24;
      npc.legs[0].rotation.x=step;npc.legs[1].rotation.x=-step;
      npc.group.position.y=Math.abs(Math.sin(npc.phase*5))*.025;
    }
    if(jumpVelocity!==0||jumpHeight>0){
      jumpHeight=Math.max(0,jumpHeight+jumpVelocity*dt);
      jumpVelocity-=15*dt;
      if(jumpHeight===0)jumpVelocity=0;
      player.position.y=jumpHeight;
    }
    const airborne=jumpHeight>.025;
    if(animator){
      let state=null;
      if(airborne){
        if(animator.has("jump")) state="jump";
        else if(jumpVelocity<=0&&animator.has("fall")) state="fall";
      } else {
        state=!moving?"idle":sprint&&animator.has("run")?"run":"walk";
      }
      if(state&&animator.has(state)&&animator.currentState!==state){
        animator.setState(state,{restart:state==="jump"&&!wasAirborne});
      }
      if(!state&&animator.currentState)animator.stop();
      animator.update(dt);
    }
    // Procedural motion keeps movement readable even when a GLB has no matching clips.
    if(character){
      if(moving&&!animator?.has(sprint?"run":"walk")) proceduralWalkTime+=dt*(sprint?13:9);
      else proceduralWalkTime=0;
      const walkBob=moving&&!animator?.has(sprint?"run":"walk")?Math.abs(Math.sin(proceduralWalkTime))*.045:0;
      const jumpPose=airborne&&!animator?.has("jump");
      character.position.y=characterBaseY+walkBob;
      character.rotation.x=jumpPose?(jumpVelocity>0?-.12:.10):0;
      const stretch=jumpPose?1.045:1;
      character.scale.y=characterBaseScale*stretch;
    } else if(fallback){
      fallback.position.y=0;
      if(moving)fallback.rotation.z=Math.sin(performance.now()*.012)*.06;
    }
    wasAirborne=airborne;
    const cameraTarget=drivingVehicle?drivingVehicle.group:player;
    const driveDistance=drivingVehicle?13:cameraDistance;
    const desired=new THREE_NS.Vector3(
      cameraTarget.position.x+Math.sin(cameraYaw)*driveDistance*Math.cos(cameraPitch),
      cameraTarget.position.y+(drivingVehicle?4:2.6)+driveDistance*Math.sin(cameraPitch),
      cameraTarget.position.z-Math.cos(cameraYaw)*driveDistance*Math.cos(cameraPitch)
    );
    camera.position.lerp(desired,.12);
    camera.lookAt(cameraTarget.position.x,cameraTarget.position.y+(drivingVehicle?1.1:1.25),cameraTarget.position.z);
    drawMap();
    renderer.render(scene,camera);
  }
  function resize(){const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  animate();
  root._pulseCityCleanup=()=>{active=false;observer.disconnect();vehicleButton.removeEventListener("click",toggleVehicle);root.removeEventListener("touchend",blockDoubleTapZoom);root.removeEventListener("gesturestart",preventGameZoom);root.removeEventListener("gesturechange",preventGameZoom);renderer.dispose();if(animator)animator.dispose();window.removeEventListener("keydown",onKeyDown);window.removeEventListener("keyup",onKeyUp);};
  loading.textContent=loading.textContent||"ГОРОД ГОТОВ";
}
