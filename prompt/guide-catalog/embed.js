'use strict';
(() => {
 if(window.parent===window||new URLSearchParams(location.search).get('embed')!=='1')return;
 document.documentElement.classList.add('lab-is-embedded');
 let prev=0;
 const sync=()=>{
   const body=document.body;
   const height=Math.ceil(body.getBoundingClientRect().height);
   if(height===prev||height===0)return;
   prev=height;
   window.parent.postMessage({type:'aiwith-lab-guide-size',height},location.origin);
 };
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(sync).observe(document.body);
 window.addEventListener('load',sync,{once:true});
 window.addEventListener('resize',sync,{passive:true});
 requestAnimationFrame(sync);
})();
