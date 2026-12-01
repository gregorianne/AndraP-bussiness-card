/* Rulează în <head>, înainte de prima afișare (fișier mic, fără defer).
   1. Animații oprite? (butonul ❚❚ / ▶, ținut minte; implicit oprite dacă sistemul cere „reduce motion")
   2. Pe paginile cu efecte (<html data-fx>): elementele animate pornesc ascunse, ca să nu apară
      complet o clipă și apoi să dispară. Rețea de siguranță: 3 s.
   3. Butonul RO / EN ține minte limba aleasă (cookie citit de Worker la "/" și "/galerie"). */
(function(){
  var d=document.documentElement,a="";try{a=localStorage.getItem("anim")||""}catch(e){}
  var paused=a?a==="paused":matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(paused)d.classList.add("paused");
  else if(d.hasAttribute("data-fx")&&"IntersectionObserver" in window){
    d.classList.add("fx");
    window.fxSafety=setTimeout(function(){d.classList.add("fx-ready","fx-off")},3000);
  }
  document.addEventListener("click",function(e){
    var l=e.target.closest&&e.target.closest(".lang a[data-lang]");
    if(l)document.cookie="lang="+l.getAttribute("data-lang")+"; Path=/; Max-Age=31536000; SameSite=Lax";
  });
})();
