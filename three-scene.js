
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#gift-canvas');
if (canvas) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#f3eee6');
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100); camera.position.set(6,5,8);
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.18;
  scene.add(new THREE.HemisphereLight(0xfff5e8,0x927b69,2.1));
  const key=new THREE.DirectionalLight(0xffedda,3.1);key.position.set(4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
  const fill=new THREE.PointLight(0xffd8ca,45,14);fill.position.set(-4,3,2);scene.add(fill);
  const mat=(color,roughness=.55,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const cream=mat('#e8ddce',.36), side=mat('#d7c7b5',.48), ribbon=mat('#bd8d83',.28,.12), ribbonLight=mat('#e6c5b6',.25,.1), floorMat=mat('#f3eee6',.9);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),floorMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;scene.add(ground);
  const gift=new THREE.Group();scene.add(gift);
  const body=new THREE.Mesh(new THREE.BoxGeometry(3.4,2.05,2.7),cream);body.position.y=1.05;body.castShadow=true;body.receiveShadow=true;gift.add(body);
  const lidPivot=new THREE.Group();lidPivot.position.set(-1.72,2.1,-1.38);gift.add(lidPivot);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(3.58,.38,2.88),side);lid.position.set(1.79,.18,1.44);lid.castShadow=true;lidPivot.add(lid);
  const lidTop=new THREE.Mesh(new THREE.BoxGeometry(3.54,.08,2.84),cream);lidTop.position.set(1.79,.41,1.44);lidPivot.add(lidTop);
  // satin bands across lid and down the box front
  const bandTop=new THREE.Mesh(new THREE.BoxGeometry(.42,.05,2.9),ribbon);bandTop.position.set(0,2.34,0);gift.add(bandTop);
  const bandFront=new THREE.Mesh(new THREE.BoxGeometry(.42,2.08,.055),ribbonLight);bandFront.position.set(0,1.05,1.38);gift.add(bandFront);
  const bandSide=new THREE.Mesh(new THREE.BoxGeometry(3.45,2.08,.055),ribbon);bandSide.rotation.y=Math.PI/2;bandSide.position.set(0,1.05,-1.36);gift.add(bandSide);
  // bow loops built from smooth tubular curves, with tapered-looking satin arcs
  function tube(points,r,material,parent){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,80,r,12,false),material);mesh.castShadow=true;parent.add(mesh);return mesh}
  const bow=new THREE.Group();bow.position.set(0,2.5,0);gift.add(bow);
  tube([[0,0,0],[-.35,.5,.05],[-1,.55,.03],[-1.05,.12,.08],[-.5,-.05,.12],[0,0,0]],.105,ribbon,bow);
  tube([[0,0,0],[.35,.5,.05],[1,.55,.03],[1.05,.12,.08],[.5,-.05,.12],[0,0,0]],.105,ribbonLight,bow);
  tube([[-.05,-.02,.05],[-.2,-.5,.1],[-.38,-1.05,.12],[-.22,-1.28,.12]],.075,ribbon,bow);
  tube([[.05,-.02,.05],[.2,-.45,.12],[.42,-.95,.12],[.25,-1.25,.12]],.075,ribbonLight,bow);
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.22,24,16),ribbon);knot.scale.set(1,.72,.8);bow.add(knot);
  const floorShadow=new THREE.Mesh(new THREE.CircleGeometry(2.9,64),new THREE.MeshBasicMaterial({color:'#aa9580',transparent:true,opacity:.12}));floorShadow.rotation.x=-Math.PI/2;floorShadow.position.y=-.045;floorShadow.scale.set(1,.55,1);scene.add(floorShadow);
  let opened=false,anim=0,dragging=false,lastX=0,dragDistance=0;
  canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;dragDistance=0;canvas.setPointerCapture(e.pointerId)});
  canvas.addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-lastX;lastX=e.clientX;dragDistance+=Math.abs(dx);gift.rotation.y+=dx*.009});
  canvas.addEventListener('pointerup',()=>{if(!dragging)return;dragging=false;if(dragDistance<8&&!opened){opened=true;anim=1}});
  canvas.addEventListener('pointercancel',()=>{dragging=false});
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(canvas);resize();
  function loop(){requestAnimationFrame(loop);if(anim){lidPivot.rotation.z=THREE.MathUtils.damp(lidPivot.rotation.z,-1.12,.8,1/60);bow.rotation.z=THREE.MathUtils.damp(bow.rotation.z,.8,.8,1/60);bow.position.y=THREE.MathUtils.damp(bow.position.y,3.1,.8,1/60)}renderer.render(scene,camera)}loop();
}

const letterCanvas=document.querySelector('#letter-canvas');
if(letterCanvas){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#f3eee6');
 const camera=new THREE.PerspectiveCamera(35,1,.1,100);camera.position.set(0,4.5,8);
 const renderer=new THREE.WebGLRenderer({canvas:letterCanvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene.add(new THREE.HemisphereLight(0xfff5e9,0x947e6b,2));const light=new THREE.DirectionalLight(0xffead8,3);light.position.set(-3,8,5);light.castShadow=true;scene.add(light);
 const paper=new THREE.Mesh(new THREE.BoxGeometry(4.6,.12,2.8),new THREE.MeshStandardMaterial({color:'#fffaf1',roughness:.85}));paper.position.y=.08;paper.receiveShadow=true;scene.add(paper);
 const envMat=new THREE.MeshStandardMaterial({color:'#d9c2ae',roughness:.65,side:THREE.DoubleSide});
 const flap=new THREE.Mesh(new THREE.BoxGeometry(4.65,.07,1.5),new THREE.MeshStandardMaterial({color:'#e8d7c7',roughness:.6}));flap.position.set(0,.2,-.68);scene.add(flap);
 const ribbonMat=new THREE.MeshStandardMaterial({color:'#bd8d83',roughness:.3,metalness:.08});
 const strip=new THREE.Mesh(new THREE.BoxGeometry(.35,.04,2.9),ribbonMat);strip.position.set(0,.28,0);scene.add(strip);
 function tube(points,r,mat){let c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));let m=new THREE.Mesh(new THREE.TubeGeometry(c,60,r,10,false),mat);scene.add(m);return m}
 const loopA=tube([[0,.42,0],[-.45,.8,0],[-.95,.7,0],[-.9,.35,0],[-.25,.3,0],[0,.42,0]],.09,ribbonMat);
 const loopB=tube([[0,.42,0],[.45,.8,0],[.95,.7,0],[.9,.35,0],[.25,.3,0],[0,.42,0]],.09,ribbonMat);
 let isOpen=false,progress=0;function resize(){const w=letterCanvas.clientWidth,h=letterCanvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(letterCanvas);resize();
 letterCanvas.addEventListener('pointerdown',e=>{letterCanvas.setPointerCapture(e.pointerId);progress=1});
 letterCanvas.addEventListener('pointerup',()=>{if(progress>.5)openLetterScene()});
 function openLetterScene(){if(isOpen)return;isOpen=true;const start=performance.now();function anim(t){let p=Math.min((t-start)/1100,1);flap.rotation.x=-Math.PI*p*.82;strip.position.x=p*.8;loopA.position.x=-p*.8;loopB.position.x=p*.8;if(p<1)requestAnimationFrame(anim)}requestAnimationFrame(anim)}
 window.openThreeLetter=openLetterScene;
 function loop(){requestAnimationFrame(loop);renderer.render(scene,camera)}loop();
}
