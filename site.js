const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Decorative particles along the left edge of the illustration, not measured data.
const hero = $('.hero');
if(hero && !hero.querySelector('.hero-portrait') && matchMedia('(pointer:fine) and (min-width:851px)').matches && !reduced.matches){
  const field=document.createElement('canvas');
  field.setAttribute('aria-hidden','true');
  field.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:-1;height:100%';
  hero.append(field);
  const context=field.getContext('2d');
  const points=Array.from({length:1500},()=>{
    const y=Math.random()*.88;
    const x=.55-.21*y+(Math.random()+Math.random()-1)*.108;
    return {x,y,z:Math.random(),size:.35+Math.random()*.9};
  });
  let x=0,y=0,tx=0,ty=0,frame=0;
  function render(){
    frame=0;
    x+=(tx-x)*.1;y+=(ty-y)*.1;
    const w=hero.clientWidth,h=hero.clientHeight;
    context.clearRect(0,0,w,h);
    context.fillStyle='#895021';
    for(const p of points){
      const scale=1/(1+(p.z-.5)*.22);
      const px=(p.x-.5)*w*scale+w/2+x*(p.z-.5);
      const py=(p.y-.5)*h*scale+h/2+y*(p.z-.5);
      if(px<w*.49)continue;
      context.globalAlpha=.48*p.z;
      context.fillRect(px,py,p.size,p.size);
    }
    if(Math.abs(tx-x)+Math.abs(ty-y)>.2)frame=requestAnimationFrame(render);
  }
  function aim(a,b){tx=a;ty=b;if(!frame)frame=requestAnimationFrame(render)}
  hero.onpointermove=e=>{
    const box=hero.getBoundingClientRect();
    aim(((e.clientX-box.left)/box.width-.5)*140,((e.clientY-box.top)/box.height-.5)*100);
  };
  hero.onpointerleave=()=>aim(0,0);
  new ResizeObserver(()=>{
    field.width=hero.clientWidth*2;field.height=hero.clientHeight*2;
    context.scale(2,2);aim(0,0);
  }).observe(hero);
}
const cmp = $('.compare');
if (cmp) {
  const video = $('.paper>figure video'), slider = cmp.querySelector('input');
  const canvas = cmp.querySelector('canvas'), ctx = canvas.getContext('2d');
  video.hidden = true;
  function draw() {
    const n = +slider.value;
    cmp.style.setProperty('--cut',n+'%');
    slider.setAttribute('aria-valuetext',n+'% original');
    if(video.readyState<2)return;
    const w=video.videoWidth/2,h=video.videoHeight;
    ctx.drawImage(video,w,0,w,h,0,0,672,384);
    if(n)ctx.drawImage(video,0,0,w*n/100,h,0,0,672*n/100,384);
    canvas.hidden=false;
  }
  slider.oninput=draw;
  video.addEventListener('loadeddata', draw);
  video.addEventListener('seeked',draw);
  let raf;
  video.addEventListener('play',function frame(){
    draw();
    if(!video.paused)raf=requestAnimationFrame(frame);
  });
  video.addEventListener('pause',()=>cancelAnimationFrame(raf));
}
document.querySelectorAll('video').forEach(v=>{
  v.controls=false;
  v.muted=true;
  const bar=document.createElement('div');
  bar.className='controls';
  bar.innerHTML='<button type="button">Play</button><input aria-label="Seek video" type="range" min="0" max="1000" value="0">';
  v.parentElement.append(bar);
  const [button,range]=bar.children;
  let manuallyPaused=false;
  function sync(){
    button.textContent=v.paused?'Play':'Pause';
    button.setAttribute('aria-label',button.textContent+' '+v.getAttribute('aria-label'));
  }
  const play=()=>v.play().catch(sync);
  button.onclick=()=>{manuallyPaused=!v.paused;manuallyPaused?v.pause():play()};
  v.onplay=sync;
  v.onpause=sync;
  v.ontimeupdate=()=>{if(v.duration)range.value=1000*v.currentTime/v.duration};
  range.oninput=()=>{if(v.duration)v.currentTime=v.duration*range.value/1000};
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)v.pause();
    else if(!manuallyPaused)play();
  });
  observer.observe(v.hidden?cmp:v);
  sync();
});
const pan=$('.pan');
if(pan){
  let pos=0,last=0,auto=!reduced.matches,visible=false,x;
  const btn=$('.spin');
  function move(delta){pos=(pos+delta+100)%100;pan.style.setProperty('--x',-pos+'%')}
  function run(t){
    if(auto&&visible&&last)move(Math.min(60,t-last)*.002);
    last=t;if(auto&&visible)requestAnimationFrame(run);
  }
  function setAuto(value){
    if(value&&!auto&&visible){last=0;requestAnimationFrame(run)}
    auto=value;btn.textContent=auto?'Pause rotation':'Rotate panorama'
  }
  setAuto(auto);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible&&auto){last=0;requestAnimationFrame(run)}}).observe(pan);
  btn.onclick=()=>setAuto(!auto);
  pan.onpointerdown=e=>{setAuto(false);x=e.clientX;pan.setPointerCapture(e.pointerId)};
  pan.onpointermove=e=>{if(pan.hasPointerCapture(e.pointerId)){move((x-e.clientX)*100/pan.firstElementChild.offsetWidth);x=e.clientX}};
  pan.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();setAuto(false);move(e.key==='ArrowRight'?4:-4)}};
  reduced.addEventListener('change',()=>setAuto(!reduced.matches));
}
const filters=document.querySelectorAll('.filter');
filters.forEach(b=>b.onclick=()=>{
  filters.forEach(f=>{f.classList.toggle('active',f===b);f.setAttribute('aria-pressed',String(f===b))});
  let count=0;
  document.querySelectorAll('.publication').forEach(p=>{
    p.hidden=b.dataset.filter!=='all'&&b.dataset.filter!==p.dataset.category;
    if(!p.hidden)count++;
  });
  $('#publication-count').textContent=count+' publications shown';
});
