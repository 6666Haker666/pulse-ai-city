const {app,BrowserWindow,ipcMain,dialog,shell,safeStorage}=require("electron");
const path=require("node:path");
const fs=require("node:fs/promises");
const {spawn}=require("node:child_process");
let projectRoot=null;
let modelConfig={provider:"ollama",baseUrl:"http://127.0.0.1:11434",model:"hf.co/hellmans/Huihui-Qwen3-8B-abliterated-v2-GGUF:Q4_K_M",apiKey:"",imageApiKey:""};
const configFile=()=>path.join(app.getPath("userData"),"model-config.json");
async function loadModelConfig(){try{const saved=JSON.parse(await fs.readFile(configFile(),"utf8"));modelConfig={...modelConfig,...saved,apiKey:saved.encryptedKey&&safeStorage.isEncryptionAvailable()?safeStorage.decryptString(Buffer.from(saved.encryptedKey,"base64")):"",imageApiKey:saved.encryptedImageKey&&safeStorage.isEncryptionAvailable()?safeStorage.decryptString(Buffer.from(saved.encryptedImageKey,"base64")):""};if(modelConfig.model==="hf.co/richardyoung/Qwen3-8B-Abliterated-GGUF:Q4_K_M")modelConfig.model="hf.co/hellmans/Huihui-Qwen3-8B-abliterated-v2-GGUF:Q4_K_M";}catch{}}
async function saveModelConfig(next){modelConfig={...modelConfig,...next};const encryptedKey=modelConfig.apiKey&&safeStorage.isEncryptionAvailable()?safeStorage.encryptString(modelConfig.apiKey).toString("base64"):"";const encryptedImageKey=modelConfig.imageApiKey&&safeStorage.isEncryptionAvailable()?safeStorage.encryptString(modelConfig.imageApiKey).toString("base64"):"";await fs.mkdir(app.getPath("userData"),{recursive:true});await fs.writeFile(configFile(),JSON.stringify({provider:modelConfig.provider,baseUrl:modelConfig.baseUrl,model:modelConfig.model,encryptedKey,encryptedImageKey}),"utf8");}
const dev=!app.isPackaged;
let ollamaProcess=null;
let ollamaStartAttempt=null;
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
app.whenReady().then(async()=>{await loadModelConfig();if(modelConfig.provider==="ollama")await startOllamaIfNeeded();setNativeMenu("ru");create();app.on("activate",()=>{if(!BrowserWindow.getAllWindows().length)create();});});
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
async function agentWebSearch(query){
 const url="https://html.duckduckgo.com/html/?q="+encodeURIComponent(String(query||"").slice(0,300));
 const response=await fetch(url,{headers:{"User-Agent":"Mozilla/5.0 PULSE-AI-Desktop"} ,signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("Поиск недоступен: HTTP "+response.status);
 const html=await response.text();
 const decode=s=>String(s||"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/<[^>]*>/g,"").trim();
 const results=[];const re=/<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;let hit;
 while((hit=re.exec(html))&&results.length<8){let href=hit[1];try{const u=new URL(href,"https://html.duckduckgo.com");const redirect=u.searchParams.get("uddg");if(redirect)href=decodeURIComponent(redirect);}catch{}const around=html.slice(hit.index,hit.index+1800);const sn=around.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/[^>]+>/i);results.push({title:decode(hit[2]),url:href,snippet:decode(sn?.[1]||"")});}
 return results;
}
async function runAgentCommand(command,args){
 const allowed=["npm","npx","node","git","python","py","dotnet","cargo","rustc","go","javac","java"];
 if(!projectRoot||!allowed.includes(command)||!Array.isArray(args)||args.length>40||args.some(a=>typeof a!=="string"||a.length>500))throw new Error("Команда не разрешена или проект не выбран");
 const answer=await dialog.showMessageBox(BrowserWindow.getFocusedWindow(),{type:"warning",buttons:["Разрешить","Отмена"],defaultId:1,cancelId:1,title:"PULSE AI — подтверждение команды",message:"Разрешить агенту выполнить команду?",detail:command+" "+args.join(" ")+"\nПапка: "+projectRoot});
 if(answer.response!==0)return{approved:false,message:"Пользователь отменил выполнение команды"};
 return await new Promise(resolve=>{const child=spawn(command,args,{cwd:projectRoot,shell:false,windowsHide:true});let stdout="",stderr="",finished=false;const cap=s=>s.length>50000?s.slice(-50000):s;const timer=setTimeout(()=>{child.kill();if(!finished){finished=true;resolve({code:-1,stdout,stderr:stderr+"\nОстановлено по лимиту 120 секунд."})}},120000);child.stdout.on("data",d=>stdout=cap(stdout+d.toString()));child.stderr.on("data",d=>stderr=cap(stderr+d.toString()));child.on("error",e=>{if(!finished){finished=true;clearTimeout(timer);resolve({code:-1,stdout,stderr:stderr+"\n"+e.message})}});child.on("close",code=>{if(!finished){finished=true;clearTimeout(timer);resolve({code,stdout,stderr})}});});
}
async function runAgentTool(name,args){
 if(!args||typeof args!=="object"||Array.isArray(args))args={};
 if(name==="web_search")return await agentWebSearch(args.query);
 if(name==="list_project_files"){
  if(!projectRoot)throw new Error("Сначала подключи папку проекта");
  const out=[];async function walk(dir,depth){if(depth>5||out.length>=250)return;let entries=[];try{entries=await fs.readdir(dir,{withFileTypes:true})}catch{return;}for(const e of entries){if(["node_modules",".git","dist","build",".next","coverage","vendor"].includes(e.name))continue;const full=path.join(dir,e.name),rel=path.relative(projectRoot,full);if(isSensitiveProjectPath(rel))continue;if(e.isDirectory()){out.push({path:rel,type:"directory"});await walk(full,depth+1);}else{out.push({path:rel,type:"file"});}if(out.length>=250)break;}}await walk(projectRoot,0);return{root:projectRoot,files:out,truncated:out.length>=250};
 }
 if(name==="read_project_file"){
  const relative=String(args.path||"");if(isSensitiveProjectPath(relative))throw new Error("Доступ к файлам с потенциальными секретами запрещён");const target=await insideRoot(safePath(relative));const stat=await fs.stat(target);if(!stat.isFile()||stat.size>2*1024*1024)throw new Error("Файл отсутствует или больше 2 МБ");return{path:String(args.path),content:await fs.readFile(target,"utf8")};
 }
 if(name==="create_project_file"){
  if(!projectRoot)throw new Error("Сначала подключи папку проекта");
  const relative=String(args.path||"").trim(),content=String(args.content??"");if(isSensitiveProjectPath(relative))throw new Error("Создание файлов с потенциальными секретами запрещено");const target=safePath(relative);const parent=await insideRoot(path.dirname(target));if(!target.startsWith(parent+path.sep))throw new Error("Недопустимый путь");if(Buffer.byteLength(content,"utf8")>2*1024*1024)throw new Error("Файл превышает лимит 2 МБ");let exists=false;try{await fs.access(target);exists=true;}catch(e){if(e.code!=="ENOENT")throw e;}if(exists)throw new Error("Файл уже существует; используй изменение существующего файла");
  const answer=await dialog.showMessageBox(BrowserWindow.getFocusedWindow(),{type:"warning",buttons:["Создать файл","Отмена"],defaultId:1,cancelId:1,title:"PULSE AI — подтверждение создания файла",message:"Разрешить агенту создать файл?",detail:relative});
  if(answer.response!==0)return{approved:false,message:"Пользователь отменил создание файла"};
  await fs.writeFile(target,content,{encoding:"utf8",flag:"wx"});return{approved:true,path:relative,message:"Файл создан."};
 }
 if(name==="write_project_file"){
  if(!projectRoot)throw new Error("Сначала подключи папку проекта");
  const relative=String(args.path||""),content=String(args.content??"");if(isSensitiveProjectPath(relative))throw new Error("Изменение файлов с потенциальными секретами запрещено");const target=await insideRoot(safePath(relative));const stat=await fs.stat(target);if(!stat.isFile()||stat.size>2*1024*1024||Buffer.byteLength(content,"utf8")>2*1024*1024)throw new Error("Разрешено изменять только существующие файлы до 2 МБ");
  const answer=await dialog.showMessageBox(BrowserWindow.getFocusedWindow(),{type:"warning",buttons:["Сохранить изменения","Отмена"],defaultId:1,cancelId:1,title:"PULSE AI — подтверждение изменения файла",message:"Разрешить агенту изменить файл?",detail:relative+"\nРазмер нового содержимого: "+Buffer.byteLength(content,"utf8")+" байт"});
  if(answer.response!==0)return{approved:false,message:"Пользователь отменил изменение файла"};
  const backupDir=path.join(app.getPath("userData"),"agent-backups");await fs.mkdir(backupDir,{recursive:true});const backupName=Date.now()+"-"+path.basename(relative)+".bak";await fs.copyFile(target,path.join(backupDir,backupName));await fs.writeFile(target,content,"utf8");return{approved:true,path:relative,backup:backupName,message:"Файл сохранён; исходная копия создана в резервных копиях PULSE AI."};
 }
 if(name==="run_project_command")return await runAgentCommand(String(args.command||""),Array.isArray(args.args)?args.args.map(String):[]);
 if(name==="search_memory"){
  const file=path.join(app.getPath("userData"),"agent-memory.json");let entries=[];try{entries=JSON.parse(await fs.readFile(file,"utf8"))}catch{}const terms=String(args.query||"").toLowerCase().split(/\s+/).filter(Boolean);return entries.filter(x=>terms.some(t=>(x.text||"").toLowerCase().includes(t))).slice(-10);
 }
 if(name==="save_memory"){
  const textValue=String(args.text||"").trim();if(!textValue||textValue.length>2000)throw new Error("Запись памяти должна содержать от 1 до 2000 символов");
  const answer=await dialog.showMessageBox(BrowserWindow.getFocusedWindow(),{type:"question",buttons:["Сохранить в память","Не сохранять"],defaultId:1,cancelId:1,title:"PULSE AI — память",message:"Сохранить эту информацию для будущих разговоров?",detail:textValue});
  if(answer.response!==0)return{saved:false,message:"Пользователь отказался сохранять информацию"};
  const file=path.join(app.getPath("userData"),"agent-memory.json");let entries=[];try{entries=JSON.parse(await fs.readFile(file,"utf8"))}catch{}entries.push({text:textValue,createdAt:new Date().toISOString()});await fs.writeFile(file,JSON.stringify(entries.slice(-500),null,2),"utf8");return{saved:true};
 }
 throw new Error("Неизвестный инструмент агента: "+name);
}
async function runAgent(messages,mode){
 const safe=(Array.isArray(messages)?messages:[]).slice(-30).map(m=>({role:["user","assistant"].includes(m.role)?m.role:"user",content:String(m.content||"").slice(0,16000)}));
 if(!safe.length)throw new Error("Нет сообщения для агента");
 const system=mode==="code"
  ?"Ты PULSE AI Code Agent — агент разработки. Выполняй задачу последовательно с помощью доступных инструментов. Сначала изучи проект, затем читай нужные файлы. Для изменения файлов и запуска команд инструмент запросит подтверждение пользователя. Не обходи эти подтверждения и не проси пользователя вставлять секреты. Не утверждай, что действие выполнено, если инструмент вернул отказ или ошибку. Для поиска используй web_search и приводи ссылки на найденные источники. Для памяти используй search_memory; сохраняй только действительно полезные долговременные факты и только после явного согласия пользователя. Не удаляй файлы, не устанавливай пакеты и не публикуй код без отдельного подтверждения. Отвечай на русском."
  :"Ты PULSE AI Agent — универсальный агент для поиска и решения задач. Используй web_search для актуальной информации; используй память только по необходимости. Инструменты проекта доступны только если пользователь подключил папку. Изменение файлов и запуск команд всегда требуют отдельного подтверждения в системном диалоге. Не обходи ограничения, не выдумывай результаты. Сохраняй полезную память только после отдельного согласия. Отвечай на русском.";
 const tools=[
  {type:"function",function:{name:"web_search",description:"Искать актуальную информацию в интернете и возвращать ссылки и сниппеты.",parameters:{type:"object",properties:{query:{type:"string"}},required:["query"]}}},
  {type:"function",function:{name:"list_project_files",description:"Рекурсивно перечислить файлы подключённого проекта.",parameters:{type:"object",properties:{},additionalProperties:false}}},
  {type:"function",function:{name:"read_project_file",description:"Прочитать текст существующего файла в подключённом проекте.",parameters:{type:"object",properties:{path:{type:"string"}},required:["path"]}}},
  {type:"function",function:{name:"create_project_file",description:"Создать новый файл в существующей папке проекта после подтверждения пользователя.",parameters:{type:"object",properties:{path:{type:"string"},content:{type:"string"}},required:["path","content"]}}},
  {type:"function",function:{name:"write_project_file",description:"Предложить и после подтверждения пользователя записать содержимое в существующий файл проекта. Новые файлы не создаёт.",parameters:{type:"object",properties:{path:{type:"string"},content:{type:"string"}},required:["path","content"]}}},
  {type:"function",function:{name:"run_project_command",description:"После подтверждения пользователя выполнить разрешённую команду разработчика в папке проекта.",parameters:{type:"object",properties:{command:{type:"string"},args:{type:"array",items:{type:"string"}}},required:["command","args"]}}},
  {type:"function",function:{name:"search_memory",description:"Найти ранее сохранённые пользователем факты.",parameters:{type:"object",properties:{query:{type:"string"}},required:["query"]}}},
  {type:"function",function:{name:"save_memory",description:"Предложить сохранить полезную долговременную информацию; приложение запросит согласие.",parameters:{type:"object",properties:{text:{type:"string"}},required:["text"]}}}
 ];
 const endpoint=modelConfig.provider==="ollama"?modelConfig.baseUrl+"/v1/chat/completions":modelConfig.baseUrl+"/chat/completions";
 if(modelConfig.provider==="qwen"&&!modelConfig.apiKey)throw new Error("Для облачной модели нужен API-ключ");
 const headers={"Content-Type":"application/json"};if(modelConfig.provider==="qwen")headers.Authorization="Bearer "+modelConfig.apiKey;
 const history=[{role:"system",content:system},...safe];let lastText="";
 for(let turn=0;turn<10;turn++){
  const response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({model:modelConfig.model,messages:history,tools,tool_choice:"auto",temperature:0.2}) ,signal:AbortSignal.timeout(120000)});
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error?.message||"Ошибка модели агента: HTTP "+response.status);
  const msg=data.choices?.[0]?.message;if(!msg)throw new Error("Модель агента вернула пустой ответ");
  if(msg.content)lastText=String(msg.content);
  if(!Array.isArray(msg.tool_calls)||!msg.tool_calls.length)return{content:lastText||"Задача обработана.",steps:turn+1};
  history.push(msg);
  for(const call of msg.tool_calls){
   const name=call.function?.name;let args={};try{args=JSON.parse(call.function?.arguments||"{}")}catch{}
   let result;try{result=await runAgentTool(name,args)}catch(e){result={error:e?.message||String(e)}}
   history.push({role:"tool",tool_call_id:call.id,content:JSON.stringify(result).slice(0,12000)});
  }
 }
 return{content:(lastText?lastText+"\n\n":"")+"Достигнут лимит из 10 шагов агента. Можно продолжить следующей командой.",steps:10};
}

ipcMain.handle("agent:run",async(_,payload)=>runAgent(payload?.messages,payload?.mode));

ipcMain.handle("image:generate",async(_,prompt)=>{
 const description=String(prompt||"").trim();
 if(!description||description.length>4000)throw new Error("Опиши изображение (до 4000 символов)");
 if(!modelConfig.imageApiKey)throw new Error("Для генерации изображений добавь API-ключ OpenAI в настройках PULSE AI");
 const response=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+modelConfig.imageApiKey},body:JSON.stringify({model:"gpt-image-1",prompt:description,size:"1024x1024",quality:"medium",output_format:"png"}),signal:AbortSignal.timeout(180000)});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error?.message||"Ошибка генерации изображения: HTTP "+response.status);
 const image=data.data?.[0]?.b64_json;
 if(!image)throw new Error("Сервис не вернул изображение");
 return{dataUrl:"data:image/png;base64,"+image,format:"png"};
});
ipcMain.handle("image:set-key",async(_,key)=>{modelConfig.imageApiKey=String(key||"").trim();await saveModelConfig({imageApiKey:modelConfig.imageApiKey});return{configured:!!modelConfig.imageApiKey};});

ipcMain.handle("app:version",()=>app.getVersion());
ipcMain.handle("app:set-language",(_,language)=>{setNativeMenu(language==="en"?"en":"ru");return true;});
ipcMain.handle("external:open",async(_,url)=>{if(typeof url==="string"&&/^https:\/\//.test(url))await shell.openExternal(url);});

ipcMain.handle("model:get-config",()=>({provider:modelConfig.provider,baseUrl:modelConfig.baseUrl,model:modelConfig.model,configured:modelConfig.provider==="ollama"||!!modelConfig.apiKey}));
ipcMain.handle("model:get-status",async()=>{if(modelConfig.provider!=="ollama")return{running:false,installed:false};try{const response=await fetch(modelConfig.baseUrl+"/api/tags",{signal:AbortSignal.timeout(2500)});if(!response.ok)return{running:false,installed:false};const data=await response.json();const models=Array.isArray(data.models)?data.models:[];const wanted=modelConfig.model.toLowerCase();const installed=models.some(item=>String(item.name||"").toLowerCase()===wanted||String(item.model||"").toLowerCase()===wanted);return{running:true,installed,model:modelConfig.model};}catch{return{running:false,installed:false,model:modelConfig.model};}});

ipcMain.handle("model:set-config",async(_,next)=>{if(!next||typeof next!=="object")throw new Error("Некорректные настройки модели");const provider=next.provider==="qwen"?"qwen":"ollama";const baseUrl=String(next.baseUrl||(provider==="ollama"?"http://127.0.0.1:11434":"")).trim().replace(/\/$/,"");const model=String(next.model||"").trim();const apiKey=String(next.apiKey||"").trim();if(provider==="ollama"&&!/^http:\/\/127\.0\.0\.1(?::\d+)?$/.test(baseUrl))throw new Error("Локальная модель должна использовать localhost");if(provider==="qwen"&&!/^https:\/\//.test(baseUrl))throw new Error("Укажи HTTPS-адрес API");if(!model)throw new Error("Укажи название модели");await saveModelConfig({provider,baseUrl,model,apiKey:provider==="qwen"?(apiKey||modelConfig.apiKey):""});return{configured:provider==="ollama"||!!modelConfig.apiKey,provider};});
ipcMain.handle("model:chat",async(_,messages)=>{if(!Array.isArray(messages)||!messages.length||messages.length>80)throw new Error("История чата некорректна");const safeMessages=messages.map(m=>({role:["system","user","assistant"].includes(m.role)?m.role:"user",content:String(m.content||"").slice(0,20000)}));
 const lastUser=[...safeMessages].reverse().find(m=>m.role==="user")?.content||"";
 const searchIntent=/(найди|поищи|поиск в интернете|поищи в интернете|найди в интернете|что нового|последние новости|актуальн\w*|сегодняшн\w*|сейчас в интернете|search the web|search online|look up online)/i.test(lastUser);
 if(searchIntent){
  try{const results=await agentWebSearch(lastUser);safeMessages.splice(1,0,{role:"system",content:"ПОЛЬЗОВАТЕЛЬ ПОПРОСИЛ ПОИСК В ИНТЕРНЕТЕ. Используй найденные результаты ниже как источники, указывай названия и прямые ссылки. Если сниппетов недостаточно, честно скажи об этом.\n"+JSON.stringify(results)});}
  catch(e){safeMessages.splice(1,0,{role:"system",content:"Пользователь просил поиск в интернете, но поиск сейчас недоступен: "+e.message+". Не утверждай, что поиск выполнен."});}
 }const memoryFile=path.join(app.getPath("userData"),"agent-memory.json");try{const savedMemory=JSON.parse(await fs.readFile(memoryFile,"utf8"));if(Array.isArray(savedMemory)&&savedMemory.length){const memoryText=savedMemory.slice(-30).map(x=>"- "+String(x.text||"")).join("\n");safeMessages.splice(1,0,{role:"system",content:"СОХРАНЁННАЯ ПАМЯТЬ ПОЛЬЗОВАТЕЛЯ (локальные записи, сохранённые с его согласием):\n"+memoryText});}}catch{}if(modelConfig.provider==="qwen"&&!modelConfig.apiKey)throw new Error("Для облачного Qwen нужен API-ключ. Выбери локальную модель Ollama.");const endpoint=modelConfig.provider==="ollama"?modelConfig.baseUrl+"/v1/chat/completions":modelConfig.baseUrl+"/chat/completions";const headers={"Content-Type":"application/json"};if(modelConfig.provider==="qwen")headers.Authorization="Bearer "+modelConfig.apiKey;let response;try{response=await fetch(endpoint,{method:"POST",headers,body:JSON.stringify({model:modelConfig.model,messages:safeMessages,temperature:0.6})});}catch{throw new Error("Не найден Ollama. Установи Ollama и запусти локальную модель.");}const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error?.message||"Ошибка локальной модели: HTTP "+response.status);const answer=data.choices?.[0]?.message?.content;if(typeof answer!=="string"||!answer.trim())throw new Error("Модель вернула пустой ответ");return{content:answer,model:data.model||modelConfig.model};});
ipcMain.handle("app:menu-action",(_,action)=>{const w=BrowserWindow.getFocusedWindow();if(action==="quit")app.quit();else if(action==="minimize")w?.minimize();else if(action==="fullscreen"&&w)w.setFullScreen(!w.isFullScreen());else if(action==="reload")w?.webContents.reload();else if(action==="zoom-in"&&w)w.webContents.setZoomLevel(w.webContents.getZoomLevel()+0.5);else if(action==="zoom-out"&&w)w.webContents.setZoomLevel(w.webContents.getZoomLevel()-0.5);else if(action==="zoom-reset"&&w)w.webContents.setZoomLevel(0);return true;});
