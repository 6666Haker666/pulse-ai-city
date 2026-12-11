const $ = (id) => document.getElementById(id);
const screens = ["orientation","main-menu","login","character","settings","about","rules","city-intro"];
const tg = window.Telegram?.WebApp;
let authenticated = false;
let telegramUser = null;
let continuedPastOrientation = false;
let currentScreen = "main-menu";
let fullscreenActive = false;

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

$("continue-orientation").addEventListener("click", () => {
  if(!isLandscape()) return;
  continuedPastOrientation = true;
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


// Interactive 3D character creator
async function initCharacterCreator(){
 const stage=$("avatar-stage");
 if(!stage||stage.dataset.ready==="true")return;
 stage.dataset.ready="true";
 try{
  const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x100b18);scene.fog=new THREE.Fog(0x100b18,7,16);
  const camera=new THREE.PerspectiveCamera(32,1,.1,50);camera.position.set(0,1.55,6.8);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
  const hemi=new THREE.HemisphereLight(0xc8dfff,0x211323,2.1);scene.add(hemi);
  const key=new THREE.DirectionalLight(0xffe4d1,3.2);key.position.set(-3,6,5);key.castShadow=true;scene.add(key);
  const rim=new THREE.DirectionalLight(0xff39c8,3.4);rim.position.set(4,3,-4);scene.add(rim);
  const fill=new THREE.PointLight(0x7955ff,16,10);fill.position.set(-3,1,1);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.2,64),new THREE.MeshStandardMaterial({color:0x21162a,roughness:.72,metalness:.15}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.48,.012,8,100),new THREE.MeshBasicMaterial({color:0xff42c8,transparent:true,opacity:.65}));ring.rotation.x=Math.PI/2;ring.position.y=.015;scene.add(ring);
  const avatarRoot=new THREE.Group();scene.add(avatarRoot);
  let gender="male",skinIndex=1,hairIndex=0,outfit="street",dragging=false,lastX=0,targetRotation=0;
  const skinTones=[0xf1c6a5,0xc98d68,0x80543d,0x593a30],hairColors=[0x17151a,0x3c241b,0x8c5830,0xaaa19a],outfitColors={street:0x242a3d,classic:0x2d3038,sport:0x6930a6};
  const mat=(color,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  function ell(parent,material,pos,scale){const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),material);m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function limb(parent,material,a,b,r1,r2){const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(vb,va);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),14,1),material);m.position.copy(va).add(vb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function buildAvatar(){
   avatarRoot.clear();
   const skin=mat(skinTones[skinIndex],.82),hair=mat(hairColors[hairIndex],.9),shirt=mat(outfitColors[outfit],.78),pants=mat(outfit==="sport"?0x171923:0x20232b,.86),shoes=mat(0x101116,.55),accent=mat(outfit==="sport"?0xff42c8:0xb5b7c8,.35,.25);
   const female=gender==="female",torsoW=female?.31:.36,hipW=female?.32:.29;
   for(const side of [-1,1]){const x=side*(female?.16:.17);limb(avatarRoot,pants,[x,-.02,0],[x*1.03,-.83,0],.115,.085);limb(avatarRoot,pants,[x*1.03,-.83,0],[x*1.04,-1.47,.015],.085,.065);ell(avatarRoot,shoes,[x*1.04,-1.51,.09],[.105,.075,.22]);}
   ell(avatarRoot,pants,[0,-.02,0],[hipW,.22,.19]);ell(avatarRoot,shirt,[0,.48,0],[torsoW,.57,.205]);ell(avatarRoot,skin,[0,1.08,0],[.095,.16,.095]);ell(avatarRoot,skin,[0,1.43,0],[.235,.29,.215]);
   for(const side of [-1,1]){ell(avatarRoot,skin,[side*.235,1.43,0],[.045,.075,.045]);ell(avatarRoot,mat(0x211820,.45),[side*.082,1.49,.195],[.018,.014,.012]);ell(avatarRoot,shirt,[side*.36,.82,0],[.15,.17,.16]);limb(avatarRoot,shirt,[side*.36,.82,0],[side*.49,.32,.015],.115,.085);limb(avatarRoot,skin,[side*.49,.32,.015],[side*.51,.02,.055],.075,.058);ell(avatarRoot,skin,[side*.51,-.015,.06],[.065,.085,.06]);}
   ell(avatarRoot,skin,[0,1.405,.207],[.045,.07,.045]);
   if(hairIndex===2){ell(avatarRoot,hair,[0,1.56,-.015],[.255,.29,.22]);ell(avatarRoot,hair,[0,1.28,-.13],[.19,.28,.13]);}
   else{ell(avatarRoot,hair,[0,1.64,-.025],[.245,.16,.22]);ell(avatarRoot,hair,[0,1.55,.12],[.235,.09,.13]);if(hairIndex===1)ell(avatarRoot,hair,[0,1.47,-.15],[.21,.17,.12]);}
   if(outfit!=="sport"){limb(avatarRoot,accent,[0,.91,.18],[-.12,.57,.2],.018,.018);limb(avatarRoot,accent,[0,.91,.18],[.12,.57,.2],.018,.018);}else ell(avatarRoot,accent,[0,.5,.205],[.055,.23,.012]);
   ell(avatarRoot,mat(0x111116,.4,.35),[0,.13,.19],[.27,.035,.025]);avatarRoot.position.y=.08;
  }
  buildAvatar();
  const resize=()=>{const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(stage);resize();
  renderer.domElement.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener("pointermove",e=>{if(!dragging)return;targetRotation+=(e.clientX-lastX)*.012;lastX=e.clientX;});
  const stop=()=>dragging=false;renderer.domElement.addEventListener("pointerup",stop);renderer.domElement.addEventListener("pointercancel",stop);renderer.domElement.addEventListener("lostpointercapture",stop);
  function animate(){requestAnimationFrame(animate);if(!dragging)avatarRoot.rotation.y+=(targetRotation-avatarRoot.rotation.y)*.08;ring.rotation.z+=.0015;renderer.render(scene,camera);}animate();
  $("avatar-loading").textContent="ПРОВЕДИТЕ ПАЛЬЦЕМ, ЧТОБЫ ПОВЕРНУТЬ";
  function bind(selector,attr,apply){document.querySelectorAll(selector).forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(selector).forEach(x=>x.classList.toggle("selected",x===btn));apply(btn.getAttribute(attr));buildAvatar();}));}
  bind("[data-gender]","data-gender",v=>gender=v);bind("[data-skin]","data-skin",v=>skinIndex=Number(v));bind("[data-hair]","data-hair",v=>hairIndex=Number(v));bind("[data-outfit]","data-outfit",v=>outfit=v);
  window.pulseCharacterSelection=()=>({gender,skin:skinIndex,hair:hairIndex,outfit});
 }catch(error){console.error("3D character viewer failed",error);$("avatar-loading").textContent="3D-ПРОСМОТР НЕ ЗАГРУЗИЛСЯ. ПРОВЕРЬТЕ ИНТЕРНЕТ.";}
}
const characterObserver=new MutationObserver(()=>{if(!$("character")?.classList.contains("hidden"))initCharacterCreator();});
characterObserver.observe($("character"),{attributes:true,attributeFilter:["class"]});
