const codeEl=document.getElementById("code");
const autoEl=document.getElementById("autoRun");
const statusEl=document.getElementById("status");
const SCRIPT_ID="saved-user-javascript";
function status(message,error=false){statusEl.textContent=message;statusEl.classList.toggle("error",error)}
async function hasUserScriptAccess(){
  if(!chrome.userScripts) throw new Error("이 Chrome에서는 User Scripts API를 사용할 수 없습니다. Chrome을 최신 버전으로 업데이트하세요.");
}
async function syncAuto(){
  await hasUserScriptAccess();
  const {savedCode="",autoRun=false}=await chrome.storage.local.get({savedCode:"",autoRun:false});
  const old=await chrome.userScripts.getScripts({ids:[SCRIPT_ID]});
  if(!autoRun||!savedCode.trim()){
    if(old.length) await chrome.userScripts.unregister({ids:[SCRIPT_ID]});
    return;
  }
  const script={
    id:SCRIPT_ID,
    matches:["<all_urls>"],
    js:[{code:savedCode}],
    runAt:"document_idle",
    world:"MAIN",
  };
  if(old.length) await chrome.userScripts.update([script]);
  else await chrome.userScripts.register([script]);
}
async function saveAll(){
  await chrome.storage.local.set({savedCode:codeEl.value,autoRun:autoEl.checked});
  await syncAuto();
}
async function init(){
  const saved=await chrome.storage.local.get({savedCode:null,autoRun:false});
  autoEl.checked=saved.autoRun;
  if(saved.savedCode!==null){
    codeEl.value=saved.savedCode;
  }else{
    const response=await fetch(chrome.runtime.getURL("bongo-cat.js"));
    codeEl.value=await response.text();
    await chrome.storage.local.set({savedCode:codeEl.value,autoRun:false});
  }
  status("코드 준비 완료. 저장하거나 현재 탭에서 실행하세요.");
}
document.getElementById("save").addEventListener("click",async()=>{
  try{await saveAll();status("저장 완료.");}
  catch(e){status("저장/자동실행 설정 오류: "+e.message,true);}
});
autoEl.addEventListener("change",async()=>{
  try{await saveAll();status(autoEl.checked?"자동 실행을 켰어요. 기존 탭은 새로고침해야 적용됩니다.":"자동 실행을 껐어요.");}
  catch(e){status(e.message,true);}
});
document.getElementById("run").addEventListener("click",async()=>{
  try{
    await chrome.storage.local.set({savedCode:codeEl.value,autoRun:autoEl.checked});
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab||!tab.id) throw new Error("현재 탭을 찾을 수 없습니다.");
    const url=tab.url||"";
    if(!/^https?:\/\//i.test(url)&&url!=="about:blank")
      throw new Error("http/https 웹페이지 또는 주소창에서 직접 연 about:blank에서 실행해 주세요.");
    await hasUserScriptAccess();
    const result=await chrome.userScripts.execute({
      target:{tabId:tab.id},
      js:[{code:codeEl.value}],
      world:"MAIN",
      injectImmediately:true
    });
    const failed=result.find(x=>x.error);
    if(failed) throw new Error(failed.error);
    status("실행 요청 완료. 페이지 화면을 확인하세요.");
  }catch(e){status("실행 실패: "+e.message,true);}
});
init().catch(e=>status("초기화 실패: "+e.message,true));
