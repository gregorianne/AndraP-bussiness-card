/* Scripturile primei pagini: panglica, efectele la scroll, butonul ❚❚ / ▶.
   Încărcat cu defer (după ce pagina e citită). */
(function(){
  var cv=document.getElementById("art"),ctx=cv.getContext("2d"),main=document.querySelector(".col");
  var root=document.documentElement;
  /* „calm" = animații oprite (butonul ❚❚, sau „reduce motion" fără altă alegere): panglica stă pe loc */
  var calm={get matches(){return root.classList.contains("paused")}};
  var P=["#BDE6D2","#3A63B0","#F0B8C6","#F2A63E","#E8765E","#5E9C70","#7F70B8","#F6EFB9","#DCEFE5","#1D2C5B"];
  var PAPER="#F6EFB9",GOLD="#C7952F";
  var OA={cx:.5,a1:.17,f1:330,p1:0,a2:.06,f2:120,p2:1,w:.155,dw:.05,fw:210,pw:2};
  var OB={cx:.5,a1:.17,f1:330,p1:2.1,a2:.07,f2:150,p2:0,w:.055,dw:.02,fw:260,pw:0};
  /* MOBIL: panglica stă pe loc la scroll (nu mai „aleargă" după degete), e mai lată,
     se unduiește mai puțin în lateral și mai lent */
  var narrow=window.matchMedia("(max-width:720px)");
  var MOB={amp:.4,width:2,speed:.55};
  var seed=1,tex=null,texDpr=1,cvDpr=1,W=0,H=0,CW=0,CH=0,dirty=true,t0=null,last=0;
  var DPR_MAX=1.5;   /* peste 1.5 nu se vede diferența la o textură, dar costă mult mai mult */
  function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
  function pick(a){return a[Math.floor(rnd()*a.length)]}

  /* ---------- textura patchwork (se desenează o singură dată) ---------- */
  var SNIP=[
    ['#include <iostream>','using namespace std;'],
    ['int main() {','  cout << "<3";','  return 0;','}'],
    ['for (auto& x : v)','  x *= 2;'],
    ['class Art {','public:','  void draw();','};'],
    ['std::vector<int> v;','v.push_back(7);'],
    ['if (code && art)','  smile();'],
    ['// salut!','int n = 42;'],
    ['template <typename T>','T pick(T a, T b);'],
    ['auto f = [](int x)','{ return x + 1; };']
  ];
  var THEMES=[
    {bg:"#1D2C5B",t:"#F6EFB9",k:"#F0B8C6",s:"#BDE6D2",c:"#8FA2D4"},
    {bg:"#F6EFB9",t:"#1D2C5B",k:"#3A63B0",s:"#5E9C70",c:"#C7952F"},
    {bg:"#BDE6D2",t:"#1D2C5B",k:"#7F70B8",s:"#2F6B45",c:"#4A7B67"},
    {bg:"#3A63B0",t:"#F6EFB9",k:"#F2A63E",s:"#BDE6D2",c:"#B9C8EA"}
  ];
  var KW=/^(int|class|for|auto|if|return|public|template|typename|include|void|std|cout|const|using|namespace)$/;
  var MONO="ui-monospace,Menlo,Consolas,monospace";

  function codeSquare(g,x,y,s,lines,th){
    g.save();g.translate(x,y);g.rotate((rnd()*10-5)*Math.PI/180);
    g.fillStyle=th.bg;g.fillRect(-s/2,-s/2,s,s);
    g.strokeStyle=PAPER;g.lineWidth=1.6;g.strokeRect(-s/2,-s/2,s,s);
    g.beginPath();g.rect(-s/2,-s/2,s,s);g.clip();
    var fs=Math.max(5,s*.105);g.font=fs+"px "+MONO;g.textBaseline="top";
    var ly=-s/2+s*.13;
    lines.forEach(function(ln){
      var lx=-s/2+s*.1;
      (ln.match(/\s+|"[^"]*"|\/\/.*|#?[A-Za-z_]+|[^\sA-Za-z_]/g)||[]).forEach(function(tk){
        g.fillStyle=/^\/\//.test(tk)?th.c:/^"/.test(tk)?th.s:KW.test(tk.replace("#",""))?th.k:th.t;
        g.fillText(tk,lx,ly);lx+=g.measureText(tk).width;
      });
      ly+=fs*1.5;
    });
    g.restore();
  }
  function flower(g,x,y,s){
    var c1=pick(P),c2=pick(P);
    g.fillStyle=c1;
    for(var i=0;i<5;i++){var a=i*72*Math.PI/180;g.beginPath();g.arc(x+Math.cos(a)*s*.55,y+Math.sin(a)*s*.55,s*.42,0,7);g.fill()}
    g.fillStyle=c2;g.beginPath();g.arc(x,y,s*.3,0,7);g.fill();
  }
  function leaf(g,x,y,s){
    g.save();g.translate(x,y);g.rotate(rnd()*Math.PI);g.scale(.6,1);
    g.fillStyle=pick(["#5E9C70","#BDE6D2","#3A63B0"]);
    g.beginPath();g.moveTo(0,-s);g.bezierCurveTo(s*.8,-s*.4,s*.8,s*.4,0,s);g.bezierCurveTo(-s*.8,s*.4,-s*.8,-s*.4,0,-s);g.fill();
    g.strokeStyle=PAPER;g.lineWidth=1.4;g.beginPath();g.moveTo(0,-s);g.lineTo(0,s);g.stroke();
    g.restore();
  }
  function stripes(g,x,y,s){
    g.save();g.translate(x,y);g.rotate(rnd()*Math.PI);g.fillStyle=pick(P);
    for(var i=-2;i<=2;i++)g.fillRect(-s,i*s*.3-1.5,s*2,3);
    g.restore();
  }

  function buildTex(){
    seed=20260;
    W=cv.clientWidth;H=narrow.matches?cv.clientHeight:Math.max(document.documentElement.scrollHeight,cv.clientHeight);
    if(W<2||cv.clientHeight<2){tex=null;return}
    texDpr=Math.min(window.devicePixelRatio||1,DPR_MAX);
    while(H*texDpr>8000&&texDpr>1)texDpr-=.25;
    tex=document.createElement("canvas");tex.width=Math.round(W*texDpr);tex.height=Math.round(H*texDpr);
    var g=tex.getContext("2d");g.scale(texDpr,texDpr);
    g.fillStyle="#BDE6D2";g.fillRect(0,0,W,H);
    var cell=Math.min(70,Math.max(34,W/7));
    for(var y=-cell;y<H+cell;y+=cell*.8){
      for(var x=-cell;x<W+cell;x+=cell*.8){
        var cx=x+rnd()*cell*.5,cy=y+rnd()*cell*.5,s=cell*(.7+rnd()*.7),m=rnd();
        if(m<.2){codeSquare(g,cx,cy,cell*1.55,pick(SNIP),pick(THEMES));continue}
        g.save();g.translate(cx,cy);g.rotate((rnd()*60-30)*Math.PI/180);
        g.fillStyle=pick(P);g.fillRect(-s/2,-s/2,s,s);
        g.strokeStyle=PAPER;g.lineWidth=1.6;g.strokeRect(-s/2,-s/2,s,s);
        g.restore();
        var q=rnd();
        if(q<.35)flower(g,cx,cy,s*.28);else if(q<.7)leaf(g,cx,cy,s*.34);else if(q<.85)stripes(g,cx,cy,s*.3);
      }
    }
    dirty=true;
  }

  /* ---------- panglica care curge (se redesenează la fiecare cadru) ---------- */
  /* mouse: poziție netezită (x relativ la canvas, y absolut în pagină) și cât de „activ" e (0..1) */
  var M={x:0,y:0,ay:0,tx:0,ty:0,a:0,ta:0};
  var PULL=.32;   /* cât de tare se apropie panglica de mouse (0 = deloc, 1 = ajunge exact la el) */

  function sample(o,ys,t,u){
    var cxs=[],hws=[],tt=t*(o.k||1);
    var m=narrow.matches,amp=m?MOB.amp:1,wid=m?MOB.width:1;
    var R=Math.max(140,CH*.2);                      /* pe ce înălțime se simte efectul */
    var mc=Math.max(0,Math.min(CW,M.x));            /* mouse-ul, limitat la lățimea canvasului */
    var out=Math.abs(M.x-mc)/260;                   /* cu cât e mouse-ul mai departe de panglică, cu atât efectul scade */
    var strength=PULL*M.a*Math.exp(-out*out)*u;
    for(var i=0;i<ys.length;i++){
      var y=ys[i];
      var cx=CW*o.cx+amp*(CW*o.a1*Math.sin(y/o.f1+o.p1+tt*.32)+CW*o.a2*Math.sin(y/o.f2+o.p2-tt*.5));
      if(strength>.001){var dy=(y-M.ay)/R;cx+=(mc-cx)*strength*Math.exp(-dy*dy)}
      cxs.push(cx);
      hws.push(CW*(o.w+o.dw*Math.sin(y/o.fw+o.pw+tt*.22))*wid*u);
    }
    return {x:cxs,h:hws};
  }
  function polygon(c,ys,r){
    var n=ys.length,i;
    c.moveTo(r.x[0]-r.h[0],ys[0]);
    for(i=1;i<n;i++)c.lineTo(r.x[i]-r.h[i],ys[i]);
    for(i=n-1;i>=0;i--)c.lineTo(r.x[i]+r.h[i],ys[i]);
    c.closePath();
  }
  function edge(c,ys,r,side,d){
    for(var i=0;i<ys.length;i++){
      var x=r.x[i]+side*r.h[i]+d;
      if(i)c.lineTo(x,ys[i]);else c.moveTo(x,ys[i]);
    }
  }

  function resize(){
    cvDpr=Math.min(window.devicePixelRatio||1,DPR_MAX);
    CW=cv.clientWidth;CH=cv.clientHeight;
    cv.width=Math.round(CW*cvDpr);cv.height=Math.round(CH*cvDpr);
    ctx.setTransform(cvDpr,0,0,cvDpr,0,0);
    buildTex();
    kick();
  }

  /* timpul panglicii avansează doar cât e „activă" (vezi frame), ca să nu sară când repornește */
  var simT=0;
  function draw(now){
    if(!tex||!tex.width||!tex.height||!CW||!CH)return;
    if(t0===null)t0=now;
    var el=(now-t0)/1000;
    var t=calm.matches?0:simT/1000*(narrow.matches?MOB.speed:1);
    var k=calm.matches?1:Math.min(1,el/1.43),u=1-Math.pow(1-k,3);
    var y0=narrow.matches?0:window.scrollY,ys=[];
    if(M.a<.01&&M.ta){M.x=M.tx;M.y=M.ty}            /* prima apariție: nu „zboară" panglica de la 0 */
    M.x+=(M.tx-M.x)*.14;M.y+=(M.ty-M.y)*.14;M.a+=(M.ta-M.a)*.08;
    M.ay=M.y+y0;
    for(var y=y0-14;y<=y0+CH+14;y+=12)ys.push(y-y0);
    var abs=ys.map(function(v){return v+y0});
    var A=sample(OA,abs,t,u),B=sample(OB,abs,t,u);
    ctx.clearRect(0,0,CW,CH);
    ctx.save();
    ctx.beginPath();polygon(ctx,ys,A);polygon(ctx,ys,B);ctx.clip();
    var sy=Math.max(0,Math.min(y0,H-CH));
    ctx.drawImage(tex,0,sy*texDpr,CW*texDpr,CH*texDpr,0,0,CW,CH);
    ctx.restore();
    ctx.strokeStyle=GOLD;ctx.lineWidth=1.1;ctx.lineCap="round";ctx.globalAlpha=u;
    ctx.beginPath();
    edge(ctx,ys,A,-1,-9);edge(ctx,ys,A,1,9);edge(ctx,ys,A,1,22);edge(ctx,ys,A,-1,-24);
    edge(ctx,ys,B,-1,-8);edge(ctx,ys,B,1,8);
    ctx.stroke();ctx.globalAlpha=1;
    dirty=false;
  }

  /* MOBIL: cât timp „Ce fac acum" / „Portofoliu" acoperă tot ecranul, panglica nu se vede: nu o mai desenăm */
  var secNow=document.querySelector(".now"),secWork=document.querySelector(".work"),covered=false;
  function zone(){
    covered=!!(narrow.matches&&secNow&&secWork&&
      secNow.getBoundingClientRect().top<=0&&secWork.getBoundingClientRect().bottom>=window.innerHeight);
  }
  window.addEventListener("scroll",function(){var was=covered;zone();if(was&&!covered)kick()},{passive:true});
  window.addEventListener("resize",zone);
  zone();

  /* RANDARE LA CERERE: bucla rulează doar cât se schimbă ceva (intrarea panglicii, scroll,
     resize, mouse) și încă ACTIVE_MS după; când totul s-a liniștit, se oprește complet. */
  var ACTIVE_MS=1200,running=false,activeUntil=0,prev=null;
  function kick(){
    dirty=true;activeUntil=performance.now()+ACTIVE_MS;
    if(!running){running=true;prev=null;requestAnimationFrame(frame)}
  }
  function mouseMoving(){return Math.abs(M.tx-M.x)>.5||Math.abs(M.ty-M.y)>.5||Math.abs(M.ta-M.a)>.01}
  function frame(now){
    if(!tex||covered){running=false;return}
    var intro=!calm.matches&&(t0===null||now-t0<1500);
    var active=!calm.matches&&(now<activeUntil||intro||mouseMoving());
    if(active&&prev!==null)simT+=Math.min(now-prev,100);
    prev=now;
    if((active||dirty)&&now-last>=30){last=now;draw(now)}   /* max ~33 cadre/s, suficient pentru o mișcare lentă */
    if(active||dirty)requestAnimationFrame(frame);else running=false;
  }

  /* mouse-ul influențează panglica doar pe dispozitive cu mouse și fără „reduce motion" */
  if(window.matchMedia("(hover: hover) and (pointer: fine)").matches){
    window.addEventListener("mousemove",function(e){
      if(calm.matches)return;
      M.tx=e.clientX-cv.getBoundingClientRect().left;M.ty=e.clientY;M.ta=1;kick();
    },{passive:true});
    document.documentElement.addEventListener("mouseleave",function(){M.ta=0;kick()});
  }

  var rt;
  function rebuild(){
    /* pe mobil, refă textura doar dacă s-a schimbat chiar mărimea panglicii (ex. rotirea ecranului),
       nu la fiecare scroll/încărcare de font: refacerea în timpul scroll-ului făcea mișcarea sacadată */
    if(narrow.matches&&tex&&cv.clientWidth===CW&&cv.clientHeight===CH)return;
    clearTimeout(rt);rt=setTimeout(resize,150);
  }
  window.addEventListener("resize",rebuild);
  window.addEventListener("scroll",kick,{passive:true});
  window.addEventListener("load",rebuild);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(rebuild);
  if(window.ResizeObserver){var ro=new ResizeObserver(rebuild);ro.observe(main);ro.observe(cv)}
  resize();
  window.ribbonKick=kick;
})();
/* ============================================================
   EFECTE LA SCROLL: fade-in pentru text/butoane + typewriter pentru titluri
   Se rulează o singură dată pentru fiecare element, prima dată când îl vezi.
   ============================================================ */
(function(){
  if(document.documentElement.classList.contains("paused")||!("IntersectionObserver" in window))return;

  /* ---------- 1. FADE-IN ----------
     FADE_TARGETS = ce elemente apar cu fade (selectori CSS)
     FADE_STAGGER = pauza (ms) între elementele care apar deodată
     HERO_DELAY   = cât așteaptă textul din prima secțiune, ca să apuce să se scrie numele
     Cât de lent/mare e fade-ul: în CSS, la .reveal (transition și translateY). */
  var FADE_TARGETS=".box, .link, footer, .ico";
  var FADE_STAGGER=90, HERO_DELAY=60;    /* prima secțiune: pornește aproape imediat */

  /* Elementele din afara primului ecran (hero) se animă abia după ce utilizatorul dă primul scroll,
     ca să nu se vadă animația la pornirea site-ului. */
  function afterFirstScroll(fn){
    if(window.scrollY>30){fn();return}
    function on(){if(window.scrollY>30){window.removeEventListener("scroll",on);fn()}}
    window.addEventListener("scroll",on,{passive:true});
  }

  var fadeIO=new IntersectionObserver(function(entries){
    var n=0;
    entries.forEach(function(en){
      if(!en.isIntersecting)return;
      var el=en.target;fadeIO.unobserve(el);
      var hero=!!el.closest(".hero");
      var wait=(hero?HERO_DELAY:0)+(n++)*(hero?Math.round(FADE_STAGGER*.65):FADE_STAGGER);
      setTimeout(function(){el.classList.add("in")},wait);
    });
  },{threshold:.2,rootMargin:"0px 0px -12% 0px"});
  var lateFade=[];
  document.querySelectorAll(FADE_TARGETS).forEach(function(el){
    el.classList.add("reveal");
    if(el.closest(".hero"))fadeIO.observe(el);else lateFade.push(el);
  });
  afterFirstScroll(function(){lateFade.forEach(function(el){fadeIO.observe(el)})});

  /* ---------- 2. TYPEWRITER ----------
     TYPE_TARGETS = ce titluri se scriu literă cu literă
     TYPE_SPEED   = milisecunde între litere (mai mic = mai repede)
     TYPE_START   = întârzierea titlului din prima secțiune (numele) */
  var TYPE_TARGETS="h1, h2";
  var TYPE_SPEED=55, TYPE_START=40;
  var HERO_TYPE_SPEED=36, HERO_TYPE_TOTAL=400;   /* numele din prima secțiune e scris complet în ~400 ms */

  function split(node,chars){
    Array.prototype.slice.call(node.childNodes).forEach(function(c){
      if(c.nodeType===3){
        var frag=document.createDocumentFragment();
        c.nodeValue.split(/(\s+)/).forEach(function(part){
          if(!part)return;
          if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));return}
          var w=document.createElement("span");w.className="tw-word";
          part.split("").forEach(function(ch){
            var s=document.createElement("span");s.className="tw-ch";s.textContent=ch;
            w.appendChild(s);chars.push(s);
          });
          frag.appendChild(w);
        });
        c.parentNode.replaceChild(frag,c);
      }else if(c.nodeType===1)split(c,chars);
    });
  }

  var typeIO=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(!en.isIntersecting)return;
      var h=en.target;typeIO.unobserve(h);h._typed=true;
      var hero=h.tagName==="H1",start=hero?TYPE_START:0;
      var speed=hero?Math.min(HERO_TYPE_SPEED,(HERO_TYPE_TOTAL-TYPE_START)/Math.max(1,h._chars.length)):TYPE_SPEED;
      h._chars.forEach(function(s,i){setTimeout(function(){s.classList.add("on")},start+i*speed)});
    });
  },{threshold:.6,rootMargin:"0px 0px -8% 0px"});
  var lateType=[];
  document.querySelectorAll(TYPE_TARGETS).forEach(function(h){
    h.setAttribute("aria-label",(h.innerText||h.textContent).replace(/\s+/g," ").trim());
    h._chars=[];split(h,h._chars);
    if(h.closest(".hero"))typeIO.observe(h);else lateType.push(h);
  });
  afterFirstScroll(function(){lateType.forEach(function(h){typeIO.observe(h)})});
  /* totul e pregătit (litere ascunse, clase .reveal puse): elementele pot fi afișate */
  clearTimeout(window.fxSafety);
  document.documentElement.classList.add("fx-ready");
})();
/* butonul ❚❚ / ▶: oprește sau pornește animațiile; alegerea rămâne pentru vizitele următoare */
(function(){
  var b=document.getElementById("anim"),d=document.documentElement;if(!b)return;
  function sync(){b.setAttribute("aria-pressed",d.classList.contains("paused")?"true":"false")}
  b.addEventListener("click",function(){
    var paused=!d.classList.contains("paused");
    d.classList.toggle("paused",paused);
    try{localStorage.setItem("anim",paused?"paused":"playing")}catch(e){}
    if(paused){   /* termină pe loc ce era în curs: titluri scrise, casete afișate */
      d.classList.add("fx-ready","fx-off");
      document.querySelectorAll(".tw-ch").forEach(function(c){c.classList.add("on")});
      document.querySelectorAll(".reveal").forEach(function(c){c.classList.add("in")});
    }
    if(window.ribbonKick)window.ribbonKick();
    sync();
  });
  sync();
})();
