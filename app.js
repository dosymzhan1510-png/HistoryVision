(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const events = window.HISTORY_EVENTS;
  const stages = [['Себебі','cause'], ['Барысы','course'], ['Салдары','effect']];
  const all = 'Барлығы';
  const eras = [all,'Ежелгі дәуір','Орта ғасыр','Хандық дәуір','ХХ ғасыр','Тәуелсіздік'];
  const timeline = [...events].sort((a,b)=>eras.indexOf(a.era)-eras.indexOf(b.era) || parseInt(a.date,10)-parseInt(b.date,10));
  let era = all, active = null, request = null, key = '';
  try { key = sessionStorage.getItem('hv.youtube') || ''; } catch {}

  function node(tag, className, text) {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text != null) result.textContent = text;
    return result;
  }
  function button(label, style, action) {
    const item = node('button', style, label);
    item.type = 'button';
    item.addEventListener('click', action);
    return item;
  }
  const normalize = value => value.toLocaleLowerCase('kk').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  function matches() {
    const words = normalize(el('query').value).split(' ').filter(Boolean);
    return timeline.filter(event => {
      const text = normalize([event.name,event.date,event.place,event.era,...event.aliases].join(' '));
      return (era === all || event.era === era) && words.every(word => text.includes(word));
    });
  }
  function clearFilters() {
    el('query').value = '';
    era = all;
    refresh();
    el('query').focus();
  }
  function refresh() {
    const chosen = matches();
    el('count').textContent = chosen.length + ' оқиға';
    el('eras').replaceChildren(...eras.map(value => {
      const filter = button(value, 'era-filter', () => { era = value; refresh(); el('eras').children[eras.indexOf(value)].focus(); });
      filter.setAttribute('aria-pressed', String(value === era));
      return filter;
    }));
    el('topics').replaceChildren(...chosen.map(event => {
      const card = button('', 'event-card', () => openLesson(event));
      const cover = node('img','event-cover');
      cover.loading = 'lazy';cover.alt = '';cover.src = 'https://i.ytimg.com/vi/' + event.id + '/hqdefault.jpg';
      cover.onerror = () => { cover.onerror = null; cover.src = 'hero.jpg'; };
      const info = node('span','event-info');
      info.append(node('span','event-date',event.date),node('span','event-era',event.era),node('strong','event-name',event.name),node('span','event-place',event.place));
      card.append(cover,info);
      return card;
    }));
    if (!chosen.length) {
      const empty = node('div','empty-state');
      empty.append(node('p','', 'Бұл сұрауға сәйкес оқиға әзірге каталогта жоқ.'),button('Барлық оқиғаны көру','related',clearFilters));
      el('topics').append(empty);
    }
  }
  function cancelRequest() { request?.abort(); request = null; }
  function closeLesson() {
    cancelRequest();
    window.HistoryAtlas?.stop?.();
    el('media').replaceChildren();el('result').hidden = true;active = null;
    if(location.hash.startsWith('#video=')) history.replaceState(null,'',location.pathname + location.search);
  }
  function showPlayer(host, video) {
    const frame = node('iframe','player');
    frame.title = video.title;
    frame.allowFullscreen = true;frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + video.id + '?hl=kk&rel=0';
    const external = node('a','source-link','YouTube-та ашу ↗');
    external.href = 'https://www.youtube.com/watch?v=' + video.id;
    external.target = '_blank'; external.rel = 'noopener noreferrer';
    host.replaceChildren(frame,node('p','video-caption',video.title + ' · ' + video.channel),external);
  }
  function openLesson(event) {
    closeLesson();active = event;
    el('result').hidden = false;el('resultTitle').textContent = event.name;
    el('status').textContent = [event.date,event.place,event.era].join('  ·  ');
    history.replaceState(null,'','#video='+event.id);
    const media = el('media');
    const layout = node('div','lesson-layout');
    const film = node('div','film');showPlayer(film,event);
    const study = node('section','study');
    const steps = node('div','study-steps');
    const description = node('p','study-text');
    description.setAttribute('aria-live','polite');
    function selectStage(i) {
      description.textContent = event[stages[i][1]];
      [...steps.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
    }
    stages.forEach(([label],i)=>steps.append(button(label,'',()=>selectStage(i))));
    selectStage(0);
    study.append(node('h3','','Оқиғаны үш қадаммен түсін'),steps,description);
    const atlas = node('div','atlas');
    const extras = node('div','more-videos');
    const response = node('p','');response.setAttribute('role','status');
    const results = node('div','');
    const more = button('Қосымша бейнесабақ іздеу','related',async () => {
      if (!key) { settings();return; }
      cancelRequest();request = new AbortController();
      const {signal} = request;
      more.disabled = true;response.textContent = 'YouTube-тан ізделуде…';results.replaceChildren();
      try {
        const videos = (await window.HistoryYouTube.search(event.name,key,signal)).filter(item=>item.id!==event.id);
        if(signal.aborted)return;
        response.textContent = videos.length ? 'Осы тақырыпқа қосымша бейнесабақтар' : 'Қосымша сәйкес бейнесабақ табылмады.';
        for (const video of videos) results.append(button(video.title,'related',()=>{showPlayer(film,video);film.scrollIntoView({block:'center'});}));
      } catch(error) { if(!signal.aborted) response.textContent = error.message; }
      finally {more.disabled = false;}
    });
    extras.append(more,response,results);
    layout.append(film,study);media.append(layout,atlas,extras);
    window.HistoryAtlas.render(atlas,event);
    const position = timeline.indexOf(event);
    const next = timeline[position+1];
    const previous = timeline[position-1];
    const nav = node('nav','time-navigation');
    nav.setAttribute('aria-label','Уақыт желісі бойынша өту');
    if(previous) nav.append(button('← '+previous.date+' · '+previous.name,'related',()=>openLesson(previous)));
    if(next) nav.append(button(next.date+' · '+next.name+' →','related',()=>openLesson(next)));
    media.append(nav);
    el('result').scrollIntoView({block:'start'});
  }
  function settings(){el('key').value=key;el('config').showModal();}
  el('settings').onclick = settings;
  el('keyform').onsubmit = e => {
    e.preventDefault();key=el('key').value.trim();
    try {sessionStorage.setItem('hv.youtube',key);} catch {}
    el('config').close();
    if(active && key)el('media').querySelector('.more-videos button').click();
  };
  el('closeResult').onclick = ()=>{closeLesson();el('query').focus();};
  el('query').addEventListener('input',()=>{if(active)closeLesson();refresh();});
  el('search').onsubmit = e => {
    e.preventDefault();
    const chosen = matches();
    if(chosen.length===1)openLesson(chosen[0]);
    else {
      const exact = chosen.find(event => normalize(event.name)===normalize(el('query').value));
      if(exact)openLesson(exact);
      else {closeLesson();refresh();el('topics').scrollIntoView({block:'center'});el('topics').querySelector('button')?.focus({preventScroll:true});}
    }
  };
  refresh();
  const defaultPair = [events.find(e=>e.date==='1916'),events.find(e=>e.date==='1986')];
  const pair = defaultPair.map((event,i)=>event || timeline[i]);
  const selectors = [], summaries = [];
  const listen = el('compare-audio');
  let phase = 0, clip = null, playback = 0;
  function stopComparison() {
    playback++;
    if(clip){clip.pause();clip=null;}
    listen.textContent='▶ Екеуін тыңдау';
    el('compare-message').textContent='';
  }
  function renderComparison() {
    stopComparison();
    pair.forEach((event,i)=>{
      selectors[i].value=event.id;
      for(const option of selectors[i].options) option.disabled=option.value===pair[1-i].id;
      const lesson=button('Бейнесабақты ашу ↗','compare-link',()=>{stopComparison();openLesson(event);});
      summaries[i].replaceChildren(node('small','',event.date+' · '+event.place),node('h3','',event.name),node('p','',event[stages[phase][1]]),lesson);
    });
    [...el('compare-stages').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)));
  }
  pair.forEach((event,i)=>{
    const field=node('label','',i===0?'Бірінші оқиға':'Екінші оқиға');
    const select=node('select');
    for(const item of timeline)select.add(new Option(item.name,item.id));
    select.onchange=()=>{pair[i]=events.find(item=>item.id===select.value);renderComparison();};
    selectors.push(select);field.append(select);el('compare-pair').append(field);
    const summary=node('article','');summaries.push(summary);el('compare-notes').append(summary);
  });
  stages.forEach(([name],i)=>el('compare-stages').append(button(name,'',()=>{phase=i;renderComparison();})));
  listen.onclick=()=>{
    if(clip){stopComparison();return;}
    window.HistoryAtlas?.stop?.();
    const run=++playback;
    function play(i){
      if(run!==playback)return;
      if(i===pair.length){stopComparison();return;}
      const event=pair[i];
      clip=new Audio('atlas-audio/'+event.id+'-'+stages[phase][1]+'.mp3');
      listen.textContent='■ Тоқтату';
      el('compare-message').textContent='Тыңдап отырсың: '+event.name+' · '+stages[phase][0];
      clip.onended=()=>play(i+1);
      clip.play().catch(()=>{if(run===playback){stopComparison();el('compare-message').textContent='Дыбыс ашылмады. Қайта тыңдап көр.';}});
    }
    play(0);
  };
  window.addEventListener('pagehide',stopComparison);
  renderComparison();
  const linked = events.find(event=>location.hash==='#video='+event.id);
  if(linked)openLesson(linked);
})();
