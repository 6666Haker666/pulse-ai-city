const $ = (id) => document.getElementById(id);
const screens = ["orientation","main-menu","login","game-test","settings","about","rules"];
const tg = window.Telegram?.WebApp;
let authenticated = false;
let telegramUser = null;
let continuedPastOrientation = false;
let currentScreen = "main-menu";
let fullscreenActive = false;

const menuAudio = $("menu-music");
let menuMusicEnabled = localStorage.getItem("pulse-menu-music") !== "off";
if(menuAudio) menuAudio.volume = 0.6;
function updateMusicButton(){
  const button=$("music-toggle");
  if(!button)return;
  button.setAttribute("aria-pressed",String(menuMusicEnabled && !menuAudio?.paused));
  button.classList.toggle("is-playing",menuMusicEnabled && !menuAudio?.paused);
  button.setAttribute("aria-label",menuMusicEnabled && !menuAudio?.paused ? "Выключить музыку" : "Включить музыку");
}
async function startMenuMusic(){
  if(!menuMusicEnabled || !menuAudio)return;
  try{await menuAudio.play();}catch(error){console.warn("Menu music could not start",error);}
  updateMusicButton();
}
function stopMenuMusic(){
  menuAudio?.pause();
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
  if(id === "main-menu" && menuMusicEnabled) startMenuMusic();
  else stopMenuMusic();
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

// Music starts only when the actual main menu is displayed.
$("music-toggle")?.addEventListener("click",async()=>{
  menuMusicEnabled=!menuMusicEnabled;
  localStorage.setItem("pulse-menu-music",menuMusicEnabled?"on":"off");
  if(menuMusicEnabled)await startMenuMusic();else stopMenuMusic();
  updateMusicButton();
});
menuAudio?.addEventListener("play",updateMusicButton);
menuAudio?.addEventListener("pause",updateMusicButton);
$("continue-orientation").addEventListener("click", () => {
  if(!isLandscape()) return;
  continuedPastOrientation = true;
  show("main-menu");
});
document.querySelectorAll("[data-screen]").forEach(button => {
  button.addEventListener("click", () => {
    const target = button.dataset.screen;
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

const gtaFrame = $("gta-browser-frame");
const gtaLoading = $("game-test-loading");
let gtaLoadTimer = null;
gtaFrame?.addEventListener("load", () => {
  if(gtaFrame.dataset.started === "true") {
    if(gtaLoadTimer) clearTimeout(gtaLoadTimer);
    gtaLoading?.classList.add("hidden");
  }
});
$("launch-gta-test")?.addEventListener("click", () => {
  if(!authenticated) return;
  if(gtaFrame && gtaFrame.dataset.started !== "true"){
    gtaFrame.dataset.started = "true";
    if(gtaLoading) gtaLoading.textContent = "ЗАПУСК БРАУЗЕРНОГО ДВИЖКА…";
    gtaLoading?.classList.remove("hidden");
    gtaLoadTimer = setTimeout(() => {
      if(gtaFrame.dataset.started === "true" && gtaLoading && !gtaLoading.classList.contains("hidden")) {
        gtaLoading.textContent = "ВСТРОЕННОЕ ОКНО НЕ ЗАПУСТИЛО ИГРУ. НАЖМИТЕ «ЗАПУСТИТЬ В ОКНЕ TELEGRAM» СВЕРХУ. ИГРА ОТКРОЕТСЯ ВМЕСТО PULSE; ВЕРНУТЬСЯ МОЖНО КНОПКОЙ НАЗАД.";
        gtaLoading.classList.add("game-test-loading-error");
      }
    }, 18000);
    gtaFrame.src = gtaFrame.dataset.src;
  }
  show("game-test");
});
$("close-game-test")?.addEventListener("click", () => {
  if(gtaFrame){
    gtaFrame.src = "about:blank";
    gtaFrame.dataset.started = "false";
    if(gtaLoadTimer) clearTimeout(gtaLoadTimer);
    gtaLoading?.classList.remove("game-test-loading-error");
  }
  gtaLoading?.classList.remove("hidden");
  show("login");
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
    status.textContent = "Вход подтверждён. Тестовый игровой движок готов к запуску.";
    $("launch-gta-test")?.classList.remove("hidden");
    $("gta-test-note")?.classList.remove("hidden");
  } catch(error) {
    status.textContent = error.message || "Не удалось подтвердить вход.";
  } finally {
    $("telegram-login").disabled = false;
  }
});
