const {app,BrowserWindow,ipcMain,dialog,shell}=require("electron");
const path=require("node:path");
const fs=require("node:fs/promises");
const {spawn}=require("node:child_process");
let projectRoot=null;
const dev=!app.isPackaged;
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
function create(){
 const w=new BrowserWindow({width:1480,height:940,minWidth:1000,minHeight:680,backgroundColor:"#101114",title:"PULSE AI",webPreferences:{preload:path.join(__dirname,"preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 if(dev)w.loadURL("http://127.0.0.1:5173");else w.loadFile(path.join(__dirname,"../dist/index.html"));
}
app.whenReady().then(()=>{create();app.on("activate",()=>{if(!BrowserWindow.getAllWindows().length)create();});});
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
ipcMain.handle("app:version",()=>app.getVersion());
ipcMain.handle("external:open",async(_,url)=>{if(typeof url==="string"&&/^https:\/\//.test(url))await shell.openExternal(url);});
