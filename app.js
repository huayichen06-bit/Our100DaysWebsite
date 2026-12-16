
(() => {
 const $=s=>document.querySelector(s), page=document.body.dataset.page;
 const audio=$('#bgm'), music=$('#bgm-toggle'), key='love100_bgm';
 if(audio){audio.volume=.28;audio.loop=true;try{if(sessionStorage.getItem(key)==='1')audio.play().then(()=>music.textContent='♫ 音乐已开启').catch(()=>{});}catch(e){}}
 music?.addEventListener('click',async e=>{e.preventDefault();if(audio.paused){try{await audio.play();music.textContent='♫ 音乐已开启';sessionStorage.setItem(key,'1')}catch(e){music.textContent='♫ 点击重试'}}else{audio.pause();music.textContent='♫ 开启音乐';sessionStorage.setItem(key,'0')}});
 if(page==='home'&&window.siteData){const start=new Date(siteData.startDate+'T00:00:00');const today=new Date();today.setHours(0,0,0,0);const elapsed=Math.floor((today-start)/86400000);$('#day-number').textContent=Math.max(0,Math.min(elapsed,100));$('#day-note').textContent=elapsed>=100?'第 100 天，往后的每一天也请多多指教。':elapsed>=0?`距离第 100 天还有 ${100-elapsed} 天`:'我们的故事即将开始。';}
 if(page==='timeline'&&window.siteData){
  const stats=$('#stats-grid');siteData.stats.forEach(item=>{const el=document.createElement('article');el.className='stat-card';if(item.value!=null)el.innerHTML=`<div><span class="num">${Number(item.value).toLocaleString('en-US')}</span><span class="unit">${item.unit||''}</span></div><div class="label">${item.label}</div>`;else el.innerHTML=`<div class="label">${item.label}</div><p>${item.desc||''}</p>`;stats.append(el)});
  const root=$('#timeline-list');siteData.timeline.forEach(item=>{const el=document.createElement('article');el.className='timeline-item';el.innerHTML=`<span class="timeline-dot"></span><div class="memory-card"><div class="memory-date">${item.date}</div><h3>${item.title}</h3>${item.desc?`<p>${item.desc}</p>`:''}</div>`;root.append(el)});
  const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:.1});document.querySelectorAll('.timeline-item').forEach(el=>io.observe(el));
 }
 if(page==='gallery'){
  const root=$('#gallery-grid');let found=0;
  for(let i=1;i<=22;i++){let n=String(i).padStart(2,'0'),figure=document.createElement('figure');figure.className='photo-card';figure.style.setProperty('--tilt',`${(i%5-2)*.6}deg`);let img=document.createElement('img');img.alt=`我们的回忆 ${i}`;img.loading='lazy';let candidates=[`assets/photos/${n}.jpg`,`assets/photos/${n}.JPG`,`assets/photos/${n}.png`,`assets/photos/${n}.webp`];let idx=0;img.onerror=()=>{idx++;if(idx<candidates.length)img.src=candidates[idx];else{img.remove();let ph=document.createElement('div');ph.className='photo-placeholder';ph.textContent=`回忆 ${n}`;figure.prepend(ph)}};img.onload=()=>found++;img.src=candidates[0];let cap=document.createElement('figcaption');cap.textContent='a little piece of us';figure.append(img,cap);root.append(figure)}
  setTimeout(()=>{if(!found)$('#photo-notice').hidden=false},900);
  const lb=$('#lightbox'),lbimg=$('#lightbox-image');let imgs=[],idx=0;root.addEventListener('click',e=>{if(e.target.tagName==='IMG'&&e.target.naturalWidth){imgs=[...root.querySelectorAll('img')].filter(x=>x.naturalWidth);idx=imgs.indexOf(e.target);lbimg.src=e.target.src;lb.classList.add('open')}});$('#lightbox-close').onclick=()=>lb.classList.remove('open');$('#lightbox-prev').onclick=()=>{idx=(idx-1+imgs.length)%imgs.length;lbimg.src=imgs[idx].src};$('#lightbox-next').onclick=()=>{idx=(idx+1)%imgs.length;lbimg.src=imgs[idx].src};lb.addEventListener('click',e=>{if(e.target===lb)lb.classList.remove('open')});
 }
 if(page==='letter'){
  const paper=$('#letter-paper'),output=$('#letter-content'),note=$('#empty-letter-note');let text='';
  fetch('letter.txt').then(r=>r.text()).then(t=>text=t.trim()).catch(()=>{});
  $('#open-letter').addEventListener('click',()=>{window.openThreeLetter?.();paper.classList.add('show');if(!text){output.textContent='这张信纸还在等你写下内容。请把情书写入 letter.txt，保存后刷新页面。';note.hidden=false;return}output.textContent='';let i=0;const type=()=>{if(i<text.length){output.textContent+=text[i++];setTimeout(type,35)}};type()},{once:true});
 }
})();
