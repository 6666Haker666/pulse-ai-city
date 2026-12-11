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
