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
// 主导航按学习任务分组；保留原页面和学习记录。
nav = function () {
  const groups = [
    {id:'home',title:'今日练习',pages:[['home','今日练习']]},
    {id:'learn',title:'知识学习',pages:[['learn','章节学习'],['knowledge','考点索引'],['reading','阅读笔记'],['resources','教材资料'],['sources','核验依据']]},
    {id:'mock',title:'笔试训练',pages:[['mock','模拟考试'],['past','历年题'],['gap','专项补漏']]},
    {id:'wrong',title:'错题复习',pages:[['wrong','错题与不熟悉']]},
    {id:'oral',title:'面试备考',pages:[['oral','面试备考']]}
  ];
  const current=groups.find(g=>g.pages.some(([id])=>id===page));
  $('#nav').setAttribute('aria-label','主导航');
  $('#nav').innerHTML='<div class="main-nav">'+groups.map(g=>`<button ${current===g?'class="active" aria-current="page"':''} onclick="go('${g.id}')">${g.title}</button>`).join('')+'<a class="nav-link" href="read-aloud.html">导游词朗读</a></div>'+(current?.pages.length>1?'<div class="section-nav" role="group" aria-label="'+current.title+'栏目">'+current.pages.map(([id,title])=>`<button ${page===id?'class="active" aria-current="page"':''} onclick="go('${id}')">${title}</button>`).join('')+'</div>':'');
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
oral=function(){
  oralBeforeMerge();
  $('#app').insertAdjacentHTML('afterbegin',`<section class="card"><h2>面试备考</h2><p>先熟悉讲解与口答，再听读练习；下方可随机抽题计时。</p><div class="grid"><a class="entry-link" href="interview.html"><strong>背诵范本与口答题 →</strong><span>六篇景区范本、游览路线与面试问答</span></a><a class="entry-link" href="read-aloud.html"><strong>导游词朗读 →</strong><span>11 篇原创讲解 · 分段播放、调速与续听</span></a></div></section>`);
};
