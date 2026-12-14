/* Independent Studio only. This URL flag controls layout, not authentication. */
(()=>{'use strict';
const enabled=new URLSearchParams(location.search).get('environmentAdmin')==='1';
if(!enabled){const link=document.createElement('a');link.href='?environmentAdmin=1';link.textContent='管理者用・森の環境確認モードを開く';link.style.color='#ffe0a3';document.querySelector('.sub').append(document.createElement('br'),link);return;}
const $=id=>document.getElementById(id);let api,timer,queued=false,paused=false;
function init(){api=window.Phase1StudioAPI;if(!api||document.getElementById('adminShell'))return;
document.body.classList.add('environment-admin');
const style=document.createElement('style');style.textContent=`
body.environment-admin{padding:10px}.environment-admin *{box-sizing:border-box}
#adminShell{display:grid;grid-template-columns:minmax(0,1fr) minmax(310px,390px);gap:12px;align-items:start}
#adminStage{position:sticky;top:8px;min-width:0;background:#101914;border:1px solid #67543b;border-radius:12px;overflow:hidden}
#adminStage h2{padding:10px;margin:0}#adminViewport{height:calc(100dvh - 105px);overflow:auto;display:flex;align-items:flex-start;justify-content:center}
#adminSidebar{min-width:0}#adminSidebar .controls{gap:10px}#adminSidebar label{max-width:100%}#adminSidebar input[type=file]{max-width:100%;width:240px}
#adminSidebar input,#adminSidebar select,#adminSidebar button{min-height:36px}#adminSidebar .hint{line-height:1.6}
#adminSidebar .panel{margin-bottom:10px;padding:12px}.environment-admin .sub{margin-bottom:8px}
#adminState{font-size:12px;padding:8px;margin:0;background:#26382c}#adminSidebar summary{cursor:pointer;padding:8px;color:#ffd98a}
@media(max-width:850px){#adminShell{grid-template-columns:1fr}#adminStage{z-index:10;top:0}#adminViewport{height:48dvh}#adminStage h2{padding:6px;font-size:13px}#adminSidebar{padding-bottom:30px}}
`;document.head.append(style);
document.querySelector('h1').textContent='TeaMerry Studio — 森の環境確認';
document.querySelector('.sub').textContent='独立TEST専用／日本時間。変更は下の実画面へ即時反映します。保存はこのブラウザー内、端末間の移動は既存のJSON書出・復元を使います。';
const shell=document.createElement('main');shell.id='adminShell';
const stage=document.createElement('section');stage.id='adminStage';stage.innerHTML='<h2>実際の森・ライブプレビュー</h2><div id="adminViewport"></div><p id="adminState" role="status">読込中</p>';
const side=document.createElement('aside');side.id='adminSidebar';shell.append(stage,side);
const children=[...document.body.children].filter(n=>!['SCRIPT','STYLE','H1'].includes(n.tagName)&&!n.classList.contains('sub'));
document.body.append(shell);for(const child of children){if(child.classList.contains('grid')){const more=document.createElement('details');more.innerHTML='<summary>既存の模式図</summary>';more.append(child);side.append(more);}else side.append(child);}
const frame=api.getFrame();$('adminViewport').append(frame);frame.style.flexShrink='0';
const controls=document.createElement('section');controls.className='panel';controls.innerHTML=`<h2>進行と空の演出</h2><div class="controls">
<label>時間の進行<select id="adminClock"><option value="live">リアルタイム</option><option value="fixed">時刻固定</option></select></label>
<label>月<select id="adminMoon"><option value="auto">自動</option><option value="on">表示（満月）</option><option value="off">非表示</option></select></label>
<label>星・天の川<select id="adminStars"><option value="auto">自動</option><option value="on">表示</option><option value="off">非表示</option></select></label>
<label>流れ星<select id="adminMeteor"><option value="auto">自動（晴れた夜）</option><option value="on">表示</option><option value="off">非表示</option></select></label>
<label>風の強さ倍率<input id="adminWind" type="range" min="0" max="3" step="0.1"><output id="adminWindValue"></output></label>
<label>霧の量<input id="adminFogCount" type="range" min="-1" max="6" step="1"><output id="adminFogValue"></output></label>
<button id="adminRestore">保存した全TEST設定を復元</button><button id="adminNormal">通常運転へ戻す</button></div>
<p class="hint">時刻・天候・雪粒子・雲と霧は既存の操作欄を使用します。月や星など背景画像・動画に焼き込まれた描写は消せません。切り替えは独立レイヤーが対象です。流れ星はTEST用の追加演出です。通常運転に戻すと、日時・天候の上書きと演出調整を解除します。</p>`;
side.prepend(controls);
// Move existing controls; retain their event handlers and persistence paths.
const snowControls=$('cfgSnowAmount').closest('.controls');
for(const id of ['cfgSnowAmount','cfgSnowSize']){const input=$(id),out=document.createElement('output');out.id=id+'Value';const show=()=>out.textContent=input.value+(id==='cfgSnowSize'?'px':'粒');input.after(out);input.addEventListener('input',show);show();}
const snowTitle=document.createElement('h3');snowTitle.textContent='降雪量・粒・速度・風向き';controls.append(snowTitle,snowControls);
const rainTitle=document.createElement('h3');rainTitle.textContent='雨';const rainControls=document.createElement('div');rainControls.className='controls';rainControls.innerHTML='<label>雨の量<input id="adminRainAmount" type="range" min="0" max="1200" step="10"><output id="adminRainValue"></output></label><p class="hint">天候を「雨」にすると反映。0で雨粒を非表示。雪の量とは別に保存されます。</p>';controls.append(rainTitle,rainControls);
const atmosphereControls=$('cloudCount').closest('.controls');
const atmosphereTitle=document.createElement('h3');atmosphereTitle.textContent='雲・霧';controls.append(atmosphereTitle,atmosphereControls);
const saveControls=$('packetSave').closest('.controls');
const presets=document.createElement('div');presets.className='controls';presets.innerHTML='<button id="adminLightFog">薄霧</button><button id="adminDenseFog">濃霧</button><p class="hint">霧は量と濃さを組み合わせて調整。濃さ1で森全体を覆う濃霧になります。</p>';controls.append(presets);
const previewTitle=document.createElement('h3');previewTitle.textContent='表示・保存・復元';controls.append(previewTitle,saveControls);
const datePanel=$('dt').closest('.panel');side.prepend(datePanel);
for(const panel of [...side.querySelectorAll(':scope > .panel')]){
if(panel===datePanel||panel===controls||panel.id==='stateView')continue;
const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent=panel.querySelector('h2')?.textContent||'詳細';details.append(summary);panel.before(details);details.append(panel);
}
$('adminFogValue').setAttribute('aria-label','霧の量（自動または枚数）');
$('realFacility').value='forest';$('realFacility').dispatchEvent(new Event('change'));
function sync(){for(const id of ['cfgSnowAmount','cfgSnowSize'])$(id+'Value').textContent=$(id).value+(id==='cfgSnowSize'?'px':'粒');const fx=api.getSettings().previewFX||{};for(const [id,key]of [['adminMoon','moon'],['adminStars','stars'],['adminMeteor','meteor']])$(id).value=fx[key]||'auto';$('adminRainAmount').value=fx.rainAmount??360;$('adminRainValue').textContent=$('adminRainAmount').value+'粒';$('adminWind').value=fx.windStrength??1;$('adminFogCount').value=fx.fogCount??-1;$('adminWindValue').textContent=$('adminWind').value;$('adminFogValue').textContent=$('adminFogCount').value==='-1'?'自動':$('adminFogCount').value;$('adminClock').value=window.Phase1Environment.getOverride()?.date?'fixed':'live';}
function fxChanged(){const s=api.getSettings();s.previewFX={...s.previewFX,rainAmount:Number($('adminRainAmount').value),moon:$('adminMoon').value,stars:$('adminStars').value,meteor:$('adminMeteor').value,windStrength:Number($('adminWind').value),fogCount:Number($('adminFogCount').value)};api.setSettings(s);api.applySettings();sync();}
for(const [id,count,opacity]of [['adminLightFog',2,.25],['adminDenseFog',6,1]])$(id).onclick=()=>{$('adminFogCount').value=count;$('adminFogCount').dispatchEvent(new Event('input'));$('fogOpacity').value=opacity;$('fogOpacity').dispatchEvent(new Event('change'));};
for(const id of ['adminMoon','adminStars','adminMeteor','adminWind','adminFogCount','adminRainAmount'])$(id).addEventListener('input',fxChanged);
$('adminClock').onchange=()=>{if($('playBtn').textContent.startsWith('■'))$('playBtn').click();const e=window.Phase1Environment,o={...e.getOverride()};if($('adminClock').value==='live'){delete o.date;$('dt').value='';}else{const date=e.now().date;o.date=new Date(date);$('dt').value=new Date(new Date(date).getTime()+9*3600000).toISOString().slice(0,16);}e.setOverride(Object.keys(o).length?o:null);};
function schedule(){if(paused||queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(paused)return;api.applyEnvironment();sync();fit();if(api.getFrame().contentWindow?.Phase1ForestLab?.ready)$('adminState').textContent='即時反映済み ／ '+new Date(window.Phase1Environment.now().date).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' ／ '+($('dt').value?'時刻固定':'リアルタイム');});}
window.Phase1Environment.subscribe(schedule);
for(const id of ['cfgSnowAmount','cfgSnowSize','cfgSnowSpeed','cfgWindDir'])$(id).addEventListener('input',()=>{const p={amount:Number($('cfgSnowAmount').value),size:Number($('cfgSnowSize').value),speed:Number($('cfgSnowSpeed').value),windDirection:Number($('cfgWindDir').value)};window.Phase1Environment.setConfig({snowParticles:p});});
for(const id of ['cloudScale','cloudSpeed','cloudHeight','cloudCount','cloudOpacity','fogOpacity'])$(id)?.addEventListener('input',()=>$(id).dispatchEvent(new Event('change')));
$('dt').addEventListener('input',()=>{if($('dt').value&&$('dt').validity.valid)$('dt').dispatchEvent(new Event('change'));});
$('adminRestore').onclick=()=>{try{api.restoreSaved();sync();fit();$('adminState').textContent='保存した全TEST設定を復元しました';}catch(e){$('adminState').textContent=e.message;}};
$('adminNormal').onclick=()=>{paused=true;if($('playBtn').textContent.startsWith('■'))$('playBtn').click();window.Phase1Environment.resetConfig();window.Phase1SyncConfig();const s=api.getDefaults();s.previewFX={moon:'auto',stars:'auto',meteor:'auto',windStrength:1,fogCount:-1,rainAmount:360};api.setSettings(s);for(const id of ['dt','weather','snow','wind'])$(id).value='';$('windowPreview').value='auto';window.Phase1Environment.setOverride(null);paused=false;api.applyEnvironment();document.dispatchEvent(new Event('phase1:settings-restored'));sync();$('adminState').textContent='通常運転：実時間・自動天候・標準演出に戻しました（保存設定は保持）';};
function fit(){const mobile=$('realSize').value==='mobile',w=mobile?Math.min(390,$('adminViewport').clientWidth):1366;const h=mobile?Math.round(w*844/390):768;if(Number(frame.width)!==w){frame.width=w;frame.height=h;}}
window.addEventListener('resize',fit);$('realSize').addEventListener('change',()=>{fit();schedule();});frame.addEventListener('load',()=>{fit();setTimeout(schedule,200);});
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='environment-adapter')$('adminState').textContent=(e.data.liveUpdate?'即時反映済み':'読込完了')+' ／ '+new Date(window.Phase1Environment.now().date).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' ／ '+($('dt').value?'時刻固定':'リアルタイム');});
document.addEventListener('phase1:settings-restored',()=>{sync();schedule();});
timer=setInterval(()=>{if(!document.hidden&&!window.Phase1Environment.getOverride()?.date)schedule();},1000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});sync();fit();schedule();
}
document.addEventListener('phase1:studio-ready',init);if(window.Phase1StudioAPI)init();
})();


