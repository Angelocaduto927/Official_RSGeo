'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const media = name => 'media/' + name + '.webp';
function select(group, index) {
  all(group+' button').forEach((b,i)=>b.setAttribute('aria-pressed', i===index));
}
function tabs(group, render) {
  const choose=i=>{ select(group,i); render(i); };
  all(group+' button').forEach((button,i)=>button.onclick=()=>choose(i));
  choose(0);
}
function panels(id, rows) {
  const el=$(id);
  el.replaceChildren(...rows.map(([name,caption])=>{
    const box=document.createElement('div'),img=new Image(),text=document.createElement('span');
    img.alt=caption;
    img.loading='lazy';
    img.src=media(name);
    text.textContent=caption;
    box.append(img,text);
    return box;
  }));
}
function group(prefix, labels) {
  return Object.entries(labels).map(([key,value])=>[prefix+'-'+key,value]);
}
// Figure 1a. Rectangles in a 1000-unit square, relative to each original synthetic panel.
// The first rectangle in each row is the road, rotated 21 degrees about its center.
const boxes=[[[48.81, 325.7, 791.29, 208.39], [1.23, 623.51, 339.65, 374.93], [580.85, 722.78, 416.77, 279.35], [580.85, 3.69, 416.77, 308.89]],
  [[32.82, 297.4, 791.29, 234.64], [0.41, 623.1, 339.65, 374.93], [582.9, 722.78, 416.77, 279.35], [582.9, 4.1, 416.77, 260.89]],
  [[16.82, 312.17, 791.29, 229.31], [6.15, 623.1, 339.65, 374.93], [583.31, 722.78, 416.77, 279.35], [583.31, 4.1, 416.77, 308.89]]];
function annotate(panel,i){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 1000 1000');
  svg.setAttribute('aria-hidden','true');
  boxes[i].forEach(([x,y,width,height],n)=>{
    const rect=document.createElementNS(svg.namespaceURI,'rect');
    for(const [key,value] of Object.entries({x,y,width,height}))rect.setAttribute(key,value);
    if(n===0)rect.setAttribute('transform','rotate(21 '+(x+width/2)+' '+(y+height/2)+')');
    svg.append(rect);
  });
  panel.append(svg);
}
$('#regions').onchange=e=>$('#shift').classList.toggle('annotated',e.target.checked);
const orientations=['Original','Shift 1','Shift 2'];
const shifts=orientations.map((label,i)=>{
  const row=document.createElement('div');
  row.className='trio';
  row.id='angle'+i;
  row.setAttribute('role','group');
  row.setAttribute('aria-label',label);
  $('#shift').append(row);
  panels('#'+row.id,group('shift-'+(i+1),{ground:'Ground panorama',synthetic:'Synthetic view',retrieval:'Top satellite retrieval'}));
  row.querySelectorAll('img').forEach(img=>{
    img.parentElement.dataset.label=label;
    img.alt=label+' · '+img.alt;
    img.loading=i?'lazy':'eager';
  });
  annotate(row.children[1],i);
  return row;
});
tabs('#shifts',i=>{
  shifts.forEach((row,n)=>row.hidden=i!==3&&i!==n);
  $('#shift').classList.toggle('compare',i===3);
  $('#outcome').textContent='Figure 1a. '+[
    'The original panorama retrieves the correct tile.',
    'The first shift retrieves a different junction.',
    'The second shift retrieves a tile with a large white building.',
    'The junction stays recognizable, but the rooftops and top matches change.'
  ][i];
});

let moduleIndex=0;
const areas=[[0,0,1,1],[.79,0,.21,.56],[.19,.04,.48,.50],[0,.575,1,.425]];
tabs('#modules',i=>{
  moduleIndex=i;
  const [x,y,w,h]=areas[i],focus=$('.diagram i');
  focus.hidden=!i;
  Object.assign(focus.style,{left:100*x+'%',top:100*y+'%',width:100*w+'%',height:100*h+'%'});
  $('#focusText').textContent='Figure 2. '+[
    'Stage I learns from synthetic views. Stage II refines the model on real pairs.',
    'SRG learns to predict patch reliability from one synthetic view.',
    'CVAI compares the paired view with a similar reference from the queue.',
    'Stage II expands the initial set of mutual matches while filtering competing proposals.'
  ][i];
});
panels('#maps',[1,2].flatMap(i=>group('map-'+i,{srg:'SRG',cvai:'CVAI'})));

all('#maps img').forEach((img,i)=>{
  img.alt=(i%2?'CVAI response on a panorama':'SRG response on a synthetic view')+', example '+(i<2?1:2);
  enableZoom(img);
});
const domains=['CVUSA','CVACT Val','CVACT Test'];
const rsgeo=$('#mainTable .ours');
$('.highlights').innerHTML=domains.map((name,i)=>
  '<a href="#results"><strong>'+rsgeo.cells[2+i*4].textContent+'%</strong><span>'+name+' · R@1</span></a>').join('');
tabs('#domains',i=>$('#mainTable').dataset.split=i);
tabs('#metrics',metric=>{
  const rows=all('#mainTable tbody tr').slice(-3);
  all('#mainTable tr').forEach(row=>[...row.cells].forEach((cell,i)=>{
    cell.classList.toggle('selected',row.cells.length===14 && i>=2 && (i-2)%4===metric);
  }));
  $('#bars').innerHTML=domains.map((name,i)=>'<div><b>'+name+'</b>'+rows.map(row=>{
    const value=row.cells[2+4*i+metric].textContent;
    return '<div class="score"><span>'+row.cells[0].textContent+'</span><span>'+value+'%</span></div><div class="track"><div style="width:'+value+'%"></div></div>';
  }).join('')+'</div>').join('');
});
// A device-pixel view maps one source pixel to one physical display pixel.
const dialog=$('dialog'), view=$('.viewport'), full=$('.viewport img');
let region=areas[0];
function zoom(native){
  const [x,y,w,h]=native?region:areas[0], width=full.naturalWidth,height=full.naturalHeight;
  if(!width)return;
  const factor=native?1/devicePixelRatio:Math.min(1/devicePixelRatio,view.clientWidth/width,view.clientHeight/height);
  full.style.width=width*factor+'px';
  view.scrollTo((x+w/2)*width*factor-view.clientWidth/2,(y+h/2)*height*factor-view.clientHeight/2);
  $('#native').setAttribute('aria-pressed',native);
  $('#fit').setAttribute('aria-pressed',!native);
}
async function inspect(img){
  region=img.closest('.diagram')?areas[moduleIndex]:areas[0];
  full.alt=img.alt;
  $('#original').href=full.src=img.src;
  await full.decode();
  if(!dialog.open)dialog.showModal();
  zoom(true);
}
function enableZoom(img){
  img.tabIndex=0;img.setAttribute('role','button');
  img.setAttribute('aria-label','Inspect '+img.alt);
}
all('main img:not([tabindex])').forEach(enableZoom);
document.addEventListener('click',e=>{
  const img=e.target.closest('main img[role=button]');
  if(img)inspect(img);
  if(!e.target.closest('#menu'))menu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('nav').classList.contains('open')){menu(false);$('#menu').focus()}
  if(e.target.matches('.tabs button') && ['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
    e.preventDefault();
    const list=[...e.target.parentElement.children],n=list.length;
    const next=e.key==='Home'?0:e.key==='End'?n-1:(list.indexOf(e.target)+(e.key==='ArrowLeft'?-1:1)+n)%n;
    list[next].focus();list[next].click();
  }
  if(e.target.matches('main img[role=button]')&&['Enter',' '].includes(e.key)){e.preventDefault();inspect(e.target)}
});
addEventListener('resize',()=>{
  if(dialog.open)zoom($('#native').getAttribute('aria-pressed')==='true');
});
$('#fit').onclick=()=>zoom(false);
$('#native').onclick=()=>zoom(true);
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function menu(open){$('nav').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'));
function current(){
  const n=scrollY+innerHeight>=document.documentElement.scrollHeight-5?all('main section').length-1:all('main section').findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.3);
  all('nav a').forEach((a,i)=>{
    a.classList.toggle('active',i===n);
    if(i===n)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll',current,{passive:true});current();
let timer;
$('#copy').onclick=async()=>{
  let ok=false;
  try{await navigator.clipboard.writeText($('code').textContent);ok=true}
  catch{getSelection().selectAllChildren($('code'));ok=document.execCommand('copy')}
  $('#copy').textContent=ok?'Copied':'Select and copy';
  clearTimeout(timer);timer=setTimeout(()=>$('#copy').textContent='Copy BibTeX',2000);
};

// Native controls remain available when scripting or MP4 playback is unavailable.
const film=$('#overviewFilm'),play=$('#playFilm'),seek=$('#timeline'),expand=$('#expandFilm');
if(film.canPlayType('video/mp4; codecs="avc1.640028"')){
  const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  function syncFilm(){
    const duration=film.duration||32;
    seek.max=duration;
    seek.value=film.currentTime;
    $('#clock').textContent=format(film.currentTime)+' / '+format(duration);
    seek.setAttribute('aria-valuetext',format(film.currentTime)+' of '+format(duration));
  }
  function playbackState(){
    const label=film.ended?'Replay':film.paused?'Play':'Pause';
    play.querySelector('span').textContent=label;
    play.setAttribute('aria-label',label);
    $('#startFilm').hidden=true;
    play.querySelector('path').setAttribute('d',film.ended?
      'M12 4a8 8 0 1 1-7.8 10h3.1A5 5 0 1 0 12 7v4L5 5l7-5z':
      film.paused?'M6 3v18l15-9z':'M5 4h5v16H5zm9 0h5v16h-5z');
  }
  function fallback(){
    film.controls=true;
    $('#startFilm').hidden=true;
    $('.player').hidden=true;
    film.onclick=null;
  }
  let automatic=matchMedia('(min-width: 960px) and (prefers-reduced-motion: no-preference)').matches &&
    !navigator.connection?.saveData && !location.hash;
  function toggle(){
    automatic=false;
    if(film.paused)film.play().catch(e=>{if(e.name!=='AbortError')fallback()});
    else film.pause();
  }
  film.controls=false;
  $('.player').hidden=false;
  film.onclick=play.onclick=toggle;
  $('#startFilm').hidden=false;
  $('#startFilm').onclick=()=>{play.focus({preventScroll:true});toggle()};
  film.addEventListener('seeking',()=>$('#startFilm').hidden=true);
  seek.oninput=()=>{automatic=false;film.currentTime=Number(seek.value)};
  for(const event of ['timeupdate','loadedmetadata','seeked'])film.addEventListener(event,syncFilm);
  for(const event of ['play','pause','ended'])film.addEventListener(event,playbackState);
  film.addEventListener('error',fallback);
  if(!document.fullscreenEnabled&&!film.webkitEnterFullscreen)expand.style.display='none';
  expand.onclick=()=>{
    if(document.fullscreenElement)document.exitFullscreen();
    else if(document.fullscreenEnabled)$('.movie').requestFullscreen().catch(fallback);
    else film.webkitEnterFullscreen();
  };
  document.addEventListener('fullscreenchange',()=>expand.setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen'));
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      if(automatic && entry.intersectionRatio>=.55){
        automatic=false;
        film.play().catch(()=>{});
      }else if(!entry.isIntersecting && !film.paused && !document.fullscreenElement)film.pause();
    },{threshold:[0,.55]}).observe(film);
  }
  syncFilm();
  if(film.error)fallback();
}
