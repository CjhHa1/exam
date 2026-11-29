(() => {
'use strict';
const tours=window.TOUR_SCRIPTS;
const $=id=>document.getElementById(id), audio=$('narration');
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storeKey='beijing-original-audio-v1';let stored={};
try{stored=JSON.parse(localStorage.getItem(storeKey)||'{}')||{}}catch{}
if(typeof stored!=='object'||Array.isArray(stored))stored={};
if(!stored.positions||typeof stored.positions!=='object'||Array.isArray(stored.positions))stored.positions={};
let index=-1,segment=0,pendingTime=0,lastSave=-1,requestId=0,userStopped=false;
const current=()=>tours[index];
const minutes=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const status=text=>$('play-status').textContent=text;
function persist(){try{stored.selected=current().id;stored.speed=Number($('speed').value);stored.positions[current().id]=Math.max(0,audio.currentTime||0);localStorage.setItem(storeKey,JSON.stringify(stored))}catch{}}
function renderNav(){const q=$('tour-filter').value.trim().toLowerCase();const matches=tours.filter(t=>[t.title,t.route,...t.points].join(' ').toLowerCase().includes(q));$('tour-list').innerHTML=matches.map(t=>`<a href="#${esc(t.id)}" ${t===current()?'aria-current="page"':''}><small>P${String(t.part).padStart(2,'0')}</small><span>${esc(t.title)}</span></a>`).join('')||'<p>没有匹配景点，请换个关键词。</p>'}
function mark(){const t=current();const at=audio.currentTime||0;segment=Math.max(0,t.segments.findIndex((p,i)=>at>=p.start&&(i===t.segments.length-1||at<t.segments[i+1].start)));document.querySelectorAll('.segment').forEach((el,i)=>el.classList.toggle('active',i===segment));$('previous').disabled=segment===0;$('next').disabled=segment===t.segments.length-1}
async function play(){const expected=requestId;try{await audio.play();if(expected===requestId)status(`正在朗读 · 第 ${segment+1} / ${current().segments.length} 段`)}catch(e){if(expected===requestId&&e.name!=='AbortError')status('暂未开始播放，请点击音频播放按钮；若文件加载失败，请重试或下载音频。')}}
function seek(n,auto=true){segment=Math.max(0,Math.min(current().segments.length-1,n));const time=current().segments[segment].start;pendingTime=time;audio.currentTime=time;mark();persist();status(`已定位第 ${segment+1} 段`);if(auto)play()}
function select(id,auto=false){const next=tours.findIndex(t=>t.id===id);if(next<0||next===index)return;if(index>=0)persist();requestId++;audio.pause();index=next;segment=0;lastSave=-1;const t=current();
$('playing-part').textContent=`P${String(t.part).padStart(2,'0')} · 原创普通话讲解 · ${minutes(t.duration)}`;$('playing-title').textContent=t.title;
$('download').href=t.audio;$('download').download=t.id+'.mp3';
$('tour-content').innerHTML=`<p class="eyebrow">P${String(t.part).padStart(2,'0')} · 原创讲解稿</p><h2>${esc(t.title)}</h2><p class="lead">${esc(t.angle)} · ${t.segments.length} 段 · 约 ${t.segments.reduce((n,s)=>n+s.text.length,0)} 字</p><p class="route"><b>讲解路线</b><br>${esc(t.route)}</p><p class="lead">读音提示：${esc(t.pronunciation)}</p>${t.segments.map((s,i)=>`<section class="segment" id="segment-${i}"><div class="segment-head"><h3>${String(i+1).padStart(2,'0')} · ${esc(s.title)}</h3><button type="button" data-segment="${i}">▶ 从这里听 ${minutes(s.start)}</button></div><p>${esc(s.text)}</p></section>`).join('')}<div class="practice"><h3>合上讲解稿，试着说</h3><ol>${t.questions.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div><details><summary>本篇提炼了哪些知识要点？</summary><ul>${t.points.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p>${esc(t.correction)}</p></details><div class="refs"><p>研究线索：<a href="${esc(t.source)}" target="_blank" rel="noopener">原视频 P${t.part}</a>。正文独立编写，未沿用视频逐句表达。</p><p>事实核对：${t.refs.map(r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a>`).join(' · ')}</p></div>`;
$('tour-content').querySelectorAll('[data-segment]').forEach(b=>b.onclick=()=>seek(Number(b.dataset.segment)));
const position=Number(stored.positions[t.id]);pendingTime=Number.isFinite(position)&&position>=0&&position<t.duration-1?position:0;
audio.src=t.audio;audio.playbackRate=Number($('speed').value);audio.load();renderNav();mark();status(pendingTime?`将从 ${minutes(pendingTime)} 继续，点击播放`:'点击播放，或选择正文中的某一段');if(auto){pendingTime=0;audio.currentTime=0;play()}}
audio.addEventListener('loadedmetadata',()=>{audio.currentTime=Math.min(pendingTime,Math.max(0,audio.duration-0.2));audio.playbackRate=Number($('speed').value);mark()});
audio.addEventListener('timeupdate',()=>{if(index<0)return;const old=segment;const end=current().segments[old+1]?.start??current().duration;if($('loop').checked&&!audio.paused&&audio.currentTime>=end-0.04){audio.currentTime=current().segments[old].start;return}mark();const second=Math.floor(audio.currentTime);if(second!==lastSave){lastSave=second;persist()}if(!audio.paused&&old!==segment)status(`正在朗读 · 第 ${segment+1} / ${current().segments.length} 段`)});
audio.addEventListener('play',()=>{userStopped=false;status(`正在朗读 · 第 ${segment+1} / ${current().segments.length} 段`)});
audio.addEventListener('pause',()=>{if(!audio.ended&&index>=0){persist();status(userStopped?'已停止，回到开头':`已暂停 · ${minutes(audio.currentTime)}`)}});
audio.addEventListener('ended',()=>{if($('loop').checked){seek(segment);return}status('本篇朗读完成');stored.positions[current().id]=0;try{localStorage.setItem(storeKey,JSON.stringify(stored))}catch{}if($('autonext').checked&&index<tours.length-1){const id=tours[index+1].id;history.replaceState(null,'','#'+id);select(id,true)}});
audio.addEventListener('error',()=>status('音频加载失败。请保留 audio 文件夹与网页的相对位置，或刷新后重试。'));
$('speed').onchange=()=>{audio.playbackRate=Number($('speed').value);persist()};
$('stop').onclick=()=>{userStopped=true;audio.pause();audio.currentTime=0;pendingTime=0;mark();persist();status('已停止，回到开头')};
$('restart').onclick=()=>seek(0);$('previous').onclick=()=>seek(segment-1);$('next').onclick=()=>seek(segment+1);
$('loop').onchange=()=>{mark();status($('loop').checked?`单段循环已开启 · 第 ${segment+1} 段`:'单段循环已关闭')};
$('print').onclick=()=>window.print();$('tour-filter').oninput=renderNav;
$('download-text').onclick=()=>{const t=current();const body=[t.title,'原创讲解稿',t.route,'',...t.segments.flatMap(s=>[s.title,s.text,'']),'事实核对',...t.refs.map(r=>r.label+' '+r.url),'参考视频 '+t.source].join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}));a.download=t.title+'-原创朗读稿.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
window.addEventListener('hashchange',()=>{select(location.hash.slice(1));$('playing-title').scrollIntoView({block:'center',behavior:'smooth'})});
window.addEventListener('pagehide',()=>{persist();audio.pause()});
if([...$('speed').options].some(o=>o.value===String(stored.speed)))$('speed').value=String(stored.speed);
$('total-count').textContent=`${tours.length} 篇原创稿`;$('total-time').textContent=`合计 ${Math.round(tours.reduce((n,t)=>n+t.duration,0)/60)} 分钟`;
select(tours.some(t=>t.id===location.hash.slice(1))?location.hash.slice(1):tours.some(t=>t.id===stored.selected)?stored.selected:tours[0].id);
})();
