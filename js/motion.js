/* How things move. One rule: screens and cards slide sideways (forward comes from the right, back from the left), pop-ups slide up from the
   bottom and back down. Nothing cross-fades or grows out of something else. */
const SLIDE=320,EASE='cubic-bezier(.3,.8,.25,1)';
let slideNow=null,navDir=0;
/* the space between the header (or the clock, once the header has scrolled away) and the bottom of the screen: where whole screens slide */
const pageClip=()=>{const h=$('.top'),t=Math.max(h.getBoundingClientRect().bottom,parseFloat(getComputedStyle(h).paddingTop)||0);return{left:0,top:t,width:document.documentElement.clientWidth,height:innerHeight-t}};
/* the space below an element (the session's progress bars, a pop-up's title) and inside another */
const below=(bar,box)=>()=>{const b=box?box.getBoundingClientRect():pageClip(),t=box?bar.getBoundingClientRect().bottom:Math.max(bar.getBoundingClientRect().bottom,parseFloat(getComputedStyle($('.top')).paddingTop)||0);return{left:b.left,top:t,width:b.width,height:b.top+b.height-t}};
/* jump a running slide to its end */
function slideEnd(){if(slideNow){const s=slideNow;slideNow=null;s.an.forEach(a=>a.cancel());if(s.end)s.end();s.host.remove()}}
/* Slide the old content out and the new content in, side by side like two cards.
   pane() gives the element before and after update(); dir 1 = forward, -1 = back; from = how far a finger has already dragged it.
   The old one is a picture (a copy that can't be touched) held in its own clipped box, so update() can change the real page straight away. */
function slide(pane,dir,update,{clip=pageClip,z=3,from=0}={}){
  slideEnd();const a=pane(),r=a&&a.getBoundingClientRect(),go=()=>{navDir=dir;try{update()}finally{navDir=0}};
  if(!dir||!r||!r.width||reduced()){go();return}
  const c=clip(),host=document.createElement('div'),g=a.cloneNode(true),W=c.width;
  host.className='ghost';host.inert=true;host.setAttribute('aria-hidden','true');
  Object.assign(host.style,{left:c.left+'px',top:c.top+'px',width:W+'px',height:Math.max(0,c.height)+'px',zIndex:z});
  Object.assign(g.style,{position:'absolute',margin:'0',maxWidth:'none',left:r.left-c.left+'px',top:r.top-c.top+'px',right:'auto',bottom:'auto',width:r.width+'px',height:r.height+'px',transform:'none',transition:'none'});
  /* typed text and scrolled rows aren't part of a copy, so carry them over */
  const src=a.querySelectorAll('input,textarea,.dbrow'),dst=g.querySelectorAll('input,textarea,.dbrow');
  /* a part of a page stays inside that page, so its styles still apply; a whole page may be about to hide, so it goes on the body */
  host.append(g);(clip===pageClip?document.body:a.parentElement).append(host);
  src.forEach((s,i)=>{if(s.matches('.dbrow'))dst[i].scrollLeft=s.scrollLeft;else if(s.type!=='file')dst[i].value=s.value});
  go();const b=pane(),o={duration:SLIDE,easing:EASE,fill:'both'},an=[g.animate([{transform:'none'},{transform:`translateX(${-dir*W-from}px)`}],o)];
  if(b)an.push(b.animate([{transform:`translateX(${dir*W+from}px)`},{transform:'none'}],o));
  const me=slideNow={host,an};an[0].onfinish=()=>{if(slideNow===me)slideEnd()}}
/* The same slide, but led by a finger: the next card sits beside this one and both follow. fill(card) puts the next card's content in.
   move(dx) follows; done(true) carries on to the next card and then calls after(); done(false) springs back. */
function dragCard(el,dir,fill,clip){
  slideEnd();const r=el.getBoundingClientRect(),c=clip(),W=c.width,host=document.createElement('div'),g=el.cloneNode(false);let x=0;
  host.className='ghost';host.inert=true;host.setAttribute('aria-hidden','true');
  Object.assign(host.style,{left:c.left+'px',top:c.top+'px',width:W+'px',height:Math.max(0,c.height)+'px',zIndex:3});
  Object.assign(g.style,{position:'absolute',margin:'0',left:r.left-c.left+'px',top:r.top-c.top+'px',width:r.width+'px',transition:'none',transform:`translateX(${dir*W}px)`});
  fill(g);host.append(g);el.parentElement.append(host);
  return{move(dx){x=dx;el.style.transition='none';el.style.transform=`translateX(${dx}px)`;g.style.transform=`translateX(${dir*W+dx}px)`},
    done(go,after){const o={duration:reduced()?1:280,easing:EASE,fill:'both'},an=[el.animate([{transform:`translateX(${x}px)`},{transform:`translateX(${go?-dir*W:0}px)`}],o),g.animate([{transform:`translateX(${dir*W+x}px)`},{transform:`translateX(${go?0:dir*W}px)`}],o)];
      const me=slideNow={host,an,end:()=>{el.style.transition=el.style.transform='';if(go)after()}};an[0].onfinish=()=>{if(slideNow===me)slideEnd()}}}}
/* a heading that changes: the new words ease in from the side the page came from */
function setTitle(el,txt){if(el.textContent===txt)return;el.textContent=txt;if(navDir&&!reduced())el.animate([{transform:`translateX(${navDir*28}px)`,opacity:0},{transform:'none',opacity:1}],{duration:SLIDE,easing:EASE})}
/* bars grow and lines draw only when you arrive at a page, not each time it's redrawn */
function fresh(el,on=true){clearTimeout(el._fr);el.classList.toggle('fresh',on);if(on)el._fr=setTimeout(()=>el.classList.remove('fresh'),1300)}
/* rows that change places glide to where they now belong. key() names a row the same before and after */
function flipList(list,key,update){const at=new Map([...list.children].map(x=>[key(x),x.offsetTop]));update();if(reduced())return;
  [...list.children].forEach(x=>{const y=at.get(key(x));if(y!==undefined&&Math.abs(y-x.offsetTop)>1)x.animate([{transform:`translateY(${y-x.offsetTop}px)`},{transform:'none'}],{duration:SLIDE,easing:EASE})})}
