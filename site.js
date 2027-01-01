function countUp(root) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return () => {};
  const nums = [...root.querySelectorAll('.rn')].filter(e => /^[\d,]+\+?$/.test(e.textContent));
  const stops = nums.map(e => {
    const text = e.textContent, end = +text.replace(/\D/g, ''), plus = text.endsWith('+') ? '+' : '';
    const put = n => { e.textContent = n.toLocaleString('en-US') + plus; };
    let done = false, frame;
    e.setAttribute('role', 'img');
    e.setAttribute('aria-label', text);
    put(0);
    const see = new IntersectionObserver(es => {
      const on = es[es.length - 1].isIntersecting;
      if (on && !done) {
        done = true;
        e.textContent = text;
        e.style.cssText = 'display:inline-block;min-width:' + e.offsetWidth + 'px';
        put(0);
        const t0 = performance.now();
        const step = t => {
          const p = Math.min(Math.max((t - t0) / 1400, 0), 1);
          put(Math.round(end * (1 - (1 - p) ** 3)));
          if (p < 1) frame = requestAnimationFrame(step); else e.style.cssText = '';
        };
        frame = requestAnimationFrame(step);
      } else if (!on && !e.offsetParent) {
        cancelAnimationFrame(frame);
        done = false;
        put(0);
      }
    }, { threshold: .6 });
    see.observe(e);
    return () => { see.disconnect(); cancelAnimationFrame(frame); e.textContent = text; };
  });
  return () => stops.forEach(s => s());
}
function brandBand(root) {
  // hold the logos still until the band is on screen, so the biggest brands are seen first
  const start = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { root.classList.add('go'); start.disconnect(); } }, { threshold: .3 });
  start.observe(root);
  const copies = [...root.querySelectorAll('.br')].map(r => {
    const c = r.firstElementChild.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('a').forEach(a => { a.tabIndex = -1; });
    r.append(c);
    return c;
  });
  const rows = [...root.querySelectorAll('.br')], moves = () => rows.flatMap(r => r.getAnimations());
  let rate = 1, goal = 1, frame;
  const ease = () => {
    rate += (goal - rate) * .08;
    if (Math.abs(goal - rate) < .01) rate = goal;
    moves().forEach(m => { m.playbackRate = rate; });
    frame = rate === goal ? 0 : requestAnimationFrame(ease);
  };
  const aim = g => { goal = g; if (!frame) frame = requestAnimationFrame(ease); };
  const over = e => { if (e.pointerType === 'mouse') aim(.2); }, out = () => aim(1);
  const focus = e => {
    const r = e.target.closest('.br'), m = r && r.getAnimations()[0], b = e.target.getBoundingClientRect();
    if (!m || (b.left >= 0 && b.right <= innerWidth)) return;
    const loop = m.effect.getTiming().duration, back = r.classList.contains('b2') ? -1 : 1;
    const shift = (b.left - innerWidth * .3) / (r.scrollWidth / 2) * loop * back;
    m.currentTime = (((m.currentTime + shift) % loop) + loop) % loop;
  };
  rows.forEach(r => { r.addEventListener('pointerenter', over); r.addEventListener('pointerleave', out); });
  root.addEventListener('focusin', focus);
  return () => {
    cancelAnimationFrame(frame);
    rows.forEach(r => { r.removeEventListener('pointerenter', over); r.removeEventListener('pointerleave', out); });
    root.removeEventListener('focusin', focus);
    copies.forEach(c => c.remove());
  };
}

async function sendForm(form, fields, files, mail, done) {
  const note = form.querySelector('.note'), send = form.querySelector('[type=submit]');
  const d = new FormData();
  Object.entries(fields).forEach(([k, v]) => { if (v && v.trim()) d.append(k, v.trim()); });
  files.forEach(f => d.append('fi-file-attachments[]', f));
  if (form.elements._gotcha.value) d.append('_gotcha', form.elements._gotcha.value);
  send.disabled = true;
  note.textContent = 'Sending...';
  try {
    const r = await fetch('https://forminit.com/f/uwhygcisyg9', { method: 'POST', body: d, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    form.reset();
    note.textContent = done;
  } catch (e) {
    const a = document.createElement('a');
    a.href = 'mailto:drake@theintentionalgroup.org?subject=' + encodeURIComponent(mail.subject) + '&body=' + encodeURIComponent(mail.body.join('\r\n'));
    a.textContent = 'Email it to us instead.';
    note.replaceChildren('That did not send. ', a);
  }
  send.disabled = false;
}

function contactForm(form) {
  const note = form.querySelector('.note');
  const pick = () => {
    const who = { '#contact-brand': 'Brand', '#contact-event': 'Event', '#contact-agency': 'Agency', '#contact-other': 'Other' }[location.hash];
    if (who) form.elements.who.value = who;
  };
  addEventListener('hashchange', pick);
  pick();
  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form), files = [...form.elements.files.files];
    if (files.reduce((n, f) => n + f.size, 0) > 10e6) {
      note.textContent = 'Your files add up to more than 10 MB. Remove some, or share them in the Link box.';
      return;
    }
    const body = [d.get('message'), '', 'Name: ' + d.get('name'), 'Email: ' + d.get('email'), 'I am a: ' + d.get('who')];
    const interest = d.getAll('interest').join(', ');
    if (d.get('company').trim()) body.push('Company: ' + d.get('company').trim());
    if (interest) body.push('Interested in: ' + interest);
    if (d.get('website').trim()) body.push('Link: ' + d.get('website').trim());
    sendForm(form, {
      'fi-text-form': 'Website inquiry',
      'fi-text-who': d.get('who'),
      'fi-text-interest': interest,
      'fi-text-company': d.get('company'),
      'fi-text-name': d.get('name'),
      'fi-sender-email': d.get('email'),
      'fi-text-message': d.get('message'),
      'fi-text-link': d.get('website')
    }, files, { subject: 'Website inquiry: ' + d.get('who'), body }, 'Thank you. Your message was sent.');
  });
}

if(document.querySelector('.band')) brandBand(document.querySelector('.band'));
countUp(document);
{
const $=s=>document.querySelector(s), calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* a clicked project photo grows until it is the event page's opening photo, then that page opens */
document.addEventListener('click',async e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  const a=e.target.closest('a.t'), pic=a&&a.querySelector('.tp img');
  if(!pic||calm) return;
  e.preventDefault();
  const r=pic.parentNode.getBoundingClientRect(), g=document.createElement('div'), i=pic.cloneNode(), n=new Image();
  g.id='grow';i.loading='eager';n.alt='';n.style.cssText=a.dataset.pos;n.src=a.dataset.bg;g.append(i,n);document.body.append(g);
  if(n.getAttribute('src')!==i.getAttribute('src')) n.animate([{opacity:0},{opacity:1,offset:.8},{opacity:1}],750);
  await g.animate([{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'},{left:0,top:0,width:innerWidth+'px',height:innerHeight+'px'}],{duration:750,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'}).finished;
  location.href=a.href;
});
addEventListener('pageshow',()=>{const g=$('#grow');if(g) g.remove();});
if($('#home')){
/* project covers open up as they arrive, and their photos drift inside the frame */
const wg=$('.wg'), tiles=[...wg.querySelectorAll('.t')].map(t=>[t,t.querySelector('.tp')]);
function drift(){
  if(calm) return;
  const top=wg.getBoundingClientRect().top, H=innerHeight;
  if(top>H*1.3||top+wg.offsetHeight<-H*.3) return;
  for(const [t,f] of tiles){
    const h=f.offsetHeight, y=top+t.offsetTop, p=Math.max(-1,Math.min(1,(y+h/2-H/2)/((H+h)/2))), k=Math.max(0,Math.min(1,(y-H*.38)/(H*.62)));
    t.style.setProperty('--p',p.toFixed(4));t.style.setProperty('--k',(k*k).toFixed(4));
  }
}
/* service photos drift inside their half of the screen */
const slides=[...document.querySelectorAll('.sf')];
function slip(){if(calm) return;for(const f of slides){const r=f.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight) continue;f.style.setProperty('--q',Math.max(-1,Math.min(1,-r.top/innerHeight)).toFixed(4));}}
let q;const tick=()=>{if(!q) q=requestAnimationFrame(()=>{q=0;drift();slip();});};
addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);addEventListener('load',tick);
const v=$('.hv'), p=$('.hp');
if(!calm){
  v.src=matchMedia('(max-width:760px)').matches?v.dataset.tall:v.dataset.wide;
  let off=false,seen=false;
  const play=()=>{if(off||!seen) v.pause(); else v.play().catch(()=>{});};
  v.addEventListener('playing',()=>{v.classList.add('on');p.hidden=false;});
  p.addEventListener('click',()=>{off=!off;p.classList.toggle('off',off);p.setAttribute('aria-label',off?'Play the background video':'Pause the background video');play();});
  new IntersectionObserver(es=>{seen=es.at(-1).isIntersecting;play();}).observe(v);
}
}
/* green highlight: a hovered project pops forward a little, and its square green background is slow green lava: soft blobs drift and melt together, and one follows the mouse.
   the mouse can be anywhere on the card: the blob stays level with it, inside the caption. without webgl, with reduced motion, or on touch screens, the flat green in site.css stays. */
const lw=$('#home .wg, .dg');
if(lw&&!calm&&matchMedia('(hover:hover)').matches) (()=>{
  const c=document.createElement('canvas'), gl=c.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl) return;
  const W=c.width=360, H=c.height=450, pr=gl.createProgram(), sh=(t,x)=>{const o=gl.createShader(t);gl.shaderSource(o,x);gl.compileShader(o);gl.attachShader(pr,o);};
  sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
  sh(gl.FRAGMENT_SHADER,`precision highp float;
uniform float t,k,c;uniform vec2 r,m,v;
float b(vec2 p,vec2 o,float s){p-=o;return s*s/(dot(p,p)+s*s*.25);}
void main(){
  vec2 p=gl_FragCoord.xy/vec2(360.,450.)*r;float w=r.x,T=t*.35,z=min(w,520.)*.1;
  p+=vec2(sin(p.y*.021+T*1.3),sin(p.x*.017-T))*9.;
  float f=b(p,vec2(w*(.16+.12*sin(T)),c*(.25+.3*sin(T*1.3+1.))),z)
    +b(p,vec2(w*(.52+.16*sin(T*.8+2.)),c*(.1+.35*sin(T*1.1+4.))),z*1.15)
    +b(p,vec2(w*(.86+.1*sin(T*.9+5.)),c*(.5+.4*sin(T*1.2+3.))),z)
    +b(p,vec2(w*(.34+.2*sin(T*.7+3.)),c*(.95+.2*sin(T))),z*.8)
    +k*(b(p,m,z*1.1)+b(p,v,z*.8));
  vec3 col=mix(vec3(.085,.143,.098),vec3(.1,.185,.122),smoothstep(.2,1.,f));
  col=mix(col,mix(vec3(.118,.262,.16),vec3(.165,.385,.235),smoothstep(1.1,3.4,f)),smoothstep(1.02,1.22,f));
  gl_FragColor=vec4(col,1.);
}`);
  gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) return;
  gl.viewport(0,0,W,H);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const U={};'tkcrmv'.split('').forEach(x=>U[x]=gl.getUniformLocation(pr,x));
  const on=new Set();let run=0,last=0;
  const draw=now=>{
    const s=Math.min(.05,(now-last)/1000), e=1-Math.exp(-s*8), e2=1-Math.exp(-s*3);last=now;
    for(const o of on){
      if(o.end&&now>o.end){on.delete(o);o.k=0;continue;}
      o.x+=(o.tx-o.x)*e;o.y+=(o.ty-o.y)*e;o.x2+=(o.x-o.x2)*e2;o.y2+=(o.y-o.y2)*e2;
      o.k+=((o.end?0:1)-o.k)*(1-Math.exp(-s*6));
      gl.uniform1f(U.t,now/1000%2000);gl.uniform1f(U.k,o.k);gl.uniform1f(U.c,o.cap);gl.uniform2f(U.v,o.x2,o.y2);gl.uniform2f(U.r,o.w,o.h);gl.uniform2f(U.m,o.x,o.y);
      gl.drawArrays(gl.TRIANGLES,0,3);o.g.drawImage(c,0,0);
    }
    run=on.size?requestAnimationFrame(draw):0;
  };
  lw.querySelectorAll('.t,.dc').forEach(a=>{
    const q=document.createElement('canvas'), o={g:q.getContext('2d'),k:0,x:0,y:0}, pic=a.querySelector('.tp,.dv');
    q.width=W;q.height=H;q.className='lava';q.setAttribute('aria-hidden','true');a.prepend(q);
    const aim=ev=>{
      const b=q.getBoundingClientRect();
      o.tx=(ev.clientX-b.left)/b.width*o.w;o.ty=Math.min(o.cap*.72,(b.bottom-ev.clientY)/b.height*o.h);
    };
    a.addEventListener('pointerenter',ev=>{
      o.w=q.offsetWidth;o.h=q.offsetHeight;o.cap=a.offsetHeight-pic.offsetTop-pic.offsetHeight+10;aim(ev);
      if(!on.has(o)){o.x=o.x2=o.tx;o.y=o.y2=o.ty;}
      o.end=0;on.add(o);if(!run){last=performance.now();run=requestAnimationFrame(draw);}
    });
    a.addEventListener('pointermove',aim);
    a.addEventListener('pointerleave',()=>{o.end=performance.now()+450;});
  });
  lw.classList.add('hot');
  c.addEventListener('webglcontextlost',()=>lw.classList.remove('hot'));
})();
/* project covers stay photos: the silent clip plays only under the mouse, or while a finger is held on the photo */
if(!calm) document.querySelectorAll('.t').forEach(a=>{
  const c=a.querySelector('video');
  if(!c) return;
  let want=false;
  const load=()=>{if(!c.src){c.preload='auto';c.src=c.dataset.src;}};
  const set=on=>{want=on;if(on){load();c.play().catch(()=>{});}else{c.classList.remove('on');setTimeout(()=>{if(!want){c.pause();c.currentTime=0;}},450);}};
  c.addEventListener('timeupdate',()=>{if(want&&!c.paused) c.classList.add('on');});
  const near=new IntersectionObserver(es=>{if(es.at(-1).isIntersecting){load();near.disconnect();}},{rootMargin:'200px'});near.observe(a);
  if(matchMedia('(hover:hover)').matches){a.addEventListener('pointerenter',()=>set(true));a.addEventListener('pointerleave',()=>set(false));a.addEventListener('focus',()=>{if(a.matches(':focus-visible')) set(true);});a.addEventListener('blur',()=>set(false));}
  else{a.addEventListener('touchstart',()=>set(true),{passive:true});['touchend','touchcancel'].forEach(t=>a.addEventListener(t,()=>set(false)));a.addEventListener('contextmenu',e=>e.preventDefault());}
});
/* request a deck: ticks the event in the form below. */
if($('#opportunities')){
const of=$('#opportunities form'), decks=[...of.querySelectorAll('[data-n]')];
document.querySelectorAll('.dc button').forEach(b=>b.addEventListener('click',()=>{
  decks.forEach(c=>{if(c.dataset.n===b.dataset.deck) c.checked=true;});of.querySelector('.note').textContent='';
  of.closest('section').scrollIntoView({behavior:calm?'auto':'smooth'});of.elements.name.focus({preventScroll:true});
}));
of.addEventListener('submit',e=>{
  e.preventDefault();
  const picked=decks.filter(c=>c.checked).map(c=>c.dataset.n);
  if(!picked.length){of.querySelector('.note').textContent='Choose at least one deck.';return;}
  const d=new FormData(of), body=['Decks: '+picked.join(', '),'Name: '+d.get('name'),'Company: '+d.get('company'),'Email: '+d.get('email')];
  if(d.get('message').trim()) body.push('',d.get('message').trim());
  sendForm(of,{'fi-text-form':'Deck access request','fi-text-decks':picked.join(', '),'fi-text-name':d.get('name'),'fi-text-company':d.get('company'),'fi-sender-email':d.get('email'),'fi-text-message':d.get('message')},[],{subject:'Deck access request: '+picked.join(', '),body},'Thank you. Your request was sent.');
});
}
if($('#contact')) contactForm($('#contact form'));
}
{
const boxes=[...document.querySelectorAll('.rb[data-src]')];
boxes.forEach(b=>{
  const i=document.createElement('iframe');
  i.title=b.dataset.title;i.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';i.allowFullscreen=true;i.loading='lazy';i.src=b.dataset.src;
  (b.querySelector('.vd')||b).append(i);
});
addEventListener('message',e=>{
  if(e.origin!=='https://www.instagram.com') return;
  let d=e.data;try{if(typeof d==='string') d=JSON.parse(d);}catch{return;}
  const h=d&&d.type==='MEASURE'&&d.details&&+d.details.height;
  if(h>200&&h<2000) for(const b of boxes){const f=b.querySelector('iframe');if(f&&!f.closest('.vd')&&f.contentWindow===e.source) f.style.height=Math.ceil(h)+'px';}
});
}
