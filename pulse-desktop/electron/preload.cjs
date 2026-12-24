const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("pulseDesktop",{
 openProject:()=>ipcRenderer.invoke("project:open"),
 readFile:relative=>ipcRenderer.invoke("project:read-file",relative),
 writeFile:(relative,content)=>ipcRenderer.invoke("project:write-file",relative,content),
 runCommand:(command,args)=>ipcRenderer.invoke("terminal:run",command,args),
 getVersion:()=>ipcRenderer.invoke("app:version"),
 setLanguage:language=>ipcRenderer.invoke("app:set-language",language),
 openExternal:url=>ipcRenderer.invoke("external:open",url),
 getModelConfig:()=>ipcRenderer.invoke("model:get-config"),
 getModelStatus:()=>ipcRenderer.invoke("model:get-status"),
 setModelConfig:config=>ipcRenderer.invoke("model:set-config",config),
 sendChat:(messages,freshChat=false,requestId="")=>ipcRenderer.invoke("model:chat",messages,{freshChat,requestId}),
 cancelChat:requestId=>ipcRenderer.send("model:chat:abort",requestId),
 generateImage:prompt=>ipcRenderer.invoke("image:generate",prompt),
 setImageApiKey:key=>ipcRenderer.invoke("image:set-key",key),
 menuAction:action=>ipcRenderer.invoke("app:menu-action",action)
});
