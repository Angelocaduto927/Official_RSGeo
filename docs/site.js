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
    enableZoom(img);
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
tabs('#shifts',i=>{
  panels('#shift',group('shift-'+(i+1),{ground:'Ground panorama',synthetic:'Synthetic view',retrieval:'Top retrieval'}));
  $('#outcome').textContent=[
    'Figure 1a. The original orientation retrieves the correct satellite tile.',
    'Figure 1a. The first shift retrieves a different junction.',
    'Figure 1a. The second shift retrieves a tile with a large white building.'
  ][i];
});
panels('#variants',['Original','Shift 1','Shift 2'].map((x,i)=>['shift-'+(i+1)+'-synthetic',x]));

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
panels('#maps',[1,2].flatMap(i=>group('map-'+i,{srg:'SRG response '+i,cvai:'CVAI response '+i})));

const domains=['CVUSA','CVACT Val','CVACT Test'];
tabs('#domains',i=>$('#mainTable').dataset.split=i);
tabs('#metrics',metric=>{
  const rows=all('#mainTable tbody tr').slice(-3);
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
  const img=e.target.closest('main img');
  if(img)inspect(img);
  if(!e.target.closest('#menu'))menu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false);
  if(e.target.matches('main img')&&['Enter',' '].includes(e.key)){e.preventDefault();inspect(e.target)}
});
$('#fit').onclick=()=>zoom(false);
$('#native').onclick=()=>zoom(true);
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function menu(open){$('nav').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'));
function current(){
  const n=scrollY+innerHeight>=document.documentElement.scrollHeight-5?all('main section').length-1:all('main section').findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.3);
  all('nav a').forEach((a,i)=>a.classList.toggle('active',i===n));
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
