/* Keeps the app upright on the phone. iPhones don't let a web app lock rotation, so when the phone goes sideways
   the page is turned back by the same quarter turn (the html.side rules in css/base.css).
   While it's turned, taps and scrolling work; swipes and sliding animations are off, as left and right have become up and down. */
const sideways=()=>document.documentElement.classList.contains('side');
/* the button under a finger, for the sliding tabs, which otherwise go by how far across the screen it is */
const btnAt=(e,el)=>{const q=document.elementFromPoint(e.clientX,e.clientY),b=q&&q.closest('button');return b&&el.contains(b)?b:null};
{const R=document.documentElement,land=matchMedia('(orientation:landscape) and (max-height:520px)'),
 turn=()=>{const a=typeof window.orientation==='number'?window.orientation:screen.orientation?screen.orientation.angle:0;return land.matches?(a===90?1:a===-90||a===270?-1:0):0},
 scrollWin=window.scrollTo.bind(window);
 /* the page itself does the scrolling while turned, so "back to the top" has to mean that one */
 window.scrollTo=(...a)=>sideways()?document.body.scrollTo(...a):scrollWin(...a);
 const fit=()=>{const t=turn(),was=sideways(),y=was?document.body.scrollTop:scrollY;R.classList.toggle('r',t<0);if(!!t===was)return;
   if(typeof slideEnd==='function')slideEnd();R.classList.toggle('side',!!t);if(t)document.body.scrollTop=y;else scrollWin(0,y)};
 fit();addEventListener('resize',fit);addEventListener('orientationchange',fit);land.addEventListener('change',fit);
 ['touchstart','touchmove'].forEach(k=>addEventListener(k,e=>{if(sideways())e.stopPropagation()},{capture:true,passive:true}));
 addEventListener('pointerdown',e=>{if(sideways()&&e.target.closest&&e.target.closest('.dbrow'))e.stopPropagation()},true)}
