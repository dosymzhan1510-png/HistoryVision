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
      const term=el('query').value.trim();
      if(term)empty.append(button('«'+term+'» тақырыбын интернеттен іздеу','primary',()=>searchBeyond(term)));
      empty.append(button('Барлық оқиғаны көру','related',clearFilters));
      el('topics').append(empty);
    }
  }
  function cancelRequest() { request?.abort(); request = null; }
  function closeLesson() {
    cancelRequest();
    window.speechSynthesis?.cancel();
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
  let onlineTerm='';
  async function searchBeyond(term) {
    closeLesson();stopComparison();onlineTerm=term;
    request=new AbortController();
    const signal=request.signal;
    el('result').hidden=false;
    el('resultTitle').textContent=term;
    el('status').textContent='Қазақша дерек ізделуде…';
    el('result').scrollIntoView({block:'start'});
    const panel=el('media');
    const film=node('div','film'), articles=node('div','online-articles'), actions=node('div','more-videos');
    panel.append(film,articles,actions);
    const wiki=new URL('https://kk.wikipedia.org/w/api.php');
    wiki.search=new URLSearchParams({origin:'*',action:'query',format:'json',formatversion:'2',generator:'search',gsrsearch:term,gsrnamespace:'0',gsrlimit:'8',prop:'extracts|pageimages|info|categories',inprop:'url',exintro:'1',explaintext:'1',exchars:'1500',exlimit:'max',pithumbsize:'600',pilimit:'max',cllimit:'50'});
    function external(label,url){const link=node('a','source-link',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';return link;}
    const yt='https://www.youtube.com/results?search_query='+encodeURIComponent(term+' Қазақстан тарихы қазақша');
    actions.append(external('YouTube-та осы тақырыпты іздеу ↗',yt));
    if(!key)actions.append(button('Сайт ішінде видео іздеуді қосу','related',settings));
    if(/^кенесары(?: қасымұлы)?(?:(?: бастаған)? (?:ұлт[- ]азаттық )?(?:көтеріліс[і]?|қозғалыс[ы]?))?$/iu.test(term)){
      showPlayer(film,{id:'2TaBbXs0tpA',title:'Кенесары Қасымұлы бастаған ұлт-азаттық көтеріліс',channel:'YouTube'});
    }
    const videoSearch=key?window.HistoryYouTube.search(term,key,signal).then(videos=>{
      if(signal.aborted||!videos.length)return;
      showPlayer(film,videos[0]);
      for(const item of videos.slice(1))actions.append(button(item.title,'related',()=>showPlayer(film,item)));
    }).catch(error=>{if(!signal.aborted)actions.append(node('p','',error.message));}):null;
    const scope=/қазақ|жоңғар|желтоқсан|жетісу|алаш|алты[нн] орда|оғыз|қыпшақ|түркістан|торғай|сырдария|орынбор|жеті жарғы|түрік қағанат|абылай|бөкей|кенесары|отыpар|отырар/iu;
    const words=normalize(term).split(' ').filter(Boolean);
    async function lookup(url){
      const response=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
      if(!response.ok)throw Error();
      const data=await response.json();if(data.error)throw Error();
      return (data.query?.pages||[]).sort((a,b)=>a.index-b.index).filter(page=>{
        const context=[page.title,page.extract,...(page.categories||[]).map(c=>c.title)].join(' ');
        const content=normalize(context);
        return page.extract && scope.test(context) && words.every(w=>content.includes(w.length>5?w.slice(0,-2):w));
      });
    }
    try {
      let pages=await lookup(wiki);
      if(!pages.length && !signal.aborted){wiki.searchParams.set('gsrsearch',term+' Қазақстан');pages=await lookup(wiki);}
      if(signal.aborted)return;
      el('status').textContent=pages.length?'Қазақша Уикипедиядан табылған материалдар':'Осы атаумен Қазақстан тарихына қатысты мақала табылмады. Жылын, тұлғаның есімін немесе басқа атауын енгізіп көр.';
      for(const page of pages.slice(0,4)){
        const card=node('article','study');
        card.append(node('h3','',page.title));
        if(page.thumbnail?.source?.startsWith('https://upload.wikimedia.org/')){
          const pic=node('img');pic.src=page.thumbnail.source;pic.alt=page.title;pic.loading='lazy';pic.style.cssText='max-width:100%;max-height:220px;object-fit:contain;border-radius:8px';card.append(pic);
        }
        const text=node('p','study-text',page.extract);
        const sentences=page.extract.match(/[^.!?]+(?:[.!?]+|$)/gu)?.map(s=>s.trim()).filter(Boolean)||[];
        card.append(text);
        if(sentences.length>1){
          let position=-1;
          const step=button('Қадамдап оқу','related',()=>{
            window.speechSynthesis?.cancel();
            position=(position+1)%(sentences.length+1);
            if(position===sentences.length){position=-1;text.textContent=page.extract;step.textContent='Қадамдап оқу';}
            else{text.textContent=sentences[position];step.textContent=position===sentences.length-1?'Толық мәтінге оралу':'Келесі үзінді · '+(position+1)+'/'+sentences.length;}
          });
          card.append(step);
        }
        if(window.speechSynthesis)card.append(button('Үзіндіні тыңдау','related',()=>{
          const voice=speechSynthesis.getVoices().find(v=>/^kk(?:-|$)/i.test(v.lang));
          if(!voice){el('status').textContent='Осы құрылғыда қазақша дауыс қолжетімсіз. Үзіндіні қадамдап оқуға болады.';return;}
          speechSynthesis.cancel();const spoken=new SpeechSynthesisUtterance(text.textContent);spoken.voice=voice;spoken.lang='kk-KZ';speechSynthesis.speak(spoken);
        }));
        card.append(external('Қазақша Уикипедия · Толық мақала ↗','https://kk.wikipedia.org/?curid='+page.pageid));
        articles.append(card);
      }
    } catch {if(!signal.aborted)el('status').textContent='Уикипедиямен байланыс орнамады. Іздеуді қайта баста немесе төмендегі сілтемені аш.';}
    if(!signal.aborted)actions.append(external('Уикипедияда іздеу ↗','https://kk.wikipedia.org/wiki/Special:Search?search='+encodeURIComponent(term)));
    await videoSearch;
  }
  function settings(){el('key').value=key;el('config').showModal();}
  el('settings').onclick = settings;
  el('keyform').onsubmit = e => {
    e.preventDefault();key=el('key').value.trim();
    try {sessionStorage.setItem('hv.youtube',key);} catch {}
    el('config').close();
    if(active && key)el('media').querySelector('.more-videos button').click();
    else if(onlineTerm && key && !el('result').hidden)searchBeyond(onlineTerm);
  };
  el('closeResult').onclick = ()=>{closeLesson();el('query').focus();};
  el('query').addEventListener('input',()=>{if(!el('result').hidden)closeLesson();refresh();});
  el('search').onsubmit = e => {
    e.preventDefault();
    const chosen = matches();
    const term=el('query').value.trim();
    if(!term)return;
    if(!chosen.length){searchBeyond(term);return;}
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
