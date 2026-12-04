(() => {
  const canvas=document.getElementById("art"),ctx=canvas.getContext("2d",{alpha:true});
  const replay=document.getElementById("replay"),musicToggle=document.getElementById("musicToggle");
  const TAU=Math.PI*2,reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w=0,h=0,dpr=1,particles=[],raf=0,start=0,last=0,audio=null,musicOn=false,fireflies=[],falling=[],bursts=[],toastTimer;
  const rand=(a,b)=>a+Math.random()*(b-a),ease=t=>1-Math.pow(1-t,3);
  function add(x,y,color,size=1.5){particles.push({x:rand(-w*.12,w*1.12),y:rand(-h*.12,h*1.12),tx:x,ty:y,color,size,phase:Math.random()*TAU,delay:rand(0,.65)});}
  function line(x1,y1,x2,y2,n,color,size=1.5,spread=2){for(let i=0;i<n;i++){const t=Math.random();add(x1+(x2-x1)*t+rand(-spread,spread),y1+(y2-y1)*t+rand(-spread,spread),color,rand(size*.7,size*1.3));}}
  function petal(cx,cy,a,len,width,color,n=110){const ca=Math.cos(a),sa=Math.sin(a);for(let i=0;i<n;i++){const t=Math.pow(Math.random(),.72),edge=Math.pow(Math.sin(Math.PI*t),.78),side=edge*width*(.48+.52*t)*rand(-1,1);const x=cx+ca*len*t-sa*side,y=cy+sa*len*t+ca*side;const shade=Math.random();add(x,y,shade>.91?"#fff0e8":shade<.16?"#9f426f":color,rand(1.05,2.05));}for(let j=0;j<3;j++){const off=(j-1)*width*.19;line(cx+ca*len*.13-sa*off,cy+sa*len*.13+ca*off,cx+ca*len*.88-sa*off*.16,cy+sa*len*.88+ca*off*.16,Math.max(4,Math.round(n*.025)),j===1?"#fff0e8":"#f9c4d5",.42,Math.max(.35,width*.012));}for(let i=0;i<Math.max(5,Math.round(n*.055));i++){const t=rand(.2,.94),side=(Math.random()<.5?-1:1)*Math.pow(Math.sin(Math.PI*t),.78)*width*.92;add(cx+ca*len*t-sa*side,cy+sa*len*t+ca*side,"#fff0df",rand(.65,1.05));}}
  function dotCenter(cx,cy,r,colors,n=85){for(let i=0;i<n;i++){const a=Math.random()*TAU,d=Math.sqrt(Math.random())*r;add(cx+Math.cos(a)*d,cy+Math.sin(a)*d,colors[i%colors.length],rand(1.2,2));}}
  function rose(cx,cy,r,p){for(let layer=0;layer<4;layer++){const count=[5,7,9,11][layer],ring=r*[.08,.24,.43,.62][layer],len=r*[.48,.58,.68,.7][layer],width=r*[.27,.235,.205,.18][layer];for(let i=0;i<count;i++){const a=TAU*i/count+layer*.31,px=cx+Math.cos(a)*ring,py=cy+Math.sin(a)*ring*.72;petal(px,py,a,len,width,p[(i+layer)%p.length],layer===3?100:82);}}for(let i=0;i<145;i++){const a=i*.19,rr=r*(.025+i/145*.24);add(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.8,p[i%p.length],rand(1.1,1.8));}}
  function orchid(cx,cy,r,p){const a=[-Math.PI/2,-.12,Math.PI*.2,Math.PI*.8,Math.PI*1.12],l=[1,.94,.82,.82,.94];a.forEach((v,i)=>petal(cx,cy,v,r*l[i],r*.34,p[i%p.length],135));petal(cx,cy,Math.PI/2,r*.62,r*.36,"#f6a4ca",130);petal(cx,cy,Math.PI/2,r*.42,r*.19,"#ffe5ae",75);dotCenter(cx,cy,r*.13,["#fff0bd","#b65a86","#f9c4d5"],65);}
  function lily(cx,cy,r,p){for(let i=0;i<6;i++){const a=-Math.PI/2+i*TAU/6;petal(cx,cy,a,r*1.12,r*.23,p[i%p.length],155);line(cx+Math.cos(a)*r*.2,cy+Math.sin(a)*r*.2,cx+Math.cos(a)*r*.88,cy+Math.sin(a)*r*.88,9,"#fff0c9",.8,1);}dotCenter(cx,cy,r*.18,["#f7d77e","#fff0b5","#d98b6a"],85);}
  let currentPalette=0;
  function buildBouquet(){particles=[];const s=Math.min(w/440,h/610,1.25),cx=w/2,base=h*.78,width=Math.min(w*.9,590)*Math.min(1.12,s*1.12),r=Math.min(70*s,h*.105);const blooms=[
    {x:cx-width*.31,y:base-r*2.35,r:r*.91,t:"rose",p:songs[currentSong].colors[0]},
    {x:cx,y:base-r*3.03,r:r*1.08,t:"lily",p:songs[currentSong].colors[2]},
    {x:cx+width*.31,y:base-r*2.35,r:r*.96,t:"orchid",p:songs[currentSong].colors[1]},
    {x:cx-width*.16,y:base-r*1.35,r:r*.76,t:"orchid",p:songs[currentSong].colors[1]},
    {x:cx+width*.17,y:base-r*1.34,r:r*.79,t:"rose",p:songs[currentSong].colors[0]}
  ];const greens=["#76b88b","#9acb9a","#4f956d","#b1ce91"];blooms.forEach((b,i)=>line(b.x,b.y+b.r*.48,cx+(i-2)*width*.075,base+r*1.55,85,greens[i%4],1.6,2));for(let i=0;i<11;i++){const side=i%2?1:-1,t=.2+Math.floor(i/2)*.075,x=cx+side*width*(.1+t*.36),y=base-r*1.25+t*r*2.25,a=side*.55,len=r*rand(.4,.68);for(let j=0;j<42;j++){const q=Math.random(),v=rand(-1,1)*Math.sin(Math.PI*q)*len*.2;add(x+Math.cos(a)*len*q-Math.sin(a)*v,y-Math.sin(a)*len*q+Math.cos(a)*v,greens[i%4],rand(1,1.8));}}blooms.forEach(b=>b.t==="rose"?rose(b.x,b.y,b.r,b.p):b.t==="orchid"?orchid(b.x,b.y,b.r,b.p):lily(b.x,b.y,b.r,b.p));const ky=base+r*.48;dotCenter(cx,ky,r*.22,["#f3a5c0","#e9a0bb","#ffd2df"],130);line(cx-r*.12,ky,cx-width*.25,base+r*1.4,115,"#d982a6",1.6,2);line(cx+r*.12,ky,cx+width*.26,base+r*1.35,115,"#e6a0bb",1.6,2);if(particles.length>3500){const step=particles.length/3500;particles=Array.from({length:3500},(_,i)=>particles[Math.floor(i*step)]);}}
  function seedAtmosphere(){fireflies=Array.from({length:reduced?0:24},()=>({x:rand(0,w),y:rand(0,h),r:rand(1,2.4),speed:rand(.12,.42),phase:rand(0,TAU),drift:rand(-.25,.25)}));falling=Array.from({length:reduced?0:13},()=>({x:rand(0,w),y:rand(-h,h),r:rand(3,6),speed:rand(.25,.7),sway:rand(.5,1.6),phase:rand(0,TAU),rot:rand(0,TAU)}));}
  function restart(){cancelAnimationFrame(raf);buildBouquet();seedAtmosphere();start=last=performance.now();raf=requestAnimationFrame(draw);}
  function draw(now){const dt=Math.min(40,now-last);last=now;ctx.clearRect(0,0,w,h);const elapsed=(now-start)/1000,groups=new Map();for(const p of particles){const q=reduced?1:Math.max(0,Math.min(1,(elapsed-p.delay)/4.6)),t=ease(q),swirl=(1-t)*1.25,a=p.phase+swirl*TAU,rad=(1-t)*Math.min(w,h)*.34,tx=p.tx+Math.cos(a)*rad,ty=p.ty+Math.sin(a)*rad,follow=1-Math.pow(.001,dt/1000);p.x+=(tx-p.x)*follow;p.y+=(ty-p.y)*follow;let g=groups.get(p.color);if(!g){g=[];groups.set(p.color,g);}g.push(p.x,p.y,p.size*(.8+.2*Math.sin(now*.002+p.phase)));}ctx.globalAlpha=1;for(const [color,points] of groups){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<points.length;i+=3){ctx.moveTo(points[i]+points[i+2],points[i+1]);ctx.arc(points[i],points[i+1],points[i+2],0,TAU);}ctx.fill();}
    // Floating fireflies: soft, tiny glows, batched separately from the bouquet.
    for(const f of fireflies){f.y-=f.speed*dt*.045;f.x+=Math.sin(now*.0007+f.phase)*f.drift;if(f.y<-8){f.y=h+8;f.x=rand(0,w);}const pulse=.35+.65*(.5+.5*Math.sin(now*.002+f.phase));ctx.globalAlpha=pulse*.75;ctx.fillStyle="#ffe6a8";ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,TAU);ctx.fill();ctx.globalAlpha=pulse*.16;ctx.beginPath();ctx.arc(f.x,f.y,f.r*4.2,0,TAU);ctx.fill();}
    // Slow falling petals.
    for(const p of falling){p.y+=p.speed*dt*.055;p.x+=Math.sin(now*.001+p.phase)*p.sway*.15;p.rot+=.001*dt;if(p.y>h+15){p.y=-15;p.x=rand(0,w);}ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=.38;ctx.fillStyle="#e98bab";ctx.beginPath();ctx.ellipse(0,0,p.r*.55,p.r,0,0,TAU);ctx.fill();ctx.restore();}
    // Short-lived heart / firefly bursts.
    bursts=bursts.filter(b=>b.life>0);for(const b of bursts){b.x+=b.vx*dt*.06;b.y+=b.vy*dt*.06;b.life-=dt;ctx.globalAlpha=Math.max(0,b.life/900);ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,TAU);ctx.fill();}ctx.globalAlpha=1;raf=requestAnimationFrame(draw);}
  function resize(){dpr=Math.min(devicePixelRatio||1,1.5);w=innerWidth;h=innerHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=w+"px";canvas.style.height=h+"px";ctx.setTransform(dpr,0,0,dpr,0,0);restart();}
  function burstAt(x,y,heart=false){const count=heart?110:44;for(let i=0;i<count;i++){let vx,vy;if(heart){const t=i/count*TAU;vx=16*Math.pow(Math.sin(t),3);vy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));vx*=.12;vy*=.12;}else{const a=Math.random()*TAU,s=rand(.4,2.8);vx=Math.cos(a)*s;vy=Math.sin(a)*s;}bursts.push({x,y,vx,vy,r:rand(1,2.8),life:rand(550,950),color:heart?"#ff9fbe":(Math.random()>.5?"#ffe5a6":"#f6a6ce")});}}
  canvas.addEventListener("pointerdown",e=>{const r=canvas.getBoundingClientRect();burstAt(e.clientX-r.left,e.clientY-r.top,false);});
  const songs=[
    {title:"Love Me Like You Do",artist:"Ellie Goulding",id:"725WlG1idPc",theme:"midnight",caption:"Midnight Roses · Deep pink roses & starlight",colors:[["#f46f9c","#ff9fba","#d94d7e","#ffc0d0"],["#c89be9","#e5b9f2","#a97bd1","#f5d0ef"],["#fff0d1","#f8d5e5","#f4a8c4","#fff8e9"]]},
    {title:"Fakira",artist:"Sanam Puri & Neeti Mohan",id:"tbrcMC1k1i8",theme:"lavender",caption:"Lavender Dreams · Violet orchids & lilac glow",colors:[["#b78be8","#d8b5ff","#9064c4","#f0d7ff"],["#a77be0","#d0a9fa","#8055bd","#f4d9ff"],["#f1d9ff","#d8c2ff","#c49ce9","#fff0ff"]]},
    {title:"Hawayein",artist:"Arijit Singh & Pritam",id:"2F0JkZoMeYE",theme:"moonlight",caption:"Moonlight · Silver lilies & floating blue light",colors:[["#86b8ee","#b5d9ff","#5d88c9","#d9efff"],["#91c8e8","#c1e9fa","#6da8d1","#e3f7ff"],["#e8f4ff","#c8ddf8","#a8c6e8","#ffffff"]]},
    {title:"Heeriye",artist:"Jasleen Royal & Arijit Singh",id:"RLzC55ai0eo",theme:"golden",caption:"Golden Garden · Peach petals & warm sunset",colors:[["#f6a36d","#ffd0a3","#df795e","#ffe0bc"],["#f3b57c","#ffdbad","#dc9368","#fff0cf"],["#ffe3a7","#f8c98e","#e9a66e","#fff4d9"]]},
    {title:"Until I Found You",artist:"Stephen Sanchez",id:"GxldQ9eX2wo",theme:"vintage",caption:"Vintage Rose Garden · Cream blooms & soft rose glow",colors:[["#d88a91","#f0b9b5","#a95768","#f6d4c9"],["#d8a1b4","#f1c8d2","#ad718d","#fae1e5"],["#f4e5cf","#e6c8ad","#c99582","#fff3e2"]]}
  ];
  let currentSong=0,ytPlayer=null,ytReady=false,musicWanted=false,ytApiLoading=false;
  function setMusicButton(playing){musicOn=playing;musicToggle.setAttribute("aria-pressed",String(playing));musicToggle.querySelector(".music-label").textContent=playing?"Pause music":"Play soft music";}
  function updateSong(index){
    currentSong=(index+songs.length)%songs.length;const song=songs[currentSong];
    document.getElementById("songTitle").textContent=song.title;document.getElementById("songArtist").textContent=song.artist+" · Official YouTube";
    document.getElementById("themeCaption").textContent=song.caption;
    document.getElementById("officialSongLink").href="https://www.youtube.com/watch?v="+song.id;
    document.querySelectorAll("#songDots button").forEach((b,i)=>{b.classList.toggle("active",i===currentSong);b.setAttribute("aria-pressed",String(i===currentSong));});
    document.body.dataset.theme=song.theme;
    if(ytPlayer&&ytReady){if(musicWanted)ytPlayer.loadVideoById(song.id);else ytPlayer.cueVideoById(song.id);}
    restart();
  }
  function loadYouTubePlayer(){
    if(ytPlayer||ytApiLoading)return;
    ytApiLoading=true;
    window.onYouTubeIframeAPIReady=function(){
      ytPlayer=new YT.Player("ytPlayer",{height:"169",width:"300",videoId:songs[currentSong].id,playerVars:{playsinline:1,controls:1,rel:0,modestbranding:1},events:{
        onReady:function(){ytReady=true;ytApiLoading=false;if(musicWanted)ytPlayer.playVideo();},
        onStateChange:function(event){if(event.data===YT.PlayerState.PLAYING)setMusicButton(true);else if(event.data===YT.PlayerState.PAUSED||event.data===YT.PlayerState.ENDED)setMusicButton(false);}
      }});
    };
    if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){const tag=document.createElement("script");tag.src="https://www.youtube.com/iframe_api";document.head.appendChild(tag);}
  }
  function toggleMusic(){
    musicWanted=!musicWanted;
    if(!ytPlayer){if(musicWanted){setMusicButton(true);loadYouTubePlayer();}else setMusicButton(false);return;}
    if(!ytReady){setMusicButton(musicWanted);return;}
    if(musicWanted){ytPlayer.playVideo();setMusicButton(true);}else{ytPlayer.pauseVideo();setMusicButton(false);}
  }
  document.getElementById("prevSong").addEventListener("click",()=>updateSong(currentSong-1));
  document.getElementById("nextSong").addEventListener("click",()=>updateSong(currentSong+1));
  document.querySelectorAll("#songDots button").forEach(b=>b.addEventListener("click",()=>updateSong(Number(b.dataset.song))));
  const toast=document.getElementById("toast");function showToast(msg){toast.textContent=msg;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2300);}
  function openModal(id){const m=document.getElementById(id);m.classList.add("open");m.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";}function closeModal(id){const m=document.getElementById(id);m.classList.remove("open");m.setAttribute("aria-hidden","true");document.body.style.overflow="";}
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>closeModal(b.dataset.close)));
  document.getElementById("openLetter").addEventListener("click",()=>openModal("letterModal"));document.getElementById("openMemories").addEventListener("click",()=>openModal("memoryModal"));
  document.getElementById("openEnvelope").addEventListener("click",()=>{document.getElementById("envelope").classList.toggle("opened");document.getElementById("openEnvelope").textContent=document.getElementById("envelope").classList.contains("opened")?"Close the letter":"Open the letter";});
  document.getElementById("heartBurst").addEventListener("click",()=>{openModal("heartModal");const heart=document.querySelector(".heart-opening span");heart.style.animation="none";void heart.offsetWidth;heart.style.animation="";if(innerWidth<700)document.getElementById("heartModal").querySelector(".modal-panel").scrollTop=0;});
  document.getElementById("exploreHint").addEventListener("click",()=>document.getElementById("extras").scrollIntoView({behavior:reduced?"auto":"smooth"}));
  const sky=document.getElementById("starSky"),starCount=document.getElementById("starCount");let stars=5;
  sky.addEventListener("click",e=>{if(stars>=30){showToast("This little sky is full for now.");return;}const label=window.prompt("Give this star a tiny memory (or leave blank):");if(label===null)return;const star=document.createElement("button");star.type="button";star.className="sky-star";star.textContent="✦";star.style.left=((e.offsetX/sky.clientWidth)*92+4)+"%";star.style.top=((e.offsetY/sky.clientHeight)*86+5)+"%";star.style.border="0";star.style.background="none";star.style.cursor="pointer";star.title=label.trim()||"A little memory";star.setAttribute("aria-label",star.title);sky.appendChild(star);stars++;starCount.textContent=stars+" little stars";});
  const picker=document.getElementById("photoPicker"),gallery=document.getElementById("gallery");picker.addEventListener("change",()=>{const files=Array.from(picker.files||[]).filter(f=>f.type.startsWith("image/")).slice(0,9);for(const file of files){const url=URL.createObjectURL(file),card=document.createElement("div");card.className="photo-card";const img=document.createElement("img");img.src=url;img.alt="A photo added to the memory gallery";const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.setAttribute("aria-label","Remove photo");remove.addEventListener("click",()=>{URL.revokeObjectURL(url);card.remove();});card.append(img,remove);gallery.insertBefore(card,gallery.querySelector(".photo-slot"));}if(files.length)showToast("Photos added to this session ✦");picker.value="";});
  replay.addEventListener("click",restart);musicToggle.addEventListener("click",toggleMusic);addEventListener("resize",resize,{passive:true});addEventListener("keydown",e=>{if(e.key==="Escape"){document.querySelectorAll(".modal.open").forEach(m=>closeModal(m.id));}});resize();
})();