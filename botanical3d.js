import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

(() => {
  const canvas = document.getElementById("botanical3d");
  if (!canvas) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  camera.position.set(0, 0, 24);
  const ambient = new THREE.HemisphereLight(0xffe9f2, 0x263b35, 2.15);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffe6d9, 3.1);
  key.position.set(-4, 7, 9); scene.add(key);
  const rim = new THREE.PointLight(0x9fbcff, 22, 18);
  rim.position.set(4, 2, 5); scene.add(rim);

  const palettes = {
    midnight: { petals:["#a92755","#d94d7e","#f28aaa","#7f244c"], light:"#ffd2e2", leaf:"#456f50", glow:"#f5a9c6" },
    lavender: { petals:["#7950b3","#a77bd4","#d6b4f2","#684a9c"], light:"#f2dcff", leaf:"#587b69", glow:"#d0a9ff" },
    moonlight: { petals:["#8fbce8","#c2def7","#f1f7ff","#6c99c7"], light:"#ffffff", leaf:"#426b70", glow:"#a9d9ff" },
    golden: { petals:["#d87550","#efaa79","#ffd2a0","#b95f51"], light:"#fff0c9", leaf:"#62794d", glow:"#ffd39a" },
    vintage: { petals:["#a85d70","#d48a91","#efd0c3","#854a60"], light:"#fff0df", leaf:"#64785d", glow:"#e7b6c3" }
  };
  const paletteKeys = ["midnight","lavender","moonlight","golden","vintage"];
  let currentTheme = document.body.dataset.theme || "midnight";
  let bouquet = new THREE.Group();
  scene.add(bouquet);
  let particleSystem = null, particleStart = performance.now();
  const clock = new THREE.Clock();
  const materialCache = new Map();

  // Procedural botanical surface maps: fine branching veins, pigment gradients and tiny
  // natural speckles. These are generated locally, so no external texture downloads are needed.
  const textureCache = new Map();
  function petalTexture(hex) {
    if (textureCache.has(hex)) return textureCache.get(hex);
    const size=512, c=document.createElement("canvas"); c.width=size; c.height=size;
    const ctx=c.getContext("2d");
    const base=new THREE.Color(hex);
    const rgb=v=>Math.round(Math.max(0,Math.min(255,v*255)));
    const top=ctx.createLinearGradient(0,0,0,size);
    top.addColorStop(0,"#fff8f5"); top.addColorStop(.16,"#ffffff");
    top.addColorStop(.52,hex); top.addColorStop(1,"#4a2038");
    ctx.fillStyle=top;ctx.fillRect(0,0,size,size);
    const glow=ctx.createRadialGradient(size*.5,size*.18,4,size*.5,size*.42,size*.68);
    glow.addColorStop(0,"rgba(255,255,255,.48)");glow.addColorStop(.55,"rgba(255,255,255,.06)");glow.addColorStop(1,"rgba(40,8,30,.22)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,size,size);
    // A central midrib and delicate branching veins follow the petal length.
    ctx.save();ctx.lineCap="round";
    for(let layer=0;layer<3;layer++){
      ctx.strokeStyle=layer===0?"rgba(255,246,239,.32)":layer===1?"rgba(75,24,48,.18)":"rgba(255,255,255,.13)";
      ctx.lineWidth=layer===0?2.2:layer===1?1.2:.7;
      ctx.beginPath();ctx.moveTo(size*.5,size*.98);ctx.bezierCurveTo(size*.47,size*.68,size*.53,size*.32,size*.5,size*.04);ctx.stroke();
      for(let i=0;i<15;i++){
        const y=size*(.12+i*.052), spread=size*(.045+i*.012);
        for(const sign of [-1,1]){
          ctx.beginPath();ctx.moveTo(size*.5,y);
          ctx.bezierCurveTo(size*.5+sign*spread*.35,y-size*.035,size*.5+sign*spread*.8,y-size*.055,size*.5+sign*spread,y-size*.09);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    // Fine pigment flecks, kept subtle so the flower remains elegant at normal zoom.
    let seed=hex.split("").reduce((a,ch)=>a+ch.charCodeAt(0),0);
    const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<1250;i++){
      const x=rand()*size,y=rand()*size,r=.35+rand()*1.15;
      ctx.fillStyle=rand()>.5?"rgba(255,255,255,.12)":"rgba(55,18,37,.08)";
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    tex.wrapS=THREE.ClampToEdgeWrapping;tex.wrapT=THREE.ClampToEdgeWrapping;
    tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    textureCache.set(hex,tex);return tex;
  }

  function material(hex, roughness=.48) {
    const key = hex + ":" + roughness;
    if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshPhysicalMaterial({
      color: 0xffffff, map: petalTexture(hex), roughness, metalness: 0,
      clearcoat: .34, clearcoatRoughness: .28, sheen: .42,
      sheenColor: new THREE.Color(hex).lerp(new THREE.Color("#fff0e9"),.48),
      sheenRoughness: .62, iridescence: .12, iridescenceIOR: 1.28,
      transmission: .045, thickness: .22, attenuationColor: new THREE.Color(hex),
      side: THREE.DoubleSide, vertexColors: false
    }));
    return materialCache.get(key);
  }

  function makePetalGeometry(length, width, curl=0.18) {
    const rows=22, cols=14, positions=[], uvs=[], indices=[];
    for(let j=0;j<=rows;j++){
      const v=j/rows;
      const taper=Math.pow(Math.sin(Math.PI*v),.72)*(0.72+0.28*v);
      for(let i=0;i<=cols;i++){
        const u=i/cols*2-1;
        // Slightly asymmetric, ruffled margins and a cupped midrib mimic real petals.
        const edgeWave=1 + .045*Math.sin(v* Math.PI*9 + u*2.4) * Math.abs(u);
        const x=u*width*.5*taper*edgeWave + .018*Math.sin(v*Math.PI*2)*v*length;
        const y=v*length;
        const midRib=(1-Math.abs(u))*.055*length;
        const curlWave=Math.sin(v*Math.PI)*curl*length;
        const edgeCurl=Math.pow(Math.abs(u),2)*.075*length*Math.sin(v*Math.PI*1.4);
        const z=midRib + curlWave + edgeCurl + .018*Math.sin(v*Math.PI*7+u*3)*Math.abs(u)*length;
        positions.push(x,y,z); uvs.push(i/cols,v);
      }
    }
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
      const a=j*(cols+1)+i,b=a+cols+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    g.setIndex(indices); g.computeVertexNormals(); return g;
  }

  function addPetal(group, x,y,z, angle, scale, color, tilt=0) {
    const mesh=new THREE.Mesh(makePetalGeometry(1.12*scale,.68*scale,.16),material(color,.42));
    mesh.position.set(x,y,z);
    mesh.rotation.set(tilt,0,angle);
    mesh.castShadow=false; mesh.receiveShadow=false;
    group.add(mesh); return mesh;
  }

  function makeFlower(type, x,y,size, colors, seed=0) {
    const g=new THREE.Group(); g.position.set(x,y,0);
    const count=type==="rose"?22:(type==="lily"?6:5);
    if(type==="rose"){
      for(let layer=0;layer<4;layer++){
        const n=[5,7,9,11][layer], radius=size*[.05,.16,.27,.35][layer];
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n+layer*.34+seed;
          const color=colors[(i+layer)%colors.length];
          const p=addPetal(g,Math.cos(a)*radius,Math.sin(a)*radius*.68,layer*.025,a,
            size*[.47,.56,.62,.64][layer],color,.12+layer*.035);
          p.rotation.x += .08+layer*.09;
        }
      }
      const center=new THREE.Mesh(new THREE.SphereGeometry(size*.13,18,12),new THREE.MeshStandardMaterial({color:0xd9a35d,roughness:.7}));
      center.position.z=.23; g.add(center);
    } else if(type==="lily"){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3+seed;
        const p=addPetal(g,0,0,.03,a,size*.94,colors[i%colors.length],.02);
        p.rotation.x=-.18;
      }
      const center=new THREE.Mesh(new THREE.SphereGeometry(size*.11,16,12),new THREE.MeshStandardMaterial({color:0xd8ae65,roughness:.6}));
      center.position.z=.32;g.add(center);
      for(let i=0;i<5;i++){
        const st=new THREE.Mesh(new THREE.CylinderGeometry(.009,.014,size*.45,6),new THREE.MeshStandardMaterial({color:0xe5c27d}));
        st.position.set(Math.cos(i*1.25)*size*.12,Math.sin(i*1.25)*size*.12,.38);
        st.rotation.x=Math.PI/2-.25;st.rotation.z=i*1.25;g.add(st);
        const tip=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshStandardMaterial({color:0xc47d48}));
        tip.position.set(st.position.x,st.position.y,.58);g.add(tip);
      }
    } else {
      const angles=[-Math.PI/2,-.15,Math.PI*.23,Math.PI*.77,Math.PI*1.15];
      angles.forEach((a,i)=>addPetal(g,0,0,.02,a,size*.82,colors[i%colors.length],.08));
      addPetal(g,0,0,.13,Math.PI/2,size*.48,"#f1c5d0",.04);
      const lip=new THREE.Mesh(new THREE.SphereGeometry(size*.13,16,10),new THREE.MeshStandardMaterial({color:0xe5b36f,roughness:.48}));
      lip.position.set(0,-size*.12,.32);g.add(lip);
    }
    return g;
  }

  function makeStem(x,y,endX,endY,leafColor,seed) {
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,y,-.12),new THREE.Vector3(x+(endX-x)*.25,y-1,-.16),
      new THREE.Vector3(x+(endX-x)*.7,endY+.7,-.2),new THREE.Vector3(endX,endY,-.22)
    ]);
    const stem=new THREE.Mesh(new THREE.TubeGeometry(curve,28,.035,7,false),
      new THREE.MeshStandardMaterial({color:leafColor,roughness:.75}));
    bouquet.add(stem);
    for(let i=0;i<2;i++){
      const t=.32+i*.25, point=curve.getPoint(t), leafMat=new THREE.MeshPhysicalMaterial({
        color:leafColor,roughness:.72,sheen:.22,side:THREE.DoubleSide
      }), leaf=new THREE.Mesh(makePetalGeometry(1.12,.39,.11),leafMat);
      leaf.position.copy(point);leaf.rotation.set(.12,(i?-.12:.12),(i?1:-1)*(.7+seed*.08));leaf.scale.set(.82,1,.72);bouquet.add(leaf);
      // A fine raised midrib gives the leaf a more natural, dimensional finish.
      const veinCurve=new THREE.CatmullRomCurve3([
        point.clone(),point.clone().add(new THREE.Vector3((i?1:-1)*.025,.28,.025)),
        point.clone().add(new THREE.Vector3((i?1:-1)*.04,.58,.018))
      ]);
      bouquet.add(new THREE.Mesh(new THREE.TubeGeometry(veinCurve,10,.008,4,false),
        new THREE.MeshStandardMaterial({color:new THREE.Color(leafColor).lerp(new THREE.Color("#c5d2a0"),.35),roughness:.8})));
    }
  }

  function clearParticles(){
    if(particleSystem){scene.remove(particleSystem);particleSystem.geometry.dispose();particleSystem.material.dispose();particleSystem=null;}
  }

  function createGatheringParticles(theme) {
    clearParticles();
    const count=reduced?0:1500, starts=new Float32Array(count*3), targets=new Float32Array(count*3), colors=new Float32Array(count*3);
    const c=new THREE.Color();
    for(let i=0;i<count;i++){
      const flowerIndex=i%3, fx=[-1.75,0,1.75][flowerIndex], fy=[.8,1.65,.8][flowerIndex];
      const a=Math.random()*Math.PI*2, r=Math.random()*1.25;
      starts[i*3]=fx+Math.cos(a)*r*2.2;
      starts[i*3+1]=fy+Math.sin(a)*r*1.7+(Math.random()-.5)*2;
      starts[i*3+2]=1.5+Math.random()*2.5;
      const ta=Math.random()*Math.PI*2, tr=Math.sqrt(Math.random())*.9;
      targets[i*3]=fx+Math.cos(ta)*tr;
      targets[i*3+1]=fy+Math.sin(ta)*tr*.72;
      targets[i*3+2]=.1+Math.random()*.5;
      c.set(palettes[theme].petals[i%4]); colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(starts,3));
    geo.setAttribute("aTarget",new THREE.BufferAttribute(targets,3));
    geo.setAttribute("color",new THREE.BufferAttribute(colors,3));
    const mat=new THREE.PointsMaterial({size:.045,vertexColors:true,transparent:true,opacity:.92,depthWrite:false,blending:THREE.AdditiveBlending});
    particleSystem=new THREE.Points(geo,mat);particleSystem.userData={starts,targets};scene.add(particleSystem);particleStart=performance.now();
  }

  function rebuild(theme) {
    currentTheme=palettes[theme]?theme:"midnight";
    while(bouquet.children.length){
      const obj=bouquet.children.pop();
      if(obj.geometry)obj.geometry.dispose();
    }
    const p=palettes[currentTheme];
    const s=Math.min(1,Math.max(.72,innerWidth/900));
    const flowerSpecs=[
      ["rose",-1.8,.65,1.22],["lily",0,1.35,1.35],["orchid",1.8,.62,1.18],
      ["orchid",-1.05,-.55,.83],["rose",1.02,-.52,.86]
    ];
    flowerSpecs.forEach(([type,x,y,size],i)=>{
      const bloom=makeFlower(type,x,y,size*s,p.petals,i*.17);
      bouquet.add(bloom);
      makeStem(x,y-.25,x*.45,-3.45,p.leaf,i);
    });
    createGatheringParticles(currentTheme);
    document.documentElement.style.setProperty("--botanical-glow",p.glow);
  }

  function resize(){
    const w=innerWidth,h=innerHeight,aspect=w/h;
    renderer.setSize(w,h,false);
    camera.left=-5*aspect;camera.right=5*aspect;camera.top=5;camera.bottom=-5;
    camera.updateProjectionMatrix();
    const scale=Math.min(1.12,Math.max(.72,h/780));
    bouquet.scale.setScalar(scale);
    bouquet.position.y=-.35;
  }

  const observer=new MutationObserver(()=>{
    const theme=document.body.dataset.theme||"midnight";
    if(theme!==currentTheme) rebuild(theme);
  });
  observer.observe(document.body,{attributes:true,attributeFilter:["data-theme"]});
  addEventListener("resize",resize,{passive:true});
  rebuild(currentTheme);resize();

  function animate(now){
    requestAnimationFrame(animate);
    const elapsed=(now-particleStart)/1000;
    if(particleSystem){
      const pos=particleSystem.geometry.attributes.position;
      const {starts,targets}=particleSystem.userData;
      const t=reduced?1:Math.min(1,Math.max(0,(elapsed-.15)/3.5));
      const eased=1-Math.pow(1-t,3);
      for(let i=0;i<pos.count;i++){
        const delay=(i%17)/17*.45, q=Math.min(1,Math.max(0,(elapsed-delay)/3.3)), e=1-Math.pow(1-q,3);
        pos.array[i*3]=starts[i*3]+(targets[i*3]-starts[i*3])*e;
        pos.array[i*3+1]=starts[i*3+1]+(targets[i*3+1]-starts[i*3+1])*e;
        pos.array[i*3+2]=starts[i*3+2]+(targets[i*3+2]-starts[i*3+2])*e;
      }
      pos.needsUpdate=true;
      particleSystem.material.opacity=Math.max(0,.92-eased*.92);
      if(t>=1) {clearParticles();}
    }
    if(!reduced){
      bouquet.rotation.y=Math.sin(now*.00035)*.035;
      bouquet.rotation.z=Math.sin(now*.00055)*.009;
      bouquet.children.forEach((obj,i)=>{if(obj.isGroup)obj.rotation.z=Math.sin(now*.00065+i)*.008;});
    }
    renderer.render(scene,camera);
  }
  requestAnimationFrame(animate);
})();
