const SCRIPT_ID="saved-user-javascript";
async function restore(){
  if(!chrome.userScripts)return;
  const {savedCode="",autoRun=false}=await chrome.storage.local.get({savedCode:"",autoRun:false});
  const old=await chrome.userScripts.getScripts({ids:[SCRIPT_ID]});
  if(old.length) await chrome.userScripts.unregister({ids:[SCRIPT_ID]});
  if(autoRun&&savedCode.trim()){
    await chrome.userScripts.register([{
      id:SCRIPT_ID,matches:["<all_urls>"],js:[{code:savedCode}],
      runAt:"document_idle",world:"MAIN"
    }]);
  }
}
chrome.runtime.onInstalled.addListener(()=>restore().catch(e=>console.warn("스크립트 복구 실패:",e)));
chrome.runtime.onStartup.addListener(()=>restore().catch(e=>console.warn("스크립트 복구 실패:",e)));
