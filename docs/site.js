'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const two = n => String(n).padStart(2,'0');

function select(group, index) {
  all(group+' button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
function bind(group, render, initial=0) {
  function choose(i) { select(group,i); render(i); }
  all(group+' button').forEach((b,i)=>b.onclick=()=>choose(i));
  choose(initial);
}
function loadFigure(name, draw) {
  const image = new Image();
  image.onload = ()=>draw(image);
  image.src = 'figures/'+name+'.png';
}
function crop(canvas, image, x, y, w, h) {
  canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height);
}
function animate(el) {
  if(motion.matches) el.animate([{opacity:.48,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
}

// Decorative contour lines. No geographic coordinates or model outputs.
function contours(){
  const c=$('#terrain'), pen=c.getContext('2d');
  c.width=1800;c.height=1500;
  pen.scale(2,2);
  for(const [cx,cy,angle] of [[815,68,.12],[240,695,1.9],[910,840,3.1]]){
    for(let j=1;j<42;j++){
      pen.beginPath();
      for(let k=0;k<=460;k++){
        const a=k*Math.PI/230, r=j*10*(1+.15*Math.sin(3*a+angle)+.075*Math.cos(5*a)+.045*Math.sin(8*a+j*.07));
        const x=cx+r*Math.cos(a), y=cy+.85*r*Math.sin(a);
        pen.lineTo(x+11*Math.sin(y/43)+7*Math.sin((x+y)/29),y+10*Math.cos(x/52));
      }
      pen.strokeStyle=j%5?'#587b661e':'#587b6633';
      pen.lineWidth=j%5?.68:1;pen.stroke();
    }
  }
}
contours();

// S3 columns 1, 4 and 5 form the paired illustration. Column 3 is the failed retrieval.
loadFigure('references', image=>{
  const distances=['9.86','9.99','9.83','9.99','14.04','10.00','37.38'];
  let row=0, failure=0;
  const stack=$('#stack'),ctx=stack.getContext('2d');
  ctx.scale(2,2);
  function plate(x,y,cy) {
    ctx.save();
    ctx.translate(300,cy);
    ctx.transform(1,.48,-1,.48,0,0);
    ctx.fillStyle='#b6b8a8';
    ctx.shadowColor='#0e332e50';ctx.shadowBlur=40;ctx.shadowOffsetY=26;
    ctx.fillRect(-95,-95,200,200);
    ctx.shadowColor='transparent';
    ctx.fillStyle='#fffff9';ctx.fillRect(-100,-100,200,200);
    ctx.drawImage(image,x,y,112,112,-96,-96,192,192);
    ctx.restore();
  }
  function render(i) {
    row=(i+7)%7;
    const y=[31,172,313,453,594,735,876][row];
    ctx.clearRect(0,0,600,560);
    plate(716,y,418);plate(566,y,285);
    // Bend the photographic strip to suggest the panorama's field of view.
    ctx.save();
    ctx.beginPath();ctx.moveTo(111,32);ctx.quadraticCurveTo(300,107,489,32);
    ctx.lineTo(489,174);ctx.quadraticCurveTo(300,249,111,174);ctx.closePath();
    ctx.fillStyle='#fffff8';ctx.shadowColor='#18362855';ctx.shadowBlur=40;ctx.shadowOffsetY=20;
    ctx.fill();ctx.restore();
    for(let col=0;col<732;col++){
      const t=col/732;
      ctx.drawImage(image,4+t*225,y,.85,111,117+col/2,40+145*t*(1-t),.75,129);
    }
    $('#location').textContent='Location '+two(row+1)+' / 07';
    if (stack.dataset.ready) animate(stack);
    stack.dataset.ready='true';
    if($('#limits').open)showCase(row);
  }
  const [prev,next]=all('.pager button');
  prev.onclick=()=>render(row-1);next.onclick=()=>render(row+1);
  let touch;
  $('.plates').addEventListener('touchcancel',()=>{touch=null},{passive:true});
  $('.plates').addEventListener('touchstart',e=>{touch=e.touches[0]},{passive:true});
  $('.plates').addEventListener('touchend',e=>{
    if(!touch)return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.5)render(row-Math.sign(dx));
    touch=null;
  });
  render(0);
  function showCase(i){
    failure=i%7;
    all('.failure canvas').forEach((canvas,k)=>crop(canvas,image,[4,417,716][k],[31,172,313,453,594,735,876][failure],k?112:225,111));
    $('#distance').textContent='Case '+two(failure+1)+' · Centers '+distances[failure]+' m apart';
  }
  $('#limits').ontoggle=()=>{ if($('#limits').open) showCase(row); };
  $('#nextCase').onclick=()=>showCase(failure+1);
  showCase(0);
});

loadFigure('motivation',image=>{
  const positions=[[119,119,119],[347,345,346],[575,573,573]];
  bind('#shifts',i=>{
    all('.triptych canvas').forEach((canvas,k)=>crop(canvas,image,[20,347,599][k],positions[i][k],181,181));
    $('#outcome').innerHTML=i?'<strong class="wrong">Incorrect match.</strong> The road stays similar, but the roof changes and retrieval selects a different location.':'<strong>Correct match.</strong> Blue outlines mark a stable road. Yellow boxes mark less reliable details.';
    animate($('.triptych'));
  });
});

// S1 contains two groups of three rows. Each comparison is an image crop and its published map.
loadFigure('responses',image=>{
  const inputs=all('.reveal input');
  const frames=all('.reveal canvas');
  function show(i,canvas,index){
    const right=i>=3;
    const y=[[30,30,27,29],[182,185,182,182],[336,336,336,336]][i%3][index];
    const top=right?[30,182,336][i%3]:y;
    const xs=right?[1184,1444,892,1038]:[295,554,i===2?4:3,149];
    crop(canvas,image,xs[index],top,index<2?(right?219:227):113,113);
  }
  for(let i=0;i<6;i++){
    const button=document.createElement('button');
    button.setAttribute('aria-label','Scene '+(i+1));
    const c=document.createElement('canvas');c.width=165;c.height=82;
    show(i,c,0);button.append(c);$('.samples').append(button);
  }
  bind('.samples',i=>{
    frames.forEach((canvas,k)=>show(i,canvas,k));
    $('#scene').textContent='Scene '+two(i+1)+' / 06';
    $('#observation').textContent=[
      'The diagonal road is prominent overhead. The tree line stands out at street level.',
      'SRG follows the junction, while CVAI emphasizes the trees beside the road.',
      'The branching road carries more weight than the adjacent field.',
      'The crossing stands out overhead, and the panorama highlights the roadside buildings.',
      'The overhead map follows the roadway. Most of the sky receives little weight.',
      'The intersection stands out above, while groups of trees stand out at ground level.'
    ][i];
    animate($('.pair'));
  },1);
  function reveal(v){
    inputs.forEach(input=>{
      input.value=v;
      input.parentElement.style.setProperty('--share',v+'%');
      input.previousElementSibling.hidden=v===0||v===100;
    });
    select('#modes',v===100?0:v===0?2:1);
  }
  inputs.forEach(input=>input.oninput=()=>reveal(+input.value));
  bind('#modes',i=>reveal([100,48,0][i]),1);
});

const modules=[
  ['Two training stages.', 'Structure-Centric Training aligns a panorama with its synthetic overhead view. Progressive Discriminant Learning then refines the shared representation using real panorama and satellite pairs mined by the model.',''],
  ['Spatial Reliability Generator.', 'For each patch, the lowest pairwise feature similarity across aligned synthetic variants determines the training target. SRG learns to estimate this reliability from a single synthetic view and weights its tokens before aggregation.','1% 1% 43% 78%'],
  ['Cross-View Anchor Identifier.', 'CVAI compares each panorama patch with the paired synthetic view and a visually similar negative from the queue. A larger advantage for the paired view gives that patch more weight.','4% 31% 44% 20%'],
  ['Progressive Discriminant Learning.', 'Training begins with mutual top matches that pass a score margin filter. At 40% query coverage, Optimal Matching Expansion keeps the highest-scoring proposal for each satellite tile. Later rounds lower the threshold to admit harder pairs.','57% 1% 1% 1%']
];
bind('.modules',i=>{
  const [name,body,region]=modules[i];
  $('#explanation').innerHTML='<b>'+name+'</b> '+body;
  $('#zoom').classList.toggle('highlight',!!region);
  $('#zoom').style.setProperty('--region',region||'0');
});
const modal=$('dialog');
$('#zoom').onclick=()=>{
  $('dialog img').classList.remove('expanded');
  modal.showModal();
  const i=all('.modules button').findIndex(b=>b.getAttribute('aria-pressed')==='true');
  const panel=$('dialog div'), img=$('dialog img');
  panel.scrollTo(img.width*[0,.89,.51,.5][i] - panel.clientWidth/2, img.height*[0,.28,.28,.8][i] - panel.clientHeight/2);
};
modal.onclick=e=>{if(e.target===modal)modal.close()};
$('dialog img').onclick=e=>e.target.classList.toggle('expanded');

// Tables 1 and 2. Each row follows the order of the metric headers.
const protocols=[
  {labels:['CVUSA','CVACT Val','CVACT Test'],methods:['UCVGL (small)','UCVGL (base)','RSGeo'],metrics:['R@1','R@5','R@10','R@1%'],values:[
    [[87.90,95.86,97.51,99.63],[92.56,97.67,98.55,99.61],[94.16,97.37,97.90,99.08]],
    [[82.96,92.96,94.43,97.37],[84.58,93.95,95.29,97.59],[88.35,96.37,97.40,98.77]],
    [[58.85,84.27,88.16,97.45],[60.53,86.35,89.77,97.52],[62.86,90.52,93.46,98.70]]
  ]},
  {labels:['CVACT → CVUSA','CVUSA → CVACT'],methods:['Geo²','UCVGL','RSGeo'],metrics:['R@1','R@5'],values:[
    [[55.14,73.58],[14.52,28.97],[57.80,75.34]],
    [[63.17,82.53],[38.94,57.72],[69.44,87.38]]
  ]}
];
$('.finding').onclick=()=>{
  $('#regime button').click();
};
bind('#regime',r=>{
  const {labels,methods,metrics,values}=protocols[r];
  $('#benchmarks').innerHTML=labels.map(s=>'<button>'+s+'</button>').join('');
  bind('#benchmarks',i=>{
    const rows=values[i];
    const head=['Method','GT',...metrics].map(s=>'<th scope="col">'+s+'</th>').join('');
    const body=rows.map((row,m)=>{
      const cells=row.map((n,k)=>'<td class="'+(n===Math.max(...rows.map(a=>a[k]))?'win':'')+'">'+n.toFixed(2)+'</td>').join('');
      return '<tr><th scope="row">'+methods[m]+'</th><td>'+(r&&m===0?100:0)+'%</td>'+cells+'</tr>';
    }).join('');
    $('#scores').innerHTML='<div><span class="eyebrow">RSGeo · Recall@1</span><strong class="big">'+rows[2][0].toFixed(2)+'<small>%</small></strong><p>Table '+(r+1)+' · '+(r?'Train → test, without target-domain fine-tuning.':'Training and evaluation on the same dataset.')+'</p></div><table aria-label="'+labels[i]+' selected results"><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table>';
  });
});

let timeout;
$('#copyBtn').onclick=async()=>{
  const text=$('#bib').textContent;
  let copied=false;
  try{await navigator.clipboard.writeText(text);copied=true}
  catch{
    const selection=getSelection();selection.selectAllChildren($('#bib'));
    copied=document.execCommand('copy');
    if(copied)selection.removeAllRanges();
  }
  $('#copyBtn span').textContent=copied?'Copied!':'Select & copy';
  clearTimeout(timeout);timeout=setTimeout(()=>$('#copyBtn span').textContent='Copy BibTeX',2400);
};
function menu(open){
  $('nav').classList.toggle('open',open);
  $('.menu').setAttribute('aria-expanded',String(open));
}
$('.menu').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('nav').classList.contains('open')){menu(false);$('.menu').focus()}});
function openCases(){if(location.hash==='#limits')$('#limits').open=true}
$('.refnote').onclick=()=>{$('#limits').open=true};
addEventListener('hashchange',openCases);openCases();
const sections=all('main section'), links=all('nav a');
function current(){
  const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-3;
  const n=atEnd?sections.length-1:sections.findLastIndex(s=>s.getBoundingClientRect().top<innerHeight*.32);
  links.forEach((a,i)=>a.classList.toggle('active',i===n));
}
addEventListener('scroll',current,{passive:true});current();
