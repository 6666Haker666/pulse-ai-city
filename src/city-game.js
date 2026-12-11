import * as T from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
let renderer,scene,camera,frame,observer,active=false,root,actor,model,legs=[],arms=[],yaw=0,camYaw=0,pitch=.2,vy=0,onGround=true,last=0;
let joy={x:0,y:0},keys=new Set(),sprint=false,look=null,obstacles=[],vehicles=[],pedestrians=[],driving=null,throttle=0,brake=0,vehicleSpeed=0,keyDownHandler=null,keyUpHandler=null;
const mat=(c,opts={})=>new T.MeshStandardMaterial({color:c,roughness:.88,...opts});
function makeTexture(kind){
 const c=document.createElement("canvas");c.width=256;c.height=256;const x=c.getContext("2d");
 const palettes={
  asphalt:["#252a2e","#343a3e","#41464a"],concrete:["#858780","#a4a49a","#73766f"],
  wall:["#8b8172","#b2a28e","#756e64"],brick:["#784f43","#986957","#62453d"],
  glass:["#263d4b","#3e5a67","#172b38"],roof:["#55514a","#716b60","#403d39"]
 };
 const p=palettes[kind]||palettes.wall;x.fillStyle=p[0];x.fillRect(0,0,256,256);
 let seed=kind.length*97;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<1800;i++){const a=rnd(),b=rnd(),s=kind==="asphalt"?1+rnd()*2:2+rnd()*5;x.globalAlpha=.08+rnd()*.16;x.fillStyle=p[Math.floor(rnd()*p.length)];x.fillRect(a*256,b*256,s,s);}
 x.globalAlpha=1;
 if(kind==="asphalt"){x.strokeStyle="#555b5e";x.globalAlpha=.45;x.lineWidth=1.5;for(let i=0;i<14;i++){let a=rnd()*256,b=rnd()*256;x.beginPath();x.moveTo(a,b);x.lineTo(a+(rnd()-.5)*35,b+rnd()*35);x.stroke();}}
 if(kind==="concrete"){x.strokeStyle="#626660";x.globalAlpha=.35;for(let i=0;i<18;i++){let a=rnd()*256,b=rnd()*256;x.beginPath();x.moveTo(a,b);x.lineTo(a+(rnd()-.5)*18,b+rnd()*24);x.stroke();}}
 if(kind==="wall"||kind==="brick"){const brick=kind==="brick";x.globalAlpha=.65;x.strokeStyle=brick?"#49372f":"#665f55";x.lineWidth=brick?3:2;for(let y=0;y<256;y+=brick?28:64){x.beginPath();x.moveTo(0,y);x.lineTo(256,y);x.stroke();if(brick)for(let xx=(y/28%2)*32;xx<256;xx+=64){x.beginPath();x.moveTo(xx,y);x.lineTo(xx,y+28);x.stroke();}}}
 if(kind==="glass"){x.fillStyle="#91b4c3";x.globalAlpha=.16;for(let i=0;i<7;i++)x.fillRect(i*40+5,0,8,256);x.globalAlpha=1;}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}
const textures={asphalt:makeTexture("asphalt"),concrete:makeTexture("concrete"),wall:makeTexture("wall"),brick:makeTexture("brick"),glass:makeTexture("glass"),roof:makeTexture("roof")};
function textured(kind,color=0xffffff,repeatX=1,repeatY=1,roughness=.9){const map=textures[kind].clone();map.repeat.set(repeatX,repeatY);map.needsUpdate=true;return new T.MeshStandardMaterial({color,map,roughness});}
function cube(w,h,d,m,x,y,z,parent=scene){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function makeWorld(){
 scene.background=new T.Color(0x9db9ca);scene.fog=new T.Fog(0x9db9ca,100,330);
 scene.add(new T.HemisphereLight(0xe4f1ff,0x596052,1.8));
 const sun=new T.DirectionalLight(0xffe6c8,2.1);sun.position.set(-60,100,45);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 const ground=new T.Mesh(new T.PlaneGeometry(500,500),mat(0x56664e));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 const asphalt=textured("asphalt",0xc4c7c9,2,18),pavement=textured("concrete",0xd1d0c8,2,18),stripe=mat(0xd5cfb4);
 for(let i=-3;i<=3;i++){let p=i*58;cube(17,.12,420,asphalt,p,.04,0);cube(420,.12,17,asphalt,0,.04,p);cube(.8,.02,420,stripe,p,.12,0);cube(420,.02,.8,stripe,0,.12,p);cube(3,.18,420,pavement,p-10,.08,0);cube(3,.18,420,pavement,p+10,.08,0);cube(420,.18,3,pavement,0,.08,p-10);cube(420,.18,3,pavement,0,.08,p+10);}
 const colors=[0xa49d90,0xb7aa98,0x7d8990,0xc1b9a7,0x887f79,0x9eafb1];
 for(let gx=-3;gx<3;gx++)for(let gz=-3;gz<3;gz++)for(let n=0;n<3;n++){
  let x=gx*58+29+(n-1)*13,z=gz*58+29+(n%2?7:-7),w=10+(n%3)*2,d=10+((gx+gz+n+30)%3)*2,h=13+Math.abs((gx*7+gz*5+n*11)%38);
  cube(w,h,d,textured(n===1?"brick":"wall",colors[Math.abs(gx*3+gz*5+n)%colors.length],2,Math.max(2,h/5)),x,h/2+.12,z);obstacles.push({x,z,w:w/2+1,d:d/2+1});
  for(let f=1;f<h/3;f++)for(let q=-1;q<=1;q++)cube(1.2,.9,.1,mat(0x344653),x+q*w*.27,f*2.7,z+d/2+.06);
 }
 const stone=textured("wall",0xd4c7b1,3,2),glass=textured("glass",0x9bb7c5,2,2,.22);cube(28,9,10,stone,0,4.6,-30);cube(30,1,12,mat(0x554d47),0,9.5,-30);
 for(let x=-10;x<=10;x+=5)cube(3.2,3.8,.16,glass,x,4.7,-24.88);
 cube(8,1.1,.18,mat(0xe4d6b7),0,7.3,-24.78);
 const colorsCar=[0x263e58,0x7e2725,0xaaa9a1,0x222629,0x7e765e,0x263e32,0x9a6b35];
 for(let i=0;i<10;i++){
  let x=i===0?4.2:-45+(i%4)*30,z=i===0?-8:-16+Math.floor(i/4)*24;
  if(i!==0&&Math.abs(x)<8&&Math.abs(z)<10)continue;
  const car=new T.Group(),wheelMeshes=[];
  cube(2.05,.72,4.1,mat(colorsCar[i%colorsCar.length]),0,.88,0,car);
  cube(1.72,.92,2.25,mat(0x263b48,{roughness:.35}),0,1.62,-.18,car);
  cube(1.78,.12,1.5,mat(colorsCar[i%colorsCar.length]),0,2.12,-.2,car);
  for(let wx of [-1.02,1.02])for(let wz of [-1.35,1.35]){
   const wh=new T.Mesh(new T.CylinderGeometry(.43,.43,.3,16),mat(0x141719));
   wh.rotation.z=Math.PI/2;wh.position.set(wx,.48,wz);wh.castShadow=true;car.add(wh);wheelMeshes.push(wh);
   const hub=new T.Mesh(new T.CylinderGeometry(.18,.18,.31,12),mat(0x92999b));hub.rotation.z=Math.PI/2;hub.position.copy(wh.position);car.add(hub);
  }
  for(let wx of [-.68,.68]){
   cube(.48,.22,.08,mat(0xe9e0c3),wx,1.02,2.06,car);
   cube(.48,.2,.08,mat(0xb72d2d),wx,1.02,-2.06,car);
  }
  car.position.set(x,0,z);scene.add(car);
  vehicles.push({group:car,wheels:wheelMeshes,speed:0,steer:0});
 }
}
function makePedestrians(){
 const outfits=[0x334b66,0x6a3f32,0x4d5b3e,0x6a6674,0x8a6c45,0x3f5960];
 for(let i=0;i<12;i++){
  const group=new T.Group(),shirt=mat(outfits[i%outfits.length]),skin=mat(0xb98565),pants=mat(0x252a30);
  const body=new T.Mesh(new T.CapsuleGeometry(.28,.55,3,7),shirt);body.position.y=1.15;group.add(body);
  const head=new T.Mesh(new T.SphereGeometry(.19,10,8),skin);head.position.y=1.75;group.add(head);
  const legsNpc=[];
  for(const side of [-1,1]){
   const leg=new T.Group();leg.position.set(side*.13,.82,0);group.add(leg);
   const limb=new T.Mesh(new T.CylinderGeometry(.085,.1,.62,7),pants);limb.position.y=-.31;leg.add(limb);legsNpc.push(leg);
  }
  const armsNpc=[];
  for(const side of [-1,1]){
   const arm=new T.Group();arm.position.set(side*.32,1.35,0);group.add(arm);
   const limb=new T.Mesh(new T.CylinderGeometry(.07,.085,.5,7),skin);limb.position.y=-.25;arm.add(limb);armsNpc.push(arm);
  }
  const lane=i%4,offset=(i%2?10:-10),start=-135+i*23;
  group.position.set(lane<2?offset:start,0,lane<2?start:offset);
  group.rotation.y=lane%2===0?0:Math.PI/2;
  scene.add(group);
  pedestrians.push({group,legs:legsNpc,arms:armsNpc,phase:i*.8,axis:lane<2?"z":"x",direction:i%2?1:-1,origin:lane<2?group.position.z:group.position.x});
 }
}
function makeLimb(length,color,x,y){let p=new T.Group();p.position.set(x,y,0);model.add(p);let m=new T.Mesh(new T.CylinderGeometry(.13,.16,length,10),mat(color));m.position.y=-length/2;m.castShadow=true;p.add(m);return p;}
function makePlayer(){
 actor=new T.Group();actor.position.set(0,0,-8);scene.add(actor);model=new T.Group();actor.add(model);
 let skin=mat(0xc28e69),shirt=mat(0x283b52),pants=mat(0x20242b);
 let torso=new T.Mesh(new T.CapsuleGeometry(.43,.75,4,8),shirt);torso.position.y=1.55;torso.castShadow=true;model.add(torso);
 let head=new T.Mesh(new T.SphereGeometry(.27,16,12),skin);head.position.y=2.35;model.add(head);
 let hair=new T.Mesh(new T.SphereGeometry(.275,16,8,0,Math.PI*2,0,Math.PI*.52),mat(0x211c19));hair.position.y=2.43;model.add(hair);
 legs=[makeLimb(.78,0x20242b,-.22,1.05),makeLimb(.78,0x20242b,.22,1.05)];
 arms=[makeLimb(.72,0xc28e69,-.53,1.85),makeLimb(.72,0xc28e69,.53,1.85)];
}
function hud(){
 const ui=document.createElement("div");ui.className="game-hud";root.appendChild(ui);
 const brand=document.createElement("div");brand.className="game-brand";brand.textContent="PULSE / CITY";ui.appendChild(brand);
 const status=document.createElement("div");status.className="game-stats";status.textContent="ГОРОД • ИССЛЕДОВАНИЕ";ui.appendChild(status);
 const base=document.createElement("div");base.className="joy-base";ui.appendChild(base);const stick=document.createElement("div");stick.className="joy-stick";base.appendChild(stick);
 const set=(x,y)=>{let l=Math.hypot(x,y),s=l>1?1/l:1;joy.x=x*s;joy.y=y*s;stick.style.transform=`translate(${joy.x*32}px,${joy.y*32}px)`;};
 const move=e=>{let r=base.getBoundingClientRect();set((e.clientX-r.left-r.width/2)/40,(e.clientY-r.top-r.height/2)/40);};
 base.onpointerdown=e=>{e.preventDefault();base.setPointerCapture(e.pointerId);move(e);};base.onpointermove=e=>{if(e.buttons)move(e);};base.onpointerup=base.onpointercancel=()=>set(0,0);
 const actions=document.createElement("div");actions.className="game-actions";ui.appendChild(actions);
 const jump=document.createElement("button");jump.className="game-action jump-action";jump.textContent="ПРЫЖОК";actions.appendChild(jump);jump.onpointerdown=e=>{e.preventDefault();if(!driving&&onGround){vy=8.2;onGround=false;}};
 const run=document.createElement("button");run.className="game-action run-action";run.textContent="БЕГ";actions.appendChild(run);run.onpointerdown=()=>sprint=true;run.onpointerup=run.onpointercancel=run.onpointerleave=()=>sprint=false;
 const drive=document.createElement("button");drive.className="game-action vehicle-action";drive.textContent="СЕСТЬ";actions.appendChild(drive);
 drive.onpointerdown=e=>{e.preventDefault();if(driving){actor.visible=true;actor.position.copy(driving.group.position);actor.position.x+=Math.cos(driving.group.rotation.y)*2.8;driving=null;vehicleSpeed=0;drive.textContent="СЕСТЬ";}else{const nearest=vehicles.map(v=>({v,d:v.group.position.distanceTo(actor.position)})).sort((a,b)=>a.d-b.d)[0];if(nearest&&nearest.d<5.5){driving=nearest.v;actor.visible=false;vehicleSpeed=driving.speed;drive.textContent="ВЫЙТИ";}}};
 const gas=document.createElement("button");gas.className="game-action gas-action";gas.textContent="ГАЗ";actions.appendChild(gas);gas.onpointerdown=e=>{e.preventDefault();throttle=1;};gas.onpointerup=gas.onpointercancel=gas.onpointerleave=()=>throttle=0;
 const stop=document.createElement("button");stop.className="game-action brake-action";stop.textContent="ТОРМОЗ";actions.appendChild(stop);stop.onpointerdown=e=>{e.preventDefault();brake=1;};stop.onpointerup=stop.onpointercancel=stop.onpointerleave=()=>brake=0;
 const back=document.createElement("button");back.className="game-back";back.textContent="ВЫХОД";ui.appendChild(back);back.onclick=()=>window.dispatchEvent(new Event("pulse-city-exit"));
 const hint=document.createElement("div");hint.className="game-hint";hint.textContent="ЛЕВЫЙ КРУГ — ДВИЖЕНИЕ • ПРАВАЯ ЧАСТЬ — КАМЕРА";ui.appendChild(hint);
 root.onpointerdown=e=>{if(e.clientX<innerWidth*.42||e.target.closest(".game-actions,.joy-base,.game-back"))return;look={id:e.pointerId,x:e.clientX,y:e.clientY};};
 root.onpointermove=e=>{if(!look||look.id!==e.pointerId)return;camYaw-=(e.clientX-look.x)*.006;pitch=T.MathUtils.clamp(pitch+(e.clientY-look.y)*.003,-.05,.62);look.x=e.clientX;look.y=e.clientY;};
 root.onpointerup=root.onpointercancel=e=>{if(look?.id===e.pointerId)look=null;};
 keyDownHandler=e=>{keys.add(e.code);if(e.code==="Space"&&onGround&&!driving){vy=8.2;onGround=false;} if(e.code==="KeyE"){const nearest=vehicles.map(v=>({v,d:v.group.position.distanceTo(actor.position)})).sort((a,b)=>a.d-b.d)[0];if(driving){actor.visible=true;actor.position.copy(driving.group.position);actor.position.x+=2.8;driving=null;vehicleSpeed=0;}else if(nearest&&nearest.d<5.5){driving=nearest.v;actor.visible=false;vehicleSpeed=driving.speed;}}};
 keyUpHandler=e=>keys.delete(e.code);window.addEventListener("keydown",keyDownHandler);window.addEventListener("keyup",keyUpHandler);return status;
}
function tick(dt){
 pedestrians.forEach(p=>{const t=performance.now()*.003+p.phase;const step=Math.sin(t)*.32;p.legs[0].rotation.x=step;p.legs[1].rotation.x=-step;p.arms[0].rotation.x=-step*.6;p.arms[1].rotation.x=step*.6;p.group.position[p.axis]+=p.direction*dt*.65;if(Math.abs(p.group.position[p.axis]-p.origin)>18)p.direction*=-1;p.group.rotation.y=p.axis==="z"?(p.direction>0?0:Math.PI):(p.direction>0?Math.PI/2:-Math.PI/2);});
 if(driving){
  const forward=(throttle||keys.has("KeyW")||keys.has("ArrowUp")?1:0)-(brake||keys.has("KeyS")||keys.has("ArrowDown")?1:0);
  vehicleSpeed+=forward*13*dt;
  if(!throttle&&!brake)vehicleSpeed*=Math.pow(.985,dt*60);
  vehicleSpeed=T.MathUtils.clamp(vehicleSpeed,-8,24);
  const steer=(keys.has("KeyA")||keys.has("ArrowLeft")?-1:0)+(keys.has("KeyD")||keys.has("ArrowRight")?1:0)+joy.x;
  driving.group.rotation.y+=steer*dt*(.9+Math.abs(vehicleSpeed)*.055)*Math.sign(vehicleSpeed||1);
  const dir=new T.Vector3(Math.sin(driving.group.rotation.y),0,Math.cos(driving.group.rotation.y));
  const next=driving.group.position.clone().addScaledVector(dir,vehicleSpeed*dt);
  const blocked=obstacles.some(o=>Math.abs(next.x-o.x)<o.w+2&&Math.abs(next.z-o.z)<o.d+2);
  if(!blocked){driving.group.position.x=T.MathUtils.clamp(next.x,-190,190);driving.group.position.z=T.MathUtils.clamp(next.z,-190,190);}
  else vehicleSpeed*=-.22;
  driving.speed=vehicleSpeed;
  driving.wheels.forEach(w=>w.rotation.x+=vehicleSpeed*dt*1.7);
  const camTarget=new T.Vector3(driving.group.position.x-Math.sin(driving.group.rotation.y)*10,5.2,driving.group.position.z-Math.cos(driving.group.rotation.y)*10);
  camera.position.lerp(camTarget,1-Math.exp(-5*dt));camera.lookAt(driving.group.position.x,1.2,driving.group.position.z);
  return;
 }
 let f=(keys.has("KeyW")||keys.has("ArrowUp")?1:0)-(keys.has("KeyS")||keys.has("ArrowDown")?1:0)-joy.y;
 let s=(keys.has("KeyD")||keys.has("ArrowRight")?1:0)-(keys.has("KeyA")||keys.has("ArrowLeft")?1:0)+joy.x;
 let len=Math.hypot(f,s),walking=len>.08,speed=sprint||keys.has("ShiftLeft")?10.5:7.2;
 if(walking){f/=Math.max(1,len);s/=Math.max(1,len);let dx=(Math.sin(camYaw)*f+Math.cos(camYaw)*s)*speed*dt,dz=(-Math.cos(camYaw)*f+Math.sin(camYaw)*s)*speed*dt,nx=actor.position.x+dx,nz=actor.position.z+dz;
  if(!obstacles.some(o=>Math.abs(nx-o.x)<o.w&&Math.abs(actor.position.z-o.z)<o.d))actor.position.x=T.MathUtils.clamp(nx,-190,190);
  if(!obstacles.some(o=>Math.abs(actor.position.x-o.x)<o.w&&Math.abs(nz-o.z)<o.d))actor.position.z=T.MathUtils.clamp(nz,-190,190);
  const targetYaw=Math.atan2(dx,dz);let angleDelta=((targetYaw-actor.rotation.y+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;actor.rotation.y+=angleDelta*Math.min(1,12*dt);
 }
 if(!onGround){vy-=19*dt;actor.position.y+=vy*dt;if(actor.position.y<=0){actor.position.y=0;vy=0;onGround=true;}}
 let gait=walking?Math.sin(performance.now()*.012*(sprint?1.5:1)):0;legs[0].rotation.x=gait*.72;legs[1].rotation.x=-gait*.72;arms[0].rotation.x=-gait*.5;arms[1].rotation.x=gait*.5;model.position.y=onGround?Math.abs(gait)*.025:0;
 let d=10.5,target=new T.Vector3(actor.position.x+Math.sin(camYaw)*d*Math.cos(pitch),actor.position.y+4+Math.sin(pitch)*d,actor.position.z+Math.cos(camYaw)*d*Math.cos(pitch));camera.position.lerp(target,1-Math.exp(-7*dt));camera.lookAt(actor.position.x,actor.position.y+1.35,actor.position.z);
}
export function stopCityGame(){active=false;if(frame)cancelAnimationFrame(frame);observer?.disconnect();if(keyDownHandler)window.removeEventListener("keydown",keyDownHandler);if(keyUpHandler)window.removeEventListener("keyup",keyUpHandler);keyDownHandler=keyUpHandler=null;if(root){root.onpointerdown=null;root.onpointermove=null;root.onpointerup=null;root.onpointercancel=null;}renderer?.dispose();root?.querySelector("canvas")?.remove();root?.querySelector(".game-hud")?.remove();scene?.clear();obstacles=[];vehicles=[];pedestrians=[];driving=null;renderer=null;scene=null;camera=null;actor=null;model=null;legs=[];arms=[];joy={x:0,y:0};keys.clear();throttle=0;brake=0;vehicleSpeed=0;root=null;}
export function startCityGame(el){if(active)return;active=true;obstacles=[];vehicles=[];driving=null;throttle=0;brake=0;vehicleSpeed=0;root=el;const canvas=document.createElement("canvas");canvas.id="city-game-canvas";root.prepend(canvas);renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.setSize(root.clientWidth,root.clientHeight,false);scene=new T.Scene();camera=new T.PerspectiveCamera(62,root.clientWidth/root.clientHeight,.1,600);makeWorld();makePedestrians();makePlayer();let status=hud();observer=new ResizeObserver(()=>{let w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);});observer.observe(root);last=performance.now();const loop=now=>{if(!active)return;let dt=Math.min(.04,(now-last)/1000||.016);last=now;tick(dt);renderer.render(scene,camera);status.textContent=onGround?"ГОРОД • ИССЛЕДОВАНИЕ":"ГОРОД • ПРЫЖОК";frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);}
