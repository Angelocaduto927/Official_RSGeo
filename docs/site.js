'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const media = name => 'media/' + name + '.webp';
function select(group, index) {
  all(group+' button').forEach((b,i)=>b.setAttribute('aria-pressed', i===index));
}
function tabs(group, render, count=0, label='') {
  for(let i=1;i<=count;i++){
    const button=document.createElement('button');
    button.textContent=i;
    button.setAttribute('aria-label',label+' '+i);
    $(group).append(button);
  }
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
tabs('#shifts',i=>{
  panels('#shift',group('shift-'+(i+1),{ground:'Ground panorama',synthetic:'Synthetic view',retrieval:'Top retrieval'}));
  $('#outcome').textContent=[
    'Figure 1a. The original view retrieves the correct reference. Look for the long red roof in the upper right.',
    'Figure 1a. The first shift changes the apparent roof shape. The top result is now a different junction.',
    'Figure 1a. The second shift also gives an incorrect match. The retrieved tile contains a large white building.'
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
    'Structure-Centric Training learns from paired synthetic views. Progressive Discriminant Learning refines the representation on real imagery.',
    'The SRG branch aligns synthetic variants, constructs a patch-level consistency target and trains a single-view predictor.',
    'CVAI compares the paired synthetic tokens with a visually similar reference drawn from the queue.',
    'The lower branch filters proposals, initializes a set of mutual matches and expands it to cover more panoramas.'
  ][i];
});
panels('#maps',[1,2].flatMap(i=>group('map-'+i,{srg:'SRG response '+i,cvai:'CVAI response '+i})));
panels('#real',[1,2].flatMap(i=>group('transfer-'+i,{tile:'Satellite '+i,srg:'SRG response '+i})));
tabs('#scenes',i=>{
  const prefix='scene-'+(i+1);
  for(const [id,key] of [['ground','ground'],['weight','cvai']]){
    const img=$('#'+id);
    img.loading='lazy';
    img.src=media(prefix+'-'+key);
    $('#'+id+'Link').href=img.src;
  }
  panels('#overhead',group(prefix,{synthetic:'Synthetic view',srg:'SRG response'}));
  $('#reading').textContent='Figure S1 · Scene '+(i+1)+'. '+[
    'The SRG response follows the diagonal road. The ground weights concentrate on the trees at the horizon.',
    'SRG follows the junction, while CVAI highlights groups of trees on opposite sides of the street.',
    'The branch joining the main road remains prominent in the overhead map.',
    'The road crossing receives high weights overhead. Several roadside structures stand out in the panorama.',
    'The overhead response follows the roadway. Most of the sky receives little weight in the panorama.',
    'The intersection stands out from above. Trees on both sides of the road carry stronger ground weights.'
  ][i];
},6,'Scene');
const slider=$('.compare input');
function reveal(value){
  slider.value=value;
  $('.compare').style.setProperty('--split',value+'%');
  $('.compare i').hidden=value===0||value===100;
  select('#modes',value===0?2:value===100?0:1);
}
slider.oninput=()=>reveal(+slider.value);
tabs('#modes',i=>reveal([100,50,0][i]));
reveal(50);

const domains=['CVUSA','CVACT Val','CVACT Test'];
tabs('#domains',i=>$('#mainTable').dataset.split=i);
tabs('#metrics',metric=>{
  const rows=all('#mainTable tbody tr').slice(-3);
  $('#bars').innerHTML=domains.map((name,i)=>'<div><b>'+name+'</b>'+rows.map(row=>{
    const value=row.cells[2+4*i+metric].textContent;
    return '<div class="score"><span>'+row.cells[0].textContent+'</span><span>'+value+'%</span></div><div class="track"><div style="width:'+value+'%"></div></div>';
  }).join('')+'</div>').join('');
});
tabs('#cases',i=>{
  panels('#near',group('near-'+(i+1),{ground:'Query panorama',first:'Top 1',reference:'Ground truth'}));
  $('#distance').textContent='Center distance · '+['9.86','9.99','9.83','9.99','14.04','10.00','37.38'][i]+' m';
},7,'Example');
for(const [id,type] of [['complex','synthetic'],['road','satellite']]){
  panels('#'+id,group(id+'-1',{ground:'Ground panorama',first:'Top 1 '+type,'first-map':'Top 1 SRG',reference:'Paired '+type,'reference-map':'Paired SRG'}));
}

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
for(const img of all('main img:not(.compare img)')){
  img.tabIndex=0;img.setAttribute('role','button');
  img.setAttribute('aria-label','Inspect '+img.alt);
}
document.addEventListener('click',e=>{
  const img=e.target.closest('main img:not(.compare img)');
  if(img)inspect(img);
  if(!e.target.closest('#menu'))menu(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')menu(false);
  if(e.target.matches('main img')&&['Enter',' '].includes(e.key)){e.preventDefault();inspect(e.target)}
});
const watch=new MutationObserver(records=>{
  for(const r of records)for(const el of r.addedNodes){
    if(el.nodeType!==1)continue;
    for(const img of el.querySelectorAll('img')){
      img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','Inspect '+img.alt);
    }
  }
});
for(const id of ['#near','#shift','#overhead'])watch.observe($(id),{childList:true});
$('#fit').onclick=()=>zoom(false);
$('#native').onclick=()=>zoom(true);
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
function menu(open){$('nav').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('nav').classList.contains('open'));
function current(){
  const n=scrollY+innerHeight>=document.documentElement.scrollHeight-5?6:all('main section').findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.3);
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
