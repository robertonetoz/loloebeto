// Mundinho de Natal: tudo aqui é modelado por código (sem imagens nem modelos prontos).
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {criaMusica} from './musica.js';

const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=(a,b)=>a+Math.random()*(b-a),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const V=(x,y,z)=>new T.Vector3(x,y,z),C=c=>new T.Color(c),small=Math.min(innerWidth,innerHeight)<600;
const musica=criaMusica($('mus'));

/* ================= base ================= */
const renderer=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,small?1.75:1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,400);
scene.fog=new T.FogExp2(0xffffff,0);
const world=new T.Group(),outside=new T.Group(),room=new T.Group();scene.add(world,outside,room);

/* ================= texturas desenhadas ================= */
const tex=(w,h,draw,rx=1,ry=1,color=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(color)t.colorSpace=T.SRGBColorSpace;return t};
const fibers=(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=R(60,205)|0,x=R(0,w),y=R(0,h),a=R(0,6.3),l=R(3,12);g.strokeStyle=`rgba(${v},${v},${v},.4)`;g.lineWidth=R(.5,1.6);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l,y+Math.sin(a)*l,x+Math.cos(a+.8)*l*1.5,y+Math.sin(a+.8)*l*1.5);g.stroke()}};
const fbC={},feltBump=(r=3)=>fbC[r]||(fbC[r]=tex(256,256,fibers,r,r,false));
const knitDraw=(stripe)=>(g,w,h)=>{const n=4,s=w/n;g.fillStyle='#6a6a6a';g.fillRect(0,0,w,h);for(let r=-1;r<=n;r++)for(let c=0;c<n;c++)for(const d of[-1,1]){g.save();g.translate((c+.5+d*.23)*s,(r+.5)*s);g.rotate(d*-.5);const q=g.createLinearGradient(-s*.2,0,s*.2,0);q.addColorStop(0,'#8b8b8b');q.addColorStop(.45,'#fff');q.addColorStop(1,'#858585');g.fillStyle=q;g.beginPath();g.ellipse(0,0,s*.21,s*.62,0,0,6.3);g.fill();g.strokeStyle='#0003';g.lineWidth=1;for(let k=-2;k<3;k++){g.beginPath();g.moveTo(-s*.18,k*s*.2);g.lineTo(s*.18,k*s*.2+s*.16);g.stroke()}g.restore()}};
const knit=(color,rx,ry)=>new T.MeshStandardMaterial({color,roughness:1,map:tex(256,256,knitDraw(),rx,ry),bumpMap:tex(256,256,knitDraw(),rx,ry,false),bumpScale:4});
const felt=(color,o={})=>new T.MeshStandardMaterial({color,roughness:1,bumpMap:feltBump(o.r||3),bumpScale:o.b??2.2,vertexColors:!!o.v});
const wood=(base,dark,rx=1,ry=1)=>{const d=(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<150;i++){const y=R(0,h),a=R(1,7);g.strokeStyle=dark;g.globalAlpha=R(.05,.32);g.lineWidth=R(.6,3);g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*6.283+i)*a);g.stroke()}g.globalAlpha=1};return tex(512,256,d,rx,ry)};
const dot=tex(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.25,'#ffffffaa');q.addColorStop(.6,'#ffffff22');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,64,64)});
const flakeTex=tex(32,32,g=>{const q=g.createRadialGradient(16,16,3,16,16,15);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,32,32)});

/* pelinho de feltro: camadas finas empurradas pela normal, cada uma com menos fios */
let fz=0,plaque,empe;
const fuzz=(mesh,{len=.035,n=small?7:10,f=70}={})=>{const id=++fz,m=mesh.material.clone();m.bumpMap=null;
 m.customProgramCacheKey=()=>'fuzz'+id;
 m.onBeforeCompile=s=>{
  s.vertexShader='varying float vH;varying vec3 vQ;\n'+s.vertexShader.replace('#include <begin_vertex>',`float h=(float(gl_InstanceID)+1.)/${n.toFixed(1)};vH=h;vQ=position;vec3 transformed=position+normal*h*${len.toFixed(4)}+vec3(sin(position.y*31.+position.x*23.)*.35,-.5,cos(position.x*27.)*.35)*h*h*${len.toFixed(4)};`);
  s.fragmentShader='varying float vH;varying vec3 vQ;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec3 q=vQ*${f.toFixed(1)};float r=fract(sin(dot(floor(q),vec3(127.1,311.7,74.7)))*43758.5453);
  if(r<vH*.92||length(fract(q)-.5)>.66*(1.-vH*.75))discard;diffuseColor.rgb*=.78+.4*vH;`)};
 const i=new T.InstancedMesh(mesh.geometry,m,n);i.receiveShadow=true;i.frustumCulled=false;mesh.add(i);return mesh};

const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};
const sph=(r,x=1,y=1,z=1,d=28)=>new T.SphereGeometry(r,d,d).scale(x,y,z);
const cyl=(a,b,h,s=20)=>new T.CylinderGeometry(a,b,h,s);
const box=(w,h,d,r=.04)=>new RoundedBoxGeometry(w,h,d,4,r);

/* junta as peças paradas de um grupo, por material: menos trabalho para o celular */
const bake=g=>{g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map(),dead=[];
 g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.children.length||!o.visible||o===g)return;const many=Array.isArray(o.material),base=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();if(!base.attributes.uv||base.attributes.color)return;base.applyMatrix4(inv.clone().multiply(o.matrixWorld));
  const add=(m,a,n)=>{const q=new T.BufferGeometry();for(const k of['position','normal','uv']){const at=base.attributes[k];q.setAttribute(k,new T.BufferAttribute(at.array.slice(a*at.itemSize,(a+n)*at.itemSize),at.itemSize))}by.has(m)||by.set(m,[]);by.get(m).push(q)};
  if(many)base.groups.forEach(k=>add(o.material[k.materialIndex],k.start,k.count));else add(o.material,0,base.attributes.position.count);dead.push(o)});
 dead.forEach(o=>o.removeFromParent());by.forEach((l,m)=>mesh(mergeGeometries(l),m,g))};

/* ================= relevo ================= */
const H=(x,z)=>{const r=Math.hypot(x,z),far=ss(13,44,r)*(z>4?.35:1);return .1*Math.sin(x*.8+1)*Math.cos(z*.7)+.05*Math.sin(x*2.1+z*1.3)+far*(3.1+2.6*Math.sin(x*.13+1.4)+2.8*Math.cos(z*.17+x*.06)+1.2*Math.sin(x*.31+z*.2))};
const snowMat=new T.MeshStandardMaterial({color:0xf2f0ec,roughness:.92,bumpMap:tex(256,256,(g,w,h)=>{g.fillStyle='#888';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=R(90,190)|0;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.beginPath();g.arc(R(0,w),R(0,h),R(.4,2),0,6.3);g.fill()}},1,1,false),bumpScale:1.6});
snowMat.onBeforeCompile=s=>{s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader='varying vec3 vW;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec3 k=floor(vW*46.);float g=fract(sin(dot(k,vec3(12.98,78.23,37.71)))*43758.5);vec3 vd=normalize(vViewPosition);
 totalEmissiveRadiance+=vec3(1.,.96,.88)*step(.993,g)*pow(abs(sin(g*900.+dot(vd,vec3(40.,55.,30.)))),12.)*1.1*smoothstep(26.,8.,length(vViewPosition));`)};
const shape=(g,uv)=>{g.rotateX(-Math.PI/2);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){p.setY(i,H(p.getX(i),p.getZ(i)));u.setXY(i,p.getX(i)*.35,p.getZ(i)*.35)}g.computeVertexNormals();return g};
const big=mesh(shape(new T.PlaneGeometry(150,150,190,190)),snowMat,outside);big.castShadow=false;
const disc=mesh(shape(new T.RingGeometry(.01,9.72,72,28)),snowMat,room);disc.castShadow=false;
const put=(o,x,z,dy=0)=>{o.position.set(x,H(x,z)+dy,z);return o};

/* ================= arvores de escovinha ================= */
const prof=(t,k)=>Math.pow(1-t,.88)*(1-.34*((t*k)%1));
const brush=(h,rad,count,tiers,snowy)=>{const P=new Float32Array(count*9),N=new Float32Array(count*9),K=new Float32Array(count*9),lo=C(0x1f4d3a),hi=C(0x6f9f68),sn=C(0xf4f3ee),c=C(0);
 for(let i=0;i<count;i++){const t=1-Math.sqrt(R(0,1)),a=R(0,6.2832),L=prof(t,tiers)*rad*R(.86,1.04)+.03,y=t*h,w=h*.0042+.004,s=Math.sin(a),k=Math.cos(a),r0=L*.3,dr=L*.2,top=((t*tiers)%1),j=i*9;
  P.set([s*r0-k*w,y+dr*.6,k*r0+s*w,s*r0+k*w,y+dr*.6,k*r0-s*w,s*L,y-dr*.35+R(-.05,.05)*h*.2,k*L],j);
  for(let q=0;q<3;q++)N.set([s*.8,.6,k*.8],j+q*3);
  c.copy(lo).lerp(hi,R(0,.25));K.set([c.r,c.g,c.b,c.r,c.g,c.b],j);if(Math.random()<snowy*(.35+top))c.copy(sn);else c.copy(hi).multiplyScalar(R(.7,1.25));K.set([c.r,c.g,c.b],j+6)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(K,3));return g};
const brushMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide});
const bark=new T.MeshStandardMaterial({map:wood('#6d4a31','#2c1a10',2,1),roughness:.95});
const TREE=V(0,H(0,-2)+.55,-2),TH=6.1,TR=2.65,TK=6;
{const g=new T.Group();g.position.copy(TREE);world.add(g);mesh(brush(TH,TR,small?17000:26000,TK,.22),brushMat,g);mesh(new T.ConeGeometry(TR*.5,TH*.9,24),new T.MeshStandardMaterial({color:0x12291f,roughness:1}),g,0,TH*.45,0);mesh(cyl(.2,.26,1),bark,g,0,-.3,0);
 mesh(cyl(.75,.6,.5,32),new T.MeshStandardMaterial({map:wood('#a9764a','#4a2a16',3,.6),roughness:.8}),g,0,-.42,0)}
{const g=brush(1,.42,small?700:1100,5,.55),n=small?46:78,far=new T.InstancedMesh(g,brushMat,n),near=new T.InstancedMesh(g,brushMat,7),o=new T.Object3D();near.castShadow=true;
 for(let i=0;i<n;i++){const a=R(-2.6,2.6)+Math.PI,r=R(12.5,40);const x=Math.sin(a)*r,z=Math.cos(a)*r;const s=R(2.6,6.4);o.position.set(x,H(x,z)-.1,z);o.scale.set(s,s*R(.9,1.2),s);o.rotation.y=R(0,6);o.updateMatrix();far.setMatrixAt(i,o.matrix)}
 [[-8.3,-1.2,2.3],[-3.2,-6.6,3.4],[2.9,-6.9,3],[6.6,-4.8,3.6],[8.2,-1.4,2.3],[7.6,2.2,1.5],[-7.9,2.4,1.7]].forEach(([x,z,s],i)=>{o.position.set(x,H(x,z)-.05,z);o.scale.setScalar(s);o.rotation.y=i;o.updateMatrix();near.setMatrixAt(i,o.matrix)});
 far.frustumCulled=false;outside.add(far);world.add(near)}

/* ================= luzinhas ================= */
const NL=132,bulbs=new T.InstancedMesh(sph(.052,1,1.25,1,10),new T.MeshBasicMaterial(),NL),bc=[0xffb040,0xff5a3c,0xffd890,0x4fc4b0].map(C),bp=[];
{const o=new T.Object3D(),g=new T.BufferGeometry(),pos=[],col=[];for(let i=0;i<NL;i++){const t=.03+.93*Math.pow(i/NL,.82),a=i/NL*6.283*8.5,r=prof(t,TK)*TR*.97+.04;o.position.set(TREE.x+Math.sin(a)*r,TREE.y+t*TH-.06,TREE.z+Math.cos(a)*r);bp.push(o.position.clone());o.scale.setScalar(.001);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);bulbs.setColorAt(i,C(0x1c2a20));pos.push(...o.position.toArray());col.push(0,0,0)}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));bulbs.glow=new T.Points(g,new T.PointsMaterial({size:.75,map:dot,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));world.add(bulbs,bulbs.glow)}
const treeLight=new T.PointLight(0xffb765,0,11,1.6);treeLight.position.set(0,2.6,1.4);world.add(treeLight);
let litN=0;
const extr=(s,d=.12,b=.05)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:5,curveSegments:24}).center();
const heartS=(k=1)=>{const s=new T.Shape();s.moveTo(0,-.5*k);s.bezierCurveTo(-.85*k,.02*k,-.52*k,.62*k,0,.26*k);s.bezierCurveTo(.52*k,.62*k,.85*k,.02*k,0,-.5*k);return s};
const starS=(a,b,n=5)=>{const s=new T.Shape();for(let i=0;i<n*2;i++){const r=i%2?b:a,q=i/n*Math.PI;s[i?'lineTo':'moveTo'](Math.sin(q)*r,Math.cos(q)*r)}s.closePath();return s};
const gold=new T.MeshStandardMaterial({color:0xd9a441,roughness:.32,metalness:.75,emissive:0xff9d2e,emissiveIntensity:0});
const star=mesh(extr(starS(.52,.24),.1,.07),gold,world,TREE.x,TREE.y+TH+.32,TREE.z);
const starGlow=new T.Sprite(new T.SpriteMaterial({map:dot,color:0xffb95e,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,fog:false}));starGlow.scale.setScalar(5);starGlow.position.copy(star.position);world.add(starGlow);

/* ================= enfeites ================= */
const hot=[];const hit=(o,r,fn,when,y=0)=>{const h=new T.Mesh(new T.SphereGeometry(r,8,8));h.visible=false;h.position.y=y;h.fn=fn;h.when=when;o.add(h);hot.push(h);return h};
const thread=new T.MeshStandardMaterial({color:0xe8dcc0,roughness:1}),wax=new T.MeshPhysicalMaterial({color:0xb23a2e,roughness:.35,clearcoat:.5});
const cookieS=()=>{const s=new T.Shape();s.absarc(0,.3,.19,-.6,Math.PI+.6,false);s.bezierCurveTo(-.5,.22,-.46,-.02,-.17,-.03);s.bezierCurveTo(-.36,-.5,-.12,-.56,0,-.22);s.bezierCurveTo(.12,-.56,.36,-.5,.17,-.03);s.bezierCurveTo(.46,-.02,.5,.22,.157,.193);return s};
const make={
 bola:(c)=>{const g=new T.Group();fuzz(mesh(sph(.29),felt(c),g),{len:.05,f:48});return g},
 trico:(c)=>{const g=new T.Group();mesh(sph(.31),knit(c,7,4),g);return g},
 heart:(c)=>{const g=new T.Group();fuzz(mesh(extr(heartS(.62),.1,.09),felt(c,{r:2}),g),{len:.03,f:60});return g},
 cookie:()=>{const g=new T.Group(),ic=new T.MeshStandardMaterial({color:0xfbf4e6,roughness:.6});mesh(extr(cookieS(),.07,.04),new T.MeshStandardMaterial({color:0xa9642e,roughness:.9,bumpMap:feltBump(2),bumpScale:3}),g);[[-.07,.37],[.07,.37],[0,.1],[0,-.03]].forEach(([x,y])=>mesh(sph(.03,1,1,.7,10),ic,g,x,y+.05,.09));const sm=new T.TorusGeometry(.075,.014,8,16,2.2);const s=mesh(sm,ic,g,0,.33,.085);s.rotation.z=Math.PI+.47;g.scale.setScalar(.85);return g},
 cane:()=>{const g=new T.Group(),pts=[];for(let i=0;i<=16;i++){const a=Math.PI*(1-i/16);pts.push(V(Math.cos(a)*.14,.2+Math.sin(a)*.14,0))}pts.push(V(.14,0,0),V(.14,-.36,0));const t=tex(64,64,(c,w,h)=>{c.fillStyle='#f7efe2';c.fillRect(0,0,w,h);c.fillStyle='#b8322b';c.beginPath();c.moveTo(0,0);c.lineTo(28,0);c.lineTo(92,64);c.lineTo(64,64);c.fill();c.beginPath();c.moveTo(-64,0);c.lineTo(-36,0);c.lineTo(28,64);c.lineTo(0,64);c.fill()},8,1);mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),50,.058,14),new T.MeshPhysicalMaterial({map:t,roughness:.3,clearcoat:.7}),g);g.scale.setScalar(1.15);return g},
 star:()=>{const g=new T.Group();mesh(extr(starS(.32,.14),.05,.02),new T.MeshStandardMaterial({map:wood('#cfa06a','#6d431f'),roughness:.7}),g);return g},
 bell:()=>{const g=new T.Group();mesh(new T.LatheGeometry([[0,.3],[.1,.28],[.16,.15],[.19,-.05],[.28,-.18],[.29,-.22],[.25,-.21]].map(p=>new T.Vector2(...p)),36),new T.MeshStandardMaterial({color:0xc79240,metalness:.85,roughness:.3,side:T.DoubleSide}),g);mesh(sph(.07),gold,g,0,-.24,0);return g}};
const orns=[[.79,.08,make.bola(0xb23a2e),'Seu sorriso é a minha luzinha favorita.'],[.6,-.5,make.cookie(),'Meu lugar preferido é qualquer um em que você esteja.'],[.585,.55,make.heart(0xc65b57),'Seu abraço devia vir com laço de fita.'],[.41,-.82,make.trico(0xd8a03c),'Você deixa os dias comuns com cara de feriado.'],[.4,.02,make.cane(),'Até o silêncio fica gostoso do seu lado.'],[.4,.78,make.star(),'Gosto de você até de pijama e cabelo bagunçado. Principalmente assim.'],[.2,-.42,make.bell(),'300 km é só o tamanho da saudade. E janeiro já está chegando.'],[.19,.42,make.trico(0x3f7f86),'No ano que vem, quero te ver todo mês. E em todos os outros anos também.']].map(([t,a,o,msg],i)=>{
 const p=new T.Group(),r=prof(t,TK)*TR*1.02+.12;p.position.set(TREE.x+Math.sin(a)*r,TREE.y+t*TH+.1,TREE.z+Math.cos(a)*r);p.rotation.y=a*.8;o.position.y=-.45;p.add(o);mesh(cyl(.008,.008,.3,6),thread,p,0,-.07,0);world.add(p);
 const it={p,o,msg,i,seen:false,k:0};it.h=hit(p,.46,()=>enfeite(it),()=>st==='arvore',-.45);return it});

/* ================= pinguins de feltro ================= */
const penguin=(her)=>{const g=new T.Group(),b=new T.Group();g.add(b);
 const curve=new T.SplineCurve([[0,.03],[.3,.05],[.47,.2],[.535,.42],[.505,.65],[.43,.85],[.39,1],[.392,1.14],[.34,1.31],[.2,1.44],[.001,1.49]].map(p=>new T.Vector2(...p)));
 const geo=new T.LatheGeometry(curve.getPoints(64),84),P=geo.attributes.position,K=new Float32Array(P.count*3),dk=C(her?0x4b5560:0x343b49),cr=C(0xf3e8d6),bl=C(0xe39a85),c=C(0);
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=Math.atan2(x,z),j=.05*Math.sin(a*23+y*31)*Math.sin(y*47-a*11),bel=1-Math.hypot(a/1.05,(y-.46)/.45),fc=1-Math.min(Math.hypot((a-.36)/.5,(y-1.13)/.215),Math.hypot((a+.36)/.5,(y-1.13)/.215));
  c.copy(dk).lerp(cr,ss(-.03,.05,Math.max(bel,fc)+j));c.lerp(bl,.75*ss(1,.2,Math.hypot((Math.abs(a)-.72)/.17,(y-1.025)/.06)));K.set([c.r,c.g,c.b],i*3)}
 geo.setAttribute('color',new T.BufferAttribute(K,3));fuzz(mesh(geo,felt(0xffffff,{v:1,r:5}),b),{len:.042,f:62});
 const eyeM=new T.MeshPhysicalMaterial({color:0x0b0a0c,roughness:.08,clearcoat:1}),wt=new T.MeshBasicMaterial({color:0xffffff}),eyes=[];
 for(const s of[-1,1]){const e=new T.Group();e.position.set(Math.sin(.4*s)*.405,1.165,Math.cos(.4)*.405);b.add(e);eyes.push(e);mesh(sph(.042),eyeM,e);mesh(sph(.011,1,1,1,8),wt,e,-.012,.018,.036);
  const w=new T.Group();w.position.set(s*.44,.84,0);w.rotation.z=s*.32;b.add(w);fuzz(mesh(sph(.1,.6,3.1,1.75).translate(0,-.26,0),felt(her?0x4b5560:0x343b49),w),{len:.035,f:62});g['w'+s]=w;
  const f=mesh(sph(.13,1.15,.42,1.6),felt(0xd98a35,{b:3}),g,s*.2,.05,.2);f.rotation.y=s*.25;g['f'+s]=f}
 const bk=mesh(new T.ConeGeometry(.075,.16,18).scale(1.15,1,.72),felt(0xdf9238,{r:1,b:1}),b,0,1.075,.43);bk.rotation.x=Math.PI/2+.12;
 const sc=knit(her?0xd8a03c:0xb23a2e,17,2),ring=mesh(new T.TorusGeometry(.42,.085,16,64).scale(1,1,1.25),sc,b,0,.885,0);ring.rotation.x=Math.PI/2+.06;
 const tm=knit(her?0xd8a03c:0xb23a2e,1.2,2.6),tail=new T.Group();tail.position.set(her?-.2:.2,.86,.46);tail.rotation.set(-.17,0,her?-.12:.12);b.add(tail);mesh(box(.19,.46,.06,.028),tm,tail,0,-.24,0);for(let i=0;i<5;i++)mesh(cyl(.011,.008,.12,6),tm,tail,-.07+i*.035,-.52,0);
 if(her){for(const s of[-1,1])fuzz(mesh(sph(.13,.6,1,1),felt(0xc65b57),b,s*.415,1.17,0),{len:.06,f:42});const hb=mesh(new T.TorusGeometry(.43,.022,10,40,Math.PI),felt(0xe9dcc4),b,0,1.17,0);hb.scale.y=.82}
 else{const cap=new T.Group();cap.position.set(0,1.27,-.03);cap.rotation.set(-.1,0,-.09);b.add(cap);const km=knit(0x3f7f86,12,4);mesh(new T.LatheGeometry(new T.SplineCurve([[.4,0],[.4,.12],[.33,.27],[.18,.38],[.001,.42]].map(p=>new T.Vector2(...p))).getPoints(24),48),km,cap);const cf=mesh(new T.TorusGeometry(.385,.068,14,56).scale(1,1,1.3),knit(0xefe3cc,16,2),cap,0,.03,0);cf.rotation.x=Math.PI/2;fuzz(mesh(sph(.12),felt(0xefe3cc),cap,0,.48,0),{len:.08,f:38})}
 g.b=b;g.eyes=eyes;g.tail=tail;g.t=R(0,9);world.add(g);return g};
const ele=put(penguin(false),2.62,2.3),ela=put(penguin(true),4,2.25);ele.rotation.y=.2;ela.rotation.y=-.2;ela.scale.setScalar(.94);

/* ================= envelope ================= */
const env=new T.Group(),paperM=new T.MeshStandardMaterial({color:0xe9d8b8,roughness:.95,bumpMap:feltBump(2),bumpScale:.8,side:T.DoubleSide}),flap=new T.Group();
{mesh(box(.86,.56,.035,.012),paperM,env);const s=new T.Shape();s.moveTo(-.43,0);s.lineTo(.43,0);s.lineTo(.04,-.34);s.quadraticCurveTo(0,-.37,-.04,-.34);s.closePath();flap.position.set(0,.278,.022);env.add(flap);mesh(new T.ExtrudeGeometry(s,{depth:.006,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xdcc7a0,roughness:.95,side:T.DoubleSide}),flap);
 const w=mesh(sph(.085,1,1,.28),wax,flap,0,-.31,.014);mesh(extr(heartS(.075),.008,.006),wax,w,0,0,.026);hit(env,.62,()=>abreCarta(),()=>st==='carta')}
const ENV=V(3.31,H(3.3,2.8)+.66,2.98);env.position.copy(ENV);env.rotation.set(-.12,0,.03);world.add(env);

/* ================= cabaninha ================= */
const winM=new T.MeshStandardMaterial({color:0xffc26b,emissive:0xff9c3a,emissiveIntensity:1.6,roughness:.6}),houseLight=new T.PointLight(0xff9d48,6,8,1.7);
const smoke=[];
{const g=new T.Group();put(g,-5.3,-3.2,-.05);g.rotation.y=.42;world.add(g);const lm=new T.MeshStandardMaterial({map:wood('#8b5a38','#3a1f10',2,1),roughness:.9}),em=new T.MeshStandardMaterial({color:0xc99762,roughness:.9});
 for(let i=0;i<8;i++){const y=.16+i*.27;for(const z of[-1.2,1.2]){const l=mesh(cyl(.15,.15,3.3,14),[lm,em,em],g,0,y,z);l.rotation.z=Math.PI/2}for(const x of[-1.45,1.45]){const l=mesh(cyl(.15,.15,2.8,14),[lm,em,em],g,x,y+.13,0);l.rotation.x=Math.PI/2}}
 const tri=new T.Shape();tri.moveTo(-1.5,0);tri.lineTo(1.5,0);tri.lineTo(0,1.32);tri.closePath();mesh(new T.ExtrudeGeometry(tri,{depth:2.4,bevelEnabled:false}),lm,g,0,2.2,-1.2);
 const an=Math.atan(1.32/1.5);for(const s of[-1,1]){const w=mesh(box(2.35,.1,3.2,.04),lm,g,s*.88,2.79,0);w.rotation.z=-s*an;const n=mesh(box(2.4,.26,3.3,.125),snowMat,g,s*.92,2.98,0);n.rotation.z=-s*an}
 mesh(sph(.24,1,.8,7).rotateY(0),snowMat,g,0,3.62,0);
 mesh(box(.82,1.35,.12,.05),new T.MeshStandardMaterial({map:wood('#7d2f27','#3b120e',1,1),roughness:.8}),g,.55,.78,1.34);mesh(sph(.045),gold,g,.27,.75,1.43);
 const wr=mesh(brush(.02,.2,900,1,.2).rotateX(Math.PI/2),brushMat,g,.55,1.08,1.46);wr.scale.set(1.1,1.1,1);mesh(sph(.04),wax,g,.55,.96,1.5);
 mesh(box(.86,.72,.08,.03),winM,g,-.72,1.2,1.34);for(const [w,h] of[[.98,.07],[.07,.84]])mesh(box(w,h,.08,.02),em,g,-.72,1.2,1.4);for(const y of[.82,1.6])mesh(box(1.04,.09,.14,.03),em,g,-.72,y,1.4);mesh(box(1,.12,.2,.05),snowMat,g,-.72,.9,1.44);
 const rw=mesh(cyl(.26,.26,.06,28),winM,g,0,2.72,1.24);rw.rotation.x=Math.PI/2;const rr=mesh(new T.TorusGeometry(.28,.045,10,30),em,g,0,2.72,1.28);
 const st=new T.MeshStandardMaterial({color:0x8d8378,roughness:1,bumpMap:feltBump(1),bumpScale:5});mesh(box(.55,1.5,.55,.06),st,g,-.85,3.5,-.4);mesh(box(.7,.18,.7,.08),snowMat,g,-.85,4.28,-.4);
 for(let i=0;i<6;i++){const s=new T.Sprite(new T.SpriteMaterial({map:dot,color:0xd9d4cf,transparent:true,opacity:0,depthWrite:false}));s.k=i/6;g.add(s);smoke.push(s)}
 bake(g);houseLight.position.set(-.5,1.3,2.3);g.add(houseLight)}

/* poste e boneco de neve */
const lampM=new T.MeshStandardMaterial({color:0xffcf85,emissive:0xffa63f,emissiveIntensity:1}),lampLight=new T.PointLight(0xffb060,3,8,1.6);
{const g=put(new T.Group(),5.75,1);world.add(g);const ir=new T.MeshStandardMaterial({color:0x2b2f30,roughness:.55,metalness:.6});mesh(cyl(.045,.06,2.5),ir,g,0,1.25,0);mesh(cyl(.1,.15,.25),ir,g,0,.12,0);const arm=mesh(new T.TorusGeometry(.26,.028,8,20,Math.PI),ir,g,-.26,2.48,0);mesh(cyl(.13,.09,.3,6),lampM,g,-.52,2.2,0);mesh(new T.ConeGeometry(.21,.16,6),ir,g,-.52,2.42,0);mesh(sph(.17,1,.45,1),snowMat,g,-.52,2.5,0);mesh(cyl(.1,.1,.03,6),ir,g,-.52,2.04,0);lampLight.position.set(-.52,2,.2);g.add(lampLight);
 const w=put(new T.Group(),-6.4,1.3);w.scale.setScalar(.85);w.rotation.y=.5;world.add(w);mesh(sph(.6,1,.88,1),snowMat,w,0,.45,0);mesh(sph(.42,1,.92,1),snowMat,w,0,1.15,0);mesh(sph(.3),snowMat,w,0,1.68,0);const ch=new T.MeshStandardMaterial({color:0x17161a,roughness:.7});[[-.1,1.76,.28],[.1,1.76,.28],[0,1.3,.4],[0,1.1,.42]].forEach(p=>mesh(sph(.034,1,1,1,8),ch,w,...p));const n=mesh(new T.ConeGeometry(.045,.32,10),felt(0xd9772c),w,0,1.67,.42);n.rotation.x=Math.PI/2;for(const s of[-1,1]){const a=mesh(cyl(.018,.03,.8,7),bark,w,s*.66,1.35,0);a.rotation.z=-s*1.05}const q=mesh(new T.TorusGeometry(.28,.07,12,40),knit(0x3f7f86,12,2),w,0,1.45,0);q.rotation.x=Math.PI/2;mesh(cyl(.21,.23,.32,24),felt(0x33302f),w,0,2.07,0);mesh(cyl(.36,.36,.04,28),felt(0x33302f),w,0,1.92,0);bake(w);bake(g)}

/* ================= presentes ================= */
const wrap=[(g,w,h)=>{g.fillStyle='#c39a68';g.fillRect(0,0,w,h);g.fillStyle='#f6efe0';for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.save();g.translate((x+.5+(y%2)*.5)*w/4,(y+.5)*h/4);g.rotate(R(-.4,.4));g.beginPath();for(let i=0;i<10;i++){const r=i%2?5:13,a=i*.6283;g.lineTo(Math.sin(a)*r,-Math.cos(a)*r)}g.fill();g.restore()}},
 (g,w,h)=>{g.fillStyle='#2f5b4c';g.fillRect(0,0,w,h);for(const[s,c]of[[34,'#1f4136aa'],[10,'#e7d9b999']]){g.fillStyle=c;for(let i=0;i<2;i++){const o=i*w/2+(s<20?52:14);g.fillRect(o,0,s,h);g.fillRect(0,o,w,s)}}},
 (g,w,h)=>{g.fillStyle='#efe2ca';g.fillRect(0,0,w,h);g.fillStyle='#b23a2e';for(let i=0;i<8;i++)g.fillRect(i*w/8,0,w/16,h)}];
const wt2=c=>new T.MeshPhysicalMaterial({color:c,roughness:.42,sheen:1,sheenColor:C(0xffffff),sheenRoughness:.4,side:T.DoubleSide});
const inside=[()=>{const g=new T.Group();const q=fuzz(mesh(extr(heartS(.74),.14,.15),felt(0xb23a2e,{r:1}),g),{len:.045,f:44});return g},
 ()=>{const g=new T.Group(),t=tex(128,32,(c,w,h)=>{c.fillStyle='#f3ead9';c.fillRect(0,0,w,h);c.fillStyle='#b23a2e';c.fillRect(0,0,w/2,h)},9,1);mesh(new T.CylinderGeometry(.36,.27,.68,40,1,true),new T.MeshStandardMaterial({map:t,roughness:.8,side:T.DoubleSide}),g);const m=new T.MeshStandardMaterial({color:0xf8e6b4,roughness:.9});const pc=new T.InstancedMesh(sph(.058,1,1,1,8),m,184),o=new T.Object3D();for(let i=0;i<46;i++){const a=R(0,6.3),r=Math.sqrt(Math.random())*.33;for(let j=0;j<4;j++){o.position.set(Math.sin(a)*r+R(-.05,.05),.33+(.33-r)*.55+R(-.04,.1),Math.cos(a)*r+R(-.05,.05));o.scale.setScalar(R(.75,1.2));o.updateMatrix();pc.setMatrixAt(i*4+j,o.matrix)}}pc.receiveShadow=pc.castShadow=true;g.add(pc);return g},
 ()=>{const g=new T.Group(),m=new T.MeshPhysicalMaterial({color:0x3f7f86,roughness:.3,clearcoat:.8,side:T.DoubleSide});mesh(new T.LatheGeometry([[0,-.36],[.27,-.36],[.33,-.3],[.35,0],[.35,.33],[.33,.35],[.31,.32],[.31,.2]].map(p=>new T.Vector2(...p)),48),m,g);const h=mesh(new T.TorusGeometry(.19,.05,14,30,Math.PI),m,g,.34,0,0);h.rotation.z=-Math.PI/2;mesh(cyl(.31,.31,.02,36),new T.MeshStandardMaterial({color:0x4a2917,roughness:.35}),g,0,.24,0);[[-.1,.05],[.1,.09],[.02,-.13],[.16,-.08]].forEach(([x,z],i)=>{const q=mesh(box(.14,.12,.14,.045),new T.MeshStandardMaterial({color:i%2?0xf6d5cd:0xfbf6ec,roughness:.9}),g,x,.28,z);q.rotation.set(R(-.3,.3),R(0,3),R(-.3,.3))});g.steam=1;return g}];
const gifts=[[-4.35,1.5,1.12,.95,0xb23a2e,.25,'Vale um abraço demorado, daqueles que ninguém solta primeiro. Pra cobrar assim que a gente se encontrar.'],[-2.85,2.25,1.05,1.05,0xe9dcc4,-.1,'Vale uma noite de filme. Você escolhe o filme, a cobertinha e o lado do sofá.'],[-1.4,1.75,1.1,.85,0x2f5b4c,-.35,'Vale um chocolate quente, com marshmallow extra e a minha companhia.']].map(([x,z,w,h,rc,ry,msg],i)=>{
 const g=put(new T.Group(),x,z,-.03),lid=new T.Group(),m=new T.MeshStandardMaterial({map:tex(256,256,wrap[i]),roughness:.75,side:T.DoubleSide}),rb=wt2(rc),dark=new T.MeshStandardMaterial({color:0x2a1c14});g.rotation.y=ry;world.add(g);
 for(const[a,b,c,d,e]of[[w,h,0,w/2],[w,h,Math.PI,w/2],[w,h,Math.PI/2,w/2],[w,h,-Math.PI/2,w/2]]){const s=mesh(box(a,b,.05,.02),m,g,Math.sin(c)*d,h/2,Math.cos(c)*d);s.rotation.y=c;const r=mesh(box(.17,b+.01,.02,.008),rb,g,Math.sin(c)*(d+.03),h/2,Math.cos(c)*(d+.03));r.rotation.y=c}
 mesh(box(w,.05,w,.02),dark,g,0,.05,0);lid.position.y=h;g.add(lid);mesh(box(w+.14,.24,w+.14,.045),m,lid,0,.05,0);mesh(box(.18,.25,w+.17,.045),rb,lid,0,.055,0);mesh(box(w+.17,.25,.18,.045),rb,lid,0,.056,0);
 for(let k=0;k<6;k++){const a=k*1.047,pts=[V(0,0,0),V(.16,.2,.03),V(.4,.24,0),V(.42,.06,-.03),V(.2,.02,0),V(0,0,0)],t=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.035,8).scale(1,1,2.6),rb,lid,0,.18,0);t.rotation.y=a;t.scale.setScalar(k%2?.85:1)}mesh(sph(.08,1.2,.8,1.2),rb,lid,0,.22,0);g.remove(lid);bake(g);bake(lid);g.add(lid);
 const o=inside[i]();o.position.y=h*.45;o.scale.setScalar(.01);o.visible=false;g.add(o);
 const it={g,lid,o,h,msg,open:false,i,ry};hit(g,.86,()=>presente(it),()=>st==='presentes',.7);return it});
const steam=[];for(let i=0;i<5;i++){const s=new T.Sprite(new T.SpriteMaterial({map:dot,color:0xffffff,transparent:true,opacity:0,depthWrite:false}));s.k=i/5;gifts[2].o.add(s);steam.push(s)}

/* ================= montinhos e pedrinha ================= */
const stoneM=new T.MeshPhysicalMaterial({color:0xe0a79c,roughness:.38,clearcoat:.35,bumpMap:feltBump(1),bumpScale:.7}),pebble=mesh(extr(heartS(.36),.05,.075),stoneM,world);pebble.visible=false;
const lost=[(()=>{const g=new T.Group(),b=mesh(cyl(.17,.17,.05,30),felt(0x3f7f86,{b:.5}),g);const rm=mesh(new T.TorusGeometry(.15,.03,10,30),b.material,g);rm.rotation.x=Math.PI/2;for(const x of[-.05,.05])for(const z of[-.05,.05])mesh(cyl(.022,.022,.07,10),new T.MeshStandardMaterial({color:0x16282a}),g,x,0,z);g.rotation.x=1.1;return g})(),(()=>{const g=new T.Group();mesh(sph(.13,1,1.3,1),new T.MeshPhysicalMaterial({color:0xa9672f,roughness:.4,clearcoat:.4}),g);mesh(sph(.145,1,.6,1),felt(0x5b3b22,{b:5}),g,0,.1,0);mesh(cyl(.014,.018,.12,6),bark,g,0,.22,0);g.rotation.z=.5;return g})()];
lost.forEach(l=>{l.visible=false;world.add(l)});
const piles=[[1.75,3.9],[3.35,4.5],[5,3.85]].map(([x,z])=>{const g=put(new T.Group(),x,z,-.06);mesh(sph(.42,1,.62,1),snowMat,g,0,.1,0);mesh(sph(.24,1,.7,1),snowMat,g,.28,.06,.12);mesh(sph(.2,1,.7,1),snowMat,g,-.3,.05,.1);world.add(g);const it={g,done:false};hit(g,.6,()=>cava(it),()=>st==='pedrinha',.2);return it});
{const m=new T.MeshStandardMaterial({color:0xb9c3cf,roughness:1,transparent:true,opacity:.6,depthWrite:false}),n=26,f=new T.InstancedMesh(new T.CircleGeometry(.07,14).rotateX(-Math.PI/2).scale(1,1,1.5),m,n),o=new T.Object3D();for(let i=0;i<n;i++){const t=i/n,x=mix(-4.2,2.4,t)+Math.sin(t*7)*.25+(i%2?.09:-.09),z=mix(-.4,2.1,Math.pow(t,1.5))+.9*Math.sin(t*3.14)+(i%2?.12:0);o.position.set(x,H(x,z)+.012,z);o.rotation.y=1.2;o.updateMatrix();f.setMatrixAt(i,o.matrix)}f.receiveShadow=true;world.add(f)}
/* coraçõezinhos de feltro que voam */
const hearts=[],hg=extr(heartS(.3),.04,.05),hm=[0xb23a2e,0xc65b57,0xd8a03c].map(c=>felt(c,{r:1}));
const heartBurst=(p,n=14,k=1)=>{if(calm)return;for(let i=0;i<n;i++){const o=mesh(hg,hm[i%3],scene,p.x,p.y,p.z);o.receiveShadow=false;hearts.push({o,v:V(R(-1.3,1.3)*k,R(1.2,3)*k,R(-.6,1)*k),l:1,s:R(.5,1.15)*Math.min(k,2.6),r:V(R(-2,2),R(-3,3),R(-2,2))})}};

/* ================= sala: mesa, base, vidro ================= */
{const TY=-5.6;const tab=mesh(new T.CircleGeometry(95,64).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:tex(1024,1024,(g,w,h)=>{for(let i=0;i<6;i++){const y=i*h/6,l=R(-10,10);g.fillStyle=`rgb(${96+l},${58+l*.7},${34+l*.4})`;g.fillRect(0,y,w,h/6);for(let k=0;k<70;k++){const yy=y+R(2,h/6-2),a=R(1,4);g.strokeStyle=k%3?'#25120833':'#c98f5a22';g.lineWidth=R(.7,3);g.beginPath();for(let x=0;x<=w;x+=20)g.lineTo(x,yy+Math.sin(x/w*6.283*2+i+k*.1)*a);g.stroke()}g.fillStyle='#120804';g.fillRect(0,y,w,3)}},4,4),roughness:.5}),room,0,TY,0);tab.castShadow=false;
 const bw=new T.MeshStandardMaterial({map:wood('#5d3420','#1d0d07',5,1),roughness:.38});mesh(new T.LatheGeometry([[9.2,.35],[10.05,.35],[10.25,0],[10.05,-.4],[9.6,-.7],[9.75,-1.3],[10.4,-3.6],[11.3,-4.4],[11.5,-4.9],[11.4,-5.5],[0,-5.6]].reverse().map(p=>new T.Vector2(...p)),96),bw,room);
 const br=new T.MeshStandardMaterial({color:0xb98a45,metalness:.9,roughness:.35});const rg=mesh(new T.TorusGeometry(10.02,.16,12,100),br,room,0,.36,0);rg.rotation.x=Math.PI/2;
 const pl=tex(1024,256,(g,w,h)=>{g.fillStyle='#c39a55';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=`rgba(${Math.random()<.5?'255,240,190':'70,40,10'},.06)`;g.fillRect(0,R(0,h),w,R(1,3))}g.strokeStyle='#5a3a14';g.lineWidth=5;g.strokeRect(18,18,w-36,h-36);g.fillStyle='#3b230b';g.font='92px Mansalva,cursive';g.textAlign='center';g.fillText('Nosso Natal, 2026',w/2,158)});plaque=pl;
 const p=mesh(new T.CylinderGeometry(10.1,10.62,2,60,1,true,-.42,.84),new T.MeshStandardMaterial({map:pl,metalness:.55,roughness:.42}),room,0,-2.35,0);
 const glass=new T.Mesh(new T.SphereGeometry(10.5,96,64),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{b:{value:1}},vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:`varying vec3 n,v;float bx(vec2 p,vec2 c,vec2 s){vec2 d=abs(p-c)-s;return smoothstep(.012,-.012,max(d.x,d.y));}
  void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v)));vec2 p=N.xy;p.x+=p.y*p.y*.12;p.y+=p.x*p.x*.18;
  float w=bx(p,vec2(-.52,.62),vec2(.075,.075))+bx(p,vec2(-.35,.62),vec2(.075,.075))+bx(p,vec2(-.52,.45),vec2(.075,.075))+bx(p,vec2(-.35,.45),vec2(.075,.075));
  float a=pow(f,3.2)*.75+w*.26+smoothstep(.86,.97,length(N.xy))*step(0.,p.x-p.y*.2)*.1;gl_FragColor=vec4(mix(vec3(.85,.93,1.),vec3(1.,.9,.74),w)*1.1,a);}`}));glass.position.y=3.5;glass.renderOrder=20;room.add(glass);
 const bg=new T.Mesh(new T.SphereGeometry(170,32,20),new T.MeshBasicMaterial({side:T.BackSide,fog:false,map:tex(2048,1024,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#120b09');q.addColorStop(.5,'#3a2014');q.addColorStop(1,'#1a0e08');g.fillStyle=q;g.fillRect(0,0,w,h);for(let i=0;i<420;i++){const x=R(0,w),y=h*.49-Math.abs(Math.sin(x/w*50))*50-R(-10,210),r=R(3,13),c=['255,176,84','255,120,70','255,220,160','120,190,170'][i%4];const z=g.createRadialGradient(x,y,r*.2,x,y,r);z.addColorStop(0,`rgba(${c},.32)`);z.addColorStop(.85,`rgba(${c},.42)`);z.addColorStop(1,`rgba(${c},0)`);g.fillStyle=z;g.beginPath();g.arc(x,y,r,0,6.3);g.fill()}})}));room.add(bg);
 /* enfeites espalhados na mesa */
 const env=bg.material.map.clone();env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
 const pousa=(o,x,z,k=1)=>{o.scale.multiplyScalar(k);o.position.set(x,0,z);room.add(o);o.updateMatrixWorld(true);o.position.y=TY-new T.Box3().setFromObject(o).min.y;return o};
 const latao=new T.MeshStandardMaterial({color:0xe0ac55,metalness:.9,roughness:.28,envMap:env,envMapIntensity:2.5});
 const vidro=(c,r,x,z,rx,rz,onde=room)=>{const g=new T.Group();mesh(sph(r,1,1,1,56),new T.MeshPhysicalMaterial({color:c,metalness:.35,roughness:.16,clearcoat:1,clearcoatRoughness:.05,envMap:env,envMapIntensity:2.2}),g);
  for(const q of[-.16,.16]){const f=mesh(new T.TorusGeometry(r*Math.cos(q)*1.002,r*.018,8,72),latao,g,0,r*Math.sin(q),0);f.rotation.x=Math.PI/2}
  mesh(cyl(r*.2,r*.23,r*.24,28),latao,g,0,r*1.05,0);mesh(new T.TorusGeometry(r*.12,r*.03,10,28),latao,g,0,r*1.27,0);g.rotation.set(rx,0,rz);g.position.set(x,TY+r,z);onde.add(g);return g};
 vidro(0xb3202a,3.3,-18.6,4.5,.35,.55);vidro(0x1f6f73,2.9,18.8,3.2,.45,-.6);
 const la=make.trico(0xe6d8bd);la.rotation.set(.3,.4,.2);pousa(la,-17.6,10.2,6.2);
 const bis=make.cookie();bis.rotation.set(-.3,.32,.06);pousa(bis,-12.9,12.2,3.9);
 const cor=make.heart(0xc65b57);cor.rotation.set(-.3,-.3,-.1);pousa(cor,14.6,10.6,4.4);
 for(const[x,z,r]of[[-8.6,14.2,.9],[9.4,14.4,-1.05]]){const c=make.cane();c.rotation.set(-Math.PI/2,0,r);pousa(c,x,z,4.2)}
 /* só com a tela em pé (celular): enfeites pequenos na frente do globo */
 empe=new T.Group();room.add(empe);vidro(0xb3202a,1.55,-7.6,20.6,.5,.5,empe);vidro(0xe9c3bb,.95,-4.7,22.2,.8,-.6,empe);vidro(0x1f6f73,1.35,7.9,20.4,.5,-.5,empe);
 const mini=[[make.cookie(),-.3,.1,0,21,2.5],[make.heart(0xc65b57),-.35,-.25,4.5,21.8,2.2]];for(const[o,rx,ry,x,z,k]of mini){o.rotation.set(rx,ry,0);pousa(o,x,z,k);empe.add(o)}
 const fio=new T.CatmullRomCurve3([[-34,8],[-26,14.5],[-19,14.2],[-13.5,15.2],[-7,18],[0,16.2],[7,18],[13,14.6],[18.5,14.4],[26,12],[34,5]].map(([x,z],i)=>V(x,TY+.09,z-1.3)));mesh(new T.TubeGeometry(fio,220,.07,8),new T.MeshStandardMaterial({color:0x24382c,roughness:.8}),room);
 for(let i=1;i<34;i++){const q=fio.getPoint(i/34),c=bc[i%4],l=mesh(sph(.2,1,1,1.5,12),new T.MeshBasicMaterial({color:c.clone().multiplyScalar(1.5)}),room,q.x,TY+.24,q.z+(i%2?.25:-.25));l.castShadow=false;l.rotation.y=i;const h=new T.Sprite(new T.SpriteMaterial({map:dot,color:c,transparent:true,opacity:.42,blending:T.AdditiveBlending,depthWrite:false}));h.scale.setScalar(2.4);h.position.copy(l.position);room.add(h)}}


/* ================= ceu, luz e hora do dia ================= */
const skyU={a:{value:C(0)},b:{value:C(0)},s:{value:0},au:{value:0},t:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(200,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 a,b;uniform float s,au,t;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i.xyx),h((i+vec2(1,0)).xyx),f.x),mix(h((i+vec2(0,1)).xyx),h((i+vec2(1,1)).xyx),f.x),f.y);}
 void main(){vec3 D=normalize(d);float y=max(D.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.62,y),.7));
 vec3 q=D*150.;float r=h(floor(q));c+=vec3(1.,.93,.8)*s*step(.9965,r)*smoothstep(.5,.0,length(fract(q)-.5))*(.7+.6*sin(t*2.+r*4000.))*2.;
 float ang=atan(D.x,-D.z);float cu=n(vec2(ang*3.+t*.06,t*.05))*.17+.05;float ray=.15+.95*n(vec2(ang*26.+t*.25,t*.12));float band=smoothstep(cu,cu+.03,y)*exp(-(y-cu)*7.5);
 c+=au*band*ray*mix(vec3(.12,.85,.5),vec3(.65,.2,.6),smoothstep(0.,.32,y-cu))*.95;gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-5;outside.add(sky);
const moon=new T.Sprite(new T.SpriteMaterial({map:tex(256,256,(g)=>{const q=g.createRadialGradient(128,128,40,128,128,126);q.addColorStop(0,'#fff4dc66');q.addColorStop(1,'#fff4dc00');g.fillStyle=q;g.fillRect(0,0,256,256);g.fillStyle='#fff3d8';g.beginPath();g.arc(128,128,46,0,6.3);g.fill();g.fillStyle='#e5d3b155';[[112,112,11],[142,122,8],[126,146,13],[150,146,5]].forEach(([x,y,r])=>{g.beginPath();g.arc(x,y,r,0,6.3);g.fill()})}),transparent:true,opacity:0,fog:false,depthWrite:false}));moon.scale.setScalar(52);moon.position.set(-62,58,-150);outside.add(moon);
const sun=new T.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1536:2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:70});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=4;const hemi=new T.HemisphereLight(0xffffff,0xffffff,1);const fill=new T.PointLight(0xffcfa0,0,16,1.3);scene.add(sun,sun.target,hemi,fill);
const L=o=>({...o,sc:C(o.sc),hs:C(o.hs),hg:C(o.hg),a:C(o.a),b:C(o.b)});
const PRE={sala:L({sc:0xffc58a,si:4.2,p:[-16,24,20],hs:0xffd9b0,hg:0x7a4a2a,hi:1.25,a:0,b:0,f:0,st:0,lamp:.7}),
 dia:L({sc:0xffd3a0,si:3.7,p:[-17,12,13],hs:0x9cc4e6,hg:0xd9cfd2,hi:1.3,a:0x2f7fa8,b:0xe9c3ad,f:.0085,st:0,lamp:.25}),
 tarde:L({sc:0xff9b6a,si:2.5,p:[-19,8,11],hs:0x7f8fc0,hg:0x9a7f92,hi:1.25,a:0x2e4a7c,b:0xe99a86,f:.016,st:.35,lamp:.9}),
 noite:L({sc:0x9db8ee,si:1.55,p:[-13,18,9],hs:0x3b5590,hg:0x39405f,hi:1.15,a:0x081226,b:0x2b4468,f:.018,st:1,lamp:1.5})};
const now={};for(const k in PRE.sala)now[k]=PRE.sala[k].clone?PRE.sala[k].clone():Array.isArray(PRE.sala[k])?[...PRE.sala[k]]:PRE.sala[k];
let goal=PRE.sala;
const light=k=>{for(const q in now){const g=goal[q];if(g.isColor)now[q].lerp(g,k);else if(Array.isArray(g))g.forEach((v,i)=>now[q][i]=mix(now[q][i],v,k));else now[q]=mix(now[q],g,k)}
 sun.color.copy(now.sc);sun.intensity=now.si;sun.position.set(...now.p);hemi.color.copy(now.hs);hemi.groundColor.copy(now.hg);hemi.intensity=now.hi;skyU.a.value.copy(now.a);skyU.b.value.copy(now.b);skyU.s.value=now.st;moon.material.opacity=now.st;scene.fog.color.copy(now.b);scene.fog.density=now.f;houseLight.intensity=9*now.lamp;lampLight.intensity=5*now.lamp;fill.intensity=outside.visible?Math.max(0,now.lamp-.3)*15:0;winM.emissiveIntensity=.7+1.3*now.lamp;lampM.emissiveIntensity=.6+2*now.lamp};

/* ================= neve ================= */
const NF=calm?0:(small?420:700),fp=new Float32Array(NF*3),fv=[],fg=new T.BufferGeometry();for(let i=0;i<NF;i++){fv.push({v:V(0,0,0),s:R(.35,.9),p:R(0,6)});fp.set([R(-9,9),R(-2,10),R(-9,9)],i*3)}
fg.setAttribute('position',new T.BufferAttribute(fp,3));const flakes=new T.Points(fg,new T.PointsMaterial({size:.13,map:flakeTex,transparent:true,depthWrite:false,color:0xffffff,fog:false}));flakes.frustumCulled=false;flakes.renderOrder=10;scene.add(flakes);
let stir=V(0,0,0);
const snow=(dt,t)=>{const globe=st==='globo'||st==='fim',drag=Math.exp(-1.5*dt);for(let i=0;i<NF;i++){const f=fv[i],j=i*3;let x=fp[j],y=fp[j+1],z=fp[j+2];
  if(globe){f.v.y-=1.1*dt;f.v.multiplyScalar(drag);f.v.x+=stir.x*f.s*(1+Math.sin(f.p*9)*.6);f.v.y+=stir.y*f.s;f.v.z+=stir.z*Math.sin(f.p*7)*2;x+=(f.v.x+Math.sin(t+f.p)*.25)*dt;y+=f.v.y*dt;z+=(f.v.z+Math.cos(t*.8+f.p)*.25)*dt;const g=H(x,z)+.05;if(y<g){y=g;f.v.set(0,0,0)}const dx=x,dy=y-3.5,dz=z,d=Math.hypot(dx,dy,dz);if(d>10.1){const k=10.1/d;x=dx*k;y=3.5+dy*k;z=dz*k;f.v.multiplyScalar(-.3)}}
  else{y-=f.s*dt*1.25;x+=(Math.sin(t*.7+f.p)*.3+.15)*dt;const w=9;x=cam.position.x+((x-cam.position.x+w)%(2*w)+2*w)%(2*w)-w;z=cam.position.z-7+((z-cam.position.z+7+w)%(2*w)+2*w)%(2*w)-w;y=cam.position.y+((y-cam.position.y+6)%12+12)%12-6}
  fp[j]=x;fp[j+1]=y;fp[j+2]=z}stir.set(0,0,0);fg.attributes.position.needsUpdate=true};

/* ================= lente: foco raso de miniatura, vinheta, grão ================= */
let rt;const lens=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{m:{value:null},px:{value:new T.Vector2()},f:{value:.5},k:{value:1},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D m;uniform vec2 px;uniform float f,k,t;
 void main(){float d=smoothstep(.16,.62,abs(u.y-f))*k;vec3 c=vec3(0.);float w=0.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.283;
 for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.)*d*.013,a=float(i)*2.39996+j*.35;vec3 s=min(texture2D(m,u+vec2(cos(a)*px.y/px.x,sin(a))*r).rgb,vec3(5.));float q=1.+dot(s,vec3(.33))*.6;c+=s*q;w+=q;}c/=w;
 vec2 v=u-.5;c*=1.-dot(v,v)*.75;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(91.7,43.3)))*24634.6)-.5)*.028;}`});
const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1);qs.add(new T.Mesh(new T.PlaneGeometry(2,2),lens));
const size=()=>{const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;empe.visible=cam.aspect<.8;cam.updateProjectionMatrix();const q=renderer.getDrawingBufferSize(new T.Vector2());rt?.dispose();rt=new T.WebGLRenderTarget(q.x,q.y,{type:T.HalfFloatType,samples:4});lens.uniforms.px.value.copy(q);lens.uniforms.m.value=rt.texture};
size();

/* ================= camera e tempo ================= */
const anims=new Set();
const tw=(d,fn,e=x=>x*x*(3-2*x))=>new Promise(ok=>{if(calm)d=.01;anims.add({t:0,d,fn,e,ok})}),espera=s=>new Promise(r=>setTimeout(r,calm?50:s*1000));
const back=x=>{const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
/* alvo, direção, distância, largura que precisa caber, foco */
const cams={globo:[V(0,.9,0),V(0,.16,1),44,26,.5,1.1],largo:[V(0,2.5,0),V(.42,.2,1),19,13,.45,.9],carta:[V(3.31,.78,2.4),V(-.1,.13,1),6,3.05,.52,.8],arvore:[V(0,3.2,-1.5),V(.08,.04,1),14.6,6.6,.5,.45],presentes:[V(-2.85,.95,1.8),V(.06,.3,1),7,5.1,.5,.75],pedrinha:[V(3.35,.78,3),V(.02,.27,1),8,5.5,.5,.7],beijo:[V(3.3,1.5,2.4),V(-.06,.02,1),7.5,4.4,.34,.6]};
const pose=n=>{const[t,d,r,w,f,k]=cams[n],q=Math.max(r,w/(2*Math.tan(.3054)*cam.aspect)),tall=cam.aspect<.8;const T0=t.clone();if(tall&&n!=='globo'&&n!=='fim')T0.y-=n==='arvore'?.5:.25;return{t:T0,p:t.clone().addScaledVector(d.clone().normalize(),q),f,k}};
let view=pose('globo'),cur=null;let yaw=0,pit=0,yg=0,pg=0;
const go=(n,d=2.6)=>{const a=view,b=pose(n),o={t:V(),p:V(),f:0,k:0};cur=n;return tw(d,x=>{o.t.lerpVectors(a.t,b.t,x);o.p.lerpVectors(a.p,b.p,x);o.p.y+=Math.sin(x*Math.PI)*.35;o.f=mix(a.f,b.f,x);o.k=mix(a.k,b.k,x);view={t:o.t.clone(),p:o.p.clone(),f:o.f,k:o.k}})};
addEventListener('resize',()=>{size();if(cur)view=pose(cur)});

/* ================= historia ================= */
let st='globo',fc=0,ft=0,pr=renderer.getPixelRatio(),slow=0,tries=0;const P0=pr;
const cap=(s,off)=>{const c=$('cap');c.classList.add('off');clearTimeout(cap.t);if(s)cap.t=setTimeout(()=>{c.firstChild.textContent=s;c.classList.remove('off')},260)};
let nextFn=null;const next=(l,fn)=>{const b=$('next');nextFn=fn;b.hidden=!fn;if(l)b.textContent=l};$('next').onclick=()=>{const f=nextFn;next('',null);f&&f()};
{const j=n=>Array.from({length:n},(_,i)=>i/(n-1)*100);const e=[...j(26).map(x=>`${x}% ${R(0,5)}px`),...j(26).reverse().map(x=>`${x}% calc(100% - ${R(0,6)}px)`)];$('cap').firstChild.style.clipPath=`polygon(${e})`}
const veil=(o,d)=>tw(d,x=>$('veil').style.opacity=o?x:1-x);
const cenario=dentro=>{room.visible=!dentro;outside.visible=dentro};
async function entra(){if(st!=='globo')return;st='voo';cap('');musica.liga(true);$('title').style.opacity=0;stir.set(4,7,3);const a=view;tw(2.3,x=>{view={t:a.t.clone().lerp(V(1,2.2,0),x),p:a.p.clone().lerp(V(1.4,3.2,12.5),x),f:.5,k:1.1}},x=>x*x*x);await espera(1.7);await veil(1,.6);cenario(true);goal=PRE.dia;light(1);view=pose('largo');view.p.add(V(5,4,6));cur='largo';veil(0,1.4);await go('largo',3.6);cap('Oi. A gente andou 300 km na neve só pra te ver.');await espera(2.2);cartaCena()}
async function cartaCena(){st='carta';await go('carta',2.8);cap('Eles trouxeram uma coisa pra você. Toca no envelope.')}
let lida=false;
async function abreCarta(){if(lida)return;lida=true;st='lendo';cap('');musica.toque(3);const a=env.position.clone(),d=cam.getWorldDirection(V()),b=cam.position.clone().addScaledVector(d,Math.max(2.1,1.75/cam.aspect)),q0=env.quaternion.clone(),q1=cam.quaternion.clone();
 await tw(1.2,x=>{env.position.lerpVectors(a,b,x);env.position.y+=Math.sin(x*3.14)*.3;env.quaternion.slerpQuaternions(q0,q1,x)});await tw(.6,x=>flap.rotation.x=-x*2.7);heartBurst(b,9,.5);await espera(.45);
 let w=0;$('sheet').querySelectorAll('p').forEach(p=>{const ws=p.textContent.split(' ');p.textContent='';ws.forEach(x=>{const s=document.createElement('span');s.textContent=x;s.style.animationDelay=(.7+w++*.075)+'s';p.append(s,' ')});w+=4});$('letter').classList.add('on');$('close').focus({preventScroll:true})}
$('sheet').onclick=()=>$('sheet').classList.add('all');
$('close').onclick=async e=>{e.stopPropagation();$('letter').classList.remove('on');env.visible=false;st='voo';goal=PRE.tarde;cap('');await go('arvore',3.2);st='arvore';cap('Cada enfeite guarda um segredo. Toca neles.')};
let ativo=null;
function enfeite(it){if(ativo)ativo.on=false;ativo=it;it.on=true;it.hitT=1;if(!it.seen){it.seen=true;litN++;if(litN===5)goal=PRE.noite}musica.toque(it.i);cap(it.msg);heartBurst(it.p.position.clone().add(V(0,-.3,.5)),5,.6);
 if(litN===8&&!enfeite.f){enfeite.f=true;espera(1).then(()=>{musica.toque(12);heartBurst(star.position,26,1.3);tw(1.4,x=>{gold.emissiveIntensity=x*1.7;starGlow.material.opacity=x*.75;star.rotation.y=x*12.566});});espera(3).then(()=>next('ver os presentes',presentesCena))}}
async function presentesCena(){st='voo';if(ativo)ativo.on=false;cap('');await go('presentes',3);st='presentes';cap('São três, e são todos seus.')}
async function presente(it){if(it.open){cap(it.msg);return}it.open=true;musica.toque(it.i*3+1);cap('');const{lid,o,h}=it,s=it.i-1||.6;o.visible=true;
 tw(1.15,x=>{lid.position.set(s*1.0*x,h+Math.sin(x*2.75)*1.5-x*(h-.16)*ss(.5,1,x),-1.05*x);lid.rotation.set(-x*.1,x*1.2,-s*x*.12)},x=>x);await espera(.25);
 tw(1.1,x=>{o.position.y=mix(h*.4,h+.72,x);o.scale.setScalar(Math.max(.01,x))},back);heartBurst(it.g.position.clone().add(V(0,h+.4,.2)),12,.8);cap(it.msg);
 if(gifts.every(g=>g.open))espera(2.4).then(()=>next('e os pinguins?',pedraCena))}
let cavou=0;
async function pedraCena(){st='voo';cap('');tw(1.5,x=>{ele.rotation.y=.2-x*.2});await go('pedrinha',3);st='pedrinha';cap('Ele quer entregar uma pedrinha pra ela, mas perdeu na neve. Ajuda a procurar?')}
async function cava(it){if(it.done||cava.b)return;cava.b=true;it.done=true;const n=cavou++,p=it.g.position.clone();musica.toque(n*2);for(let i=0;i<9;i++)hearts.push({o:mesh(sph(.06,1,1,1,8),snowMat,scene,p.x,p.y+.2,p.z),v:V(R(-1.4,1.4),R(1.2,2.6),R(-.6,1.2)),l:.8,s:R(.5,1.4),r:V(0,0,0),g:5});
 tw(.5,x=>it.g.scale.set(1+x*.5,Math.max(.04,1-x),1+x*.5));const o=n<2?lost[n]:pebble;o.visible=true;o.position.copy(p);await tw(.9,x=>{o.position.y=p.y+.05+x*.55;o.rotation.y=(1-x)*5;o.scale.setScalar(Math.max(.01,x)*1.4)},back);cava.b=false;
 if(n===0)cap('Um botão. Bonito, mas não é esse.');else if(n===1)cap('Uma bolota. Quase…');else{cap('Achou! É essa aí.');st='voo';await espera(1.8);entrega(p)}}
async function entrega(p){cap('');lost.forEach(l=>tw(.6,x=>l.scale.setScalar(1.4*(1-x)+.001)));const a=pebble.position.clone(),m=()=>ele.position.clone().add(V(.28,.62,.58));go('beijo',3);await tw(1.5,x=>{pebble.position.lerpVectors(a,m(),x);pebble.position.y+=Math.sin(x*3.14)*.7;pebble.rotation.y=x*6.283;pebble.scale.setScalar(mix(1.4,1,x))});
 tw(.8,x=>{ele.rotation.y=mix(0,.75,x);ela.rotation.y=mix(-.2,-.75,x)});ele.walk=true;const x0=ele.position.x;await tw(2,x=>{ele.position.x=mix(x0,3.02,x);pebble.position.copy(m())});ele.walk=false;
 const b=pebble.position.clone(),c=V(3.5,b.y+.02,3.02);await tw(1,x=>{pebble.position.lerpVectors(b,c,x);pebble.position.y+=Math.sin(x*3.14)*.12});cap('É com você que eu quero fazer meu ninho.');musica.toque(9);
 for(let i=0;i<2;i++)await tw(.45,x=>{ela.position.y=H(4,2.25)+Math.sin(x*3.1416)*.26},x=>x);const ex=ela.position.x;tw(1.2,x=>{ela.position.x=mix(ex,3.82,x);ele.b.rotation.z=-.13*x;ela.b.rotation.z=.13*x});
 tw(4,x=>skyU.au.value=x);for(let i=0;i<7;i++){heartBurst(V(3.45,1.6,2.6),7,.75);await espera(.5)}await espera(1.6);next('guardar esse Natal',saida)}
async function saida(){st='voo';cap('');const a=view;tw(1.8,x=>{view={t:a.t,p:a.p.clone().lerp(V(5,7,18),x),f:.5,k:1}},x=>x*x);await espera(1);await veil(1,.7);cenario(false);goal=PRE.sala;light(1);st='fim';for(let i=0;i<NF;i++){const r=R(0,8),q=R(0,6.3);fp.set([Math.sin(q)*r,R(1,9),Math.cos(q)*r],i*3)}view={t:V(0,.9,0),p:V(1,4,17),f:.5,k:1.1};$('title').style.opacity=1;veil(0,1.3);await go('globo',3.6);cap('Agora esse mundinho é seu. Chacoalha quando sentir saudade. Eu te amo.');next('viver de novo',()=>location.reload())}

/* ================= toque ================= */
const ray=new T.Raycaster(),pt=new T.Vector2();let pd=null,moved=0;
const alvo=e=>{pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pt,cam);return ray.intersectObjects(hot.filter(h=>h.when()),false)[0]?.object};
const cv=$('c');
cv.onpointerdown=e=>{pd=[e.clientX,e.clientY];moved=0;cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(pd){const x=e.clientX-pd[0],y=e.clientY-pd[1];moved+=Math.abs(x)+Math.abs(y);pd=[e.clientX,e.clientY];yg=clamp(yg-x*.004,-.5,.5);pg=clamp(pg+y*.0025,-.05,.28);if(st==='globo'||st==='fim'){stir.x+=x*.055;stir.y+=Math.abs(x)*.05-y*.05;stir.z+=x*.02}}
 else if(e.pointerType==='mouse'){cv.style.cursor=(st==='globo'||alvo(e))?'pointer':'grab';if(!pd){yg=(e.clientX/innerWidth-.5)*-.1;pg=(e.clientY/innerHeight-.5)*.05}}};
cv.onpointerup=e=>{pd=null;if(moved<12){if(st==='globo')return entra();if(st==='fim'){stir.set(R(-5,5),8,3);musica.toque(5);return}const h=alvo(e);h&&h.fn()}};cv.onpointercancel=()=>pd=null;
$('act').onclick=()=>{if(st==='globo')return entra();if(st==='carta')return abreCarta();if(st==='arvore'){const o=orns.find(o=>!o.seen)||orns[0];return enfeite(o)}if(st==='presentes'){const g=gifts.find(g=>!g.open);return g&&presente(g)}if(st==='pedrinha'){const p=piles.find(p=>!p.done);return p&&cava(p)}};

/* ================= quadro a quadro ================= */
const cc=C(0),off=C(0x1c2a20),sp=new T.Spherical(),dv=V();let lastT=0;
const vivo=(g,t,dt)=>{const b=g.b,w=g.walk?1:0;b.scale.y=1+Math.sin(t*2.1+g.t)*.012;b.position.y=w*Math.abs(Math.sin(t*9))*.05;b.rotation.x=Math.sin(t*.9+g.t)*.015;if(w)b.rotation.z=Math.sin(t*9)*.11;else if(!ela.done&&st!=='voo')b.rotation.z=mix(b.rotation.z,Math.sin(t*1.1+g.t)*.035,.05);
 const bl=((t+g.t)%3.9)<.13?.1:1;g.eyes.forEach(e=>e.scale.y=bl);const fl=st==='carta'?Math.sin(t*3+g.t)*.12:Math.sin(t*1.6+g.t)*.05;g['w-1'].rotation.z=-.32-Math.abs(fl)-w*.3;g.w1.rotation.z=.32+Math.abs(fl)+w*.3;g.tail.rotation.x=-.17+Math.sin(t*1.7+g.t)*.04;if(w){g['f-1'].position.y=.05+Math.max(0,Math.sin(t*9))*.08;g.f1.position.y=.05+Math.max(0,-Math.sin(t*9))*.08}};
const frame=ms=>{const t=ms/1000,dt=Math.min(.12,t-lastT)||.016;lastT=t;
 for(const a of anims){a.t+=dt;const x=clamp(a.t/a.d);a.fn(a.e(x));if(x>=1){anims.delete(a);a.ok()}}
 light(1-Math.exp(-dt*.9));vivo(ele,t,dt);vivo(ela,t,dt);
 if(st==='carta'){env.position.y=ENV.y+Math.sin(t*2)*.03;env.rotation.z=.03+Math.sin(t*5)*.05*Math.max(0,Math.sin(t*1.1))}
 orns.forEach((o,i)=>{o.k=mix(o.k,o.on?1:0,1-Math.exp(-dt*6));o.hitT=(o.hitT||0)*Math.exp(-dt*1.3);const call=st==='arvore'&&!o.seen?Math.max(0,Math.sin(t*1.4+i*1.9))*.13:0;o.p.rotation.z=Math.sin(t*1.5+i)*.05+Math.sin(t*9)*o.hitT*.4+Math.sin(t*8)*call;o.o.scale.setScalar(1+o.k*.45);o.o.position.z=o.k*.35;o.o.rotation.y=Math.sin(t*1.2+i)*.35*(1+o.k)});
 gifts.forEach((g,i)=>{if(!g.open){const k=st==='presentes'?Math.max(0,Math.sin(t*2+i*2.1)):0;g.g.rotation.z=Math.sin(t*18)*.022*k;g.lid.position.y=g.h+k*.03}else g.o.rotation.y=Math.sin(t*.9+i)*.5});
 piles.forEach((p,i)=>{if(!p.done&&st==='pedrinha')p.g.scale.setScalar(1+Math.max(0,Math.sin(t*3+i*2.1))*.07)});
 const lit=NL*litN/8,ca=bulbs.glow.geometry.attributes.color;for(let i=0;i<NL;i++){const on=(i*37%NL)<lit,k=on?.65+.35*Math.sin(t*1.8+i*2.4):0;cc.copy(off);if(on){cc.copy(bc[i%4]).multiplyScalar(.9+k*1.1);if(!bp[i].on){bp[i].on=true;bulbs.setMatrixAt(i,new T.Matrix4().setPosition(bp[i]));bulbs.instanceMatrix.needsUpdate=true}}bulbs.setColorAt(i,cc);const c=bc[i%4];ca.setXYZ(i,c.r*k*.62,c.g*k*.62,c.b*k*.62)}bulbs.instanceColor.needsUpdate=ca.needsUpdate=true;treeLight.intensity=mix(treeLight.intensity,litN*2.2,.03);
 smoke.forEach(s=>{const k=(t*.13+s.k)%1;s.position.set(-.85+k*k*1.4,4.4+k*2.6,-.4);s.scale.setScalar(.45+k*1.1);s.material.opacity=.2*Math.sin(k*3.14)});steam.forEach(s=>{const k=(t*.4+s.k)%1;s.position.set(Math.sin(k*5+s.k*9)*.08,.4+k*.7,0);s.scale.setScalar(.25+k*.4);s.material.opacity=gifts[2].open?.4*Math.sin(k*3.14):0});
 for(let i=hearts.length;i--;){const h=hearts[i];h.l-=dt*.5;h.v.y-=(h.g||.5)*dt;h.v.multiplyScalar(Math.exp(-dt*.8));h.o.position.addScaledVector(h.v,dt);h.o.rotation.x+=h.r.x*dt;h.o.rotation.y+=h.r.y*dt;h.o.scale.setScalar(Math.max(.001,h.s*Math.min(1,h.l*2.4,(1.05-h.l)*9)));if(h.l<=0){scene.remove(h.o);hearts.splice(i,1)}}
 if(!pd&&st!=='globo'&&st!=='fim'){yg*=.997;pg*=.997}yaw=mix(yaw,yg,1-Math.exp(-dt*5));pit=mix(pit,pg,1-Math.exp(-dt*5));
 dv.copy(view.p).sub(view.t);sp.setFromVector3(dv);sp.theta+=yaw+(calm?0:Math.sin(t*.23)*.025);sp.phi=clamp(sp.phi-pit+(calm?0:Math.sin(t*.31)*.008),.5,1.6);dv.setFromSpherical(sp);cam.position.copy(view.t).add(dv);cam.position.y=Math.max(cam.position.y,H(cam.position.x,cam.position.z)+.35);cam.lookAt(view.t);
 fill.position.copy(view.t).lerp(view.p,.52).add(dv.set(-1.6,1.5,0));sky.position.copy(cam.position);skyU.t.value=t;snow(dt,t);lens.uniforms.f.value=view.f;lens.uniforms.k.value=view.k;lens.uniforms.t.value=(t*60%997)|0;
 /* ajusta a nitidez sozinho em aparelhos mais lentos */
 fc++;ft+=dt;if(fc===45){const a=ft/45;if(document.hidden||tries>3);else if(t>5&&a>.026&&pr>.8){if(slow&&a>slow*.93){pr=Math.min(pr/.8,P0);tries=9}else{slow=a;pr*=.8;tries++}renderer.setPixelRatio(pr);size()}fc=ft=0}renderer.shadowMap.needsUpdate=fc%2===0;
 renderer.info.autoReset=false;renderer.info.reset();renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(qs,qc);requestAnimationFrame(frame)};

window.mundoPronto=true;cenario(false);light(1);cur='globo';
for(let i=0;i<NF;i++){const r=Math.sqrt(Math.random())*8.5,a=R(0,6.3);fp.set([Math.sin(a)*r,R(.2,9),Math.cos(a)*r],i*3)}
document.fonts.load('118px Mansalva').then(()=>{const g=plaque.image.getContext('2d');g.fillStyle='#c39a55';g.fillRect(60,40,904,176);g.fillStyle='#3b230b';g.font='92px Mansalva,cursive';g.fillText('Nosso Natal, 2026',512,158);plaque.needsUpdate=true}).catch(()=>{});
requestAnimationFrame(t=>{lastT=t/1000;frame(t);setTimeout(()=>{$('wait').classList.add('off');cap('Toca no globo pra entrar.')},300)});
