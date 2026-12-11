import * as T from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
let renderer,scene,camera,frame,observer,active=false,root,actor,model,legs=[],arms=[],yaw=0,camYaw=0,pitch=.2,vy=0,onGround=true,last=0;
let joy={x:0,y:0},keys=new Set(),sprint=false,look=null,obstacles=[];
const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:.88});
function cube(w,h,d,m,x,y,z,parent=scene){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function makeWorld(){
 scene.background=new T.Color(0x9db9ca);scene.fog=new T.Fog(0x9db9ca,100,330);
 scene.add(new T.HemisphereLight(0xe4f1ff,0x596052,1.8));
 const sun=new T.DirectionalLight(0xffe6c8,2.1);sun.position.set(-60,100,45);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
 const ground=new T.Mesh(new T.PlaneGeometry(500,500),mat(0x56664e));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 const asphalt=mat(0x30363b),pavement=mat(0x9b9b91),stripe=mat(0xd5cfb4);
 for(let i=-3;i<=3;i++){let p=i*58;cube(17,.12,420,asphalt,p,.04,0);cube(420,.12,17,asphalt,0,.04,p);cube(.8,.02,420,stripe,p,.12,0);cube(420,.02,.8,stripe,0,.12,p);cube(3,.18,420,pavement,p-10,.08,0);cube(3,.18,420,pavement,p+10,.08,0);cube(420,.18,3,pavement,0,.08,p-10);cube(420,.18,3,pavement,0,.08,p+10);}
 const colors=[0xa49d90,0xb7aa98,0x7d8990,0xc1b9a7,0x887f79,0x9eafb1];
 for(let gx=-3;gx<3;gx++)for(let gz=-3;gz<3;gz++)for(let n=0;n<3;n++){
  let x=gx*58+29+(n-1)*13,z=gz*58+29+(n%2?7:-7),w=10+(n%3)*2,d=10+((gx+gz+n+30)%3)*2,h=13+Math.abs((gx*7+gz*5+n*11)%38);
  cube(w,h,d,mat(colors[Math.abs(gx*3+gz*5+n)%colors.length]),x,h/2+.12,z);obstacles.push({x,z,w:w/2+1,d:d/2+1});
  for(let f=1;f<h/3;f++)for(let q=-1;q<=1;q++)cube(1.2,.9,.1,mat(0x344653),x+q*w*.27,f*2.7,z+d/2+.06);
 }
 const stone=mat(0xb9ad98),glass=mat(0x344c5a);cube(28,9,10,stone,0,4.6,-30);cube(30,1,12,mat(0x554d47),0,9.5,-30);
 for(let x=-10;x<=10;x+=5)cube(3.2,3.8,.16,glass,x,4.7,-24.88);
 cube(8,1.1,.18,mat(0xe4d6b7),0,7.3,-24.78);
 const colorsCar=[0x263e58,0x7e2725,0xaaa9a1,0x222629,0x7e765e];
 for(let i=0;i<8;i++){let x=-45+(i%3)*45,z=-12+Math.floor(i/3)*15;if(Math.abs(x)<8&&Math.abs(z)<8)continue;let car=new T.Group();cube(4.2,1.1,7,mat(colorsCar[i%5]),0,.9,0,car);cube(3.4,1,3.4,mat(0x273b48),0,1.85,-.25,car);for(let wx of [-1.65,1.65])for(let wz of [-2.2,2.2]){let wh=new T.Mesh(new T.CylinderGeometry(.48,.48,.28,14),mat(0x17191b));wh.rotation.z=Math.PI/2;wh.position.set(wx,.52,wz);car.add(wh);}car.position.set(x,0,z);scene.add(car);}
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
 const jump=document.createElement("button");jump.className="game-action jump-action";jump.textContent="ПРЫЖОК";actions.appendChild(jump);jump.onpointerdown=e=>{e.preventDefault();if(onGround){vy=8.2;onGround=false;}};
 const run=document.createElement("button");run.className="game-action run-action";run.textContent="БЕГ";actions.appendChild(run);run.onpointerdown=()=>sprint=true;run.onpointerup=run.onpointercancel=run.onpointerleave=()=>sprint=false;
 const back=document.createElement("button");back.className="game-back";back.textContent="ВЫХОД";ui.appendChild(back);back.onclick=()=>window.dispatchEvent(new Event("pulse-city-exit"));
 const hint=document.createElement("div");hint.className="game-hint";hint.textContent="ЛЕВЫЙ КРУГ — ДВИЖЕНИЕ • ПРАВАЯ ЧАСТЬ — КАМЕРА";ui.appendChild(hint);
 root.onpointerdown=e=>{if(e.clientX<innerWidth*.42||e.target.closest(".game-actions,.joy-base,.game-back"))return;look={id:e.pointerId,x:e.clientX,y:e.clientY};};
 root.onpointermove=e=>{if(!look||look.id!==e.pointerId)return;camYaw-=(e.clientX-look.x)*.006;pitch=T.MathUtils.clamp(pitch+(e.clientY-look.y)*.003,-.05,.62);look.x=e.clientX;look.y=e.clientY;};
 root.onpointerup=root.onpointercancel=e=>{if(look?.id===e.pointerId)look=null;};
 window.addEventListener("keydown",e=>{keys.add(e.code);if(e.code==="Space"&&onGround){vy=8.2;onGround=false;}});
 window.addEventListener("keyup",e=>keys.delete(e.code));return status;
}
function tick(dt){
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
export function stopCityGame(){active=false;if(frame)cancelAnimationFrame(frame);observer?.disconnect();renderer?.dispose();root?.querySelector("canvas")?.remove();root?.querySelector(".game-hud")?.remove();}
export function startCityGame(el){if(active)return;active=true;root=el;const canvas=document.createElement("canvas");canvas.id="city-game-canvas";root.prepend(canvas);renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.setSize(root.clientWidth,root.clientHeight,false);scene=new T.Scene();camera=new T.PerspectiveCamera(62,root.clientWidth/root.clientHeight,.1,600);makeWorld();makePlayer();let status=hud();observer=new ResizeObserver(()=>{let w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);});observer.observe(root);last=performance.now();const loop=now=>{if(!active)return;let dt=Math.min(.04,(now-last)/1000||.016);last=now;tick(dt);renderer.render(scene,camera);status.textContent=onGround?"ГОРОД • ИССЛЕДОВАНИЕ":"ГОРОД • ПРЫЖОК";frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);}
