(() => {
  const $ = id => document.getElementById(id);
  if (!window.THREE) {
    $('loading').textContent = '3D engine could not load. Connect to the internet and refresh.';
    return;
  }
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080c16);
  scene.fog = new THREE.FogExp2(0x080c16, 0.018);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
  camera.position.set(23, 17, 25);
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  $('viewport').appendChild(renderer.domElement);
  const ambient = new THREE.HemisphereLight(0x9eb8e8, 0x111522, 1.25); scene.add(ambient);
  const key = new THREE.DirectionalLight(0x91c9ff, 1.7); key.position.set(-10,20,12); key.castShadow=true; scene.add(key);
  const cyan = new THREE.PointLight(0x13d8ed, 2.2, 35); cyan.position.set(-7,4,0); scene.add(cyan);
  const violet = new THREE.PointLight(0x8a5cff, 2, 35); violet.position.set(7,4,-2); scene.add(violet);
  const target = new THREE.Vector3(0,2,0);
  let radius=37, theta=Math.PI/4, phi=1.05, dragging=false, panning=false, lastX=0,lastY=0;
  const stageGroup = new THREE.Group(); scene.add(stageGroup);
  const extras = [];
  let currentPreset='festival', width=18, depth=10, stageHeight=1.2;
  let floorGrid;
  function mat(color,roughness=.65,metalness=.15,emissive=0x000000){return new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:.35});}
  const materials={platform:mat(0x171e2d,.45,.55),edge:mat(0x1a8797,.35,.5,0x06343d),truss:mat(0x77899d,.3,.8),black:mat(0x080d17,.55,.3),screen:mat(0x132b48,.25,.4,0x123a65),leg:mat(0x3e4c60,.35,.8)};
  function box(parent,w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function cylinder(parent,r1,r2,h,material,x,y,z,segments=12){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
  function clearGroup(group){while(group.children.length){const o=group.children.pop();if(o.geometry)o.geometry.dispose();}}
  function buildStage(){
    clearGroup(stageGroup); extras.length=0;
    const platform=box(stageGroup,width,stageHeight,depth,materials.platform,0,stageHeight/2,0);
    box(stageGroup,width,.12,depth,materials.edge,0,.08,0);
    // front fascia and modular deck seams
    box(stageGroup,width,.35,.16,materials.black,0,stageHeight-.18,depth/2);
    for(let x=-width/2+1;x<width/2;x+=2) box(stageGroup,.035,.018,depth-.25,materials.leg,x,stageHeight+.012,0);
    // rear wall / wings
    box(stageGroup,.28,4,.35,materials.leg,-width/2+1.2,stageHeight+2,-depth/2+1);
    box(stageGroup,.28,4,.35,materials.leg,width/2-1.2,stageHeight+2,-depth/2+1);
    // overhead main truss, supports and cross bars
    const y=stageHeight+7, z=-depth/2+1.2;
    box(stageGroup,width-1,.22,.22,materials.truss,0,y,z);
    box(stageGroup,.22,.22,depth-1,materials.truss,-width/2+1,y,-depth/2+1);
    box(stageGroup,.22,.22,depth-1,materials.truss,width/2-1,y,-depth/2+1);
    for(let x=-width/2+1;x<=width/2-1;x+=2) cylinder(stageGroup,.045,.045,3.4,materials.truss,x,stageHeight+1.7,z,8);
    // stage stairs
    for(let i=0;i<3;i++) box(stageGroup,2,.22,.65,materials.platform,0,.11+i*.22,depth/2+.55+i*.5);
    // centre LED wall
    box(stageGroup,Math.min(width*.42,8),3.3,.22,materials.screen,0,stageHeight+3.6,-depth/2+.55);
    // screen pixels
    const pixelMat=new THREE.MeshBasicMaterial({color:0x247d9c});
    for(let x=-3.5;x<=3.5;x+=.5) for(let y0=2.2;y0<=5;y0+=.45){const p=new THREE.Mesh(new THREE.BoxGeometry(.035,.035,.02),pixelMat);p.position.set(x,stageHeight+y0,-depth/2+.42);stageGroup.add(p);}
    // side speaker stacks
    for(const side of [-1,1]) for(let n=0;n<3;n++){const xx=side*(width/2-1.2);box(stageGroup,1.15,.9,.8,materials.black,xx,.45+n*.92,depth/2-.7);const ring=new THREE.Mesh(new THREE.CircleGeometry(.29,24),mat(0x35465c,.4,.5));ring.position.set(xx,.45+n*.92,depth/2-.28);stageGroup.add(ring);}
    // front edge accent
    const strip=box(stageGroup,width-.5,.045,.06,mat(0x31d8e8,.25,.3,0x1a9bac),0,stageHeight+.02,depth/2-.08);
    addGround();
    if($('hazeToggle').checked) addHaze();
    if($('glowToggle').checked){const glow=new THREE.PointLight(0x20cce0,1.5,width);glow.position.set(0,stageHeight+1,depth/2+2);stageGroup.add(glow);}
    extras.forEach(e=>stageGroup.add(e));
    updateList();
  }
  function addGround(){
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat($('floorFinish').value==='metal'?0x202a3b:$('floorFinish').value==='gloss'?0x080d18:0x101522,.85,.25));
    ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;stageGroup.add(ground);
    if($('gridToggle').checked){floorGrid=new THREE.GridHelper(100,100,0x25445d,0x17283a);floorGrid.position.y=-.06;stageGroup.add(floorGrid);}
  }
  function addHaze(){
    const hazeMat=new THREE.MeshBasicMaterial({color:0x6b8cae,transparent:true,opacity:.045,depthWrite:false,side:THREE.DoubleSide});
    for(let i=0;i<5;i++){const plane=new THREE.Mesh(new THREE.PlaneGeometry(width*1.15,depth*1.5),hazeMat);plane.rotation.x=-Math.PI/2;plane.position.set((i-2)*1.1,.18+i*.11,0);stageGroup.add(plane);}
  }
  function addStructure(type){
    let g=new THREE.Group();g.userData.type=type;g.userData.label=type==='truss'?'Lighting truss':type==='stand'?'Side stand':'LED screen';
    const silver=mat(0x8fa2b5,.32,.8), dark=mat(0x111a28,.45,.6), blue=mat(0x173a55,.3,.45,0x0c3550);
    if(type==='truss'){
      const len=width*.7;box(g,len,.18,.18,silver,0,0,0);
      for(let x=-len/2;x<=len/2;x+=.55){box(g,.035,.035,.035,dark,x,0,0);box(g,.025,.16,.025,dark,x,0,.08);}
      g.position.set(0,stageHeight+9,-depth/2+1.5);
    }else if(type==='stand'){
      cylinder(g,.09,.09,4,silver,0,2,0,10);cylinder(g,.65,.65,.12,dark,0,.06,0,16);
      box(g,1.3,.12,.12,silver,0,4,0);g.position.set(width*.38,0,depth*.35);
    }else{
      box(g,Math.min(width*.32,6),2.3,.16,blue,0,0,0);g.position.set(0,stageHeight+5,-depth/2+.3);
    }
    extras.push(g);stageGroup.add(g);updateList();
  }
  function updateList(){
    const list=$('structureList');list.innerHTML='';
    const names=['Main stage','Centre LED wall','Main roof truss',...extras.map(e=>e.userData.label)];
    names.forEach((name,i)=>{const row=document.createElement('div');row.className='structure-item';row.innerHTML='<span>'+name+'</span><span style="color:#64728a">●</span>';list.appendChild(row);});
    $('structureCount').textContent=names.length+' ITEMS';$('objectCount').textContent=String(names.length).padStart(2,'0')+' STRUCTURES';
  }
  function setPreset(p){
    currentPreset=p;
    if(p==='festival'){width=18;depth=10;stageHeight=1.2;$('inspectorName').textContent='Festival stage';$('inspectorDescription').textContent='Outdoor · Wide format';$('stageTitle').textContent='FESTIVAL STAGE';}
    if(p==='club'){width=12;depth=7;stageHeight=.8;$('inspectorName').textContent='Nightclub stage';$('inspectorDescription').textContent='Indoor · Compact format';$('stageTitle').textContent='NIGHTCLUB STAGE';}
    if(p==='concert'){width=24;depth=14;stageHeight=1.5;$('inspectorName').textContent='Concert stage';$('inspectorDescription').textContent='Large venue · Concert format';$('stageTitle').textContent='CONCERT STAGE';}
    if(p==='custom'){$('inspectorName').textContent='Custom stage';$('inspectorDescription').textContent='User-defined dimensions';$('stageTitle').textContent='CUSTOM STAGE';}
    $('stageWidth').value=width;$('stageDepth').value=depth;$('stageHeight').value=stageHeight;$('heightValue').textContent=stageHeight.toFixed(1)+' m';
    document.querySelectorAll('.stage-card').forEach(b=>b.classList.toggle('selected',b.dataset.preset===p));buildStage();
  }
  function updateDimensions(){width=Math.max(6,Math.min(40,Number($('stageWidth').value)||18));depth=Math.max(4,Math.min(24,Number($('stageDepth').value)||10));stageHeight=Number($('stageHeight').value);currentPreset='custom';$('stageTitle').textContent='CUSTOM STAGE';$('inspectorName').textContent='Custom stage';$('inspectorDescription').textContent='User-defined dimensions';document.querySelectorAll('.stage-card').forEach(b=>b.classList.toggle('selected',b.dataset.preset==='custom'));buildStage();}
  document.querySelectorAll('.stage-card').forEach(b=>b.addEventListener('click',()=>setPreset(b.dataset.preset)));
  ['stageWidth','stageDepth','stageHeight'].forEach(id=>$(id).addEventListener('input',()=>{$('heightValue').textContent=Number($('stageHeight').value).toFixed(1)+' m';updateDimensions();}));
  $('addTruss').onclick=()=>addStructure('truss');$('addStand').onclick=()=>addStructure('stand');$('addScreen').onclick=()=>addStructure('screen');
  ['hazeToggle','gridToggle','glowToggle','floorFinish'].forEach(id=>$(id).addEventListener('change',buildStage));
  $('backdrop').onchange=()=>{const c=$('backdrop').value==='black'?0x030407:$('backdrop').value==='blue'?0x0a1428:0x080c16;scene.background.setHex(c);scene.fog.color.setHex(c);};
  $('clearExtras').onclick=()=>{extras.length=0;buildStage();};
  $('resetView').onclick=()=>{theta=Math.PI/4;phi=1.05;radius=37;target.set(0,2,0);};
  $('saveScene').onclick=()=>{const data={preset:currentPreset,width,depth,stageHeight,extras:extras.map(e=>e.userData.type),settings:{haze:$('hazeToggle').checked,grid:$('gridToggle').checked,glow:$('glowToggle').checked,backdrop:$('backdrop').value,floor:$('floorFinish').value}};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='dmx-studio-scene.json';a.click();URL.revokeObjectURL(a.href);};
  $('loadScene').onclick=()=>$('fileInput').click();
  $('fileInput').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);width=d.width||18;depth=d.depth||10;stageHeight=d.stageHeight||1.2;$('stageWidth').value=width;$('stageDepth').value=depth;$('stageHeight').value=stageHeight;$('heightValue').textContent=stageHeight.toFixed(1)+' m';if(d.settings){$('hazeToggle').checked=!!d.settings.haze;$('gridToggle').checked=!!d.settings.grid;$('glowToggle').checked=!!d.settings.glow;$('backdrop').value=d.settings.backdrop||'midnight';$('floorFinish').value=d.settings.floor||'dark';$('backdrop').dispatchEvent(new Event('change'));}extras.length=0;buildStage();(d.extras||[]).forEach(addStructure);currentPreset=d.preset||'custom';$('stageTitle').textContent=(currentPreset==='custom'?'CUSTOM':currentPreset.toUpperCase())+' STAGE';document.querySelectorAll('.stage-card').forEach(b=>b.classList.toggle('selected',b.dataset.preset===currentPreset));}catch(err){alert('That scene file could not be loaded.');}};r.readAsText(f);e.target.value='';};
  function resize(){const w=$('viewport').clientWidth,h=$('viewport').clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
  const obs=new ResizeObserver(resize);obs.observe($('viewport'));resize();
  const canvas=renderer.domElement;
  canvas.addEventListener('pointerdown',e=>{dragging=true;panning=e.button===2;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;if(panning){const pan=radius*.0018;target.x-=dx*pan;target.z+=dy*pan;}else{theta-=dx*.006;phi=Math.max(.18,Math.min(1.48,phi+dy*.005));}});
  canvas.addEventListener('wheel',e=>{radius=Math.max(12,Math.min(90,radius+e.deltaY*.035));e.preventDefault();},{passive:false});
  let touchDist=0;
  canvas.addEventListener('touchstart',e=>{if(e.touches.length===2)touchDist=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);},{passive:true});
  canvas.addEventListener('touchmove',e=>{if(e.touches.length===2){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);radius=Math.max(12,Math.min(90,radius+(touchDist-d)*.06));touchDist=d;}},{passive:true});
  function animate(){requestAnimationFrame(animate);camera.position.set(target.x+radius*Math.sin(phi)*Math.sin(theta),target.y+radius*Math.cos(phi),target.z+radius*Math.sin(phi)*Math.cos(theta));camera.lookAt(target);renderer.render(scene,camera);}
  setPreset('festival');$('loading').style.display='none';animate();
})();