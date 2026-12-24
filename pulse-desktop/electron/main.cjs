const {app,BrowserWindow,ipcMain,dialog,shell,safeStorage,session}=require("electron");
const path=require("node:path");
const os=require("node:os");
const fs=require("node:fs/promises");
const {spawn}=require("node:child_process");
const {Readable}=require("node:stream");
const {pipeline}=require("node:stream/promises");
const {createWriteStream}=require("node:fs");
let projectRoot=null;
let modelConfig={provider:"ollama",baseUrl:"http://127.0.0.1:11434",model:"hf.co/hellmans/Huihui-Qwen3-8B-abliterated-v2-GGUF:Q4_K_M",apiKey:"",imageApiKey:""};
const configFile=()=>path.join(app.getPath("userData"),"model-config.json");
async function loadModelConfig(){try{const saved=JSON.parse(await fs.readFile(configFile(),"utf8"));modelConfig={...modelConfig,...saved,apiKey:saved.encryptedKey&&safeStorage.isEncryptionAvailable()?safeStorage.decryptString(Buffer.from(saved.encryptedKey,"base64")):"",imageApiKey:saved.encryptedImageKey&&safeStorage.isEncryptionAvailable()?safeStorage.decryptString(Buffer.from(saved.encryptedImageKey,"base64")):""};if(modelConfig.model==="hf.co/richardyoung/Qwen3-8B-Abliterated-GGUF:Q4_K_M")modelConfig.model="hf.co/hellmans/Huihui-Qwen3-8B-abliterated-v2-GGUF:Q4_K_M";}catch{}}
async function saveModelConfig(next){modelConfig={...modelConfig,...next};const canEncrypt=safeStorage.isEncryptionAvailable();const encryptedKey=modelConfig.apiKey&&canEncrypt?safeStorage.encryptString(modelConfig.apiKey).toString("base64"):"";const encryptedImageKey=modelConfig.imageApiKey&&canEncrypt?safeStorage.encryptString(modelConfig.imageApiKey).toString("base64"):"";await fs.mkdir(app.getPath("userData"),{recursive:true});await fs.writeFile(configFile(),JSON.stringify({provider:modelConfig.provider,baseUrl:modelConfig.baseUrl,model:modelConfig.model,encryptedKey,encryptedImageKey}),"utf8");}
const dev=!app.isPackaged;
let ollamaProcess=null;
let ollamaStartAttempt=null;
const activeChatControllers=new Map();
async function isOllamaReady(){
 try{
  const response=await fetch(modelConfig.baseUrl+"/api/tags",{signal:AbortSignal.timeout(1200)});
  return response.ok;
 }catch{return false;}
}
async function startOllamaIfNeeded(){
 if(modelConfig.provider!=="ollama")return false;
 if(await isOllamaReady())return true;
 if(ollamaStartAttempt)return await ollamaStartAttempt;
 ollamaStartAttempt=(async()=>{
  const candidates=[
   process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,"Programs","Ollama","ollama.exe"),
   path.join(app.getPath("home"),"AppData","Local","Programs","Ollama","ollama.exe")
  ].filter(Boolean);
  let executable="ollama";
  for(const candidate of candidates){try{await fs.access(candidate);executable=candidate;break;}catch{}}
  try{
   const child=spawn(executable,["serve"],{windowsHide:true,stdio:"ignore"});
   ollamaProcess=child;
   child.once("error",()=>{if(ollamaProcess===child)ollamaProcess=null;});
   child.once("close",()=>{if(ollamaProcess===child)ollamaProcess=null;});
  }catch{return false;}
  for(let i=0;i<24;i++){
   if(await isOllamaReady())return true;
   await new Promise(resolve=>setTimeout(resolve,500));
   if(!ollamaProcess)break;
  }
  return await isOllamaReady();
 })();
 try{return await ollamaStartAttempt;}finally{ollamaStartAttempt=null;}
}
function safePath(relative){
 if(!projectRoot||typeof relative!=="string")throw new Error("Сначала выберите проект");
 const target=path.resolve(projectRoot,relative);
 if(target!==projectRoot&&!target.startsWith(projectRoot+path.sep))throw new Error("Недопустимый путь");
 return target;
}
async function insideRoot(target){
 const real=await fs.realpath(target), root=await fs.realpath(projectRoot);
 if(real!==root&&!real.startsWith(root+path.sep))throw new Error("Доступ за пределы проекта запрещён");
 return real;
}

function setNativeMenu(language="ru"){
 const {Menu}=require("electron");
 Menu.setApplicationMenu(null);
 return;
 const ru=language==="ru";
 const labels=ru
  ?{file:"Файл",edit:"Правка",view:"Вид",window:"Окно",help:"Справка",quit:"Выход",undo:"Отменить",redo:"Повторить",cut:"Вырезать",copy:"Копировать",paste:"Вставить",selectAll:"Выделить всё",reload:"Перезагрузить",devtools:"Инструменты разработчика",zoomIn:"Увеличить",zoomOut:"Уменьшить",resetZoom:"Сбросить масштаб",fullscreen:"Полный экран",minimize:"Свернуть",close:"Закрыть",about:"О программе PULSE AI"}
  :{file:"File",edit:"Edit",view:"View",window:"Window",help:"Help",quit:"Quit",undo:"Undo",redo:"Redo",cut:"Cut",copy:"Copy",paste:"Paste",selectAll:"Select All",reload:"Reload",devtools:"Toggle Developer Tools",zoomIn:"Zoom In",zoomOut:"Zoom Out",resetZoom:"Reset Zoom",fullscreen:"Toggle Full Screen",minimize:"Minimize",close:"Close",about:"About PULSE AI"};
 const template=[
  {label:labels.file,submenu:[{label:labels.quit,role:"quit"}]},
  {label:labels.edit,submenu:[{label:labels.undo,role:"undo"},{label:labels.redo,role:"redo"},{type:"separator"},{label:labels.cut,role:"cut"},{label:labels.copy,role:"copy"},{label:labels.paste,role:"paste"},{type:"separator"},{label:labels.selectAll,role:"selectAll"}]},
  {label:labels.view,submenu:[{label:labels.reload,role:"reload"},{label:labels.devtools,role:"toggleDevTools"},{type:"separator"},{label:labels.zoomIn,role:"zoomIn"},{label:labels.zoomOut,role:"zoomOut"},{label:labels.resetZoom,role:"resetZoom"},{type:"separator"},{label:labels.fullscreen,role:"togglefullscreen"}]},
  {label:labels.window,submenu:[{label:labels.minimize,role:"minimize"},{label:labels.close,role:"close"}]},
  {label:labels.help,submenu:[{label:labels.about,click:()=>dialog.showMessageBox({type:"info",title:"PULSE AI",message:"PULSE AI Desktop",detail:"Рабочая среда PULSE AI"})}]}
 ];
 Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function create(){
 const w=new BrowserWindow({width:1480,height:940,minWidth:1000,minHeight:680,backgroundColor:"#101114",title:"",titleBarStyle:"hidden",titleBarOverlay:{color:"#17181d",symbolColor:"#d6d6dc",height:30},webPreferences:{preload:path.join(__dirname,"preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 if(dev)w.loadURL("http://127.0.0.1:5173");else w.loadFile(path.join(__dirname,"../dist/index.html"));
}
app.whenReady().then(async()=>{session.defaultSession.setPermissionRequestHandler((webContents,permission,callback)=>{const allowed=/^(?:file:\/\/|http:\/\/127\.0\.0\.1:5173)/.test(webContents.getURL());callback(allowed&&(permission==="media"||permission==="audioCapture"));});session.defaultSession.setPermissionCheckHandler((webContents,permission,requestingOrigin)=>{const origin=requestingOrigin||webContents?.getURL?.()||"";return (permission==="media"||permission==="audioCapture")&&/^(?:file:\/\/|http:\/\/127\.0\.0\.1:5173)/.test(origin);});await loadModelConfig();if(modelConfig.provider==="ollama")await startOllamaIfNeeded();setNativeMenu("ru");create();app.on("activate",()=>{if(!BrowserWindow.getAllWindows().length)create();});});
app.on("before-quit",()=>{if(ollamaProcess&&!ollamaProcess.killed){try{ollamaProcess.kill();}catch{}}});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit();});
ipcMain.handle("project:open",async()=>{
 const r=await dialog.showOpenDialog({properties:["openDirectory"]});
 if(r.canceled||!r.filePaths[0])return null;
 projectRoot=await fs.realpath(r.filePaths[0]);
 const entries=await fs.readdir(projectRoot,{withFileTypes:true});
 return{path:projectRoot,name:path.basename(projectRoot),entries:entries.filter(e=>!["node_modules",".git","dist","build"].includes(e.name)).slice(0,150).map(e=>({name:e.name,directory:e.isDirectory()}))};
});
ipcMain.handle("project:read-file",async(_,relative)=>{
 const target=await insideRoot(safePath(relative)),stat=await fs.stat(target);
 if(!stat.isFile()||stat.size>2*1024*1024)throw new Error("Файл не найден или превышает лимит 2 МБ");
 return{path:relative,content:await fs.readFile(target,"utf8")};
});
ipcMain.handle("project:write-file",async(_,relative,content)=>{
 const target=await insideRoot(safePath(relative));
 if(typeof content!=="string"||Buffer.byteLength(content,"utf8")>2*1024*1024)throw new Error("Содержимое слишком большое");
 const stat=await fs.stat(target);if(!stat.isFile())throw new Error("Можно изменять только файлы");
 await fs.writeFile(target,content,"utf8");return{ok:true};
});
ipcMain.handle("terminal:run",async(_,command,args)=>{
 const allowed=["npm","npx","node","git","python","py","dotnet","cargo","rustc","go","javac","java"];
 if(!projectRoot)throw new Error("Сначала выберите проект");
 if(!allowed.includes(command)||!Array.isArray(args)||args.length>40||args.some(a=>typeof a!=="string"||a.length>500))throw new Error("Команда не разрешена");
 return await new Promise(resolve=>{
  const child=spawn(command,args,{cwd:projectRoot,shell:false,windowsHide:true});
  let stdout="",stderr="",finished=false;
  const cap=s=>s.length>60000?s.slice(-60000):s;
  const timer=setTimeout(()=>{child.kill();if(!finished){finished=true;resolve({code:-1,stdout,stderr:stderr+"\nКоманда остановлена: превышено время 120 секунд."})}},120000);
  child.stdout.on("data",d=>stdout=cap(stdout+d.toString()));child.stderr.on("data",d=>stderr=cap(stderr+d.toString()));
  child.on("error",e=>{if(!finished){finished=true;clearTimeout(timer);resolve({code:-1,stdout,stderr:stderr+"\n"+e.message})}});
  child.on("close",code=>{if(!finished){finished=true;clearTimeout(timer);resolve({code,stdout,stderr})}});
 });
});

function isSensitiveProjectPath(relative){
 const base=path.basename(String(relative||"")).toLowerCase();
 return /^\.env(?:\.|$)/.test(base)||[".npmrc","id_rsa","id_ed25519","credentials.json","secrets.json"].includes(base)||/\.(pem|key|p12|pfx|keystore)$/i.test(base);
}
async function webSearch(query){
 const url="https://html.duckduckgo.com/html/?q="+encodeURIComponent(String(query||"").slice(0,300));
 const response=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0 PULSE-AI-Desktop"} ,signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("Поиск недоступен: HTTP "+response.status);
 const html=await response.text();
 const decode=s=>String(s||"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/<[^>]*>/g,"").trim();
 const results=[];const re=/<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;let hit;
 while((hit=re.exec(html))&&results.length<8){let href=hit[1];try{const u=new URL(href,"https://html.duckduckgo.com");const redirect=u.searchParams.get("uddg");if(redirect)href=decodeURIComponent(redirect);}catch{}const around=html.slice(hit.index,hit.index+1800);const sn=around.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/[^>]+>/i);results.push({title:decode(hit[2]),url:href,snippet:decode(sn?.[1]||"")});}
 return results;
}
ipcMain.handle("voice:transcribe",async(_,audioBase64)=>{
 if(typeof audioBase64!=="string"||audioBase64.length>7000000)throw new Error("Аудиозапись слишком большая или имеет неверный формат");
 const audio=Buffer.from(audioBase64,"base64");if(audio.length<44||audio.length>5*1024*1024||audio.toString("ascii",0,4)!=="RIFF"||audio.toString("ascii",8,12)!=="WAVE")throw new Error("Некорректный WAV-файл");
 const whisperDir=app.isPackaged?path.join(process.resourcesPath,"whisper"):path.join(__dirname,"../resources/whisper");const executable=path.join(whisperDir,"whisper-cli.exe");const model=path.join(whisperDir,"ggml-small-q5_1.bin");
 try{await fs.access(executable);await fs.access(model);}catch{throw new Error("Локальный движок Whisper не найден. Установи PULSE AI Desktop 3.4.5.");}
 const tempDir=await fs.mkdtemp(path.join(app.getPath("temp"),"pulse-whisper-"));const inputFile=path.join(tempDir,"voice.wav");const outputBase=path.join(tempDir,"transcript");
 try{
  await fs.writeFile(inputFile,audio);
  await new Promise((resolve,reject)=>{
   const args=["-m",model,"-f",inputFile,"-l","ru","-nt","-np","-t",String(Math.max(2,Math.min(6,(os.cpus()?.length||4)-1))),"-of",outputBase,"-otxt"];
   const child=spawn(executable,args,{cwd:whisperDir,windowsHide:true,stdio:["ignore","ignore","pipe"]});let stderr="";let settled=false;
   const timer=setTimeout(()=>{if(!settled){settled=true;child.kill();reject(new Error("Распознавание заняло слишком много времени. Попробуй сказать короче."));}},90000);
   child.stderr.on("data",chunk=>{stderr=(stderr+chunk.toString()).slice(-5000);});
   child.once("error",error=>{if(!settled){settled=true;clearTimeout(timer);reject(new Error("Не удалось запустить Whisper: "+error.message));}});
   child.once("close",code=>{if(!settled){settled=true;clearTimeout(timer);if(code===0)resolve();else reject(new Error("Whisper завершился с ошибкой: "+stderr.slice(-900)));}});
  });
  const text=(await fs.readFile(outputBase+".txt","utf8")).trim();return{text};
 }finally{await fs.rm(tempDir,{recursive:true,force:true}).catch(()=>{});}
});
ipcMain.handle("app:version",()=>app.getVersion());
ipcMain.handle("app:set-language",(_,language)=>{setNativeMenu(language==="en"?"en":"ru");return true;});
ipcMain.handle("external:open",async(_,url)=>{if(typeof url==="string"&&/^https:\/\//.test(url))await shell.openExternal(url);});

ipcMain.handle("model:get-config",()=>({provider:modelConfig.provider,baseUrl:modelConfig.baseUrl,model:modelConfig.model,configured:modelConfig.provider==="ollama"||!!modelConfig.apiKey,imageConfigured:!!modelConfig.imageApiKey}));
ipcMain.handle("image:set-key",async(_,key)=>{const value=String(key||"").trim();if(value&&!safeStorage.isEncryptionAvailable())throw new Error("Защищённое хранение ключа недоступно в этой системе");await saveModelConfig({imageApiKey:value});return{configured:!!modelConfig.imageApiKey};});
ipcMain.handle("image:generate",async(_,prompt)=>{const text=String(prompt||"").trim();if(!text)throw new Error("Опиши изображение");if(!modelConfig.imageApiKey)throw new Error("Добавь OpenAI API-ключ для генерации изображений в настройках");const response=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+modelConfig.imageApiKey},body:JSON.stringify({model:"gpt-image-1",prompt:text,size:"1024x1024",quality:"medium",output_format:"png"}),signal:AbortSignal.timeout(180000)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error?.message||"Ошибка генерации изображения: HTTP "+response.status);const image=data.data?.[0]?.b64_json;if(!image)throw new Error("Сервис не вернул изображение");return{image,model:"gpt-image-1"};});
ipcMain.handle("model:get-status",async()=>{if(modelConfig.provider!=="ollama")return{running:false,installed:false};try{const response=await fetch(modelConfig.baseUrl+"/api/tags",{signal:AbortSignal.timeout(2500)});if(!response.ok)return{running:false,installed:false};const data=await response.json();const models=Array.isArray(data.models)?data.models:[];const wanted=modelConfig.model.toLowerCase();const installed=models.some(item=>String(item.name||"").toLowerCase()===wanted||String(item.model||"").toLowerCase()===wanted);return{running:true,installed,model:modelConfig.model};}catch{return{running:false,installed:false,model:modelConfig.model};}});

ipcMain.handle("model:set-config",async(_,next)=>{if(!next||typeof next!=="object")throw new Error("Некорректные настройки модели");const provider=next.provider==="qwen"?"qwen":"ollama";const baseUrl=String(next.baseUrl||(provider==="ollama"?"http://127.0.0.1:11434":"")).trim().replace(/\/$/,"");const model=String(next.model||"").trim();const apiKey=String(next.apiKey||"").trim();if(provider==="ollama"&&!/^http:\/\/127\.0\.0\.1(?::\d+)?$/.test(baseUrl))throw new Error("Локальная модель должна использовать localhost");if(provider==="qwen"&&!/^https:\/\//.test(baseUrl))throw new Error("Укажи HTTPS-адрес API");if(!model)throw new Error("Укажи название модели");await saveModelConfig({provider,baseUrl,model,apiKey:provider==="qwen"?(apiKey||modelConfig.apiKey):""});return{configured:provider==="ollama"||!!modelConfig.apiKey,provider};});
ipcMain.on("model:chat:abort",(_,requestId)=>{const controller=activeChatControllers.get(String(requestId||""));if(controller)controller.abort();});
ipcMain.handle("model:chat",async(_,messages,options={})=>{
 if(!Array.isArray(messages)||!messages.length||messages.length>80)throw new Error("История чата некорректна");
 const requestId=String(options?.requestId||"");const controller=new AbortController();if(requestId)activeChatControllers.set(requestId,controller);
 const safeMessages=messages.map(m=>({role:["system","user","assistant"].includes(m.role)?m.role:"user",content:String(m.content||"").slice(0,20000)}));
 if(options?.freshChat!==true){
  const memoryFile=path.join(app.getPath("userData"),"agent-memory.json");
  try{
   const savedMemory=JSON.parse(await fs.readFile(memoryFile,"utf8"));
   if(Array.isArray(savedMemory)&&savedMemory.length){
    const memoryText=savedMemory.slice(-30).map(x=>"- "+String(x.text||"")).join("\n");
    safeMessages.splice(1,0,{role:"system",content:"СОХРАНЁННАЯ ПАМЯТЬ ПОЛЬЗОВАТЕЛЯ (локальные записи, сохранённые с его согласием):\n"+memoryText});
   }
  }catch{}
 }
 const lastUserMessage=[...safeMessages].reverse().find(m=>m.role==="user")?.content||"";
 const wantsWebSearch=/(?:найди|поищи|посмотри|проверь|узнай|что сейчас|актуальн|последн(?:ие|яя|ий)|в интернете|в сети|источники|ссылки|search the web|look up|find online|latest|current)/i.test(lastUserMessage);
 if(wantsWebSearch){
  try{
   const results=await webSearch(lastUserMessage);
   if(results.length)safeMessages.splice(1,0,{role:"system",content:"РЕЗУЛЬТАТЫ ПОИСКА В ИНТЕРНЕТЕ (используй их для ответа, не выдумывай факты; указывай ссылки):\n"+results.map((r,i)=>(i+1)+". "+r.title+"\n"+r.snippet+"\n"+r.url).join("\n\n")});
  }catch(error){safeMessages.splice(1,0,{role:"system",content:"Поиск в интернете не удался: "+String(error.message||error)});}
 }
 if(modelConfig.provider==="qwen"&&!modelConfig.apiKey)throw new Error("Для облачного Qwen нужен API-ключ. Выбери локальную модель Ollama.");
 const useOllama=modelConfig.provider==="ollama";
 const endpoint=useOllama?modelConfig.baseUrl+"/api/chat":modelConfig.baseUrl+"/chat/completions";
 const headers={"Content-Type":"application/json"};
 if(!useOllama)headers.Authorization="Bearer "+modelConfig.apiKey;
 const payload=useOllama
  ?{model:modelConfig.model,messages:safeMessages,stream:false,keep_alive:"30m",options:{temperature:0.6,num_ctx:4096,num_batch:128}}
  :{model:modelConfig.model,messages:safeMessages,temperature:0.6,stream:false};
 let response;const requestTimeout=setTimeout(()=>controller.abort(),300000);
 try{
  response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify(payload),signal:controller.signal});
 }catch(error){
  if(controller.signal.aborted)throw new Error("Запрос остановлен");
  throw new Error(useOllama?"Не удалось подключиться к Ollama. Проверь, что Ollama запущена и модель установлена.":"Не удалось подключиться к облачной модели: "+String(error?.message||error));
 }finally{clearTimeout(requestTimeout);if(requestId&&activeChatControllers.get(requestId)===controller)activeChatControllers.delete(requestId);} 
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error?.message||data.error||"Ошибка модели: HTTP "+response.status);
 const answer=useOllama?data.message?.content:data.choices?.[0]?.message?.content;
 if(typeof answer!=="string"||!answer.trim())throw new Error("Модель вернула пустой ответ");
 const tokensPerSecond=Number(data.eval_count)>0&&Number(data.eval_duration)>0?Number((data.eval_count/(data.eval_duration/1e9)).toFixed(2)):null;
 return{content:answer,model:data.model||modelConfig.model,performance:useOllama?{loadDurationMs:Number(data.load_duration||0)/1e6,promptTokens:data.prompt_eval_count||0,generatedTokens:data.eval_count||0,tokensPerSecond}:null};
});
ipcMain.handle("app:menu-action",(_,action)=>{const w=BrowserWindow.getFocusedWindow();if(action==="quit")app.quit();else if(action==="minimize")w?.minimize();else if(action==="fullscreen"&&w)w.setFullScreen(!w.isFullScreen());else if(action==="reload")w?.webContents.reload();else if(action==="zoom-in"&&w)w.webContents.setZoomLevel(w.webContents.getZoomLevel()+0.5);else if(action==="zoom-out"&&w)w.webContents.setZoomLevel(w.webContents.getZoomLevel()-0.5);else if(action==="zoom-reset"&&w)w.webContents.setZoomLevel(0);return true;});

 
// Local Russian neural TTS (Kokoro-RU). Models are downloaded once into userData.
const ttsRoot=()=>path.join(app.getPath("userData"),"tts","kokoro-ru");
const ttsRevision="d649c57";
const ttsBaseUrl="https://huggingface.co/zaakirio/kokoro-ru/resolve/"+ttsRevision+"/";
const ttsModels={sveta:"onnx/model_quantized.onnx",masha:"onnx/model_quantized.onnx",dima:"onnx/model_dima_quantized.onnx"};
let ttsRuntimePromise=null;
let ttsEspeakPromise=null;
const ttsSessions=new Map();
const ttsVoices=new Map();
let ttsVocabPromise=null;
async function ensureTtsFile(relative,minBytes){
 const target=path.join(ttsRoot(),relative);
 try{const stat=await fs.stat(target);if(stat.isFile()&&stat.size>=minBytes)return target;}catch{}
 await fs.mkdir(path.dirname(target),{recursive:true});
 const temp=target+".download";
 const response=await fetch(ttsBaseUrl+relative,{signal:AbortSignal.timeout(600000),headers:{"User-Agent":"PULSE-AI-Desktop"}});
 if(!response.ok||!response.body)throw new Error("Не удалось скачать файл нейроголоса: HTTP "+response.status);
 try{
  await pipeline(Readable.fromWeb(response.body),createWriteStream(temp));
  const stat=await fs.stat(temp);
  if(stat.size<minBytes)throw new Error("Скачанный файл нейроголоса неполный");
  await fs.rm(target,{force:true});
  await fs.rename(temp,target);
 }catch(error){await fs.rm(temp,{force:true}).catch(()=>{});throw error;}
 return target;
}
async function getTtsRuntime(){
 if(!ttsRuntimePromise)ttsRuntimePromise=(async()=>require("onnxruntime-node"))();
 return await ttsRuntimePromise;
}
async function getTtsEspeak(){
 if(!ttsEspeakPromise)ttsEspeakPromise=(async()=>{const mod=await import("espeak-ng");return mod.default||mod;})();
 return await ttsEspeakPromise;
}
async function getTtsVocab(){
 if(!ttsVocabPromise)ttsVocabPromise=(async()=>{const file=await ensureTtsFile("config.json",100);const config=JSON.parse(await fs.readFile(file,"utf8"));if(!config.vocab||typeof config.vocab!=="object")throw new Error("В конфигурации Kokoro-RU нет словаря фонем");return config.vocab;})();
 return await ttsVocabPromise;
}
async function prepareTtsVoice(voice="sveta"){
 const selected=["sveta","masha","dima"].includes(voice)?voice:"sveta";
 const modelRelative=ttsModels[selected];
 const model=await ensureTtsFile(modelRelative,50*1024*1024);
 const styleFile=await ensureTtsFile("voices/"+selected+".bin",500000);
 await ensureTtsFile("config.json",100);
 return {voice:selected,model,styleFile};
}
async function getTtsSession(voice){
 const modelKey=voice==="dima"?"dima":"female";
 const [ort,files]=await Promise.all([getTtsRuntime(),prepareTtsVoice(voice)]);
 let session=ttsSessions.get(modelKey);
 if(!session){session=await ort.InferenceSession.create(files.model,{executionProviders:["cpu"],intraOpNumThreads:Math.max(2,Math.min(6,(os.cpus()?.length||4)-1)),interOpNumThreads:1});ttsSessions.set(modelKey,session);}
 let style=ttsVoices.get(voice);
 if(!style){
  const styleBuffer=await fs.readFile(files.styleFile);
  if(styleBuffer.byteLength!==510*256*4)throw new Error("Файл голоса Kokoro-RU имеет неверный размер");
  style=new Float32Array(styleBuffer.buffer,styleBuffer.byteOffset,styleBuffer.byteLength/4);ttsVoices.set(voice,style);
 }
 return {ort,session,style};
}
function makeWav24k(samples){
 const count=samples.length,buffer=Buffer.alloc(44+count*2);
 buffer.write("RIFF",0);buffer.writeUInt32LE(36+count*2,4);buffer.write("WAVE",8);buffer.write("fmt ",12);
 buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(24000,24);
 buffer.writeUInt32LE(48000,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write("data",36);buffer.writeUInt32LE(count*2,40);
 for(let i=0;i<count;i++){const value=Math.max(-1,Math.min(1,Number(samples[i])||0));buffer.writeInt16LE(value<0?value*32768:value*32767,44+i*2);}
 return buffer;
}
ipcMain.handle("tts:get-status",async()=>{
 const root=ttsRoot(),exists=async p=>{try{const s=await fs.stat(path.join(root,p));return s.isFile()&&s.size>0;}catch{return false;}};
 return {femaleReady:await exists("onnx/model_quantized.onnx"),maleReady:await exists("onnx/model_dima_quantized.onnx"),voicesReady:{sveta:await exists("voices/sveta.bin"),masha:await exists("voices/masha.bin"),dima:await exists("voices/dima.bin")}};
});
ipcMain.handle("tts:prepare",async(_,voice)=>{
 const files=await prepareTtsVoice(voice);
 return {ready:true,voice:files.voice};
});
ipcMain.handle("tts:synthesize",async(_,rawText,voice="sveta",rawSpeed=1)=>{
 const textValue=String(rawText||"").replace(/<think\b[^>]*>[\s\S]*?(?:<\/think\s*>|$)/gi,"").replace(/\x60{3}[\s\S]*?\x60{3}/g," фрагмент кода ").replace(/\s+/g," ").trim().slice(0,5000);
 if(!textValue)throw new Error("Нет текста для озвучивания");
 const selected=["sveta","masha","dima"].includes(voice)?voice:"sveta";
 const speed=Math.max(0.82,Math.min(1.18,Number(rawSpeed)||1));
 const {ort,session,style}=await getTtsSession(selected);
 const espeakFactory=await getTtsEspeak();
 const espeak=await espeakFactory({arguments:["--phonout","pulse-ipa.txt","--ipa=3","-q","-v","ru",'"'+textValue.replace(/"/g,'\\"')+'"']});
 const ipa=String(espeak.FS.readFile("pulse-ipa.txt",{encoding:"utf8"})||"").replace(/\r/g,"").trim();
 if(!ipa)throw new Error("Не удалось преобразовать русский текст в фонемы");
 const vocab=await getTtsVocab();
 const ids=Array.from(ipa).filter(ch=>Object.prototype.hasOwnProperty.call(vocab,ch)).map(ch=>Number(vocab[ch])).filter(Number.isInteger);
 if(!ids.length)throw new Error("Не удалось подготовить русский текст для нейроголоса");
 const row=Math.min(509,Math.max(0,ipa.length-1));
 const inputIds=BigInt64Array.from([0n,...ids.map(BigInt),0n]);
 const output=await session.run({
  input_ids:new ort.Tensor("int64",inputIds,[1,inputIds.length]),
  style:new ort.Tensor("float32",style.subarray(row*256,(row+1)*256),[1,256]),
  speed:new ort.Tensor("float32",Float32Array.from([speed]),[1])
 });
 const waveform=output.waveform||output[Object.keys(output)[0]];
 if(!waveform?.data?.length)throw new Error("Kokoro-RU не вернула аудиосигнал");
 const wav=makeWav24k(waveform.data);
 return {audio:wav.toString("base64"),sampleRate:24000,voice:selected};
});
