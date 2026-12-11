import * as T from "https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/utils/SkeletonUtils.js";
let renderer,scene,camera,frame,observer,active=false,root,actor,model,legs=[],arms=[],yaw=0,camYaw=0,pitch=.2,vy=0,onGround=true,last=0,gltfLoader,playerMixer=null,playerActions={},playerActionName="",assetCache=new Map();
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
 const mobileQuality=matchMedia("(max-width: 900px)").matches;
 scene.background=new T.Color(0x9fb8c8);
 scene.fog=new T.Fog(0x9fb8c8,125,430);
 scene.add(new T.HemisphereLight(0xe9f3ff,0x596052,1.65));
 const sun=new T.DirectionalLight(0xffe6c8,2.25);sun.position.set(-75,110,65);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-150;sun.shadow.camera.right=150;sun.shadow.camera.top=150;sun.shadow.camera.bottom=-150;sun.shadow.bias=-.0002;scene.add(sun);
 const fill=new T.DirectionalLight(0xb7d3e8,.42);fill.position.set(65,35,-80);scene.add(fill);
 const ground=new T.Mesh(new T.PlaneGeometry(650,650),textured("concrete",0x87907e,36,36));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
 const asphalt=textured("asphalt",0xd0d0cc,3,22),pavement=textured("concrete",0xe0ded4,2,18),lane=mat(0xe8dfc7),curb=mat(0xaaa79c),dark=mat(0x303638),white=mat(0xe7e4da),yellow=mat(0xd2b65d);
 // Roads, raised sidewalks, lane separators and pedestrian crossings.
 for(let i=-3;i<=3;i++){
  const p=i*58;
  cube(18,.16,440,asphalt,p,.02,0);cube(440,.16,18,asphalt,0,.02,p);
  cube(3.2,.26,440,pavement,p-11,.12,0);cube(3.2,.26,440,pavement,p+11,.12,0);
  cube(440,.26,3.2,pavement,0,.12,p-11);cube(440,.26,3.2,pavement,0,.12,p+11);
  cube(.18,.22,440,curb,p-9.35,.17,0);cube(.18,.22,440,curb,p+9.35,.17,0);
  cube(440,.22,.18,curb,0,.17,p-9.35);cube(440,.22,.18,curb,0,.17,p+9.35);
  for(let q=-200;q<200;q+=12){cube(.18,.025,5,lane,p,.115,q);cube(5,.025,.18,lane,q,.115,p);}
  for(let q=-200;q<200;q+=58){
   for(let n=-3;n<=3;n++){cube(1.05,.035,3.8,white,p+n*1.35,.13,q+10.2);cube(3.8,.035,1.05,white,q+10.2,.13,p+n*1.35);}
  }
 }
 // Buildings with layered facades, real window rhythm, balconies, roofs and service details.
 const palettes=[0xa99c89,0xc0b29c,0x858f91,0xb7b2a5,0x927f70,0x9ba9a6,0xc8bba7,0x777e82];
 const glass=textured("glass",0xc0d0d5,1,1,.28),brick=textured("brick",0xd1b3a0,2,3),wall=textured("wall",0xd7c9b4,2,3);
 const windowFrame=mat(0x343e43),balcony=mat(0x5b6466),roofMat=mat(0x625e56),acMat=mat(0x9ca3a2);
 for(let gx=mobileQuality?-2:-3;gx<3;gx++)for(let gz=mobileQuality?-2:-3;gz<3;gz++)for(let n=0;n<(mobileQuality?2:3);n++){
  const x=gx*58+29+(n-1)*13,z=gz*58+29+(n%2?7:-7),w=10+(n%3)*2,d=10+((gx+gz+n+30)%3)*2;
  const h=14+Math.abs((gx*7+gz*5+n*11)%34),floors=Math.min(mobileQuality?5:99,Math.max(3,Math.floor(h/3.1))),facade=(n===1?"brick":"wall");
  const shell=cube(w,h,d,textured(facade,palettes[Math.abs(gx*3+gz*5+n)%palettes.length],2,Math.max(2,h/5)),x,h/2+.24,z);
  obstacles.push({x,z,w:w/2+1.1,d:d/2+1.1});
  // Flat roof cap, parapet and rooftop equipment.
  cube(w+.45,.45,d+.45,roofMat,x,h+.24,z);
  cube(w+.25,.32,.22,wall,x,h+.55,z-d/2);cube(w+.25,.32,.22,wall,x,h+.55,z+d/2);
  cube(.22,.32,d+.25,wall,x-w/2,h+.55,z);cube(.22,.32,d+.25,wall,x+w/2,h+.55,z);
  cube(2.2,1.15,1.8,mat(0x777b79),x-w*.2,h+1.05,z);
  // Four facade sides, with recessed dark surrounds and reflective glass.
  for(let side of [-1,1]){
   const faceZ=z+side*(d/2+.045);
   const cols=Math.min(mobileQuality?3:99,Math.max(2,Math.floor(w/2.5)));
   for(let floor=1;floor<floors;floor++)for(let col=0;col<cols;col++){
    const wx=x-w/2+(col+.5)*w/cols,wy=.9+floor*2.65;
    cube(w/cols*.68,1.45,.12,windowFrame,wx,wy,faceZ);
    cube(w/cols*.56,1.22,.045,glass,wx,wy,faceZ+side*.075);
    cube(w/cols*.62,.09,.18,mat(0x6e7779),wx,wy-.77,faceZ+side*.12);
    if(!mobileQuality&&(floor+col+n)%3===0){
     cube(w/cols*.9,.12,.8,balcony,wx,wy-.72,faceZ+side*.42);
     cube(w/cols*.9,.08,.8,balcony,wx,wy-.25,faceZ+side*.78);
     for(let k=-2;k<=2;k++)cube(.045,.42,.045,balcony,wx+k*w/cols*.16,wy-.48,faceZ+side*.78);
    }
   }
   for(let floor=1;floor<floors;floor++)for(let col=0;col<Math.min(mobileQuality?2:99,Math.max(2,Math.floor(d/2.7)));col++){
    const wz=z-d/2+(col+.5)*d/Math.max(2,Math.floor(d/2.7)),wy=.9+floor*2.65;
    cube(.12,1.42,d/Math.max(2,Math.floor(d/2.7))*.68,windowFrame,x+side*(w/2+.045),wy,wz);
    cube(.045,1.2,d/Math.max(2,Math.floor(d/2.7))*.56,glass,x+side*(w/2+.12),wy,wz);
   }
  }
  // Ground-floor shopfront and small signboard.
  cube(w*.62,2.25,.16,glass,x,.95,z+d/2+.12);
  cube(w*.68,.48,.22,mat([0x35434a,0x5a4136,0x354b42,0x3c4659][(gx-gz+n+30)%4]),x,2.45,z+d/2+.2);
  // Air conditioners and roof antennas break up the silhouettes.
  for(let q=-1;q<=1;q+=2){cube(1.15,.62,.55,acMat,x+q*w*.32,2.25,z-d/2-.35);cube(.08,.9,.08,dark,x+q*w*.3,h+1.05,z);}
 }
 // Distinct railway-station forecourt at the player spawn.
 const stationStone=textured("wall",0xd9cbb4,3,2),stationGlass=textured("glass",0xc5d5d9,3,2,.2);
 cube(32,10,12,stationStone,0,5,-34);cube(34,.8,14,roofMat,0,10.3,-34);
 cube(27,5.6,.24,stationGlass,0,4.2,-27.82);
 for(let x=-13;x<=13;x+=4.3)cube(.16,5.8,.28,windowFrame,x,4.2,-27.6);
 cube(11,1.1,.22,mat(0x293d48),0,8,-27.55);cube(9,.08,.25,mat(0xe0c88b,{emissive:0x44331b}),0,8.05,-27.38);
 // Station canopy, columns, benches, planters and a marked drop-off lane.
 cube(38,.42,8,roofMat,0,6.9,-22);
 for(let x=-17;x<=17;x+=5.6)cube(.32,6.8,.32,mat(0x77766f),x,3.35,-22);
 for(let x=-12;x<=12;x+=8){
  cube(3,.22,.85,mat(0x554b3d),x,.65,-18);
  for(let q of [-1,1])cube(.16,.65,.16,dark,x+q*1.2,.45,-18);
  cube(2.1,.65,1.2,mat(0x53624c),x,.42,-16);
 }
 // Trees with trunks, layered crowns and square sidewalk planters.
 function tree(x,z,scale=1){
  const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);
  const trunk=new T.Mesh(new T.CylinderGeometry(.18,.27,2.7,8),mat(0x604633));trunk.position.y=1.35;trunk.castShadow=true;g.add(trunk);
  const leaves=[0x526c48,0x667b50,0x75875b,0x49634a];
  if(mobileQuality){const crown=new T.Mesh(new T.IcosahedronGeometry(1.35,1),mat(leaves[Math.abs(Math.round(x+z))%leaves.length]));crown.position.y=3.25;crown.castShadow=false;g.add(crown);}
  else for(let i=0;i<5;i++){const crown=new T.Mesh(new T.IcosahedronGeometry(1.15-i*.08,1),mat(leaves[i%leaves.length]));crown.position.set(Math.sin(i*2.4)*.5,2.8+(i%3)*.52,Math.cos(i*2.4)*.5);crown.castShadow=true;g.add(crown);}
  cube(2.2,.28,2.2,mat(0x77796c),x,.25,z);
 }
 for(let road=-3;road<=3;road++)for(let side of [-1,1])for(let q=-174;q<=174;q+=(mobileQuality?116:29)){
  if(Math.abs(q)<25&&road===0)continue;
  tree(road*58+side*14,q,.8+((Math.abs(q)+road+4)%3)*.12);
  tree(q,road*58+side*14,.82);
 }
 // Streetlights, traffic poles and road furniture.
 const poleMat=mat(0x3b4141),lampMat=new T.MeshStandardMaterial({color:0xffe6b2,emissive:0x6a4b20,roughness:.35});
 function streetLamp(x,z,rot=0){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
  const pole=new T.Mesh(new T.CylinderGeometry(.075,.12,6.5,8),poleMat);pole.position.y=3.25;pole.castShadow=true;g.add(pole);
  const arm=cube(.12,.12,2.1,poleMat,.95,6.35,0,g);arm.rotation.z=-.12;
  const head=cube(.72,.18,.55,lampMat,1.9,6.18,0,g);
 }
 for(let road=-3;road<=3;road++)for(let q=-174;q<=174;q+=(mobileQuality?116:58)){streetLamp(road*58+12,q,Math.PI/2);streetLamp(q,road*58-12,0);}
 // Cars: more complete bodywork, glass, bumpers, mirrors, grille, lights and wheels.
 const carPaint=[0x263e58,0x7e2725,0xaaa9a1,0x222629,0x7e765e,0x263e32,0x9a6b35];
 for(let i=0;i<(mobileQuality?7:12);i++){
  const x=i===0?4.2:-45+(i%4)*30,z=i===0?-8:-16+Math.floor(i/4)*24;
  if(i!==0&&Math.abs(x)<8&&Math.abs(z)<10)continue;
  const car=new T.Group(),wheelMeshes=[],paint=mat(carPaint[i%carPaint.length],{roughness:.34,metalness:.18}),windowMat=mat(0x233d4b,{roughness:.18,metalness:.2});
  cube(2.12,.62,4.35,paint,0,.82,0,car);
  cube(1.78,.82,2.18,paint,0,1.48,-.18,car);
  cube(1.66,.68,1.98,windowMat,0,1.53,-.18,car);
  cube(1.72,.1,1.7,paint,0,1.98,-.25,car);
  cube(2.2,.16,.18,dark,0,.55,2.18,car);cube(2.2,.16,.18,dark,0,.55,-2.18,car);
  cube(.9,.22,.08,mat(0x202426),0,.92,2.19,car);
  for(let wx of [-.78,.78]){
   cube(.48,.22,.09,mat(0xf3e7c7,{emissive:0x241d0b}),wx,1.02,2.2,car);
   cube(.48,.2,.09,mat(0xb72d2d,{emissive:0x260505}),wx,1.02,-2.2,car);
   cube(.18,.25,.32,paint,wx*1.42,1.45,.65,car);
  }
  for(let wx of [-1.06,1.06])for(let wz of [-1.38,1.38]){
   const wh=new T.Mesh(new T.CylinderGeometry(.43,.43,.3,20),mat(0x141719));wh.rotation.z=Math.PI/2;wh.position.set(wx,.48,wz);wh.castShadow=true;car.add(wh);wheelMeshes.push(wh);
   const hub=new T.Mesh(new T.CylinderGeometry(.2,.2,.315,16),mat(0x92999b,{metalness:.65,roughness:.3}));hub.rotation.z=Math.PI/2;hub.position.copy(wh.position);car.add(hub);
  }
  car.position.set(x,0,z);scene.add(car);vehicles.push({group:car,wheels:wheelMeshes,speed:0,steer:0});
 }
 // Parking bays and road-side bollards add scale cues.
 for(let q=-150;q<=150;q+=30){for(let side of [-1,1]){cube(.12,.025,5,white,q,.27,side*13);cube(5,.025,.12,white,q,.27,side*15.5);}}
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
function loadGLB(url){
 if(!assetCache.has(url))assetCache.set(url,new Promise((resolve,reject)=>gltfLoader.load(url,resolve,undefined,reject)));
 return assetCache.get(url);
}
function fitModelToHeight(object,height){
 const box=new T.Box3().setFromObject(object),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const scale=height/Math.max(size.y,.001);
 object.scale.setScalar(scale);
 object.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
 object.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map)m.map.anisotropy=4;});}}});
}
function makeAnimationSet(object,clips){
 const mixer=new T.AnimationMixer(object),actions={};
 clips.forEach(clip=>{actions[clip.name.toLowerCase()]=mixer.clipAction(clip);});
 const initial=actions.idle||actions.walk||Object.values(actions)[0];
 if(initial)initial.play();
 return {mixer,actions,current:initial?Object.keys(actions).find(k=>actions[k]===initial):""};
}
function switchAnimation(state,name){
 if(!state)return;
 const next=state.actions[name]||state.actions.idle||state.actions.walk;
 if(!next||state.current===name)return;
 const current=state.actions[state.current];
 if(current)current.fadeOut(.16);
 next.reset().fadeIn(.16).play();
 state.current=name;
}
function upgradePlayer(){
 loadGLB("https://gobkit.com/freebies/human023/GangKingpin.glb").then(gltf=>{
  if(!active||!model)return;
  model.clear();const visual=gltf.scene;fitModelToHeight(visual,2.05);model.add(visual);
  const state=makeAnimationSet(visual,gltf.animations);playerMixer=state.mixer;playerActions=state.actions;playerActionName=state.current;
 }).catch(()=>{});
}
function upgradePedestrians(){
 const urls=[
  "https://gobkit.com/freebies/human015/OfficeWorker.glb",
  "https://gobkit.com/freebies/human015/Student.glb",
  "https://gobkit.com/freebies/human023/ViceDetective.glb"
 ];
 Promise.all(urls.map(loadGLB)).then(templates=>{
  if(!active)return;
  pedestrians.forEach((p,i)=>{
   const source=templates[i%templates.length],visual=cloneSkinned(source.scene);
   fitModelToHeight(visual,1.85);p.group.clear();p.group.add(visual);
   p.animation=makeAnimationSet(visual,source.animations);
   switchAnimation(p.animation,"walk");
  });
 }).catch(()=>{});
}
function upgradeVehicles(){
 const urls=[
  "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/sedan/sedan.glb",
  "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/suv/suv.glb",
  "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/hatchback_sports/hatchback_sports.glb",
  "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/suv_luxury/suv_luxury.glb",
  "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/delivery/delivery.glb",
  "https://raw.githubusercontent.com/Papyszoo/CC0-Public-Domain-Models/6eff5b79357bff6bf9b578f7a50b29d8cb42ed74/packs/kenney-car-kit/models/police/police.glb"
 ];
 vehicles.forEach((vehicle,i)=>{
  loadGLB(urls[i%urls.length]).then(gltf=>{
   if(!active||!vehicle.group)return;
   const visual=new T.Group(),body=gltf.scene;
   const initial=new T.Box3().setFromObject(body),dims=initial.getSize(new T.Vector3());
   if(dims.x>dims.z)body.rotation.y=Math.PI/2;
   const box=new T.Box3().setFromObject(body),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   const scale=4.25/Math.max(size.x,size.z,.001);
   visual.add(body);visual.scale.setScalar(scale);visual.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
   body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
   vehicle.group.clear();vehicle.group.add(visual);
   vehicle.wheels=[];body.traverse(o=>{if(/wheel|tire|tyre/i.test(o.name))vehicle.wheels.push(o);});
  }).catch(()=>{});
 });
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
 pedestrians.forEach(p=>{p.animation?.mixer.update(dt);const t=performance.now()*.003+p.phase;const step=Math.sin(t)*.32;p.legs[0].rotation.x=step;p.legs[1].rotation.x=-step;p.arms[0].rotation.x=-step*.6;p.arms[1].rotation.x=step*.6;p.group.position[p.axis]+=p.direction*dt*.65;if(Math.abs(p.group.position[p.axis]-p.origin)>18)p.direction*=-1;p.group.rotation.y=p.axis==="z"?(p.direction>0?0:Math.PI):(p.direction>0?Math.PI/2:-Math.PI/2);});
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
 if(playerMixer){playerMixer.update(dt);const next=!onGround?"special":walking?(sprint?"run":"walk"):"idle";if(next!==playerActionName){switchAnimation({actions:playerActions,current:playerActionName},next);playerActionName=next;}}
 let gait=walking?Math.sin(performance.now()*.012*(sprint?1.5:1)):0;legs[0].rotation.x=gait*.72;legs[1].rotation.x=-gait*.72;arms[0].rotation.x=-gait*.5;arms[1].rotation.x=gait*.5;model.position.y=onGround?Math.abs(gait)*.025:0;
 let d=10.5,target=new T.Vector3(actor.position.x+Math.sin(camYaw)*d*Math.cos(pitch),actor.position.y+4+Math.sin(pitch)*d,actor.position.z+Math.cos(camYaw)*d*Math.cos(pitch));camera.position.lerp(target,1-Math.exp(-7*dt));camera.lookAt(actor.position.x,actor.position.y+1.35,actor.position.z);
}
export function stopCityGame(){active=false;if(frame)cancelAnimationFrame(frame);observer?.disconnect();if(keyDownHandler)window.removeEventListener("keydown",keyDownHandler);if(keyUpHandler)window.removeEventListener("keyup",keyUpHandler);keyDownHandler=keyUpHandler=null;if(root){root.onpointerdown=null;root.onpointermove=null;root.onpointerup=null;root.onpointercancel=null;}renderer?.dispose();assetCache.clear();playerMixer=null;playerActions={};playerActionName="";gltfLoader=null;root?.querySelector("canvas")?.remove();root?.querySelector(".game-hud")?.remove();scene?.clear();obstacles=[];vehicles=[];pedestrians=[];driving=null;renderer=null;scene=null;camera=null;actor=null;model=null;legs=[];arms=[];joy={x:0,y:0};keys.clear();throttle=0;brake=0;vehicleSpeed=0;root=null;}
export function startCityGame(el){if(active)return;active=true;obstacles=[];vehicles=[];driving=null;throttle=0;brake=0;vehicleSpeed=0;root=el;const canvas=document.createElement("canvas");canvas.id="city-game-canvas";root.prepend(canvas);renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});gltfLoader=new GLTFLoader();assetCache.clear();playerMixer=null;playerActions={};playerActionName="";const mobileDevice=matchMedia("(max-width: 900px)").matches;renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobileDevice?1:1.25));renderer.shadowMap.enabled=!mobileDevice;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.setSize(root.clientWidth,root.clientHeight,false);scene=new T.Scene();camera=new T.PerspectiveCamera(62,root.clientWidth/root.clientHeight,.1,600);makeWorld();makePedestrians();makePlayer();upgradePlayer();upgradePedestrians();upgradeVehicles();let status=hud();observer=new ResizeObserver(()=>{let w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);});observer.observe(root);last=performance.now();const loop=now=>{if(!active)return;let dt=Math.min(.04,(now-last)/1000||.016);last=now;try{tick(dt);renderer.render(scene,camera);status.textContent=onGround?"ГОРОД • ИССЛЕДОВАНИЕ":"ГОРОД • ПРЫЖОК";}catch(error){console.error("PULSE CITY frame error",error);status.textContent="ОШИБКА СЦЕНЫ • "+(error?.message||"RENDER");}frame=requestAnimationFrame(loop);};frame=requestAnimationFrame(loop);}
