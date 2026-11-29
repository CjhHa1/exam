// 只填充主站尚无记录的题目；保留旧存储，避免重复迁移覆盖新进度。
if (!state.gapMigrated) {
  try {
    const old = JSON.parse(localStorage.getItem('guide-beijing-gap-2026') || '{}');
    for (const q of GAP_BANK) {
      const entry = old?.[q.id];
      if (!entry || typeof entry.correct !== 'boolean' || state.performance[q.id]) continue;
      const day = typeof entry.at === 'string' ? entry.at.slice(0,10) : Engine.date();
      state.performance[q.id] = { correct: entry.correct, day, attempts: 1 };
      if (!entry.correct && !state.wrong[q.id]) state.wrong[q.id] = { day, due: Engine.date(), count: 1, streak: 0 };
    }
    state.gapMigrated = true;
    save();
  } catch { /* 旧数据不可读时保留原存储，主站仍可使用。 */ }
}
const navBeforeMerge = nav;
nav = function () {
  navBeforeMerge();
  $('#nav').insertAdjacentHTML('beforeend', `<button class="${page==='gap'?'active':''}" onclick="go('gap')">笔试补漏</button><a href="read-aloud.html" style="padding:10px">原创导游词 · 朗读</a>`);
};
const goBeforeMerge = go;
go = function (p) {
  if (p === 'gap') { page=p; nav(); gapHome(); window.scrollTo(0,0); }
  else goBeforeMerge(p);
};
function gapHome() {
  const done=GAP_BANK.filter(q=>state.performance[q.id]).length;
  const units=[...new Set(GAP_BANK.map(q=>q.unit))];
  $('#app').innerHTML=`<section class="card"><h2>笔试补漏 · 已并入统一题库</h2><p>99 道原创模拟题 · 19 个专题 · 已练 ${done} 题。每日练习、分章学习与错题复习共用进度。原补漏页的本浏览器记录自动迁入。</p><div class="row"><button class="primary" onclick="gapStart('unseen')">只练未做题</button><button onclick="gapStart('wrong')">补漏错题</button><button onclick="gapStart('all')">全部 99 题</button><button onclick="gapStart('quick')">随机 30 题</button></div><p class="muted">保留原补漏题与解析，未进行新的逐题事实核验。补漏题不加入固定双卷模考。</p></section><div class="grid">${units.map(id=>{const qs=GAP_BANK.filter(q=>q.unit===id);return `<section class="card"><h3>${esc(qs[0].group)}</h3><p>${qs.filter(q=>state.performance[q.id]).length} / ${qs.length} 题已练</p><button onclick="gapStart('unit','${id}')">练这个专题</button><button onclick="lesson('${id}')">阅读与学习</button></section>`}).join('')}</div>`;
}
function gapStart(mode,unit) {
  let qs=GAP_BANK.filter(q=>mode==='unseen'?!state.performance[q.id]:mode==='wrong'?!!state.wrong[q.id]:mode==='unit'?q.unit===unit:true);
  if(mode==='quick') qs=Engine.shuffle(qs).slice(0,30);
  start(qs,'practice','笔试补漏');
}
// 阅读型章节也提供统一题库入口。
const readBeforeMerge=readArticle;
readArticle=function(id,resume=false){
  readBeforeMerge(id,resume);
  const qs=unitQuestions(id);
  if(qs.length) $('.reader').insertAdjacentHTML('beforeend',`<section class="reading-section"><h3>读完练习</h3><button onclick="start(unitQuestions('${id}'),'chapter','章节巩固')">练习本章 ${qs.length} 题</button></section>`);
};
const oralBeforeMerge=oral;
oral=function(){oralBeforeMerge();$('#app').insertAdjacentHTML('afterbegin','<section class="card"><h2>导游词朗读</h2><p>11 篇原创导游词与普通话音频，支持分段播放、调速和断点续听。</p><a href="read-aloud.html">进入原创朗读页 →</a></section>')};
