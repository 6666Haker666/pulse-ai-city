const $ = (id) => document.getElementById(id);
const screens = ["orientation","main-menu","login","character","settings","about","rules","city-intro","city-game"];
const tg = window.Telegram?.WebApp;
let authenticated = false;
let telegramUser = null;
let continuedPastOrientation = false;
let currentScreen = "main-menu";
let fullscreenActive = false;
let cityGamePromise = null;

let menuAudioContext = null;
let menuMusicTimer = null;
let menuMusicEnabled = localStorage.getItem("pulse-menu-music") !== "off";
let menuChordIndex = 0;
const menuChords = [
  [146.83,174.61,220.00,261.63],
  [116.54,146.83,174.61,233.08],
  [174.61,220.00,261.63,349.23],
  [130.81,164.81,196.00,261.63]
];
function playMenuChord(){
  if(!menuAudioContext || menuAudioContext.state !== "running") return;
  const now=menuAudioContext.currentTime;
  const chord=menuChords[menuChordIndex++ % menuChords.length];
  chord.forEach((frequency,index)=>{
    const osc=menuAudioContext.createOscillator();
    const voice=menuAudioContext.createGain();
    osc.type=index===0?"triangle":"sine";
    osc.frequency.value=frequency;
    voice.gain.setValueAtTime(.0001,now);
    voice.gain.exponentialRampToValueAtTime(index===0?.035:.018,now+.65);
    voice.gain.exponentialRampToValueAtTime(.0001,now+3.1);
    osc.connect(voice);voice.connect(menuAudioContext.destination);
    osc.start(now);osc.stop(now+3.15);
  });
  const bass=menuAudioContext.createOscillator();
  const bassGain=menuAudioContext.createGain();
  bass.type="sine";bass.frequency.value=chord[0]/2;
  bassGain.gain.setValueAtTime(.0001,now);
  bassGain.gain.exponentialRampToValueAtTime(.055,now+.35);
  bassGain.gain.exponentialRampToValueAtTime(.0001,now+2.7);
  bass.connect(bassGain);bassGain.connect(menuAudioContext.destination);
  bass.start(now);bass.stop(now+2.8);
}
function updateMusicButton(){
  const button=$("music-toggle");
  if(!button)return;
  const playing=menuMusicEnabled && menuAudioContext?.state==="running";
  button.setAttribute("aria-pressed",String(playing));
  button.classList.toggle("is-playing",playing);
  button.querySelector(".music-label").textContent=playing?"МУЗЫКА: ВКЛ":"МУЗЫКА: ВЫКЛ";
}
async function startMenuMusic(){
  if(!menuMusicEnabled)return;
  try{
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)return;
    menuAudioContext ||= new AudioContextClass();
    if(menuAudioContext.state!=="running")await menuAudioContext.resume();
    if(!menuMusicTimer){playMenuChord();menuMusicTimer=window.setInterval(playMenuChord,2800);}
  }catch(error){console.warn("Menu music could not start",error);}
  updateMusicButton();
}
function stopMenuMusic(){
  if(menuMusicTimer){clearInterval(menuMusicTimer);menuMusicTimer=null;}
  if(menuAudioContext?.state==="running")menuAudioContext.suspend();
  updateMusicButton();
}

// Close the mobile keyboard when the player taps anywhere outside the active field.
document.addEventListener("pointerdown", (event) => {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement)) return;
  if (event.target === active || active.contains(event.target)) return;
  active.blur();
}, true);

function isLandscape(){ return window.matchMedia("(orientation: landscape)").matches; }
function show(id){
  currentScreen = id;
  screens.forEach(name => $(name)?.classList.toggle("hidden", name !== id));
  if(id === "city-game"){ stopMenuMusic(); openCityGame(); }
  else if(id === "main-menu" && menuMusicEnabled) startMenuMusic();
}
function openCityGame(){
  const target = $("city-game");
  if(target.dataset.started === "true" || cityGamePromise) return;
  cityGamePromise = import("./city-game.js?v=20261211-44").then(({initCityGame}) => initCityGame(target, window.pulseCharacterSelection?.() || {})).catch(error => {
    console.error("City game failed to start", error);
    target.dataset.started = "false";
    target.innerHTML = '<div class="game-loading">НЕ УДАЛОСЬ ЗАГРУЗИТЬ ГОРОД. ПЕРЕЗАПУСТИТЕ ИГРУ.</div>';
    cityGamePromise = null;
  });
}
function supportsTelegramFullscreen(){
  return !!(tg && typeof tg.requestFullscreen === "function" && typeof tg.exitFullscreen === "function" && (!tg.isVersionAtLeast || tg.isVersionAtLeast("8.0")));
}
function updateFullscreenButton(){
  const button = $("fullscreen-toggle");
  if(!button) return;
  fullscreenActive = !!tg?.isFullscreen;
  button.textContent = fullscreenActive ? "ВЫЙТИ ИЗ ПОЛНОГО ЭКРАНА" : "НА ВЕСЬ ЭКРАН";
  button.setAttribute("aria-pressed", String(fullscreenActive));
}
async function enterTelegramFullscreen(){
  if(!supportsTelegramFullscreen()) return false;
  try {
    await Promise.resolve(tg.requestFullscreen());
    tg.disableVerticalSwipes?.();
    updateFullscreenButton();
    return true;
  } catch(error) {
    console.warn("Telegram fullscreen request failed", error);
    return false;
  }
}
function syncViewport(){
  const height = tg?.viewportHeight || window.innerHeight;
  document.documentElement.style.setProperty("--tg-viewport-height", height + "px");
}
function syncOrientation(){
  const ready = isLandscape();
  $("continue-orientation").disabled = !ready;
  $("continue-orientation").textContent = ready ? "ПРОДОЛЖИТЬ" : "ПОВЕРНИТЕ ЭКРАН";
  if(!ready){
    screens.filter(s => s !== "orientation").forEach(s => $(s)?.classList.add("hidden"));
    $("orientation").classList.remove("hidden");
  } else if(!continuedPastOrientation){
    screens.filter(s => s !== "orientation").forEach(s => $(s)?.classList.add("hidden"));
    $("orientation").classList.remove("hidden");
  } else {
    show(currentScreen);
  }
  syncViewport();
}
window.addEventListener("resize", syncOrientation);
window.addEventListener("orientationchange", syncOrientation);
syncOrientation();


$("music-toggle")?.addEventListener("click",async()=>{
  menuMusicEnabled=!menuMusicEnabled;
  localStorage.setItem("pulse-menu-music",menuMusicEnabled?"on":"off");
  if(menuMusicEnabled)await startMenuMusic();else stopMenuMusic();
  updateMusicButton();
});
$("continue-orientation").addEventListener("click", () => {
  if(!isLandscape()) return;
  continuedPastOrientation = true;
  show("main-menu");
  if(menuMusicEnabled) startMenuMusic();
});
$("quick-city-test")?.addEventListener("click", () => show("city-game"));
$("enter-city")?.addEventListener("click", () => show("city-game"));
window.addEventListener("pulse-city-exit", () => {
  const game = $("city-game");
  game._pulseCityCleanup?.();
  game._pulseCityCleanup = null;
  game.dataset.started = "false";
  cityGamePromise = null;
  show("main-menu");
});
document.querySelectorAll("[data-screen]").forEach(button => {
  button.addEventListener("click", () => {
    const target = button.dataset.screen;
    if(target === "character" && !authenticated) return;
    show(target);
  });
});

if(tg){
  tg.ready();
  tg.expand();
  try {
    tg.setHeaderColor("#080b12");
    tg.setBackgroundColor("#080b12");
    tg.disableVerticalSwipes?.();
    // Fullscreen is entered only after the player taps the in-game button.
    // Telegram may reject automatic requests that are not tied to a user gesture.
    tg.onEvent?.("viewportChanged", syncViewport);
    tg.onEvent?.("fullscreenChanged", updateFullscreenButton);
    tg.onEvent?.("fullscreenFailed", (event) => {
      updateFullscreenButton();
      const reason = event?.error === "UNSUPPORTED"
        ? "Полноэкранный режим не поддерживается этой версией Telegram или устройством."
        : "Telegram не смог включить полноэкранный режим. Попробуйте ещё раз.";
      alert(reason);
    });
    updateFullscreenButton();
  } catch(error) {
    console.warn("Telegram fullscreen options unavailable", error);
  }
}

$("fullscreen-toggle").addEventListener("click", () => {
  if(!tg){
    alert("Полноэкранный режим доступен при запуске игры внутри Telegram.");
    return;
  }
  if(!supportsTelegramFullscreen()){
    alert("Обновите Telegram до актуальной версии, чтобы переключать полноэкранный режим.");
    return;
  }
  if(tg.isFullscreen){
    try {
      Promise.resolve(tg.exitFullscreen()).then(() => {
        tg.disableVerticalSwipes?.();
        updateFullscreenButton();
      }).catch(error => console.warn("Telegram fullscreen exit failed", error));
    } catch(error) {
      console.warn("Telegram fullscreen exit failed", error);
    }
  } else {
    enterTelegramFullscreen();
  }
});

$("telegram-login").addEventListener("click", async () => {
  const status = $("auth-status");
  if(!tg || !tg.initData){
    status.textContent = "Откройте игру через Telegram, чтобы выполнить безопасный вход.";
    return;
  }
  status.textContent = "Проверяем Telegram ID…";
  $("telegram-login").disabled = true;
  try {
    const response = await fetch("https://pskczvgjvbkmhldenmxe.supabase.co/functions/v1/pulse-api", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action:"telegram_login",initData:tg.initData})
    });
    const data = await response.json().catch(() => ({}));
    if(!response.ok || data.ok !== true){
      throw new Error(data.message || "Сервер авторизации пока не подключён. Попробуйте позже.");
    }
    authenticated = true;
    telegramUser = data.user || data.profile || null;
    status.textContent = "Вход подтверждён. Переходим к созданию персонажа…";
    show(data.profile?.nickname ? "city-intro" : "character");
  } catch(error) {
    status.textContent = error.message || "Не удалось подтвердить вход.";
  } finally {
    $("telegram-login").disabled = false;
  }
});

$("start-game").addEventListener("click", async () => {
  const nickname = $("nickname").value.trim();
  const status = $("character-status");
  if(!authenticated){
    status.textContent = "Сначала войдите через Telegram.";
    return;
  }
  if(nickname.length < 3){
    status.textContent = "Ник должен содержать минимум 3 символа.";
    return;
  }
  status.textContent = "Сохранение персонажа будет доступно после подключения игрового API.";
  show("city-intro");
});


// Real rigged GLB characters with embedded textures and animation clips.
async function initCharacterCreator(){
 const stage=$("avatar-stage");
 if(!stage||stage.dataset.ready==="true")return;
 stage.dataset.ready="true";
 try{
  const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  const {GLTFLoader}=await import("https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js");
  const {CharacterAnimationController}=await import("./character-animation.js");
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x100b18);
  scene.fog=new THREE.Fog(0x100b18,8,18);
  // Frame the inspection view on the upper body, not the full-body model.
  // The model is normalized to 1.35 units tall, so this keeps the frame around chest-to-head.
  const camera=new THREE.PerspectiveCamera(30,1,.1,60);
  // Start 60% farther away than the previous close-up framing.
  camera.position.set(0,1.73,3.36);
  camera.lookAt(0,1.10,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  const hemi=new THREE.HemisphereLight(0xdce9ff,0x211323,2.1);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xffe6d5,3.3);key.position.set(-3,6,5);key.castShadow=true;scene.add(key);
  const rim=new THREE.DirectionalLight(0xff39c8,3.2);rim.position.set(4,3,-4);scene.add(rim);
  const fill=new THREE.PointLight(0x7955ff,13,10);fill.position.set(-3,1,1);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.2,64),new THREE.MeshStandardMaterial({color:0x21162a,roughness:.72,metalness:.15}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-3.525;floor.receiveShadow=true;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.012,8,100),new THREE.MeshBasicMaterial({color:0xff42c8,transparent:true,opacity:.72}));
  ring.rotation.x=Math.PI/2;ring.position.y=-3.494;scene.add(ring);
  const avatarRoot=new THREE.Group();avatarRoot.position.y=-3.5;scene.add(avatarRoot);
  const loader=new GLTFLoader();
  let gender="male",outfit="casual",dragging=false,lastX=0,targetRotation=0,activeModel=null,animationController=null,loadToken=0;
  let zoomDistance=3.36;
  const pointers=new Map();
  let pinchStart=null;
  const models={
   male:{casual:"https://models.vinish.dev/people/casual-man.glb",business:"https://models.vinish.dev/people/business-man.glb"},
   female:{casual:"https://models.vinish.dev/people/casual-woman.glb",business:new URL("../public/models/business-woman-rigged.glb",import.meta.url).href}
  };
  function disposeModel(){
   if(animationController){animationController.dispose();animationController=null;}
   if(activeModel){avatarRoot.remove(activeModel);activeModel.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});activeModel=null;}
  }
  async function loadCharacter(){
   const token=++loadToken;
   $("avatar-loading").textContent="ЗАГРУЖАЕМ РЕАЛИСТИЧНУЮ 3D-МОДЕЛЬ…";
   try{
    const gltf=await loader.loadAsync(models[gender][outfit]);
    if(token!==loadToken)return;
    disposeModel();
    const model=gltf.scene;
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map)m.map.colorSpace=THREE.SRGBColorSpace;if("roughness" in m)m.roughness=Math.max(.48,m.roughness||.7);});}}});
    const box=new THREE.Box3().setFromObject(model);
    const size=box.getSize(new THREE.Vector3());
    const center=box.getCenter(new THREE.Vector3());
    const scale=1.35/Math.max(size.y,.01);
    model.scale.setScalar(scale);
    model.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
    avatarRoot.add(model);
    activeModel=model;
    if(gltf.animations&&gltf.animations.length){
      animationController=new CharacterAnimationController(THREE,model,gltf.animations);
      animationController.setState(animationController.has("walk")?"walk":"idle");
    }
    const clips=animationController?.availableStates()||[];
    $("avatar-loading").textContent=clips.length?"ПЕРСОНАЖ • АНИМАЦИИ: "+clips.join(" / ").toUpperCase():"ПЕРСОНАЖ • 3D-ПРОСМОТР";
   }catch(error){
    if(token!==loadToken)return;
    console.error("Could not load character model",error);
    $("avatar-loading").textContent="НЕ УДАЛОСЬ ЗАГРУЗИТЬ МОДЕЛЬ. ПРОВЕРЬТЕ ИНТЕРНЕТ И ПЕРЕЗАПУСТИТЕ ЭКРАН.";
   }
  }
  await loadCharacter();
  const resize=()=>{const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();
  renderer.domElement.addEventListener("pointerdown",e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});renderer.domElement.setPointerCapture(e.pointerId);if(pointers.size===1){dragging=true;lastX=e.clientX;}else if(pointers.size===2){dragging=false;const pts=[...pointers.values()];pinchStart={distance:Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y),zoom:zoomDistance};}});
  renderer.domElement.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2&&pinchStart){const pts=[...pointers.values()];const distance=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);zoomDistance=THREE.MathUtils.clamp(pinchStart.zoom*pinchStart.distance/Math.max(distance,1),2.2,9);camera.position.z=zoomDistance;}else if(dragging&&pointers.size===1){targetRotation+=(e.clientX-lastX)*.012;lastX=e.clientX;}});
  const stop=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinchStart=null;dragging=pointers.size===1;if(dragging)lastX=[...pointers.values()][0].x;};
  renderer.domElement.addEventListener("pointerup",stop);renderer.domElement.addEventListener("pointercancel",stop);renderer.domElement.addEventListener("lostpointercapture",stop);
  renderer.domElement.addEventListener("wheel",e=>{e.preventDefault();zoomDistance=THREE.MathUtils.clamp(zoomDistance+Math.sign(e.deltaY)*.12,2.2,9);camera.position.z=zoomDistance;},{passive:false});
  let previous=performance.now();
  function animate(now){
   requestAnimationFrame(animate);
   const delta=Math.min((now-previous)/1000,.05);previous=now;
   if(!dragging)avatarRoot.rotation.y+=(targetRotation-avatarRoot.rotation.y)*.08;
   if(animationController)animationController.update(delta);
   ring.rotation.z+=.0013;
   renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
  function bind(selector,attr,apply){
   document.querySelectorAll(selector).forEach(btn=>btn.addEventListener("click",async()=>{
    document.querySelectorAll(selector).forEach(x=>x.classList.toggle("selected",x===btn));
    apply(btn.getAttribute(attr));
    await loadCharacter();
   }));
  }
  bind("[data-gender]","data-gender",v=>gender=v);
  bind("[data-outfit]","data-outfit",v=>outfit=v);
  window.pulseCharacterSelection=()=>({gender,outfit,model:models[gender][outfit]});
 }catch(error){
  console.error("3D character viewer failed",error);
  $("avatar-loading").textContent="3D-ПРОСМОТР НЕ ЗАГРУЗИЛСЯ. ПРОВЕРЬТЕ ИНТЕРНЕТ.";
 }
}
const characterObserver=new MutationObserver(()=>{if(!$("character")?.classList.contains("hidden"))initCharacterCreator();});
characterObserver.observe($("character"),{attributes:true,attributeFilter:["class"]});
