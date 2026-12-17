// ==UserScript==
// @name         中国大学MOOC资料助手（Via）
// @namespace    local.mooc.resource.via
// @version      1.1.0
// @description  先扫描网页已提供的资料与下载入口，再自行选择；不自动下载、不读取账号凭据。
// @match        https://icourse163.org/*
// @match        https://www.icourse163.org/*
// @match        https://*.icourse163.org/*
// @run-at       document-end
// @grant        none
// ==/UserScript==
(function () {
  'use strict';
  const VERSION='1.1.0', CAP=1000;
  const TYPES={pdf:'PDF',ppt:'PPT',pptx:'PPT',doc:'Word',docx:'Word',xls:'Excel',xlsx:'Excel',zip:'压缩包',rar:'压缩包','7z':'压缩包',txt:'文本',md:'文本',epub:'电子书',csv:'表格',srt:'字幕',vtt:'字幕',mp4:'视频',webm:'视频',mp3:'音频',m4a:'音频',wav:'音频'};
  const tidy=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,220);
  function safeURL(raw,base){try{const u=new URL(raw,base);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch(e){return '';}}
  function classify(value){const s=String(value||'');let path=s.split(/[?#]/)[0];try{path=decodeURIComponent(path);}catch(e){}const m=path.match(/\.([a-z0-9]{1,5})\s*$/i);return m&&TYPES[m[1].toLowerCase()]||'';}
  function fileName(url){try{return tidy(decodeURIComponent(new URL(url).pathname.split('/').pop()||''));}catch(e){return '';}}
  function isDownloadLabel(t){return /下载|download/i.test(t)&&!/下载\s*(?:APP|客户端|应用|浏览器)|(?:APP|客户端|应用|浏览器)\s*下载|禁止下载|不可下载|不支持下载|无法下载|不能下载|下载失败|download\s+(?:app|browser)/i.test(t);}
  function courseScope(url){try{const u=new URL(url);if(!/(^|\.)icourse163\.org$/i.test(u.hostname))return '';const m=u.pathname.match(/^\/(?:mooc\/)?(?:spoc\/)?(?:learn|course)\/([^/]+)(?:\/|$)/i);if(!m)return '';return m[1]+'|'+(u.searchParams.get('tid')||'未标明期次');}catch(e){return '';}}
  function safePage(url){try{const u=new URL(url);return u.origin+u.pathname;}catch(e){return '';}}
  function keyFor(r){return r.kind+'|'+(r.url||r.page+'|'+r.title+'|'+r.context+'|'+(r.ordinal||0));}
  function redact(t){return tidy(t).replace(/https?:\/\/[^\s]+/gi,'[链接已隐藏]').replace(/(?:token|signature|cookie|sessionid|csrf|password)\s*[:=]\s*[^\s&,;]+/gi,'[参数已隐藏]');}
  function safeDiagnostic(r){return {title:redact(r.title),type:r.type,kind:r.kind,context:redact(r.context),source:safePage(r.page),resourceHost:r.url?new URL(r.url).hostname:null};}
  // Signed updates: no evaluation of network code; Via retains installation control.
  const UPDATE_KEY='MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE19mGzzJ+OK0uOUPgCe6oP3yTo/tnVhnpQ7DIsOThGVfpy2XHw+X+HbT+Uz+tfQE5wn3KMJqI40tGRsUrUckDXQ==';
  const UPDATE_REPO='haod-w/-via-scripts';
  const RAW='https://raw.githubusercontent.com/'+UPDATE_REPO+'/main/';
  const SOURCES=[['JSDMirror','https://cdn.jsdmirror.com/gh/'+UPDATE_REPO+'@main/'],['GH-Proxy','https://gh-proxy.com/'+RAW],['GHFast','https://ghfast.top/'+RAW],['OnMicrosoft','https://jsd.onmicrosoft.cn/gh/'+UPDATE_REPO+'@main/'],['jsDelivr','https://cdn.jsdelivr.net/gh/'+UPDATE_REPO+'@main/'],['GitHub',RAW]];
  const validVersion=v=>typeof v==='string'&&/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(v);
  const compareVersions=(a,b)=>{if(!validVersion(a)||!validVersion(b))throw Error('version');const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);return 0;};
  const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
  async function verifyManifest(text){
    const envelope=JSON.parse(text);if(typeof envelope.payload!=='string'||typeof envelope.signature!=='string')throw Error('manifest');
    const key=await crypto.subtle.importKey('spki',b64(UPDATE_KEY),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,b64(envelope.signature),new TextEncoder().encode(envelope.payload)))throw Error('signature');
    const m=JSON.parse(envelope.payload);if(m.id!=='local.mooc.resource.via'||!validVersion(m.version)||!/^\w{64}$/.test(m.sha256)||!/^[a-f0-9]{64}$/.test(m.sha256)||m.path!=='mooc/versions/'+m.version+'/MOOC-Resource-Via.user.js'||typeof m.notes!=='string'||m.notes.length>2000)throw Error('schema');return m;
  }
  async function verifyScript(bytes,m){if(hex(await crypto.subtle.digest('SHA-256',bytes))!==m.sha256)throw Error('hash');const s=new TextDecoder('utf-8',{fatal:true}).decode(bytes);const head=s.slice(0,2500).split('// ==/UserScript==')[0];if(!head.startsWith('// ==UserScript==')||!head.includes('// @namespace    local.mooc.resource.via')||!new RegExp('^// @version\\s+'+m.version.replace(/\./g,'\\.')+'\\s* only in Node test execution, never on the website.
  if(typeof module==='object'&&module.exports){module.exports={safeURL,classify,fileName,isDownloadLabel,courseScope,keyFor,safeDiagnostic,compareVersions,verifyManifest,verifyScript,findUpdate,getVerifiedUpdate};return;}
  if(window.top!==window.self||window.__MOOC_RESOURCE_VIA__)return;
  if(!/(^|\.)icourse163\.org$/i.test(location.hostname))return;
  window.__MOOC_RESOURCE_VIA__=true;
  let items=new Map(), selected=new Set(), queue=[], logs=[], scope='', active=false, lastScan=0, lastStats={state:'not_started'}, auto=false, timer=0, lastURL=location.href;
  const host=document.createElement('div');host.id='mooc-resource-via-host';host.style.cssText='position:fixed;z-index:2147483647;right:8px;bottom:72px;';
  (document.body||document.documentElement).appendChild(host);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{font:14px system-ui,sans-serif;color:#17212e} *{box-sizing:border-box} button,input,select{font:inherit} button{border:1px solid #b8c4d3;background:#fff;color:#17365a;border-radius:7px;padding:8px;cursor:pointer;min-height:36px} button:disabled{opacity:.5;cursor:default} .primary{background:#195ca8;color:white;border-color:#195ca8} #launcher{background:#195ca8;color:white;box-shadow:0 2px 8px #0004;border:0;padding:11px} #panel{position:fixed;right:8px;bottom:8px;width:min(560px,calc(100vw - 16px));max-height:88vh;max-height:88dvh;background:#fff;border:1px solid #b8c4d3;border-radius:12px;box-shadow:0 4px 24px #0004;display:flex;flex-direction:column;overflow:hidden} #panel[hidden],#launcher[hidden]{display:none!important} header{display:flex;justify-content:space-between;align-items:center;background:#eef4fc;padding:10px} header strong{font-size:15px} .body{padding:10px;overflow:auto;overscroll-behavior:contain} .bar{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:center} .note{font-size:12px;color:#526175;line-height:1.6} #status{white-space:pre-wrap;color:#174f87;font-size:12px;margin:6px 0} #list{max-height:42vh;overflow:auto;border-top:1px solid #dbe3ed} .item{border-bottom:1px solid #e2e7ef;padding:9px 0;display:flex;gap:8px;align-items:flex-start} .item input{width:18px;height:18px;flex-shrink:0} .meta{font-size:12px;color:#53647a;overflow-wrap:anywhere} .name{font-weight:600;overflow-wrap:anywhere} .info{flex:1;min-width:0} .small{padding:5px 8px;font-size:12px} #q{flex:1;min-width:95px;padding:8px;border:1px solid #b8c4d3;border-radius:6px} select{max-width:130px;padding:7px;border:1px solid #b8c4d3;border-radius:6px;background:white} label{display:flex;align-items:center;gap:5px} #diagText{width:100%;min-height:100px;font:12px monospace} </style>
  <button id="launcher">MOOC资料</button><section id="panel" hidden><header><strong>MOOC 资料助手 v${VERSION}</strong><button id="close">收起</button></header><div class="body">
  <div class="note">打开面板即扫描当前页；也可以手动再次扫描。只登记当前网页已展示的文件、下载入口和课程链接；不会自动打开课时或下载。</div>
  <div class="bar"><button id="scan" class="primary">扫描当前页</button><label><input id="auto" type="checkbox">随浏览自动扫描</label><button id="clear">清空本课程</button></div>
  <div id="status" role="status"></div><div class="bar"><input id="q" placeholder="搜索名称/章节"><select id="filter"><option value="all">全部类型</option><option value="download">下载入口</option><option value="preview">预览/文件</option><option value="navigation">课程目录</option></select></div>
  <div class="bar"><button id="all">全选可下载项</button><button id="none">取消选择</button><span id="counts" class="note"></span></div><div id="list"></div>
  <div class="bar"><button id="prepare" class="primary">建立所选下载队列</button><button id="next">下载下一项</button></div><div class="note" id="queueText"></div>
  <div class="bar"><button id="export">导出资料索引</button><button id="diag">导出诊断</button><button id="copy">复制诊断</button></div><textarea id="diagText" hidden readonly></textarea>
  <details id="upDetails"><summary>脚本更新中心</summary><div class="bar"><label><input id="upAuto" type="checkbox">自动检查（24 小时）</label><button id="upCheck">检查更新</button><button id="upGet" disabled>获取新版</button></div><div class="note" id="upStatus">尚未检查。</div><a id="upFile" hidden rel="noopener noreferrer">保存已校验脚本</a><textarea id="upCode" style="width:100%;height:100px" hidden readonly></textarea></details>
  <div class="note">下载由网页原有入口或浏览器处理，脚本不验证文件写入。无下载入口的视频/课件仅登记预览，不绕过限制。扫描结果仅保留在本标签页内存；整页刷新会清空。</div></div></section>`;
  const $=id=>root.getElementById(id);
  function status(t){$('status').textContent=t;}
  function log(t){logs.push({time:new Date().toISOString(),message:tidy(t)});if(logs.length>100)logs.shift();}
  function syncScope(){const s=courseScope(location.href)||safePage(location.href);if(scope!==s){const first=!scope;scope=s;items.clear();selected.clear();queue=[];lastStats={state:'not_started'};lastScan=0;log(first?'初始化课程范围':'课程范围改变，已清空旧清单');} }
  function visible(el){try{const w=el.ownerDocument.defaultView;const s=w.getComputedStyle(el);return !el.closest('[hidden],[aria-hidden="true"]')&&s.display!=='none'&&s.visibility!=='hidden'&&el.getClientRects().length>0;}catch(e){return false;}}
  function labelOf(el){return tidy([el.getAttribute('aria-label'),el.getAttribute('title'),el.getAttribute('download'),el.innerText||el.textContent].filter(Boolean).join(' '));}
  function contextOf(el){const block=el.closest('li,tr,[class*="chapter"],[class*="lesson"],[class*="unit"],[class*="attach"],[class*="resource"],[class*="material"],[class*="document"]');return tidy(block&&(block.innerText||block.textContent)||el.ownerDocument.title).slice(0,120);}
  function isDisabled(el){return el.disabled||el.getAttribute('aria-disabled')==='true'||!!el.closest('[disabled],[aria-disabled="true"]');}
  function add(r){const k=keyFor(r);if(items.has(k)){const old=items.get(k);items.set(k,{...old,...r});return;}if(items.size<CAP)items.set(k,r);}
  function inspect(doc,depth,stats,visited){if(depth>2||visited.has(doc))return;visited.add(doc);const base=doc.location.href;const page=location.href;
    const els=doc.querySelectorAll('a[href],a[download],button,[role="button"],[title*="下载"],[aria-label*="下载"],video,audio,track,embed,object,iframe');
    stats.elements+=els.length;let ordinal=0;
    for(const el of els){if(el===host||host.contains(el)||!visible(el)||isDisabled(el))continue;
      const tag=el.tagName.toLowerCase(), label=labelOf(el), context=contextOf(el);let url='',type='',kind='';
      if(tag==='a'){url=safeURL(el.getAttribute('href'),base);const file=classify(url)||classify(el.getAttribute('download'))||classify(label);const explicit=el.hasAttribute('download')||isDownloadLabel(label);if(explicit&&/^\s*(?:javascript:|#|$)/i.test(el.getAttribute('href')||'')){kind='control';url='';}else if(explicit&&url){kind='download';type=file||'附件';}else if(file&&url){kind='preview';type=file;}else if(url){try{const u=new URL(url);if(u.origin===location.origin&&(/\/(learn|course)\//.test(u.pathname)||/#\/(learn|content)/.test(u.hash))&&url!==location.href){kind='navigation';type='课程目录';}}catch(e){}}}
      else if(['video','audio','track','embed','object','iframe'].includes(tag)){// Do not extract streaming media or embedded viewer URLs. Only list the visible player/viewer.
        if(['video','audio'].includes(tag)){kind='media';type=tag==='video'?'视频':'音频';}
        else if(tag==='embed'||tag==='object'){kind='media';type='内嵌预览';}
        else if(tag==='iframe'){stats.frames++;try{if(el.contentDocument&&el.contentDocument.location.origin===location.origin)inspect(el.contentDocument,depth+1,stats,visited);else stats.inaccessibleFrames++;}catch(e){stats.inaccessibleFrames++;}continue;}
        else continue;
      }else if(isDownloadLabel(label)){kind='control';type=classify(label)||'附件';}
      if(!kind)continue;
      if(kind==='control'&&!type)type=classify(label)||'附件';
      if(kind==='download'||kind==='control'){if(/客户端|应用商店|\bapp\b/i.test(label)&&!classify(label))continue;}
      const title=label||fileName(url)||context||type;
      add({kind,type,title,context,url,page,ordinal:++ordinal,node:kind==='control'?el:null});stats.found++;
    }
  }
  function scan(){if(active)return;syncScope();lastScan=Date.now();log('请求扫描：'+safePage(location.href));if(!courseScope(location.href)){lastStats={state:'blocked',reason:'unrecognized_course_path'};status('未识别课程路径，请进入具体课程学习页再扫描。');log('扫描被拒绝：未识别课程路径');return;}active=true;const stats={state:'running',elements:0,found:0,frames:0,inaccessibleFrames:0,readyState:document.readyState};lastStats=stats;try{inspect(document,0,stats,new Set());stats.state='completed';lastScan=Date.now();status(`本次识别 ${stats.found} 项；当前累计 ${items.size} 项。`+(stats.inaccessibleFrames?` ${stats.inaccessibleFrames} 个跨域/不可读框架未扫描。`:'')+(items.size>=CAP?' 已达到清单上限。':'')+(!stats.found?' 请打开具体课时或资料页后再次扫描。':''));log(`扫描：候选元素 ${stats.elements}，识别 ${stats.found}，累计 ${items.size}`);render();}catch(e){stats.state='error';stats.errorName=tidy(e.name||'Error');status('扫描失败，请导出诊断。');log('扫描异常：'+stats.errorName);}finally{active=false;}}
  function downloadReady(r){return r.kind==='download'&&!!r.url||r.kind==='control'&&r.page===location.href&&r.node&&r.node.isConnected&&visible(r.node)&&!isDisabled(r.node);}
  function rows(){const f=$('filter').value,q=$('q').value.trim().toLowerCase();return [...items.entries()].filter(([,r])=>(f==='all'||f==='download'&&['download','control'].includes(r.kind)||f==='preview'&&['preview','media'].includes(r.kind)||f==='navigation'&&r.kind==='navigation')&&(!q||[r.title,r.context,r.type].join(' ').toLowerCase().includes(q)));}
  function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function render(){const list=$('list');list.replaceChildren();const entries=rows();for(const [k,r] of entries){const row=el('div','','item'), check=el('input');check.type='checkbox';check.checked=selected.has(k);check.disabled=!downloadReady(r);check.onchange=()=>{if(check.checked)selected.add(k);else selected.delete(k);updateCounts();};const info=el('div','','info');info.append(el('div',r.title,'name'),el('div',`${r.type} · ${r.kind==='download'?'网页下载链接':r.kind==='control'?(downloadReady(r)?'原生下载按钮':'需返回原课时') : r.kind==='navigation'?'课程链接':'仅预览'}${r.context?' · '+r.context:''}`,'meta'));row.append(check,info);if(r.url||downloadReady(r)){const b=el('button',downloadReady(r)?'下载':'打开','small');b.onclick=()=>{if(downloadReady(r))dispatch(r);else openLink(r.url);};row.append(b);}list.append(row);}if(!entries.length)list.append(el('p','暂无匹配项目。进入课件或附件页后扫描。','note'));updateCounts();}
  function updateCounts(){$('counts').textContent=`显示 ${rows().length} / ${items.size}，已选 ${selected.size}`;$('prepare').disabled=!selected.size;$('next').disabled=!queue.length;$('queueText').textContent=queue.length?`队列剩余 ${queue.length} 项。每次点“下载下一项”启动一项，按浏览器提示保存。`:'未建立队列。';}
  function openLink(url){if(!safeURL(url,location.href))return false;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';(document.body||document.documentElement).append(a);a.click();a.remove();return true;}
  function dispatch(r){if(!downloadReady(r)){status('该入口已经失效，请回到原课时重新扫描。');return false;}try{if(r.kind==='control'){r.node.click();}else{const a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener';// Preserve server download behavior; cross-origin download attribute may be ignored.
      a.download=fileName(r.url)||'';(document.body||document.documentElement).append(a);a.click();a.remove();}status('已触发下载入口：'+r.title+'。实际保存结果请查看 Via 下载记录。');log('触发下载入口：'+r.type);return true;}catch(e){status('触发失败，请回到原网页使用下载按钮。');log('下载触发异常：'+e.name);return false;}}
  function exportJSON(name,data){const txt=JSON.stringify(data,null,2);$('diagText').hidden=false;$('diagText').value=txt;try{const u=URL.createObjectURL(new Blob([txt],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;(document.body||document.documentElement).append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);status('已请求保存 JSON；若 Via 未保存，可长按下方文本复制。');}catch(e){status('导出下载未能启动，可长按下方文本复制。');}}
  function diagnostic(){return {version:VERSION,time:new Date().toISOString(),page:safePage(location.href),course:scope,coursePathRecognized:!!courseScope(location.href),lastScanTime:lastScan?new Date(lastScan).toISOString():null,webview:{userAgent:navigator.userAgent,gmDownload:typeof GM_download==='function'},scan:lastStats,total:items.size,types:[...items.values()].reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{}),resources:[...items.values()].slice(0,100).map(safeDiagnostic),logs:logs.slice(-30)};}
  $('launcher').onclick=()=>{$('panel').hidden=false;$('launcher').hidden=true;syncScope();render();scan();};$('close').onclick=()=>{$('panel').hidden=true;$('launcher').hidden=false;};$('scan').onclick=scan;
  $('auto').onchange=()=>{auto=$('auto').checked;if(auto)scan();};$('q').oninput=render;$('filter').onchange=render;
  $('all').onclick=()=>{for(const [k,r] of rows())if(downloadReady(r))selected.add(k);render();};$('none').onclick=()=>{selected.clear();queue=[];render();};
  $('clear').onclick=()=>{if(confirm('清空当前课程的扫描结果和下载队列？')){items.clear();selected.clear();queue=[];lastStats={state:'not_started'};lastScan=0;render();status('已清空。');}};
  $('prepare').onclick=()=>{queue=[...selected].filter(k=>items.has(k)&&downloadReady(items.get(k)));updateCounts();status(`已建立 ${queue.length} 项下载队列，尚未下载。`);};
  $('next').onclick=()=>{if(!queue.length)return;const k=queue.shift(),r=items.get(k);if(r&&dispatch(r))selected.delete(k);else if(r)status('入口失效，已跳过：'+r.title);render();};
  $('export').onclick=()=>exportJSON('MOOC-资料索引.json',{version:VERSION,course:scope,time:new Date().toISOString(),resources:[...items.values()].map(safeDiagnostic),note:'为防止泄露签名或登录参数，索引不含完整资源URL。'});
  function diagnosticAfterScan(){syncScope();if(lastStats.state==='not_started')scan();return diagnostic();}
  $('diag').onclick=()=>exportJSON('MOOC-Via-诊断.json',diagnosticAfterScan());$('copy').onclick=async()=>{const t=JSON.stringify(diagnosticAfterScan(),null,2);$('diagText').hidden=false;$('diagText').value=t;try{await navigator.clipboard.writeText(t);status('诊断已复制。');}catch(e){$('diagText').focus();$('diagText').select();status('请长按诊断文本复制。');}};
  function changed(){if(location.href!==lastURL){lastURL=location.href;syncScope();if(!$('panel').hidden)render();}if(auto){clearTimeout(timer);timer=setTimeout(()=>{if(Date.now()-lastScan>1000)scan();},650);}}
  new MutationObserver(records=>{if(records.some(r=>!host.contains(r.target)))changed();}).observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('hashchange',changed);window.addEventListener('popstate',changed);
  setInterval(()=>{if(location.href!==lastURL)changed();if(auto&&Date.now()-lastScan>10000)scan();},1500);
  // Automatic checks run only while a MOOC page is open; installation always needs user action.
  const UPREF='mooc.resource.via.update.v1';
  let upPrefs={enabled:true,last:0},upResult=null,upBusy=false,upBlob='',upLastAttempt=0;
  try{const p=JSON.parse(localStorage.getItem(UPREF)||'null');if(p&&typeof p.enabled==='boolean')upPrefs={enabled:p.enabled,last:Number(p.last)||0};}catch(e){}
  function saveUp(){try{localStorage.setItem(UPREF,JSON.stringify(upPrefs));}catch(e){}}
  function upStatus(t){$('upStatus').textContent=t;}
  function clearUp(){if(upBlob)URL.revokeObjectURL(upBlob);upBlob='';$('upFile').hidden=true;$('upFile').removeAttribute('href');$('upCode').hidden=true;$('upCode').value='';$('upGet').disabled=true;}
  async function checkUpdate(manual=false){if(upBusy)return;if(!manual&&(!upPrefs.enabled||Date.now()-upPrefs.last<86400000||Date.now()-upLastAttempt<1800000))return;upBusy=true;upLastAttempt=Date.now();$('upCheck').disabled=true;clearUp();upResult=null;upStatus('正在检查多个更新源…');try{if(!globalThis.crypto||!crypto.subtle)throw Error('crypto unavailable');upResult=await findUpdate();const {best,ok,failed}=upResult;upPrefs.last=Date.now();saveUp();const newer=compareVersions(best.m.version,VERSION)>0;upStatus((newer?'发现已签名新版 v':'已是当前可验证版本 v')+best.m.version+'；'+ok.length+' 条可用 / '+failed+' 条失败；最快同版：'+best.name+(newer?'\n'+best.m.notes:''));$('upGet').disabled=!newer;if(newer)$('upDetails').open=true;}catch(e){upStatus('无法核验更新：网络/CORS、签名或 WebCrypto 不可用。旧版不受影响，可手动重试。');}finally{upBusy=false;$('upCheck').disabled=false;}}
  $('upAuto').checked=upPrefs.enabled;$('upAuto').onchange=()=>{upPrefs.enabled=$('upAuto').checked;saveUp();if(upPrefs.enabled)checkUpdate(false);};$('upCheck').onclick=()=>checkUpdate(true);
  $('upGet').onclick=async()=>{if(upBusy||!upResult||compareVersions(upResult.best.m.version,VERSION)<=0)return;upBusy=true;clearUp();$('upCheck').disabled=true;upStatus('下载并验证签名清单中的 SHA-256…');try{const r=await getVerifiedUpdate(upResult);$('upCode').value=r.script;$('upCode').hidden=false;upBlob=URL.createObjectURL(new Blob([r.bytes],{type:'text/javascript;charset=utf-8'}));$('upFile').href=upBlob;$('upFile').download='MOOC-Resource-Via.user.js';$('upFile').hidden=false;upStatus('校验通过（'+r.name+'）。点击保存，随后在 Via 脚本管理器覆盖原脚本；若不能导入文件，长按下方完整代码复制并覆盖。');}catch(e){upStatus('下载或完整性校验失败，未安装任何内容。');}finally{upBusy=false;$('upCheck').disabled=false;$('upGet').disabled=false;}};
  setTimeout(()=>checkUpdate(false),2500);setInterval(()=>checkUpdate(false),1800000);
  syncScope();status('尚未扫描。');updateCounts();
})();
,'m').test(head))throw Error('header');return s;}
  async function fetchBytes(base,path,limit){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),7000);try{const url=base+path+(path.endsWith('.json')?'?t='+Math.floor(Date.now()/60000):'');const r=await fetch(url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});if(!r.ok||Number(r.headers.get('content-length'))>limit)throw Error('http/size');const b=await r.arrayBuffer();if(b.byteLength>limit)throw Error('size');return b;}finally{clearTimeout(t);}}
  async function findUpdate(sources=SOURCES,reader=fetchBytes){const results=await Promise.allSettled(sources.map(async ([name,base])=>{const started=Date.now();const m=await verifyManifest(new TextDecoder().decode(await reader(base,'mooc/update.json',32768)));return {name,base,m,ms:Date.now()-started};}));const ok=results.filter(r=>r.status==='fulfilled').map(r=>r.value);if(!ok.length)throw Error('no verified source');ok.sort((a,b)=>compareVersions(b.m.version,a.m.version)||a.ms-b.ms);const best=ok[0];if(ok.some(x=>x.m.version===best.m.version&&x.m.sha256!==best.m.sha256))throw Error('conflicting signed manifests');return {best,ok,failed:results.length-ok.length};}
  async function getVerifiedUpdate(result,reader=fetchBytes){const m=result.best.m;const order=[...result.ok.map(x=>[x.name,x.base]),...SOURCES].filter((x,i,a)=>a.findIndex(y=>y[1]===x[1])===i);for(const [name,base] of order){try{const bytes=await reader(base,m.path,2*1024*1024);const script=await verifyScript(bytes,m);return {bytes,script,name};}catch(e){}}throw Error('all downloads failed verification');}
  // Core helpers are exposed only in Node test execution, never on the website.
  if(typeof module==='object'&&module.exports){module.exports={safeURL,classify,fileName,isDownloadLabel,courseScope,keyFor,safeDiagnostic};return;}
  if(window.top!==window.self||window.__MOOC_RESOURCE_VIA__)return;
  if(!/(^|\.)icourse163\.org$/i.test(location.hostname))return;
  window.__MOOC_RESOURCE_VIA__=true;
  let items=new Map(), selected=new Set(), queue=[], logs=[], scope='', active=false, lastScan=0, lastStats={state:'not_started'}, auto=false, timer=0, lastURL=location.href;
  const host=document.createElement('div');host.id='mooc-resource-via-host';host.style.cssText='position:fixed;z-index:2147483647;right:8px;bottom:72px;';
  (document.body||document.documentElement).appendChild(host);
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{font:14px system-ui,sans-serif;color:#17212e} *{box-sizing:border-box} button,input,select{font:inherit} button{border:1px solid #b8c4d3;background:#fff;color:#17365a;border-radius:7px;padding:8px;cursor:pointer;min-height:36px} button:disabled{opacity:.5;cursor:default} .primary{background:#195ca8;color:white;border-color:#195ca8} #launcher{background:#195ca8;color:white;box-shadow:0 2px 8px #0004;border:0;padding:11px} #panel{position:fixed;right:8px;bottom:8px;width:min(560px,calc(100vw - 16px));max-height:88vh;max-height:88dvh;background:#fff;border:1px solid #b8c4d3;border-radius:12px;box-shadow:0 4px 24px #0004;display:flex;flex-direction:column;overflow:hidden} #panel[hidden],#launcher[hidden]{display:none!important} header{display:flex;justify-content:space-between;align-items:center;background:#eef4fc;padding:10px} header strong{font-size:15px} .body{padding:10px;overflow:auto;overscroll-behavior:contain} .bar{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:center} .note{font-size:12px;color:#526175;line-height:1.6} #status{white-space:pre-wrap;color:#174f87;font-size:12px;margin:6px 0} #list{max-height:42vh;overflow:auto;border-top:1px solid #dbe3ed} .item{border-bottom:1px solid #e2e7ef;padding:9px 0;display:flex;gap:8px;align-items:flex-start} .item input{width:18px;height:18px;flex-shrink:0} .meta{font-size:12px;color:#53647a;overflow-wrap:anywhere} .name{font-weight:600;overflow-wrap:anywhere} .info{flex:1;min-width:0} .small{padding:5px 8px;font-size:12px} #q{flex:1;min-width:95px;padding:8px;border:1px solid #b8c4d3;border-radius:6px} select{max-width:130px;padding:7px;border:1px solid #b8c4d3;border-radius:6px;background:white} label{display:flex;align-items:center;gap:5px} #diagText{width:100%;min-height:100px;font:12px monospace} </style>
  <button id="launcher">MOOC资料</button><section id="panel" hidden><header><strong>MOOC 资料助手 v${VERSION}</strong><button id="close">收起</button></header><div class="body">
  <div class="note">打开面板即扫描当前页；也可以手动再次扫描。只登记当前网页已展示的文件、下载入口和课程链接；不会自动打开课时或下载。</div>
  <div class="bar"><button id="scan" class="primary">扫描当前页</button><label><input id="auto" type="checkbox">随浏览自动扫描</label><button id="clear">清空本课程</button></div>
  <div id="status" role="status"></div><div class="bar"><input id="q" placeholder="搜索名称/章节"><select id="filter"><option value="all">全部类型</option><option value="download">下载入口</option><option value="preview">预览/文件</option><option value="navigation">课程目录</option></select></div>
  <div class="bar"><button id="all">全选可下载项</button><button id="none">取消选择</button><span id="counts" class="note"></span></div><div id="list"></div>
  <div class="bar"><button id="prepare" class="primary">建立所选下载队列</button><button id="next">下载下一项</button></div><div class="note" id="queueText"></div>
  <div class="bar"><button id="export">导出资料索引</button><button id="diag">导出诊断</button><button id="copy">复制诊断</button></div><textarea id="diagText" hidden readonly></textarea>
  <div class="note">下载由网页原有入口或浏览器处理，脚本不验证文件写入。无下载入口的视频/课件仅登记预览，不绕过限制。扫描结果仅保留在本标签页内存；整页刷新会清空。</div></div></section>`;
  const $=id=>root.getElementById(id);
  function status(t){$('status').textContent=t;}
  function log(t){logs.push({time:new Date().toISOString(),message:tidy(t)});if(logs.length>100)logs.shift();}
  function syncScope(){const s=courseScope(location.href)||safePage(location.href);if(scope!==s){const first=!scope;scope=s;items.clear();selected.clear();queue=[];lastStats={state:'not_started'};lastScan=0;log(first?'初始化课程范围':'课程范围改变，已清空旧清单');} }
  function visible(el){try{const w=el.ownerDocument.defaultView;const s=w.getComputedStyle(el);return !el.closest('[hidden],[aria-hidden="true"]')&&s.display!=='none'&&s.visibility!=='hidden'&&el.getClientRects().length>0;}catch(e){return false;}}
  function labelOf(el){return tidy([el.getAttribute('aria-label'),el.getAttribute('title'),el.getAttribute('download'),el.innerText||el.textContent].filter(Boolean).join(' '));}
  function contextOf(el){const block=el.closest('li,tr,[class*="chapter"],[class*="lesson"],[class*="unit"],[class*="attach"],[class*="resource"],[class*="material"],[class*="document"]');return tidy(block&&(block.innerText||block.textContent)||el.ownerDocument.title).slice(0,120);}
  function isDisabled(el){return el.disabled||el.getAttribute('aria-disabled')==='true'||!!el.closest('[disabled],[aria-disabled="true"]');}
  function add(r){const k=keyFor(r);if(items.has(k)){const old=items.get(k);items.set(k,{...old,...r});return;}if(items.size<CAP)items.set(k,r);}
  function inspect(doc,depth,stats,visited){if(depth>2||visited.has(doc))return;visited.add(doc);const base=doc.location.href;const page=location.href;
    const els=doc.querySelectorAll('a[href],a[download],button,[role="button"],[title*="下载"],[aria-label*="下载"],video,audio,track,embed,object,iframe');
    stats.elements+=els.length;let ordinal=0;
    for(const el of els){if(el===host||host.contains(el)||!visible(el)||isDisabled(el))continue;
      const tag=el.tagName.toLowerCase(), label=labelOf(el), context=contextOf(el);let url='',type='',kind='';
      if(tag==='a'){url=safeURL(el.getAttribute('href'),base);const file=classify(url)||classify(el.getAttribute('download'))||classify(label);const explicit=el.hasAttribute('download')||isDownloadLabel(label);if(explicit&&/^\s*(?:javascript:|#|$)/i.test(el.getAttribute('href')||'')){kind='control';url='';}else if(explicit&&url){kind='download';type=file||'附件';}else if(file&&url){kind='preview';type=file;}else if(url){try{const u=new URL(url);if(u.origin===location.origin&&(/\/(learn|course)\//.test(u.pathname)||/#\/(learn|content)/.test(u.hash))&&url!==location.href){kind='navigation';type='课程目录';}}catch(e){}}}
      else if(['video','audio','track','embed','object','iframe'].includes(tag)){// Do not extract streaming media or embedded viewer URLs. Only list the visible player/viewer.
        if(['video','audio'].includes(tag)){kind='media';type=tag==='video'?'视频':'音频';}
        else if(tag==='embed'||tag==='object'){kind='media';type='内嵌预览';}
        else if(tag==='iframe'){stats.frames++;try{if(el.contentDocument&&el.contentDocument.location.origin===location.origin)inspect(el.contentDocument,depth+1,stats,visited);else stats.inaccessibleFrames++;}catch(e){stats.inaccessibleFrames++;}continue;}
        else continue;
      }else if(isDownloadLabel(label)){kind='control';type=classify(label)||'附件';}
      if(!kind)continue;
      if(kind==='control'&&!type)type=classify(label)||'附件';
      if(kind==='download'||kind==='control'){if(/客户端|应用商店|\bapp\b/i.test(label)&&!classify(label))continue;}
      const title=label||fileName(url)||context||type;
      add({kind,type,title,context,url,page,ordinal:++ordinal,node:kind==='control'?el:null});stats.found++;
    }
  }
  function scan(){if(active)return;syncScope();lastScan=Date.now();log('请求扫描：'+safePage(location.href));if(!courseScope(location.href)){lastStats={state:'blocked',reason:'unrecognized_course_path'};status('未识别课程路径，请进入具体课程学习页再扫描。');log('扫描被拒绝：未识别课程路径');return;}active=true;const stats={state:'running',elements:0,found:0,frames:0,inaccessibleFrames:0,readyState:document.readyState};lastStats=stats;try{inspect(document,0,stats,new Set());stats.state='completed';lastScan=Date.now();status(`本次识别 ${stats.found} 项；当前累计 ${items.size} 项。`+(stats.inaccessibleFrames?` ${stats.inaccessibleFrames} 个跨域/不可读框架未扫描。`:'')+(items.size>=CAP?' 已达到清单上限。':'')+(!stats.found?' 请打开具体课时或资料页后再次扫描。':''));log(`扫描：候选元素 ${stats.elements}，识别 ${stats.found}，累计 ${items.size}`);render();}catch(e){stats.state='error';stats.errorName=tidy(e.name||'Error');status('扫描失败，请导出诊断。');log('扫描异常：'+stats.errorName);}finally{active=false;}}
  function downloadReady(r){return r.kind==='download'&&!!r.url||r.kind==='control'&&r.page===location.href&&r.node&&r.node.isConnected&&visible(r.node)&&!isDisabled(r.node);}
  function rows(){const f=$('filter').value,q=$('q').value.trim().toLowerCase();return [...items.entries()].filter(([,r])=>(f==='all'||f==='download'&&['download','control'].includes(r.kind)||f==='preview'&&['preview','media'].includes(r.kind)||f==='navigation'&&r.kind==='navigation')&&(!q||[r.title,r.context,r.type].join(' ').toLowerCase().includes(q)));}
  function el(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function render(){const list=$('list');list.replaceChildren();const entries=rows();for(const [k,r] of entries){const row=el('div','','item'), check=el('input');check.type='checkbox';check.checked=selected.has(k);check.disabled=!downloadReady(r);check.onchange=()=>{if(check.checked)selected.add(k);else selected.delete(k);updateCounts();};const info=el('div','','info');info.append(el('div',r.title,'name'),el('div',`${r.type} · ${r.kind==='download'?'网页下载链接':r.kind==='control'?(downloadReady(r)?'原生下载按钮':'需返回原课时') : r.kind==='navigation'?'课程链接':'仅预览'}${r.context?' · '+r.context:''}`,'meta'));row.append(check,info);if(r.url||downloadReady(r)){const b=el('button',downloadReady(r)?'下载':'打开','small');b.onclick=()=>{if(downloadReady(r))dispatch(r);else openLink(r.url);};row.append(b);}list.append(row);}if(!entries.length)list.append(el('p','暂无匹配项目。进入课件或附件页后扫描。','note'));updateCounts();}
  function updateCounts(){$('counts').textContent=`显示 ${rows().length} / ${items.size}，已选 ${selected.size}`;$('prepare').disabled=!selected.size;$('next').disabled=!queue.length;$('queueText').textContent=queue.length?`队列剩余 ${queue.length} 项。每次点“下载下一项”启动一项，按浏览器提示保存。`:'未建立队列。';}
  function openLink(url){if(!safeURL(url,location.href))return false;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';(document.body||document.documentElement).append(a);a.click();a.remove();return true;}
  function dispatch(r){if(!downloadReady(r)){status('该入口已经失效，请回到原课时重新扫描。');return false;}try{if(r.kind==='control'){r.node.click();}else{const a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener';// Preserve server download behavior; cross-origin download attribute may be ignored.
      a.download=fileName(r.url)||'';(document.body||document.documentElement).append(a);a.click();a.remove();}status('已触发下载入口：'+r.title+'。实际保存结果请查看 Via 下载记录。');log('触发下载入口：'+r.type);return true;}catch(e){status('触发失败，请回到原网页使用下载按钮。');log('下载触发异常：'+e.name);return false;}}
  function exportJSON(name,data){const txt=JSON.stringify(data,null,2);$('diagText').hidden=false;$('diagText').value=txt;try{const u=URL.createObjectURL(new Blob([txt],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;(document.body||document.documentElement).append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);status('已请求保存 JSON；若 Via 未保存，可长按下方文本复制。');}catch(e){status('导出下载未能启动，可长按下方文本复制。');}}
  function diagnostic(){return {version:VERSION,time:new Date().toISOString(),page:safePage(location.href),course:scope,coursePathRecognized:!!courseScope(location.href),lastScanTime:lastScan?new Date(lastScan).toISOString():null,webview:{userAgent:navigator.userAgent,gmDownload:typeof GM_download==='function'},scan:lastStats,total:items.size,types:[...items.values()].reduce((a,r)=>(a[r.kind]=(a[r.kind]||0)+1,a),{}),resources:[...items.values()].slice(0,100).map(safeDiagnostic),logs:logs.slice(-30)};}
  $('launcher').onclick=()=>{$('panel').hidden=false;$('launcher').hidden=true;syncScope();render();scan();};$('close').onclick=()=>{$('panel').hidden=true;$('launcher').hidden=false;};$('scan').onclick=scan;
  $('auto').onchange=()=>{auto=$('auto').checked;if(auto)scan();};$('q').oninput=render;$('filter').onchange=render;
  $('all').onclick=()=>{for(const [k,r] of rows())if(downloadReady(r))selected.add(k);render();};$('none').onclick=()=>{selected.clear();queue=[];render();};
  $('clear').onclick=()=>{if(confirm('清空当前课程的扫描结果和下载队列？')){items.clear();selected.clear();queue=[];lastStats={state:'not_started'};lastScan=0;render();status('已清空。');}};
  $('prepare').onclick=()=>{queue=[...selected].filter(k=>items.has(k)&&downloadReady(items.get(k)));updateCounts();status(`已建立 ${queue.length} 项下载队列，尚未下载。`);};
  $('next').onclick=()=>{if(!queue.length)return;const k=queue.shift(),r=items.get(k);if(r&&dispatch(r))selected.delete(k);else if(r)status('入口失效，已跳过：'+r.title);render();};
  $('export').onclick=()=>exportJSON('MOOC-资料索引.json',{version:VERSION,course:scope,time:new Date().toISOString(),resources:[...items.values()].map(safeDiagnostic),note:'为防止泄露签名或登录参数，索引不含完整资源URL。'});
  function diagnosticAfterScan(){syncScope();if(lastStats.state==='not_started')scan();return diagnostic();}
  $('diag').onclick=()=>exportJSON('MOOC-Via-诊断.json',diagnosticAfterScan());$('copy').onclick=async()=>{const t=JSON.stringify(diagnosticAfterScan(),null,2);$('diagText').hidden=false;$('diagText').value=t;try{await navigator.clipboard.writeText(t);status('诊断已复制。');}catch(e){$('diagText').focus();$('diagText').select();status('请长按诊断文本复制。');}};
  function changed(){if(location.href!==lastURL){lastURL=location.href;syncScope();if(!$('panel').hidden)render();}if(auto){clearTimeout(timer);timer=setTimeout(()=>{if(Date.now()-lastScan>1000)scan();},650);}}
  new MutationObserver(records=>{if(records.some(r=>!host.contains(r.target)))changed();}).observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('hashchange',changed);window.addEventListener('popstate',changed);
  setInterval(()=>{if(location.href!==lastURL)changed();if(auto&&Date.now()-lastScan>10000)scan();},1500);
  syncScope();status('尚未扫描。');updateCounts();
})();
