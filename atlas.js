(() => {
  'use strict';

  const ns = 'http://www.w3.org/2000/svg';
  const phases = [['cause','Себебі'],['course','Барысы'],['effect','Салдары']];
  // Natural Earth 1:110m, public domain. Modern boundaries provide orientation only.
  const outline = '758,144 749,156 739,158 739,176 732,184 708,178 700,210 693,214 670,221 680,253 672,257 673,268 666,265 660,259 642,257 622,256 618,258 601,251 594,254 592,265 572,259 564,261 562,269 555,273 539,285 534,298 529,298 526,290 511,289 508,274 502,274 503,256 489,243 468,244 454,247 443,231 433,224 414,211 412,209 381,220 382,286 375,287 367,273 359,268 345,272 340,278 339,274 342,266 340,260 326,254 321,237 314,233 314,227 325,229 326,216 336,213 346,215 349,198 347,187 335,188 324,183 310,191 299,195 293,192 294,183 287,171 278,171 268,159 275,145 271,142 281,122 293,132 294,119 319,100 338,99 364,112 379,119 391,111 410,111 426,120 429,115 446,116 449,107 430,95 441,86 439,81 450,76 442,64 447,58 492,52 498,47 528,41 539,33 560,37 564,56 577,51 592,57 591,67 603,66 633,49 628,55 644,69 670,114 677,105 693,115 711,111 717,114 723,124 731,128 736,136 752,133 758,144';
  const locations = {
    'Сырдария өңірі': [['Сырдария',65.4,44.7,25]],
    'Алтай': [['Алтай',85.5,49.6,25]],
    'Талас аңғары': [['Талас аңғары',71.45,42.85,20]],
    'Шу мен Талас': [['Шу аңғары',73.7,43.4,18],['Талас аңғары',71.4,43.2,18]],
    'Жетісу': [['Жетісу',79.2,44.5,28]],
    'Торғай мен Жетісу': [['Торғай',63.5,49.6,23],['Жетісу',78.3,44.5,28]],
    'Орынбор': [['Орынбор',55.1,51.77,7]], 'Алматы': [['Алматы',76.94,43.24,7]],
    'Семей өңірі': [['Семей сынақ полигоны',78.3,50.1,16]]
  };
  const motifs = {
    yurt:'M8 72v-25l15-17 16-8h9l17 8 15 17v25z M7 47h75 M12 53h66 M35 71V55h17v16 M20 36l12 12m-3-18 12 18m11-17L42 48m22-12L53 48 M37 22v-5h14v5',
    mountains:'M4 69l24-36 11 16 18-30 27 49z M18 48l10-15 5 7m13-4 10-17 10 14 M6 75h76',
    flag:'M22 77V16m2 5c13-9 22-6 32-2 7 3 14 1 20-2v34c-11 6-20 2-26 0-12-4-20-3-27 1 M12 78h20',
    gathering:'M16 48a7 7 0 1 0 .1 0 M42 42a9 9 0 1 0 .1 0 M69 48a7 7 0 1 0 .1 0 M3 72c0-14 7-22 17-20m7 22v-8c0-12 7-18 15-18s16 7 16 19v7m7-22c13-2 20 9 20 20',
    document:'M17 13h45l10 11v53H17z M61 14v12h11 M26 35h36m-36 9h34m-34 9h24m-24 13c6-7 9 1 14-5s6 2 11 0',
    book:'M6 26q20-9 37 2 19-11 38-2v49q-20-9-38 0-18-10-37 0z M43 29v44 M12 37q12-4 23 1m-23 10q12-4 23 1m14-11q12-5 23-1m-23 12q12-4 23-1',
    city:'M6 73h78 M9 70V48h17v22m2 0V31l9-9 9 9v39m-20-36h24m1 36V43h12v27m2 0V32h13v38 M30 35h14m-9 6v5m4-5v5m-4 7v5m4-5v5',
    horizon:'M3 67q18-17 35-8t45-5 M4 73q20-11 40-5t37-2 M20 48q12-14 26 0 M14 48h38 M32 25v8m-18-2 5 6m27-6-5 6 M56 40l8-7 6 4 10-9',
    leaves:'M42 76v-37 M42 58Q12 56 11 30q26-1 31 28 M42 67q31-4 35-27-25-2-35 27 M42 42q-12-18 3-31 13 16-3 31 M12 76h62',
    trail:'M7 65l14-19 14 19m-11-18 5-6m18 12 12-19 18 24 M6 76q19-12 42-10t25-9 M9 31q15-10 29-5t30-5'
  };
  function motifFor(event) {
    if (/полигон|сынақ/i.test(event.name)) return ['horizon','document','leaves'];
    if (/Алаш|тәуелсіз/i.test(event.name)) return ['gathering','document','flag'];
    if (/Желтоқсан|1916/i.test(event.name+' '+event.date)) return ['document','gathering','book'];
    if (/хандығы|қағанат/i.test(event.name)) return ['trail','yurt','flag'];
    if (/Атлах|Орбұлақ|Томирис/i.test(event.name)) return ['mountains','gathering','horizon'];
    return ['trail','gathering','book'];
  }
  function svg(tag, attrs = {}, text) {
    const n = document.createElementNS(ns, tag);
    for (const [name, value] of Object.entries(attrs)) n.setAttribute(name, value);
    if (text) n.textContent = text;
    return n;
  }
  function html(tag, cls, text) {
    const n=document.createElement(tag);
    if(cls) n.className=cls;
    if(text) n.textContent=text;
    return n;
  }
  function style() {
    if(document.getElementById('hv-atlas-style')) return;
    const el=html('style');el.id='hv-atlas-style';
    el.textContent=`
      .hv-atlas {border:1px solid #dfdaca;border-radius:14px;overflow:hidden;background:#fffdf7;color:#263d35;font-family:var(--sans,'Segoe UI',sans-serif)}
      .hv-atlas svg{display:block;width:100%;height:auto;background:#f1ebda}
      .hv-atlas svg text{font-family:var(--sans,'Segoe UI',sans-serif)}
      .hv-atlas-box{padding:clamp(12px,2vw,22px)}
      .hv-atlas .hv-atlas-stages,.hv-atlas-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
      .hv-atlas button{font:600 14px/1.25 var(--sans,'Segoe UI',sans-serif);cursor:pointer;border-radius:7px;border:1px solid #d5d7c9;background:#fffefa;color:#284138;min-height:40px;padding:8px 12px}
      .hv-atlas button:focus-visible{outline:3px solid #aa603b;outline-offset:2px}.hv-atlas button[aria-pressed=true]{background:#e7ecdf;border-color:#829580}.hv-atlas button:disabled{opacity:.45;cursor:default}
      .hv-atlas p{margin:12px 0;line-height:1.55;font-size:16px;color:#33473d}.hv-atlas-actions .hv-atlas-play{background:#244538;color:#fff;border-color:#244538}
      .hv-atlas small{display:block;margin-top:9px;color:#62675c;font-size:12px}
      @media(prefers-reduced-motion:no-preference){.hv-atlas-vignette{animation:hv-atlas-rise .5s ease-out}.hv-atlas-halo{animation:hv-atlas-glow 3.4s ease-in-out infinite alternate}@keyframes hv-atlas-rise{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}@keyframes hv-atlas-glow{from{opacity:.14}to{opacity:.38}}}
    `;document.head.append(el);
  }
  function scene(event, stage) {
    const marks=locations[event.place];
    const view=svg('svg',{viewBox:'0 0 800 326',role:'img','aria-label':marks?event.place+' орналасқан өңір және оқиғаның '+phases[stage][1].toLowerCase():'Оқиғаның уақыт желісі'});
    for(let x=0;x<801;x+=32)view.append(svg('path',{d:'M'+x+' 0v326',stroke:'#d9d4c4',opacity:'.52'}));
    for(let y=0;y<327;y+=32)view.append(svg('path',{d:'M0 '+y+'h800',stroke:'#d9d4c4',opacity:'.52'}));
    if(marks) {
      view.append(svg('polygon',{points:outline,fill:'#dae0cb',stroke:'#7b8b73','stroke-width':2,'stroke-linejoin':'round'}));
      view.append(svg('text',{x:520,y:169,fill:'#67775f','text-anchor':'middle','letter-spacing':3,'font-weight':700,'font-size':13},'ҚАЗАҚСТАН'));
      for(const [label,lon,lat,r] of marks) {
        const x=lon*12-290,y=1030-lat*18;
        const g=svg('g');g.append(svg('title',{},label));
        g.append(svg('circle',{cx:x,cy:y,r:r+3,fill:'#a05532',opacity:.24,class:'hv-atlas-halo'}));
        g.append(svg('circle',{cx:x,cy:y,r:Math.max(5,r*.28),fill:'#9c5034',stroke:'#fff5da','stroke-width':2}));view.append(g);
      }
      view.append(svg('text',{x:775,y:312,'text-anchor':'end','font-size':13,fill:'#656958'},'Қазіргі шекара · өңір шамамен белгіленген'));
    } else {
      view.append(svg('path',{d:'M292 161H730',stroke:'#91a18a','stroke-width':3}));
      phases.forEach((phase,n)=>{
        const x=311+n*192;
        view.append(svg('circle',{cx:x,cy:161,r:stage===n?12:6,fill:stage===n?'#9b4c30':'#7c8d76'}),svg('text',{x,y:197,'text-anchor':'middle','font-size':17,fill:'#415343'},phase[1]));
      });
    }
    const motif=svg('g',{class:'hv-atlas-vignette'});
    motif.append(svg('rect',{x:14,y:14,width:231,height:298,rx:6,fill:'#fcf8ea',stroke:'#cfc6ad'}));
    motif.append(svg('text',{x:130,y:52,'text-anchor':'middle',fill:'#955037','font-size':15,'font-weight':700},phaseDate(event)));
    motif.append(svg('circle',{cx:130,cy:143,r:65,fill:['#e5e5d1','#eadbc5','#dbe6d9'][stage]}));
    motif.append(svg('path',{d:motifs[motifFor(event)[stage]],transform:'translate(80 91) scale(1.17)',fill:'none',stroke:'#475d4d','stroke-width':2.2,'stroke-linejoin':'round','stroke-linecap':'round'}));
    motif.append(svg('text',{x:130,y:241,'text-anchor':'middle',fill:'#2e473a','font-size':23,'font-weight':700},event.place || event.era || 'Уақыт желісі'));
    motif.append(svg('text',{x:130,y:275,'text-anchor':'middle',fill:'#696e61','font-size':16},phases[stage][1]));view.append(motif);return view;
  }
  function phaseDate(event) {return String(event.date || event.era || '').slice(0,28);}
  let active=null;
  function stop() {
    if(!active)return;
    active.cancel();active=null;
  }
  function render(container,event) {
    stop();style();
    const panel=html('section','hv-atlas'),visual=html('div'),box=html('div','hv-atlas-box');
    const buttons=html('div','hv-atlas-stages'),caption=html('p'),actions=html('div','hv-atlas-actions');
    const play=html('button','hv-atlas-play'),status=html('small');
    play.type='button'; status.setAttribute('role','status');caption.setAttribute('aria-live','polite');
    panel.setAttribute('aria-label',event.name+' — суретті көрсетілім');
    let stage=0,audio=null,voice=null,version=0,playing=false,ended=false;
    function label(){play.textContent=playing?'Кідірту':ended?'Қайта ойнату':'Дыбыспен ойнату';}
    function silence(){
      version++;
      if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio=null;}
      if(voice){voice.onend=null;voice.onerror=null;window.speechSynthesis?.cancel();voice=null;}
    }
    function narrate(){
      const seq=version;
      const valid=()=>playing&&seq===version&&panel.isConnected;
      function finish(){
        if(!valid())return;
        if(stage<2){stage++;update();}
        else{playing=false;ended=true;label();}
      }
      function device(){
        if(!valid())return;
        const kazakh=window.speechSynthesis?.getVoices().find(v=>/^kk([-_]|$)/i.test(v.lang));
        if(!kazakh){playing=false;label();status.textContent='Дыбысты жүктеу мүмкін болмады. Көріністі жоғарыдағы батырмалармен ауыстырыңыз.';return;}
        voice=new SpeechSynthesisUtterance(caption.textContent);voice.voice=kazakh;voice.lang='kk-KZ';voice.onend=finish;
        voice.onerror=()=>{if(valid()){playing=false;label();status.textContent='Құрылғы дыбысты ойната алмады.';}};window.speechSynthesis.speak(voice);
      }
      if(!/^[a-z0-9_-]{1,80}$/i.test(event.id||'')){device();return;}
      const clip=new Audio('atlas-audio/'+encodeURIComponent(event.id)+'-'+phases[stage][0]+'.mp3');audio=clip;
      function failed(){if(audio===clip&&valid()){audio=null;device();}}
      clip.onended=finish;clip.onerror=failed;clip.play().catch(failed);
    }
    const steps=phases.map(([field,title],i)=>{
      const b=html('button','',title);b.type='button';buttons.append(b);
      b.onclick=()=>{stage=i;ended=false;update();};return b;
    });
    function update(){
      silence();visual.replaceChildren(scene(event,stage));caption.textContent=event[phases[stage][0]]||'';
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stage)));status.textContent='';label();
      if(playing)narrate();
    }
    play.onclick=()=>{if(playing){silence();playing=false;label();return;}playing=true;if(ended){stage=0;ended=false;}update();};
    actions.append(play);box.append(buttons,caption,actions,status);panel.append(visual,box);container.replaceChildren(panel);
    const observer=new MutationObserver(()=>{if(!panel.isConnected && active?.panel===panel)stop();});
    observer.observe(document.body,{subtree:true,childList:true});
    active={panel,cancel(){playing=false;silence();label();observer.disconnect();}};
    update();return panel;
  }
  window.addEventListener('pagehide',stop);
  window.HistoryAtlas={render,stop};
})();
