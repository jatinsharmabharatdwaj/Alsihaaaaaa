(() => {
  'use strict';
  const canvas = document.querySelector('#sky');
  const ctx = canvas.getContext('2d', {alpha: false});
  const live = document.querySelector('#message');
  const replay = document.querySelector('#replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const C = {gold:[255,185,104], rose:[255,104,153], pearl:[255,229,197], lilac:[175,147,255], blue:[105,184,255]};
  const rand = (a,b) => a + Math.random()*(b-a);
  const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
  const rgba = (c,a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  let W=1,H=1,DPR=1, horizon=1, unit=1, background, stars=[], water=[], shells=[], letters=[], textLayout=[], scheduled=0, start=performance.now(), last=start, elapsed=0, revealed=false, burstAt=0, nextAmbient=10, textStart=3.8, manualPending=false;
  let showPlan=[], portraitImage=null, portraitLayout=[], portraitLayer=null, portraitParticles=[], portraitHeight=0, finaleOrigin={x:0,y:0};
  let seed=12345;
  function randomSeed(){ seed=(1664525*seed+1013904223)>>>0; return seed/4294967296; }
  function sr(a,b){return a+(b-a)*randomSeed();}
  function makeCanvas(w,h){const c=document.createElement('canvas'); c.width=Math.round(w);c.height=Math.round(h);return c;}

  function buildScene() {
    seed=6257; stars=[]; water=[];
    background=makeCanvas(W*DPR,H*DPR);
    const b=background.getContext('2d'); b.scale(DPR,DPR);
    const sky=b.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,'#050613');sky.addColorStop(.43,'#090b1e');sky.addColorStop(.78,'#161729');sky.addColorStop(1,'#29273a');
    b.fillStyle=sky;b.fillRect(0,0,W,H);
    // Subtle atmospheric light, all generated with mathematical gradients.
    const haze=b.createRadialGradient(W*.52,horizon*.78,0,W*.52,horizon*.78,Math.max(W,H)*.60);
    haze.addColorStop(0,'rgba(109,66,112,.10)');haze.addColorStop(.6,'rgba(39,47,95,.06)');haze.addColorStop(1,'rgba(0,0,0,0)');
    b.fillStyle=haze;b.fillRect(0,0,W,horizon);
    for(let i=0;i<Math.min(330,Math.floor(W*H/2600));i++){
      stars.push({x:sr(0,W),y:sr(0,horizon*.94),r:sr(.35,1.08),a:sr(.12,.65),phase:sr(0,TAU)});
    }
    // A slim crescent hangs over the waterfront.
    const moonX=W*.84,moonY=H*.11,r=clamp(unit*17,10,23);
    b.save();b.shadowColor='#ecdbc7';b.shadowBlur=19;b.fillStyle='#e2d4be';b.beginPath();b.arc(moonX,moonY,r,0,TAU);b.fill();b.restore();
    b.save();b.globalCompositeOperation='source-over';b.fillStyle='#080a19';b.beginPath();b.arc(moonX+r*.45,moonY-r*.24,r*.91,0,TAU);b.fill();b.restore();
    const waterGradient=b.createLinearGradient(0,horizon,0,H);
    waterGradient.addColorStop(0,'#101523');waterGradient.addColorStop(.45,'#09101c');waterGradient.addColorStop(1,'#050811');
    b.fillStyle=waterGradient;b.fillRect(0,horizon,W,H-horizon);
    const lamps=[];
    function lamp(x,y,col,alpha=1){b.fillStyle=rgba(col,alpha);b.fillRect(x,y,Math.max(1,unit*.85),Math.max(1,unit*.85));lamps.push({x,col});}
    // Layered city skyline with warm individual apartment windows.
    for(let layer=0;layer<3;layer++){
      let x=-12; const base=horizon+(layer-2)*2;
      while(x<W+20){
        let bw=sr(9,32)*(unit+.15),bh=sr(12,62)*unit*(1-layer*.16);
        if(randomSeed()<.06)bh*=1.6;
        const top=base-bh;
        b.fillStyle=['#141b2c','#101624','#0b101d'][layer];b.fillRect(x,top,bw,base-top);
        if(randomSeed()<.22){b.fillStyle='#292e42';b.fillRect(x+bw*.5,top-8*unit,1,8*unit);}
        for(let xx=x+3;xx<x+bw-2;xx+=Math.max(4,5*unit)){
          for(let yy=top+5;yy<base-2;yy+=Math.max(5,7*unit)){
            if(randomSeed()<.31){let c=randomSeed()<.55?C.gold:[117,153,193];b.fillStyle=rgba(c,sr(.13,.62));b.fillRect(xx,yy,1.5,1.1);if(yy>horizon-17*unit)lamps.push({x:xx,col:c});}
          }
        }
        x+=bw+sr(2,7)*unit;
      }
    }
    // An original sweeping suspension bridge with two towers.
    const deck=horizon-9*unit,t1=W*.24,t2=W*.75,top=deck-83*unit,x0=W*.035,x1=W*.965;
    b.lineWidth=Math.max(1,unit);
    function cableY(x){
      if(x<t1)return lerp(deck,top,Math.pow(clamp((x-x0)/(t1-x0)),1.45));
      if(x>t2)return lerp(top,deck,1-Math.pow(clamp((x1-x)/(x1-t2)),1.45));
      const p=clamp((x-t1)/(t2-t1));return top+(deck-top-17*unit)*4*p*(1-p);
    }
    b.strokeStyle='rgba(119,174,204,.57)';b.beginPath();
    for(let x=x0;x<=x1+1;x+=2){const y=cableY(x);if(x===x0)b.moveTo(x,y);else b.lineTo(x,y);}b.stroke();
    for(let x=x0;x<x1;x+=Math.max(5,8*unit)){
      const y=cableY(x);b.strokeStyle='rgba(85,131,166,.22)';b.beginPath();b.moveTo(x,y);b.lineTo(x,deck);b.stroke();
      b.fillStyle='rgba(157,192,219,.6)';b.fillRect(x,y,1,1);
    }
    for(const t of [t1,t2]){
      const gap=5*unit;b.lineWidth=Math.max(1,2*unit);b.strokeStyle='#47627b';
      for(const xx of [t-gap,t+gap]){b.beginPath();b.moveTo(xx,deck+4);b.lineTo(xx,top);b.stroke();}
      b.beginPath();b.moveTo(t-gap,top);b.lineTo(t+gap,top);b.moveTo(t-gap,lerp(top,deck,.48));b.lineTo(t+gap,lerp(top,deck,.48));b.stroke();
      b.save();b.shadowBlur=8;b.shadowColor='#ff6754';b.fillStyle='#ff947b';b.beginPath();b.arc(t,top-2,Math.max(1.25,unit),0,TAU);b.fill();b.restore();
      lamps.push({x:t,col:[130,186,220]});
    }
    b.lineWidth=Math.max(1,2*unit);b.strokeStyle='#58718a';b.beginPath();b.moveTo(x0,deck);b.lineTo(x1,deck);b.stroke();
    for(let x=x0;x<x1;x+=Math.max(4,5.5*unit))lamp(x,deck-1,randomSeed()<.7?C.gold:[130,190,225],sr(.4,.9));
    b.fillStyle='#29374b';b.fillRect(0,horizon,W,1);
    for(let x=0;x<W;x+=Math.max(3.5,5*unit))if(randomSeed()<.8)lamp(x,horizon-1,randomSeed()<.64?[255,193,113]:[125,178,212],sr(.25,.8));
    for(const l of lamps){
      for(let j=0;j<9;j++){
        const q=sr(.015,.97);
        water.push({x:l.x+sr(-1,1)*(3+q*30)*unit,y:horizon+q*(H-horizon),q,len:sr(.8,4.4)*unit*(1+q),c:l.col,a:sr(.09,.40)*(1-q)**1.75,phase:sr(0,TAU)});
      }
    }
    // fine water texture
    for(let i=0;i<Math.min(1800,W*2);i++){
      let q=sr(0,1),y=horizon+q*(H-horizon),x=sr(0,W),len=sr(1,11)*(q+.4);
      b.fillStyle=rgba([105,139,171],sr(.012,.06)*(1-q*.55));b.fillRect(x,y,len,.6);
    }
  }

  function makePortrait(){
    portraitLayout=[]; portraitLayer=null; portraitHeight=0;
    if(!portraitImage)return;
    // Use the uploaded photo itself, sampling actual colors and never drawing
    // the raw image on the visible canvas. Crop around the two faces.
    const aspect=1.10;
    const ph=Math.min(horizon*.55,W*.88/aspect,465);
    const pw=ph*aspect;
    const ox=(W-pw)/2, oy=horizon*.045;
    portraitHeight=oy+ph;
    const gap=clamp(Math.min(pw/155,ph/141),1.65,3.2);
    const cols=Math.max(2,Math.round(pw/gap)), rows=Math.max(2,Math.round(ph/gap));
    const source=makeCanvas(cols,rows), c=source.getContext('2d',{willReadFrequently:true});
    const iw=portraitImage.naturalWidth,ih=portraitImage.naturalHeight;
    const cropW=iw,cropH=iw/aspect, cropY=clamp(ih*.16,0, Math.max(0,ih-cropH));
    c.drawImage(portraitImage,0,cropY,cropW,cropH,0,0,cols,rows);
    let data;
    try {data=c.getImageData(0,0,cols,rows).data;}
    catch(error){console.warn('Portrait could not be sampled.',error);portraitHeight=0;return;}
    portraitLayer=makeCanvas(W*DPR,H*DPR);
    const layer=portraitLayer.getContext('2d');layer.scale(DPR,DPR);
    const dx=pw/cols,dy=ph/rows;
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const i=(y*cols+x)*4, u=(x+.5)/cols,v=(y+.5)/rows;
      // A gentle irregular vignette breaks the rectangle into fading embers.
      const edge=Math.min(u/.12,(1-u)/.12,v/.11,(1-v)/.15,1);
      const corners=Math.max(0,((u-.5)/.58)**8+((v-.5)/.61)**8);
      const feather=clamp(smooth(clamp(edge))*(1-.62*corners));
      if(feather<.045||Math.random()>Math.min(1,feather*1.9))continue;
      const raw=[data[i],data[i+1],data[i+2]];
      const light=(raw[0]*.299+raw[1]*.587+raw[2]*.114)/255;
      const brightness=.86+.38*light;
      const rgb=raw.map((n,j)=>Math.round(clamp(n*brightness+(j===0?16:j===1?7:4),0,255)));
      const radius=Math.min(dx,dy)*rand(.37,.48);
      const p={x:ox+(x+.5)*dx+rand(-.14,.14)*dx,y:oy+(y+.5)*dy+rand(-.14,.14)*dy,c:rgb,phase:rand(0,TAU),radius,alpha:feather*(.72+.28*light),hot:light>.63&&Math.random()<.08};
      portraitLayout.push(p);
      layer.fillStyle=rgba(rgb,p.alpha);layer.beginPath();layer.arc(p.x,p.y,radius,0,TAU);layer.fill();
      if(p.hot){layer.fillStyle=rgba(C.pearl,p.alpha*.42);layer.fillRect(p.x-.32,p.y-.32,.64,.64);}
    }
  }

  function makeText(){
    makePortrait();
    const mask=makeCanvas(W,H),m=mask.getContext('2d',{willReadFrequently:true});
    m.textAlign='center';m.textBaseline='middle';m.fillStyle='#fff';
    const phrase='I love you, Alisha';
    const maxWidth=Math.min(W*.89,790);
    let fontSize=clamp(Math.min(W*.070,H*.073),25,83);
    m.font=`italic 600 ${fontSize}px Georgia, 'Times New Roman', serif`;
    fontSize*=Math.min(1,maxWidth/m.measureText(phrase).width);
    m.font=`italic 600 ${fontSize}px Georgia, 'Times New Roman', serif`;
    const y1=portraitHeight?Math.min(horizon*.78,portraitHeight+fontSize*.69+12):horizon*.38;
    m.fillText(phrase,W*.5,y1);
    const data=m.getImageData(0,0,mask.width,mask.height).data;
    const gap=clamp(Math.min(W/230,H/220),1.6,3.2);
    textLayout=[];
    for(let y=Math.max(0,y1-fontSize);y<Math.min(H,y1+fontSize);y+=gap)for(let x=W*.035;x<W*.965;x+=gap){
      const ix=Math.floor(x),iy=Math.floor(y);
      if(data[(iy*mask.width+ix)*4+3]>100){
        textLayout.push({x:x+rand(-.35,.35),y:y+rand(-.35,.35),c:Math.random()<.65?C.pearl:C.rose,phase:rand(0,TAU),radius:rand(.73,1.21)*clamp(gap*.40,.78,1.5)});
      }
    }
    const hy=Math.min(horizon*.88,y1+fontSize*.75+11),radius=clamp(unit*1.14,.65,1.6);
    for(let i=0;i<140;i++){
      let t=i/140*TAU;
      let xx=16*Math.sin(t)**3,yy=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);
      textLayout.push({x:W*.5+xx*radius,y:hy-yy*radius,c:C.rose,phase:rand(0,TAU),radius:clamp(gap*.4,.7,1.4)});
    }
  }
  function resize(){
    W=window.innerWidth;H=window.innerHeight;
    DPR=Math.min(1.8,devicePixelRatio||1);
    canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
    ctx.setTransform(DPR,0,0,DPR,0,0);
    horizon=H*.76;unit=clamp(Math.min(W/790,H/680),.62,1.45);
    buildScene();makeText();
    if(revealed){createLetters();burstAt=Math.min(burstAt,elapsed-4.0);}
  }

  function reset(){
    shells=[];letters=[];portraitParticles=[];revealed=false;scheduled=0;nextAmbient=8.4;live.textContent='';
    start=performance.now();last=start;elapsed=0;
    const intro=[
      {at:.22,x:.27,y:.29,c:C.gold,type:'willow',size:.72},
      {at:1.05,x:.73,y:.36,c:C.rose,type:'heart',size:.72},
      {at:2.60,x:.5,y:.32,c:C.gold,type:'message',size:3.2},
      {at:2.85,x:.23,y:.29,c:C.gold,type:'willow',size:1.35},
      {at:2.85,x:.77,y:.29,c:C.rose,type:'willow',size:1.35},
      {at:5.65,x:.11,y:.24,c:C.rose,type:'willow',size:.7},
      {at:5.85,x:.89,y:.26,c:C.gold,type:'willow',size:.75},
      {at:6.05,x:.19,y:.54,c:C.lilac,type:'ring',size:.62},
      {at:6.45,x:.81,y:.51,c:C.rose,type:'heart',size:.65}
    ];
    showPlan=reduced?[]:intro;
    if(reduced){revealed=true;burstAt=-5;createLetters();live.textContent='I love you, Alisha';}
  }
  function createLetters(){
    finaleOrigin={x:W*.5,y:H*.32};
    function scatter(p,portrait){
      const angle=rand(0,TAU),dist=rand(.13,.48)*Math.min(W,H);
      return {...p,sx:finaleOrigin.x,sy:finaleOrigin.y,dx:Math.cos(angle)*dist,dy:Math.sin(angle)*dist,
        delay:portrait?rand(.38,1.0):rand(1.05,1.8),duration:portrait?rand(1.4,2.35):rand(1.15,1.85)};
    }
    portraitParticles=portraitLayout.map(p=>scatter(p,true));
    letters=textLayout.map(p=>scatter(p,false));
  }
  function launch(x,y,c,type='peony',size=1){
    const duration=type==='message'?1.18:rand(.83,1.15);
    shells.push({x:x*W,y:y*H,origin:clamp(x+rand(-.07,.07),.06,.94)*W,
      born:elapsed,duration,c,type,size,exploded:false,particles:[],flash:0});
  }
  function explode(sh){
    sh.exploded=true;sh.flash=elapsed;
    if(sh.type==='message'){
      createLetters();revealed=true;burstAt=elapsed;live.textContent='I love you, Alisha';
    }
    const count=sh.type==='message'?650:sh.type==='willow'?150:110;
    for(let i=0;i<count;i++){
      const angle=sh.type==='ring'?i/count*TAU:rand(0,TAU);
      const radius=sh.type==='ring'?rand(.88,1.12):sh.type==='message'?rand(.28,1.38):rand(.40,1.20);
      const speed=radius*Math.min(H,W)*.155*sh.size;
      sh.particles.push({vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:sh.type==='message'?rand(2.8,4.4):sh.type==='willow'?rand(2.3,3.45):rand(1.35,2.6),seed:rand(0,TAU),c:sh.type==='message'?[C.gold,C.gold,C.pearl,C.gold][Math.floor(rand(0,4))]:Math.random()<.16?C.pearl:sh.c,r:rand(.55,1.5)*unit});
    }
  }
  function particlePoint(sh,p,a){
    if(sh.type==='heart'){
      const [x,y]=heart(TAU*sh.particles.indexOf(p)/sh.particles.length);
      const r=Math.min(W,H)*.16*sh.size*(1-Math.exp(-3*a));
      return [sh.x+x*r,sh.y+y*r+6*a*a];
    }
    const k=sh.type==='willow'?.63:.89;
    const f=-Math.expm1(-k*Math.max(0,a))/k;
    const gravity=(sh.type==='willow'?32:23)*unit;
    return [sh.x+p.vx*f,sh.y+p.vy*f+gravity/k*(a-f)];
  }
  function glow(x,y,r,c,a){
    if(a<=0)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgba(c,a));g.addColorStop(.24,rgba(c,a*.55));g.addColorStop(1,rgba(c,0));
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function dot(x,y,r,c,a){
    ctx.fillStyle=rgba(c,a);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  }
  function drawShell(sh){
    const age=elapsed-sh.born;
    if(age<sh.duration){
      const pos=t=>{
        const p=1-(1-clamp(t/sh.duration))**1.35;
        return [lerp(sh.origin,sh.x,p),lerp(horizon,sh.y,p)];
      };
      for(let j=17;j>=0;j--){
        let p=pos(age-j*.014),f=(1-j/18)**1.6;
        dot(...p,Math.max(.48,unit*1.3*f),C.gold,f*.8);
      }
      let [x,y]=pos(age);glow(x,y,12*unit,C.gold,.6);dot(x,y,Math.max(1.5,unit*1.8),C.pearl,1);return true;
    }
    if(!sh.exploded)explode(sh);
    const ageBurst=elapsed-sh.flash;
    glow(sh.x,sh.y,(sh.type==='message'?175:65)*unit,sh.c,Math.max(0,1-ageBurst*3.3)*.65);
    if(sh.type==='message'&&ageBurst<.85){
      const r=ageBurst*Math.min(W,H)*.49;
      ctx.strokeStyle=rgba(C.pearl,(1-ageBurst/.85)*.40);ctx.lineWidth=2*unit;
      ctx.beginPath();ctx.arc(sh.x,sh.y,r,0,TAU);ctx.stroke();
    }
    let alive=0;
    for(const p of sh.particles){
      if(ageBurst>p.life)continue;
      alive++;
      let a=clamp(1-ageBurst/p.life);
      let flicker=.61+.39*Math.sin(ageBurst*31+p.seed)**2;
      let alpha=Math.min(1,a*2.8)*flicker;
      const [x,y]=particlePoint(sh,p,ageBurst);
      const trail=sh.type==='message'?.56:sh.type==='willow'?.43:.23;
      for(let j=4;j>0;j--){
        let from=particlePoint(sh,p,Math.max(0,ageBurst-j*trail/4));
        let to=particlePoint(sh,p,Math.max(0,ageBurst-(j-1)*trail/4));
        ctx.strokeStyle=rgba(p.c,alpha*(.85-j*.16));ctx.lineWidth=Math.max(.55,p.r*.82);ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
      }
      dot(x,y,p.r,p.c,alpha);
      if(alpha>.5){dot(x,y,Math.max(.45,p.r*.53),C.pearl,alpha*.9);}
      if(p.seed<1.3)glow(x,y,p.r*6+2,p.c,alpha*.35);
    }
    // reflected firelight glittering on the water
    const power=Math.max(0,1-ageBurst/3.1)*Math.min(ageBurst*5,1);
    if(power>0)for(let i=0;i<42;i++){
      const q=(i*.618034)%1;const x=sh.x+Math.sin(i*7.3+elapsed*3)*(15+q*90)*unit;
      const y=horizon+q*(H-horizon);ctx.fillStyle=rgba(sh.c,power*(1-q)*(.11+.21*Math.sin(i+elapsed*8)**2));ctx.fillRect(x,y,unit*(1+i%5),1);
    }
    return alive>0;
  }
  function drawLetters(){
    if(!revealed)return;
    const t=elapsed-burstAt;
    // Draw the exact uploaded portrait as a shimmering point cloud. Once the
    // particles settle, cache the static dots and animate only selected glints.
    if(portraitLayer){
      if(t>=3.6){
        ctx.drawImage(portraitLayer,0,0,W,H);
        for(let i=0;i<portraitParticles.length;i+=39){
          const p=portraitParticles[i],a=(.5+.5*Math.sin(elapsed*3+p.phase))**8*p.alpha;
          if(a>.1)dot(p.x,p.y,p.radius*.54,C.pearl,a*.80);
        }
      }else{
        for(const p of portraitParticles){
          const progress=clamp((t-p.delay)/p.duration);
          if(progress<=0)continue;
          const e=1-(1-progress)**3,swing=Math.sin(Math.PI*progress)*(1-progress)*1.8;
          const depth=1/(1+.35*Math.sin(p.phase)*swing);
          const x=p.sx+((p.x-p.sx)*e+p.dx*swing)*depth,y=p.sy+((p.y-p.sy)*e+p.dy*swing)*depth;
          const alpha=p.alpha*clamp(progress*2);
          ctx.fillStyle=rgba(p.c,alpha);
          const r=p.radius*(.75+.25*progress);
          ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
          if(p.hot&&progress<.8)dot(x,y,r*.40,C.pearl,alpha);
        }
      }
    }
    let strength=clamp(t/1.25);
    // Soft aura beneath the assembled lettering.
    const aura=ctx.createRadialGradient(W*.5,H*.30,0,W*.5,H*.30,Math.min(W,H)*.47);
    aura.addColorStop(0,rgba(C.rose,.042*strength));aura.addColorStop(1,rgba(C.rose,0));ctx.fillStyle=aura;ctx.fillRect(0,0,W,horizon*.68);
    ctx.save();
    for(const p of letters){
      const s=clamp((t-p.delay)/p.duration);
      if(s<=0)continue;
      const e=1-(1-s)**3;
      let swing=Math.sin(Math.PI*s)*(1-s)*1.6;
      let x=lerp(p.sx,p.x,e)+p.dx*swing,y=lerp(p.sy,p.y,e)+p.dy*swing;
      const twinkle=.74+.26*Math.sin(elapsed*3.4+p.phase)**2;
      const alpha=clamp(s*2)*twinkle;
      // A large, soft spark followed by its hot point.
      if(p.phase<1.6&&s>.4) {ctx.fillStyle=rgba(p.c,alpha*.11);ctx.beginPath();ctx.arc(x,y,p.radius*3.2,0,TAU);ctx.fill();}
      dot(x,y,p.radius,p.c,alpha);
      if(p.phase<3.3)dot(x,y,Math.max(.45,p.radius*.43),C.pearl,alpha*.66);
    }
    ctx.restore();
    if(t<2.1){
      // Short, outward firework flash leading into the letters.
      glow(W*.5,H*.27,60*unit,C.pearl,Math.max(0,1-t/.65)*.18);
    }
  }
  const controls=replay.parentElement;
  controls.insertAdjacentHTML('beforeend',`
    <style>
    .actions{display:flex;gap:7px;align-items:center}
    .actions button{padding:10px 13px}
    #note{color:#ffcfda;border-color:#ff92ad88;box-shadow:0 0 22px #ff57753a}
    [hidden]{display:none!important}
    #hint.verse{font:italic clamp(15px,4vw,23px) Georgia;color:#fff0d8;opacity:1}
    dialog{background:linear-gradient(145deg,#291827,#101425);border:1px solid #eeb68865;color:#ffe6d2;border-radius:22px;width:min(410px,92vw);padding:25px;text-align:center}
    dialog::backdrop{background:#030412cb;backdrop-filter:blur(6px)}
    dialog p{white-space:pre-line;text-align:left;font:italic 20px/1.48 Georgia;min-height:12em}
    dialog button{margin:6px auto}
    dialog img{max-height:48vh;max-width:100%;border:5px solid ivory}
    @media(max-height:480px){.controls{gap:4px;flex-direction:column;bottom:3px}.actions button{padding:7px 10px}#hint.verse{font-size:14px}}
    </style>
    <div class="actions"><button id="note" hidden>♡ Open letter</button><button id="song">♪ Play Perfect</button></div>
    <input hidden type="file" accept="audio/*" id="track">
  `);
  controls.querySelector('.actions').prepend(replay);
  document.body.insertAdjacentHTML('beforeend',`<dialog aria-label="A letter for Alisha"><button id="closeNote">Close ×</button><p></p><button id="album">Our photos</button><section hidden><img alt="A moment together"><button id="nextPhoto">Next photo →</button><small id="count"></small><button id="more">Add photos on this device</button><input type="file" multiple accept="image/*" hidden></section></dialog>`);
  const $=id=>document.getElementById(id), box=document.querySelector('dialog'), music=new Audio('perfect.mp3'); music.loop=true; music.volume=.55;
  const photos=[window.COUPLE_PORTRAIT,...Array.from({length:5},(_,i)=>'memory-'+(i+1)+'.jpg')], gallery=box.querySelector('section'), file=gallery.querySelector('input'), picture=gallery.querySelector('img');
  let index=0,timer,slide;
  function displayPhoto(){
    picture.src=photos[index];
    $('count').textContent=(index+1)+' / '+photos.length;
  }
  function advance(){index=(index+1)%photos.length;displayPhoto()}
  canvas.addEventListener('pointerdown',()=>{if(!music.currentTime&&music.paused)music.play().catch(()=>{})},{once:true});
  $('song').onclick=()=>music.src?(music.paused?music.play().catch(()=>music.removeAttribute('src')):music.pause()):$('track').click();
  $('track').onchange=e=>{if(e.target.files.length){music.src=URL.createObjectURL(e.target.files[0]);music.loop=true;music.play().catch(()=>alert('Choose a playable audio file.'))}};
  music.onplay=()=>$('song').textContent='♪ Pause';
  music.onpause=()=>$('song').textContent='♪ Play';
  const words='Alisha,\n\nI love that in this picture we’re just standing next to each other. That’s where I want to be, even on the most ordinary days.\n\nI love you.\nJatin';
  $('note').onclick=()=>{
    box.showModal();gallery.hidden=true;$('album').hidden=false;
    const line=box.querySelector('p');line.hidden=false;line.textContent=reduced?words:'';
    let n=0;if(!reduced)timer=setInterval(()=>{line.textContent=words.slice(0,++n);if(n>=words.length)clearInterval(timer)},32);
  };
  box.onclose=()=>{clearInterval(timer);clearInterval(slide)};
  $('closeNote').onclick=()=>box.close();
  $('album').onclick=()=>{clearInterval(timer);box.querySelector('p').hidden=true;$('album').hidden=true;gallery.hidden=false;displayPhoto();if(!reduced)slide=setInterval(advance,5000)};
  $('more').onclick=()=>file.click();
  file.onchange=()=>{if(file.files.length){index=photos.length;for(const f of file.files)photos.push(URL.createObjectURL(f));displayPhoto();$('nextPhoto').hidden=false}};
  $('nextPhoto').onclick=()=>{clearInterval(slide);advance()};
  function heart(a){
    return [Math.sin(a)**3,-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16];
  }
  function skyDetails(){
    const end=revealed&&elapsed-burstAt>3.5;
    if($('note').hidden===end){
      $('note').hidden=!end;$('hint').classList.toggle('verse',end);
      $('hint').textContent=end?'In every lifetime, I would choose you.':'Tap the sky to light a firework';
    }
    ctx.save();
    if(!reduced){
      const q=(elapsed+1)%6;
      if(q<1.4)for(let i=0;i<65;i++)dot(W*(.92-.46*q)+i*2,H*(.04+.17*q)-i*.65,1,C.pearl,(1-i/65)*(1-q/1.4));
      for(let i=0;i<6;i++){
        const f=(elapsed*.043+i*.353)%1,x=W*((i%2?.91:.09)+.035*Math.sin(i+elapsed*.6)),y=horizon*(1-f);
        glow(x,y,25,C.gold,.23);ctx.fillStyle='#ff984c';ctx.beginPath();ctx.roundRect(x-5,y-8,10,15,4);ctx.fill();dot(x,y+3,3,C.pearl,1);
        if(W>730&&i<2){ctx.textAlign='center';ctx.font='italic 16px Georgia';ctx.fillStyle='#ffe0b8';ctx.fillText(i?'My always':'My favourite smile',x,y+25)}
      }
    }
    if(end){
      const h=portraitHeight-horizon*.045;
      for(let i=0;i<400;i++){
        const [u,v]=heart(TAU*i/400),x=W/2+u*Math.min(W*.48,h*.8),y=horizon*.045+h*(.437+.57*v);
        dot(x,y,1.25,C.rose,.7);if(i%5===0)glow(x,y,6,C.rose,.36+.2*Math.sin(i+elapsed*3));
      }
    }
    ctx.restore();
  }
  function frame(now){
    elapsed=(now-start)/1000;last=now;
    while(scheduled<showPlan.length&&elapsed>=showPlan[scheduled].at){
      const s=showPlan[scheduled++];launch(s.x,s.y,s.c,s.type,s.size);
    }
    if(!reduced&&revealed&&elapsed>nextAmbient){
      nextAmbient+=rand(1.9,3.1);
      const left=Math.random()<.5, x=left?rand(.055,.2):rand(.8,.945);
      // Preserve the message's legibility: later fireworks stay at the sides.
      launch(x,rand(.33,.58),Math.random()<.58?C.gold:C.rose,Math.random()<.5?'willow':'peony',rand(.45,.65));
    }
    ctx.globalCompositeOperation='source-over';ctx.drawImage(background,0,0,W,H);
    ctx.globalCompositeOperation='lighter';
    for(const s of stars){const a=s.a*(.53+.47*Math.sin(elapsed*1.4+s.phase)**2);dot(s.x,s.y,s.r,[174,185,220],a);}
    for(const w of water){
      const flicker=.35+.65*Math.sin(elapsed*(1.3+w.q*2)+w.phase)**2;
      const xx=w.x+Math.sin(elapsed*1.85+w.phase)*(2+w.q*7)*unit;
      ctx.fillStyle=rgba(w.c,w.a*flicker);ctx.fillRect(xx,w.y,w.len,Math.max(.5,unit*.65));
    }
    if(!reduced&&elapsed>2.6&&elapsed<3.9){
      ctx.globalCompositeOperation='source-over';ctx.fillStyle=rgba([0,0,8],.87*Math.sin(Math.PI*(elapsed-2.6)/1.3));ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    }
    shells=shells.filter(drawShell);
    drawLetters();skyDetails();
    ctx.globalCompositeOperation='source-over';requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown',ev=>{
    let x=clamp(ev.clientX/W,.05,.95), y=clamp(ev.clientY/H,.08,.62);
    if(revealed&&x>.2&&x<.8)y=Math.max(y,.58);
    if(shells.length<18)launch(x,y,[C.rose,C.gold,C.lilac,C.blue][Math.floor(rand(0,4))],'heart',.85);
  });
  replay.addEventListener('click',reset);
  window.addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&performance.now()-last>2000)reset();});
  function boot(){resize();reset();requestAnimationFrame(frame);}
  if(window.COUPLE_PORTRAIT){
    const photo=new Image();photo.onload=()=>{portraitImage=photo;boot();};photo.onerror=boot;photo.src=window.COUPLE_PORTRAIT;
  }else{
    const photo=new Image();photo.onload=()=>{portraitImage=photo;boot();};photo.onerror=boot;photo.src='couple.webp';
  }
})();
