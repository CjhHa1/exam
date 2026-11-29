(() => {
  const articles=[...document.querySelectorAll('article.script')];
  const panel=document.createElement('section');
  panel.className='read-controls';
  panel.innerHTML=`<h2>导游词朗读</h2><p>朗读本站现有六篇范本。选择段落可从该段开始跟读。</p><div class="read-row"><label>景点 <select id="read-site"></select></label><label>语速 <select id="read-rate"><option value="0.7">0.7 倍</option><option value="0.85">0.85 倍</option><option value="1" selected>1 倍</option><option value="1.15">1.15 倍</option><option value="1.3">1.3 倍</option></select></label><label>声音 <select id="read-voice"><option value="">系统中文声音</option></select></label></div><div class="read-row"><button id="read-play">开始朗读</button><button id="read-pause" disabled>暂停</button><button id="read-stop" disabled>停止</button><button id="read-prev">上一段</button><button id="read-next">下一段</button><label><input type="checkbox" id="read-loop"> 单段循环</label></div><p id="read-status" role="status" aria-live="polite">待开始</p><small>使用设备语音，声音与离线可用性取决于浏览器及系统。</small>`;
  document.querySelector('main').prepend(panel);
  const get=id=>document.getElementById('read-'+id), synth=window.speechSynthesis;
  articles.forEach((a,i)=>{const option=document.createElement('option');option.value=i;option.textContent=a.querySelector('h2').textContent;get('site').append(option)});
  let current=0, playing=false, paused=false, generation=0, voiceList=[], utterance;
  const paragraphs=()=>[...articles[Number(get('site').value)].querySelectorAll('.speech p')];
  const status=t=>get('status').textContent=t;
  const clear=()=>document.querySelectorAll('.reading-active').forEach(p=>p.classList.remove('reading-active'));
  function buttons(){get('pause').disabled=!playing;get('stop').disabled=!playing;get('pause').textContent=paused?'继续':'暂停'}
  function stop(){generation++;playing=false;paused=false;synth?.cancel();clear();buttons()}
  function speak(){
    if(!synth)return;
    generation++;const run=generation;synth.cancel();paused=false;playing=true;buttons();
    const ps=paragraphs();if(current>=ps.length){stop();current=0;status('本篇朗读完成');return}
    clear();ps[current].classList.add('reading-active');
    const text=ps[current].textContent;
    // 长段按句分块，避免部分浏览器的长语音截断。
    const chunks=text.match(/[^。！？；]+[。！？；]?/g)||[text];let part=0;
    status(`${articles[Number(get('site').value)].querySelector('h2').textContent} · 第 ${current+1} / ${ps.length} 段`);
    function nextChunk(){
      if(run!==generation)return;
      if(part>=chunks.length){if(!get('loop').checked)current++;speak();return}
      utterance=new SpeechSynthesisUtterance(chunks[part++]);utterance.lang='zh-CN';utterance.rate=Number(get('rate').value);
      const voice=voiceList.find(v=>v.voiceURI===get('voice').value);if(voice)utterance.voice=voice;
      utterance.onend=nextChunk;
      utterance.onerror=e=>{if(run!==generation)return;stop();status('语音播放失败，请重新开始或更换系统声音。')};
      synth.speak(utterance);
    }
    nextChunk();
  }
  articles.forEach((a,ai)=>a.querySelectorAll('.speech p').forEach((p,pi)=>{
    const b=document.createElement('button');b.className='paragraph-play';b.textContent=`朗读第 ${pi+1} 段`;b.addEventListener('click',()=>{stop();get('site').value=ai;current=pi;speak()});p.before(b);
  }));
  get('play').onclick=()=>speak();get('stop').onclick=()=>{stop();status('已停止')};
  get('pause').onclick=()=>{if(paused){synth.resume();paused=false}else{synth.pause();paused=true}buttons();status(paused?'已暂停':`继续朗读 · 第 ${current+1} 段`)};
  get('site').onchange=()=>{stop();current=0;status('已切换景点，点击开始朗读')};
  for(const [id,step] of [['prev',-1],['next',1]])get(id).onclick=()=>{const active=playing;stop();current=Math.max(0,Math.min(paragraphs().length-1,current+step));if(active)speak();else status(`已选第 ${current+1} 段，点击开始朗读`)};
  for(const id of ['rate','voice'])get(id).onchange=()=>{if(playing)speak()};
  function voices(){const selected=get('voice').value;voiceList=synth.getVoices().filter(v=>/^zh|cmn/i.test(v.lang));get('voice').replaceChildren(new Option('系统中文声音',''),...voiceList.map(v=>new Option(v.name+' · '+v.lang,v.voiceURI)));get('voice').value=selected}
  if(synth&&window.SpeechSynthesisUtterance){voices();synth.addEventListener('voiceschanged',voices);window.addEventListener('pagehide',stop)}else{panel.querySelectorAll('button,select,input').forEach(e=>e.disabled=true);document.querySelectorAll('.paragraph-play').forEach(e=>e.disabled=true);status('当前浏览器不支持语音朗读，请使用支持语音合成的浏览器。正文仍可阅读。')}
})();
