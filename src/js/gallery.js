/* Scriptul galeriei: tooltip, imaginea mărită (<dialog>), săgeți, swipe. Încărcat cu defer. */
(function(){
  function $(id){return document.getElementById(id)}
  /* mic plutitor care urmărește cursorul peste o poză (doar cu mouse) */
  var tip=$("tip"),fine=window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function tipMove(e){
    var w=tip.offsetWidth,h=tip.offsetHeight,x=e.clientX+18,y=e.clientY+18;
    if(x+w>window.innerWidth-8)x=e.clientX-w-12;
    if(y+h>window.innerHeight-8)y=e.clientY-h-12;
    tip.style.transform="translate("+x+"px,"+y+"px)";
  }

  /* pozele sunt deja în HTML (generate de build.js); aici doar le legăm de tooltip și lightbox */
  function check(){$("empty").hidden=!!$("grid").children.length}
  document.querySelectorAll("#grid .shot").forEach(function(b){
    var img=b.querySelector("img");
    function gone(){b.remove();check()}               /* fișier lipsă: nu afișa icoana ruptă */
    img.addEventListener("error",gone);
    if(img.complete&&!img.naturalWidth&&img.getAttribute("loading")!=="lazy")gone();
    if(fine){
      b.addEventListener("mouseenter",function(e){var t=b.getAttribute("data-title");if(!t)return;tip.textContent=t;tipMove(e);tip.classList.add("on")});
      b.addEventListener("mousemove",tipMove);
      b.addEventListener("mouseleave",function(){tip.classList.remove("on")});
    }
    b.addEventListener("click",function(){open(b)});
  });
  check();

  /* lightbox, cu navigare: săgeți pe ecran, tastele ← →, swipe pe mobil */
  var lb=$("lb"),lastFocus=null,shots=[],cur=0,swiped=false;
  /* imaginea mărită folosește originalul (data-full), nu varianta mică din grilă;
     AVIF doar dacă browserul l-a ales deja pentru miniatură (deci îl știe) */
  function srcOf(b){
    var i=b.querySelector("img"),avif=/\.avif(\?|$)/.test(i.currentSrc||"");
    return (avif&&b.getAttribute("data-full-avif"))||b.getAttribute("data-full")||i.currentSrc||i.src;
  }
  function show(i){
    var n=shots.length;cur=(i%n+n)%n;
    var img=shots[cur].querySelector("img");
    $("lbimg").src=srcOf(shots[cur]);$("lbimg").alt=img.alt;$("lbcap").textContent=shots[cur].getAttribute("data-title")||img.alt;
    [cur-1,cur+1].forEach(function(j){new Image().src=srcOf(shots[(j%n+n)%n])});   /* preîncarcă vecinii */
  }
  function open(b){
    shots=Array.prototype.slice.call(document.querySelectorAll("#grid .shot"));
    lastFocus=document.activeElement;tip.classList.remove("on");
    var multi=shots.length>1;$("lbprev").hidden=!multi;$("lbnext").hidden=!multi;
    show(shots.indexOf(b));
    lb.showModal();$("lbx").focus();   /* modal nativ: restul paginii devine inert, Tab rămâne în dialog */
  }
  function close(){if(lb.open)lb.close()}
  lb.addEventListener("close",function(){if(lastFocus)lastFocus.focus()});   /* Esc sau ✕: focusul revine pe desen */
  function step(d){if(shots.length>1)show(cur+d)}
  $("lbprev").addEventListener("click",function(e){e.stopPropagation();step(-1)});
  $("lbnext").addEventListener("click",function(e){e.stopPropagation();step(1)});
  lb.addEventListener("click",function(){if(swiped){swiped=false;return}close()});
  document.addEventListener("keydown",function(e){
    if(!lb.open)return;
    if(e.key==="ArrowLeft")step(-1);
    else if(e.key==="ArrowRight")step(1);
  });
  /* swipe: glisare orizontală de minim 50px */
  var sx=0,sy=0,tracking=false;
  lb.addEventListener("touchstart",function(e){
    if(e.touches.length!==1){tracking=false;return}
    tracking=true;sx=e.touches[0].clientX;sy=e.touches[0].clientY;
  },{passive:true});
  lb.addEventListener("touchend",function(e){
    if(!tracking)return;tracking=false;
    var t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3){swiped=true;step(dx<0?1:-1);setTimeout(function(){swiped=false},400)}
  },{passive:true});
})();
