/* מתאים לי: הדמיה תלת־ממדית. מחוון אחד מזיז את המים לאורך הגוף ומשנה את העוצמה. */
(()=>{
const $=i=>document.getElementById(i);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

/* ---------- the path: one shape, used by the rail and by the control ---------- */
const PX=-.615,Y0=.78,Y1=1.68,PR=.42,PE=.24,L1=Y1-Y0,L2=PR*Math.PI/2,LT=L1+L2+PE;
/* s 0..1 -> x, y, and the direction the water leaves (towards the body) */
function at(s){const d=clamp(s)*LT;if(d<=L1)return[PX,Y0+d,1,0];if(d<=L1+L2){const a=(d-L1)/PR;return[PX+PR*(1-Math.cos(a)),Y1+PR*Math.sin(a),Math.cos(a),-Math.sin(a)]}return[PX+PR+d-L1-L2,Y1+PR,0,-1]}
/* where the nozzle faces: at the floor while the water warms, then straight at the back below, and at the head all along the curve */
function face(s){const q=at(s),d=clamp(s)*LT,T0=neckY()+.13,a=Math.max(ss(T0,T0+.1,q[1]),clamp((d-L1)/.12)),X=.035-q[0],Y=T0-q[1],l=Math.hypot(X,Y),hx=mix(1,X/l,a),hy=mix(0,Y/l,a),f=1-st.fl,x=mix(.3,hx,f),y=mix(-.95,hy,f),m=Math.hypot(x,y);return[q[0],q[1],x/m,y/m]}
/* one small mark on the control says where the neck is. it sets the stop and where the water aims, for any height, standing or seated */
const SIT=.335,neckY=()=>.9036*st.H-SIT*st.H/1.66*(st.seat?1:0);let STOP=(1.50-Y0)/LT;
const TALL=[['1.56','נמוכה'],['1.66','ממוצעת'],['1.80','גבוהה'],['seat','בכיסא גלגלים']];
/* sT, pT: where the hand put the control. s, p: where the nozzle is now */
/* on: the button was pressed. warm: the water has reached its heat. fl: 1 = facing the floor. dial: the hand is on the button */
const HOT=42,st={on:false,warm:false,fl:1,dial:0,at:0,since:0,sT:.04,goal:.04,pT:.4,s:0,p:.4,open:0,heat:38,H:1.66,seat:false,sit:0,hand:0,held:false,crossed:false};

/* ---------- renderer ---------- */
const view=$('view'),R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio,1.75));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.toneMapping=T.ACESFilmicToneMapping;view.prepend(R.domElement);
const S=new T.Scene();S.background=new T.Color('#0d3137');const cam=new T.PerspectiveCamera(33,1,.05,30);
const pm=new T.PMREMGenerator(R);S.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;S.environmentIntensity=.38;
const con=new T.OrbitControls(cam,R.domElement);con.enableDamping=true;con.enablePan=false;con.enableZoom=false;
con.minPolarAngle=.9;con.maxPolarAngle=1.66;con.minAzimuthAngle=-.25;con.maxAzimuthAngle=1.15;R.domElement.style.touchAction='pan-y';
let free=false;con.addEventListener('start',()=>free=true);

/* ---------- textures ---------- */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,srgb,rx=1,ry=1){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;return t}
const TX=16,TY=5,cells=[...Array(TX*TY)].map(()=>[rnd(),rnd(),rnd()]);
function tiles(kind){return canvas(1024,1024,(g,w,h)=>{const a=w/TX,b=h/TY;
  g.fillStyle=kind==='c'?'#b9b3a2':'#303030';g.fillRect(0,0,w,h);
  cells.forEach(([r,s,q],n)=>{const x=(n%TX)*a,y=(n/TX|0)*b;
    if(kind==='c'){const L=24+r*13;const l=g.createLinearGradient(x,y,x+a*(s-.2),y+b);l.addColorStop(0,`hsl(${186+q*10} ${44+s*14}% ${L+4}%)`);l.addColorStop(1,`hsl(${190+q*8} 52% ${L-4}%)`);g.fillStyle=l}
    else{const v=150+r*60;const l=g.createLinearGradient(x,y,x+a,y+b*(s-.4));l.addColorStop(0,`rgb(${v+30},${v+30},${v+30})`);l.addColorStop(1,`rgb(${v-20},${v-20},${v-20})`);g.fillStyle=l}
    g.beginPath();g.roundRect(x+2,y+2,a-4,b-4,5);g.fill()})})}
const tc=tiles('c'),tb=tiles('b');
const terr=canvas(1024,1024,(g,w,h)=>{g.fillStyle='#d8cdbb';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=['#b9a78c','#8d8475','#efe8da','#4c5f60','#c08a6c'][rnd()*5|0];g.globalAlpha=.75;g.beginPath();const x=rnd()*w,y=rnd()*h,r=2+rnd()*9;for(let k=0;k<6;k++){const an=k+rnd()*.7;g.lineTo(x+Math.cos(an)*r*(.5+rnd()*.6),y+Math.sin(an)*r*(.5+rnd()*.6))}g.fill()}});
const wood=canvas(512,512,(g,w,h)=>{g.fillStyle='#b08457';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){g.strokeStyle=rnd()>.5?'#8d6440':'#c79c6d';g.globalAlpha=.25;g.beginPath();const y=rnd()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+8*rnd(),w*.6,y-8*rnd(),w,y+4);g.stroke()}});

/* ---------- room ---------- */
const std=(o)=>new T.MeshStandardMaterial(o),room=new T.Group();S.add(room);
function add(g,m,x=0,y=0,z=0,p=room,c=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=c;o.receiveShadow=true;p.add(o);return o}
const tm=(rx,ry)=>new T.MeshPhysicalMaterial({map:tex(tc,1,rx,ry),bumpMap:tex(tb,0,rx,ry),bumpScale:2.2,roughness:.24,clearcoat:.55,clearcoatRoughness:.14});
const LX=-.66,BZ=-.68;
add(new T.PlaneGeometry(3.4,2.75),tm(3.27,2.75),LX+1.7,1.375,BZ,room,false);
const plaster=std({color:'#e3d3bb',roughness:.93});
const lw=add(new T.PlaneGeometry(3.6,2.75),new T.MeshStandardMaterial({color:'#e3d3bb',roughness:.9,transparent:true}),LX,1.375,BZ+1.8,room,false);lw.rotation.y=Math.PI/2;
add(new T.PlaneGeometry(3.6,2.75),plaster,LX+3.4,1.375,BZ+1.8,room,false).rotation.y=-Math.PI/2;
const ceil=add(new T.PlaneGeometry(3.4,3.6),plaster,LX+1.7,2.75,BZ+1.8,room,false);ceil.rotation.x=Math.PI/2;
const fl=add(new T.PlaneGeometry(3.4,4.4),std({map:tex(terr,1,2.4,3),roughness:.42}),LX+1.7,.024,BZ+2.2,room,false);fl.rotation.x=-Math.PI/2;
const tray=add(new T.RoundedBoxGeometry(1.3,.035,1.28,3,.012),std({map:tex(terr,1,1,1),color:'#cfd6d2',roughness:.16}),LX+.66,.008,BZ+.66);
const metal=std({color:'#b9b4aa',metalness:1,roughness:.26});
for(let i=0;i<9;i++)add(new T.BoxGeometry(.42,.004,.004),std({color:'#3d4242',roughness:.4}),.12,.0275,-.54+i*.009);
/* shelf, bottles */
const nz=BZ+.02;add(new T.RoundedBoxGeometry(.46,.022,.13,3,.008),std({color:'#efe7da',roughness:.4}),.74,.62,nz+.055);
[['#c8643f',.045,.16],['#e8dcc6',.05,.2],['#33565b',.04,.13]].forEach(([c,r,h],i)=>{add(new T.CylinderGeometry(r*.72,r*.76,h,32),std({color:c,roughness:.35}),.62+i*.11,.632+h/2,nz+.06);add(new T.CylinderGeometry(.011,.011,.03,16),metal,.62+i*.11,.65+h,nz+.06)});
/* window on the back wall */
const wg=new T.Group();wg.position.set(1.62,1.84,BZ+.012);room.add(wg);
const pane=new T.Mesh(new T.PlaneGeometry(.62,.86),new T.MeshBasicMaterial({color:'#fff'}));wg.add(pane);
[[0,.44,.7,.035],[0,-.44,.7,.035],[-.33,0,.035,.9],[.33,0,.035,.9],[0,0,.02,.86]].forEach(([x,y,w,h])=>add(new T.BoxGeometry(w,h,.05),std({color:'#f3ece0',roughness:.6}),x,y,.02,wg));
/* plant */
const pl=new T.Group();pl.position.set(2.2,0,BZ+.45);room.add(pl);add(new T.CylinderGeometry(.15,.12,.3,40),std({color:'#c07a57',roughness:.85}),0,.15,0,pl);
const leaf=new T.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(.09,.2,0,.52);leaf.quadraticCurveTo(-.09,.2,0,0);const lg=new T.ShapeGeometry(leaf,14),lp=lg.attributes.position;for(let i=0;i<lp.count;i++){const y=lp.getY(i);lp.setZ(i,y*y*.9-Math.abs(lp.getX(i))*.5)}lg.computeVertexNormals();
for(let i=0;i<17;i++){const l=add(lg,std({color:new T.Color().setHSL(.36+rnd()*.05,.36,.2+rnd()*.1),roughness:.5,side:T.DoubleSide}),0,.28,0,pl);l.rotation.set(.1+rnd()*.5,i*2.4,0,'YXZ');l.scale.setScalar(.8+rnd()*.75)}

/* ---------- the rail, the nozzle and the control ---------- */
const white=new T.MeshPhysicalMaterial({color:'#f6f3ec',roughness:.3,clearcoat:.5,clearcoatRoughness:.2}),dark=std({color:'#26373a',roughness:.4}),coral=std({color:'#d9482b',roughness:.35});
class Path extends T.Curve{constructor(k,x,y,z){super();Object.assign(this,{k,x,y,z})}getPoint(t,o=new T.Vector3){const q=at(t);return o.set(this.x+(q[0]-PX)*this.k,this.y+(q[1]-Y0)*this.k,this.z)}}
/* the rail is a flat channel. everything that holds it is on its back, so the carriage can pass */
function channel(w,back,front,m){const N=90,P=[],I=[];for(let i=0;i<=N;i++){const q=at(i/N);for(const[d,z]of[[back,-w],[back,w],[front,w],[front,-w]])P.push(q[0]+q[2]*d,q[1]+q[3]*d,z)}
 for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;I.push(a,b,a+4,b,b+4,a+4)}I.push(0,2,1,0,3,2);const e=N*4;I.push(e,e+1,e+2,e,e+2,e+3);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const f=g.toNonIndexed();f.computeVertexNormals();return add(f,m)}
const rail=std({color:'#7d8486',metalness:.35,roughness:.42,side:T.DoubleSide});const slot=dark.clone();slot.side=T.DoubleSide;
channel(.017,-.011,.011,rail);channel(.0045,.010,.0118,slot);
for(const y of[Y0+.05,1.30,1.64]){const d=PX-.011-LX,c=add(new T.CylinderGeometry(.0085,.0085,d,20),metal,LX+d/2,y,0);c.rotation.z=Math.PI/2;const p=add(new T.CylinderGeometry(.022,.022,.006,36),metal,LX+.004,y,0);p.rotation.z=Math.PI/2}
{const y=Y1+PR+.011;add(new T.CylinderGeometry(.0085,.0085,2.75-y,20),metal,PX+PR+PE-.04,(2.75+y)/2,0)}
/* the carriage holds the rail from the front and the sides, and is open at the back */
const carr=new T.Group();room.add(carr);
add(new T.RoundedBoxGeometry(.016,.085,.056,4,.006),white,.021,0,0,carr);
for(const z of[-.0235,.0235])add(new T.RoundedBoxGeometry(.034,.085,.009,3,.004),white,.004,0,z,carr);
/* the outlet tilts on the carriage */
const OUT=.036,noz=new T.Group();room.add(noz);
{const k=add(new T.SphereGeometry(.02,28,20),metal,0,0,0,noz);const c=add(new T.CylinderGeometry(.074,.05,.026,72),white,.027,0,0,noz);c.rotation.z=-Math.PI/2;const f=add(new T.CylinderGeometry(.066,.066,.004,72),dark,.041,0,0,noz);f.rotation.z=-Math.PI/2}

/* an ordinary flexible shower hose, 1.5 m, from the outlet in the wall to the moving head */
const HA=[LX+.045,1.25,.17],HL=1.5,hoseM=std({color:'#d5d2ca',metalness:.55,roughness:.38});
{const f=add(new T.CylinderGeometry(.027,.027,.01,40),metal,LX+.006,HA[1]+.02,HA[2]);f.rotation.z=Math.PI/2;const p=add(new T.CylinderGeometry(.011,.011,.045,24),metal,LX+.026,HA[1]+.02,HA[2]);p.rotation.z=Math.PI/2;add(new T.CylinderGeometry(.0105,.0095,.045,24),metal,HA[0],HA[1],HA[2])}
const hose=new T.Mesh(new T.BufferGeometry(),hoseM);hose.castShadow=true;room.add(hose);let hoseS=-9;
function hang(b){const f=(g,t)=>[mix(HA[0],b[0],t),mix(HA[1]-.02,b[1],t)-4*g*t*(1-t),mix(HA[2],b[2],t)];let lo=0,hi=1.4;for(let k=0;k<22;k++){const g=(lo+hi)/2;let L=0,p=f(g,0);for(let i=1;i<=30;i++){const q=f(g,i/30);L+=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);p=q}if(L<HL)lo=g;else hi=g}
 const P=[];for(let i=0;i<=26;i++)P.push(new T.Vector3(...f(lo,i/26)));hose.geometry.dispose();hose.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(P),64,.0075,10)}

/* the control sits on the side wall, within reach. it is the same path, about a sixth of the size */
let mk;const CK=.17,QX=.27,QY=.97,QZ=BZ+.012,ctl=new Path(CK,QX,QY,QZ);
{const N=60,W=.026,P=[],Q=[];for(let i=0;i<=N;i++){const c=ctl.getPoint(i/N),d=at(i/N);P.push([c.x+d[2]*W,c.y+d[3]*W]);Q.push([c.x-d[2]*W,c.y-d[3]*W])}
 const cap=(s,dir)=>{const c=ctl.getPoint(s),d=at(s),a0=Math.atan2(d[3]*dir,d[2]*dir),o=[];for(let i=1;i<14;i++){const a=a0+Math.PI*i/14*(1);o.push([c.x+W*Math.cos(a),c.y+W*Math.sin(a)])}return o};
 const pts=[...P,...cap(1,1),...Q.reverse(),...cap(0,-1)];const sh=new T.Shape(pts.map(p=>new T.Vector2(...p)));
 add(new T.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:3}),metal,0,0,BZ+.001);
 add(new T.TubeGeometry(new Path(CK,QX,QY,BZ+.0105),60,.0035,10),dark);
 const m=ctl.getPoint(STOP);mk=add(new T.RoundedBoxGeometry(.036,.0045,.004,2,.0015),coral,m.x,m.y,BZ+.0125)}
const knob=new T.Group();room.add(knob);{const k=add(new T.CylinderGeometry(.025,.027,.03,64),white,0,0,.016,knob);k.rotation.x=Math.PI/2;
 for(let i=0;i<30;i++){const a=i/30*Math.PI*2;add(new T.CylinderGeometry(.0014,.0014,.024,6),metal,.0262*Math.cos(a),.0262*Math.sin(a),.016,knob).rotation.x=Math.PI/2}
 add(new T.RoundedBoxGeometry(.004,.014,.003,2,.001),coral,0,.015,.032,knob)}
/* the button beside the track: press for water, turn for heat */
const dialW=new T.Vector3(QX+.088,QY+.02,BZ),dial=new T.Group();dial.position.copy(dialW);room.add(dial);{const b=add(new T.CylinderGeometry(.03,.03,.01,56),metal,0,0,.005,dial);b.rotation.x=Math.PI/2}
const cap3=new T.Group();dial.add(cap3);{const k=add(new T.CylinderGeometry(.021,.023,.024,56),coral,0,0,.021,cap3);k.rotation.x=Math.PI/2;add(new T.RoundedBoxGeometry(.004,.012,.003,2,.001),white,0,.012,.034,cap3)}

/* ---------- lights ---------- */
const key=new T.SpotLight('#fff',60,9,.62,.6,2);key.position.set(2.3,2.6,2.6);key.target.position.set(-.1,.95,-.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=6;S.add(key,key.target);
const fill=new T.PointLight('#ffd9ae',2,5,2);fill.position.set(.2,2.5,.7);S.add(fill);
const wl=new T.RectAreaLight?new T.PointLight('#dff0ff',4,5,2):0;wl.position.set(1.6,1.75,-.1);S.add(wl);
const hemi=new T.HemisphereLight('#fff6e8','#6d8a88',.5);S.add(hemi);

/* ---------- person ---------- */
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const BD=window.BODY,jp=BD.jp,V3=(a)=>new T.Vector3(...a);
const g0=new T.BufferGeometry();{const p=dec(BD.p,Int16Array),n=dec(BD.n,Int16Array);g0.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(p,x=>x/16000),3));g0.setAttribute('normal',new T.Float32BufferAttribute(Float32Array.from(n,x=>x/32000),3));
 g0.setAttribute('skinIndex',new T.Uint16BufferAttribute(Uint16Array.from(dec(BD.si,Uint8Array)),4));const w=Float32Array.from(dec(BD.sw,Uint8Array),x=>x/255);for(let i=0;i<w.length;i+=4){const s=w[i]+w[i+1]+w[i+2]+w[i+3]||1;for(let k=0;k<4;k++)w[i+k]/=s}g0.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));g0.setIndex(new T.Uint16BufferAttribute(dec(BD.i,Uint16Array),1))}
const bones=BD.bones.map(([n])=>{const b=new T.Bone();b.name=n;return b}),by={};BD.bones.forEach(([n,p],i)=>{by[n]=bones[i];const h=V3(jp[n]);if(p>=0){bones[p].add(bones[i]);h.sub(V3(jp[BD.bones[p][0]]))}bones[i].position.copy(h)});
const U={uF:{value:new T.Vector4()},uWet:{value:0},uMap:{value:0},uT:{value:0}};
const skin=new T.MeshPhysicalMaterial({color:'#b58467',roughness:.55,sheen:.25,sheenColor:new T.Color('#ffb999'),sheenRoughness:.5,clearcoat:.0,clearcoatRoughness:.18});
skin.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader='varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');
 s.fragmentShader=`varying vec3 vR;uniform vec4 uF;uniform float uWet,uMap,uT;
 float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
 float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+1.),f.x),f.y);}
 vec4 zone(){float y=vR.y;float a=smoothstep(1.43,1.46,y),b=smoothstep(1.21,1.25,y),c=smoothstep(.83,.87,y);float arm=smoothstep(.19,.22,abs(vR.x));vec4 z=vec4(a,(1.-a)*b,(1.-b)*c,1.-c);return mix(z,vec4(0.,1.,0.,0.),arm*step(.8,y));}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float ax=abs(vR.x),y=vR.y;float leg=smoothstep(0.,.006,y-(.80+.62*ax));float neck=1.235+.03*smoothstep(.0,.09,ax)-.03*smoothstep(.105,.15,ax);float top=1.-smoothstep(0.,.006,y-neck);
 float strap=smoothstep(.062,.067,ax)*(1.-smoothstep(.098,.103,ax))*step(1.2,y)*(1.-step(1.42,y));float side=1.-smoothstep(.152,.158,ax);
 float suit=leg*max(top,strap)*mix(1.,side,step(1.02,y))*step(ax,.24)*step(.76,y);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.085,.10),suit);
 float blush=smoothstep(.03,.0,length(vec2(ax-.045,y-1.525)))*step(.09,vR.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.24,.17),blush*.25);
 float lip=smoothstep(.024,.016,length(vec2(vR.x,(y-1.497)*2.4)))*step(.125,vR.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.12,.10),lip*.55);
 float run=max(max(uF.x,uF.y*step(y,1.45)),max(uF.z*step(y,1.2),uF.w*step(y,.85)));
 float st=smoothstep(.62,.86,nn(vec2(vR.x*75.+vR.z*60.,y*7.+uT*3.2)))*run;
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.10*uWet),vec3(.80,.88,.90),st*.11);
 vec4 zz=zone();float act=dot(zz,uF);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.36,.30,.26),vec3(.05,.42,.52),act)*(1.-.72*suit),uMap*.9);
 float ln=vR.z>.03?mix(1.535,1.615,smoothstep(.03,.115,vR.z)):mix(1.475,1.535,smoothstep(-.04,.03,vR.z));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.011,.007),smoothstep(-.001,.004,y-ln)*step(vR.z,.14));`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.40-.16*st,uWet);')};
const ch=new T.Group();S.add(ch);bones[0].updateMatrixWorld(true);const skel=new T.Skeleton(bones);
const body=new T.SkinnedMesh(g0,skin);body.castShadow=body.receiveShadow=true;body.frustumCulled=false;ch.add(bones[0],body);body.updateMatrixWorld(true);body.bind(skel);
/* hair */
{const p=g0.attributes.position,n=g0.attributes.normal,q=new Float32Array(p.array),m=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),line=z>.03?mix(1.535,1.615,ss(.03,.115,z)):mix(1.475,1.535,ss(-.04,.03,z));const e=y-line;m[i]=e;const k=.0005+.0145*ss(.004,.034,e);q[i*3]=x+n.getX(i)*k;q[i*3+1]=y+n.getY(i)*k;q[i*3+2]=z+n.getZ(i)*k}
 const ix=[],o=g0.index;for(let i=0;i<o.count;i+=3){const a=o.getX(i),b=o.getX(i+1),c=o.getX(i+2);if(Math.min(m[a],m[b],m[c])>.004&&p.getZ(a)<.135)ix.push(a,b,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('skinIndex',g0.attributes.skinIndex);g.setAttribute('skinWeight',g0.attributes.skinWeight);g.setIndex(ix);g.computeVertexNormals();
 const hb=canvas(512,512,(c,w,h)=>{c.fillStyle='#777';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){c.strokeStyle=rnd()>.5?'#aaa':'#444';c.beginPath();const x=rnd()*w;c.moveTo(x,0);c.lineTo(x+rnd()*20,h);c.stroke()}});
 const hm=new T.MeshPhysicalMaterial({color:'#2c1b14',roughness:.42,clearcoat:.25,clearcoatRoughness:.35});const h=new T.SkinnedMesh(g,hm);h.castShadow=true;h.frustumCulled=false;ch.add(h);h.bind(skel,body.bindMatrix);
 const bun=new T.Mesh(new T.TorusKnotGeometry(.021,.017,120,20,2,3),hm);bun.position.set(0,1.655-jp.head[1],-.045-jp.head[2]);bun.castShadow=true;by.head.add(bun)}

const q1=new T.Quaternion,q2=new T.Quaternion,gq=new T.Quaternion,inv=new T.Matrix4;
const mq=b=>b.getWorldQuaternion(q1).premultiply(q2.copy(gq).invert()),mp=b=>b.getWorldPosition(new T.Vector3).applyMatrix4(inv);
function aim(b,from,to){const w=new T.Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()),p=mq(b.parent).clone();b.quaternion.copy(p.invert().multiply(w));b.updateWorldMatrix(false,true)}
const restD=(a,b)=>V3(jp[b]).sub(V3(jp[a]));
function ik(a,b,c,target,pole){const S0=mp(by[a]),l1=restD(a,b).length(),l2=restD(b,c).length(),d=target.clone().sub(S0),L=clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.003);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),pp=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),E=S0.clone().addScaledVector(d,x).addScaledVector(pp,h),W=S0.clone().addScaledVector(d,L);aim(by[a],restD(a,b),E.clone().sub(S0));aim(by[b],restD(b,c),W.sub(E))}
const v=(x,y,z)=>new T.Vector3(x,y,z),rootY=jp.root[1];
let clock=0,knobW=new T.Vector3,relax=0;
/* one hand reaches the control. when it lets go, both arms rest and the water stays */
function person(dt){const k=st.H/1.66,br=Math.sin(clock*1.5)*.5+.5,up=ss(.62,.95,st.s);
  ch.scale.setScalar(k);ch.position.set(0,.026,0);ch.rotation.y=Math.PI/2;
  bones.forEach(b=>b.quaternion.identity());const e=st.sit;by.root.position.y=rootY-.004-SIT*e;by.root.position.z=jp.root[2]-.03*e;
  by.spine02.rotation.x=.03*br+.02;by.spine01.rotation.x=-.035*br;by.spine03.rotation.y=.02*Math.sin(clock*.6);
  const bow=.16*relax*(1-up);by.neck01.rotation.x=.04+bow;by.neck02.rotation.x=bow*.6-.08*up;by.head.rotation.x=.04+bow*.8-.14*up;by.head.rotation.y=.35*st.hand*(1-relax);
  ch.updateMatrixWorld(true);gq.copy(ch.quaternion);inv.copy(ch.matrixWorld).invert();
  for(const s of['L','R']){const q=s==='L'?1:-1;
    ik('upperleg01.'+s,'lowerleg01.'+s,'foot.'+s,v(q*mix(.098,.115,e),jp['foot.L'][1]+.05*e,mix(.005,.40,e)),v(q*.34,0,1));by['foot.'+s].quaternion.copy(mq(by['lowerleg01.'+s]).clone().invert());by['foot.'+s].updateWorldMatrix(false,true);
    const h=v(q*mix(.215,.13,e),mix(.80,.60,e),mix(.05,.30,e)+.01*br),pole=v(q*.6,-.35,mix(-1,-.35,e));
    if(s==='L'&&st.hand>.001){h.lerp(ch.worldToLocal(v(mix(knobW.x,dialW.x,st.at)-.075,mix(knobW.y,dialW.y,st.at)-.03,knobW.z+.15)),st.hand);pole.lerp(v(.7,-.8,-.1),st.hand)}
    ik('upperarm01.'+s,'lowerarm01.'+s,'wrist.'+s,h,pole)}}

/* a shower wheelchair with a low, open back, and a grab bar on the wall. shown only when seated */
const chair=new T.Group();room.add(chair);{const tube=(p,r=.0115,m=metal)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a)),false,'catmullrom',.05),40,r,12),m,0,0,0,chair);
 add(new T.RoundedBoxGeometry(.42,.04,.42,4,.016),dark,.04,.405,0,chair);
 for(const z of[-1,1]){const w=add(new T.TorusGeometry(.285,.013,14,72),dark,-.05,.324,z*.285,chair);add(new T.TorusGeometry(.245,.006,10,72),metal,-.05,.324,z*.312,chair);add(new T.CylinderGeometry(.022,.022,.05,24),metal,-.05,.324,z*.285,chair).rotation.x=Math.PI/2;
  for(let i=0;i<8;i++){const b=add(new T.CylinderGeometry(.0022,.0022,.55,6),metal,-.05,.324,z*.285,chair);b.rotation.z=i*Math.PI/8}
  const c=add(new T.TorusGeometry(.05,.013,12,36),dark,.36,.088,z*.19,chair);tube([[.36,.088,z*.215],[.36,.17,z*.215],[.27,.38,z*.215]]);
  tube([[-.17,.30,z*.215],[-.17,.42,z*.215],[-.20,.70,z*.215],[-.29,.72,z*.215]]);tube([[-.17,.385,z*.215],[.27,.385,z*.215],[.40,.20,z*.13],[.44,.075,z*.12]]);tube([[-.19,.60,z*.24],[.16,.60,z*.24],[.19,.40,z*.225]]);
  add(new T.RoundedBoxGeometry(.15,.012,.11,3,.004),dark,.47,.068,z*.115,chair)}
 add(new T.RoundedBoxGeometry(.012,.09,.43,3,.004),dark,-.193,.63,0,chair);
 const y=.76,z=BZ+.05;add(new T.CylinderGeometry(.016,.016,.72,28),metal,.02,y,z,chair).rotation.z=Math.PI/2;for(const x of[-.33,.37]){const p=add(new T.CylinderGeometry(.013,.013,.05,20),metal,x,y,BZ+.025,chair);p.rotation.x=Math.PI/2}}
chair.visible=false;

/* ---------- where the water lands ---------- */
/* a simple body: head, neck and torso. x is forward, y is up, z is to the side */
function body0(x,y,z){const k=st.H/1.66;x/=k;y=(y-.026)/k;z/=k;if(st.seat){if(x>-.05&&x<.44&&y>.40&&y<.56&&Math.abs(z)<.2)return[4,0,1,0];x+=.03;y+=SIT;if(y<.86)return null}
  let a=(x-.035)/.108,b=(y-1.562)/.125,c=z/.082;if(a*a+b*b+c*c<1)return[1,a,b,c];
  if(y>1.34&&y<1.5&&(x/.066)**2+(z/.084)**2<1)return[2,x,0,z];
  if(y>.80&&y<1.40){const n=y>1.30?Math.sqrt(clamp((1.40-y)/.10,.06,1)):1;a=(x-.005)/(.105*mix(.7,1,n));b=z/(.175*n);if(a*a+b*b<1)return[y>1.17?2:3,a,y>1.32?.7:0,b]}
  if(y<=.80&&y>.05){a=x/.09;b=z/.15;if(a*a+b*b<1)return[3,a,0,b]}
  return null}
const RN=32,rays=[...Array(RN)].map((_,i)=>{const r=Math.sqrt((i+.5)/RN),a=i*2.39996;return[r*Math.cos(a),r*Math.sin(a)]});
const rO=rays.map(()=>new T.Vector3),rV=rays.map(()=>new T.Vector4),rN=rays.map(()=>new T.Vector3);const G=9.81,REACH=.47,land=[0,0,0,0,0];
function shoot(){const[rx,ry,dx,dy]=face(st.s),n0=at(st.s),x=rx+n0[2]*OUT,y=ry+n0[3]*OUT,sp=mix(3.1,5.2,st.p),/* weaker water falls sooner, so the head tilts up a little and still lands in the same place */lift=.5*Math.asin(Math.min(1,G*REACH/(sp*sp)))*dx*dx,c=Math.cos(lift),e=Math.sin(lift),ux=dx*c-dy*e,uy=dx*e+dy*c;land.fill(0);/* from the neck up only the inner ring of holes is open, so the water does not pass beside the head */const RAD=mix(.062,.032,ss(STOP-.07,STOP-.01,st.s));
  rays.forEach(([a,b],i)=>{const o=rO[i].set(x+dx*.044-dy*a*RAD,y+dy*.044+dx*a*RAD,b*RAD),w=rV[i];w.set((ux+uy*a*.012)*sp,(uy-ux*a*.012)*sp,-b*.012*sp,.9);rN[i].set(0,1,0);
    for(let t=.01;t<.9;t+=.006){const X=o.x+w.x*t,Y=o.y+w.y*t-.5*G*t*t,Z=o.z+w.z*t,h=body0(X,Y,Z);if(h){w.w=t;const l=Math.hypot(h[1],h[2],h[3])||1;rN[i].set(h[1]/l,h[2]/l,h[3]/l);land[h[0]]++;break}if(Y<.03){w.w=t;break}}})}
const NAMES=['','ראש','כתפיים','גב','רגליים'];
function where(){const n=land.indexOf(Math.max(...land));if(!land[n])return'';if(n===2){let m=0,c=0;rays.forEach((_,i)=>{const t=rV[i].w,y=rO[i].y+rV[i].y*t-.5*G*t*t;if(t<.89&&y>.3){m+=y;c++}});return m/c>.026+(1.36-(st.seat?SIT:0))*st.H/1.66?'צוואר':'כתפיים'}return NAMES[n]}

/* ---------- water ---------- */
const WN=11000,wgm=new T.InstancedBufferGeometry();wgm.index=new T.PlaneGeometry(1,1).index;wgm.setAttribute('position',new T.PlaneGeometry(1,1).attributes.position);
{const a=new Float32Array(WN*4);for(let i=0;i<WN;i++){a[i*4]=i%RN;a[i*4+1]=rnd();a[i*4+2]=rnd();a[i*4+3]=rnd()}wgm.setAttribute('a',new T.InstancedBufferAttribute(a,4))}wgm.instanceCount=WN;
const WU={uT:U.uT,uO:{value:rO},uV:{value:rV},uN:{value:rN},uP:{value:.4},uOn:{value:0},uC:{value:new T.Color(.91,.98,1)}};
const wmat=new T.ShaderMaterial({uniforms:WU,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`attribute vec4 a;uniform float uT,uP,uOn;uniform vec3 uO[${RN}],uN[${RN}];uniform vec4 uV[${RN}];varying vec2 vU;varying float vA;
 float h(float x){return fract(sin(x*91.7)*4375.5);}
 void main(){int i=int(a.x+.5);float r1=a.y,r2=a.z,r3=a.w,r4=h(r1+r2*7.),r5=h(r3+r1*3.);vec3 o=uO[i],n=uN[i];vec4 q0=uV[i];vec3 p,V;float len=.055,w=.0031;vA=1.;
 vec3 v0=q0.xyz*(1.+.06*(r4-.5));float th=q0.w;bool jet=r2<.62;
 if(jet){float tt=fract(uT*2.1+r1)*max(th,.05);p=o+v0*tt-vec3(0.,.5*${G}*tt*tt,0.);V=v0-vec3(0.,${G}*tt,0.);p.yz+=(vec2(r3,r5)-.5)*.007;len=.05+.03*uP;}
 else{vec3 hp=o+q0.xyz*th-vec3(0.,.5*${G}*th*th,0.);
  if(r2<.82){float s=fract(uT*2.3+r1)*(.16+.14*uP);vec3 q=n*(.25+.9*uP*r4)+vec3(r3-.5,.8*r5,r4-.5)*(.7+.7*uP);p=hp+n*.006+q*s-vec3(0.,4.9*s*s,0.);V=q-vec3(0.,9.8*s,0.);len=.015;w=.0028;vA=.7;}
  else{float s=fract(uT*.8+r1);p=hp+vec3(n.x*.035-.03*step(.0,-n.x)-.02,0.,n.z*.04+(r3-.5)*.16);p.y-=1.5*s*(.6+.6*r4);V=vec3(0.,-1.,0.);len=.04;w=.0024;vA=.42;}}
 if(th>.88||hOff(r5)>(.42+.58*uP)*uOn)vA=0.;if(p.y<.03)vA=0.;
 vec4 c=viewMatrix*vec4(p,1.);vec3 vv=(viewMatrix*vec4(normalize(V),0.)).xyz;vec2 d=normalize(vv.xy+1e-4);float fs=max(.25,length(vv.xy));
 c.xy+=d*position.y*len*fs+vec2(-d.y,d.x)*position.x*w*2.2;vU=position.xy*2.;gl_Position=projectionMatrix*c;if(vA<=0.)gl_Position=vec4(2.);}`.replace('hOff(r5)','r5'),
 fragmentShader:`uniform vec3 uC;varying vec2 vU;varying float vA;void main(){float e=1.-vU.x*vU.x,l=1.-vU.y*vU.y;gl_FragColor=vec4(uC*(.72+.5*e*e),e*sqrt(max(l,0.))*.66*vA);
 #include <colorspace_fragment>
 }`});
const wat=new T.Mesh(wgm,wmat);wat.frustumCulled=false;wat.renderOrder=3;S.add(wat);
/* steam + floor rings */
const sg=new T.CanvasTexture(canvas(256,256,(g)=>{for(let i=0;i<26;i++){const x=60+rnd()*136,y=60+rnd()*136,r=30+rnd()*50,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.10)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,256,256)}}));
const steam=[...Array(16)].map((_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:sg,transparent:true,depthWrite:false,opacity:0}));s.userData=[rnd(),rnd()-.5,rnd()-.5,.7+rnd()*.7];s.renderOrder=4;S.add(s);return s});
const rings=[...Array(26)].map(()=>{const r=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,depthWrite:false}));r.rotation.x=-Math.PI/2;r.userData=[rnd(),rnd(),rnd()];S.add(r);return r});
/* ---------- the control on the screen ---------- */
const K=128,OX=74,OY=270,sx=q=>[OX+(q[0]-PX)*K,OY-(q[1]-Y0)*K];
{let d='';for(let i=0;i<=80;i++)d+=(i?'L':'M')+sx(at(i/80)).map(n=>n.toFixed(1)).join(' ');for(const e of document.querySelectorAll('#ctl .pt'))e.setAttribute('d',d);}
function fit(){STOP=(neckY()-Y0)/LT;const p=ctl.getPoint(STOP);mk.position.set(p.x,p.y,BZ+.0125);$('stop').setAttribute('transform',`translate(${sx(at(STOP))})`);st.crossed=st.sT>STOP+.005}
fit();
const svg=$('ctl'),kn=$('knob'),A0=-130,A1=130;let mode=null,off=[0,0],ang0=0,p0=0,stick=0,demo=null,used=false,cap='';
const pt=e=>{const m=svg.getScreenCTM().inverse();return[e.clientX*m.a+m.e,e.clientY*m.d+m.f]};
const near=(x,y,c)=>{let b=c,B=1e9;for(let i=-60;i<=60;i++){const s=clamp(c+i/200),q=sx(at(s)),d=Math.hypot(q[0]-x,q[1]-y);if(d<B){B=d;b=s}}return b};
/* moving up, the control holds at the stop. a further push goes on to the head */
function slide(s){if(s<STOP-.005&&st.sT<STOP-.005)st.crossed=false;if(!st.crossed&&s>STOP){if(s>STOP+.085&&st.sT>STOP-.01)st.crossed=true;else{stick=1;s=STOP}}st.goal=clamp(s)}
const turn=p=>{st.pT=clamp(p)};
function touch(){demo=null;used=true;$('show').textContent='הראי לי איך זה עובד'}
svg.addEventListener('pointerdown',e=>{const[x,y]=pt(e),c=sx(at(st.sT)),d=Math.hypot(x-c[0],y-c[1]);touch();if(Math.hypot(x-DX,y-DY)<48){mode='heat';hAng=Math.atan2(y-DY,x-DX);hAcc=0;turned=false;st.dial=1;st.held=true;svg.setPointerCapture(e.pointerId);db.focus({preventScroll:true});e.preventDefault();return}st.dial=0;if(d>30&&d<58){mode='turn';ang0=Math.atan2(y-c[1],x-c[0]);p0=st.pT}else{mode='slide';off=d<=30?[x-c[0],y-c[1]]:[0,0];if(d>=58)slide(near(x,y,near(x,y,near(x,y,st.goal))))}
  svg.setPointerCapture(e.pointerId);st.held=true;kn.focus({preventScroll:true});e.preventDefault()});
svg.addEventListener('pointermove',e=>{if(!mode)return;const[x,y]=pt(e);if(mode==='heat'){const a=Math.atan2(y-DY,x-DX);if(Math.hypot(x-DX,y-DY)>9){hAcc+=Math.atan2(Math.sin(a-hAng),Math.cos(a-hAng));if(Math.abs(hAcc)>.21){const n=Math.trunc(hAcc/.21);hAcc-=n*.21;heatBy(n);turned=true}}hAng=a;return}if(mode==='slide')slide(near(x-off[0],y-off[1],Math.max(st.goal,stick&&st.goal===STOP?STOP+.03:0)));else{const c=sx(at(st.sT));let a=Math.atan2(y-c[1],x-c[0]),d=a-ang0;d=Math.atan2(Math.sin(d),Math.cos(d));ang0=a;p0=clamp(p0+d*180/Math.PI/(A1-A0));turn(p0)}});
const up=e=>{if(mode==='heat'&&!turned&&e.type==='pointerup'){press();mode=null;onDial();return}mode=null;st.goal=st.sT;st.held=false;stick=0};svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);
let timer=0;const tapHold=()=>{touch();st.dial=0;st.held=true;clearTimeout(timer);timer=setTimeout(()=>{if(!mode)st.held=false},900)};
kn.addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowUp'||k==='ArrowDown'){tapHold();const u=k==='ArrowUp'?1:-1;if(u>0&&Math.abs(st.sT-STOP)<.004&&!st.crossed){if(++stick>2){st.crossed=true;stick=0;st.goal=STOP+.02}}else{const n=st.goal+u*.02;if(u>0&&!st.crossed&&n>=STOP){st.goal=STOP;stick=0}else{st.goal=clamp(n);if(st.sT<STOP-.005)st.crossed=false}}}else if(k==='ArrowRight'||k==='ArrowLeft'){tapHold();turn(st.pT+(k==='ArrowRight'?.05:-.05))}else return;e.preventDefault()});
$('less').onclick=()=>{tapHold();turn(st.pT-.1)};$('more').onclick=()=>{tapHold();turn(st.pT+.1)};
/* the button on the screen: a tap opens or closes, a turn sets the heat */
const DX=222,DY=258,db=$('dial');let hAng=0,hAcc=0,turned=false,heatAt=-9;
const press=()=>{st.on=!st.on;st.since=clock;if(!st.on)st.warm=false};
const heatBy=d=>{st.heat=clamp(st.heat+d,30,HOT);heatAt=clock};
const onDial=()=>{touch();st.dial=1;st.held=true;clearTimeout(timer);timer=setTimeout(()=>{if(!mode)st.held=false},900)};
$('cool').onclick=()=>{onDial();heatBy(-1)};$('hot').onclick=()=>{onDial();heatBy(1)};
db.addEventListener('keydown',e=>{const k=e.key;if(k==='Enter'||k===' '){onDial();press()}else if(k==='ArrowUp'||k==='ArrowRight'){onDial();heatBy(1)}else if(k==='ArrowDown'||k==='ArrowLeft'){onDial();heatBy(-1)}else return;e.preventDefault()});
$('tall').innerHTML=TALL.map(([v,l])=>`<button type="button" data-v="${v}">${l}</button>`).join('');
$('tall').onclick=e=>{const b=e.target.closest('button');if(b){const v=b.dataset.v;st.seat=v==='seat';st.H=st.seat?1.66:+v;fit();marks();if(demo)start()}};
const marks=()=>{for(const b of $('tall').children)b.setAttribute('aria-pressed',b.dataset.v==='seat'?st.seat:!st.seat&&+b.dataset.v===st.H)};marks();
$('show').onclick=()=>{if(demo){demo=null;st.held=false;used=true;$('show').textContent='הראי לי איך זה עובד'}else start()};
/* the scenario: time, place, strength, hand on the control, title, text */
const story=()=>{const C=STOP-.09;return[[0,.04,.35,0,'המים סגורים','המחוון למטה, על הגב.',0],[1.6,.04,.35,2,'לוחצים, והמים נפתחים','קודם הם יורדים לרצפה, עד שהם חמים.',1],[3.2,.04,.35,0,'לוחצים, והמים נפתחים','קודם הם יורדים לרצפה, עד שהם חמים.',1],[6,.04,.35,1,'מחליקים','היד עולה, והמים עולים איתה לאורך הגב.',1],[9.8,C,.35,1,'מחליקים','הגיעה לכתפיים. את זה היא מרגישה בגוף, לא על מסך.',1],[11.4,C,.35,1,'מסובבים','קצת יותר חזק, ואז קצת פחות.',1],[13.2,C,.85,1,'מסובבים','קצת יותר חזק, ואז קצת פחות.',1],[15,C,.6,1,'מסובבים','זה מתאים לה.',1],[16,C,.6,0,'עוזבים','המים נשארים במקום ובעוצמה שבחרה. הידיים חופשיות.',1],[21,C,.6,1,'ממשיכים, אם רוצים','עולה לצוואר. לפני הראש המחוון נעצר לרגע.',1],[23.4,STOP,.5,1,'העצירה לפני הראש','היום היא לא חופפת, אז היא משאירה אותו כאן.',1],[25.4,STOP,.5,0,'מתאים לי','נשארת כמה שנעים לה.',1],[30,STOP,.5,2,'לוחצים, והמים נסגרים','מיד, מכל מקום במסלול.',0],[32,STOP,.5,0,'המחוון נשאר במקום','בפעם הבאה המים יעלו ישר לשם. עכשיו תורך: לחצי על הכפתור.',0],[37,STOP,.5,0,'','',0]]};let DEMO=story();
function start(){DEMO=story();demo={t:0};st.on=st.warm=false;st.open=0;st.s=0;st.crossed=false;$('show').textContent='לעצור את ההדגמה'}
function runDemo(dt){demo.t+=dt;let i=0;while(i<DEMO.length-1&&DEMO[i+1][0]<=demo.t)i++;const a=DEMO[i],b=DEMO[Math.min(i+1,DEMO.length-1)],x=ss(0,1,(demo.t-a[0])/Math.max(.01,b[0]-a[0]));if(i>=DEMO.length-1){demo=null;st.held=false;used=true;$('show').textContent='הראי לי איך זה עובד';return}
  st.sT=st.goal=mix(a[1],b[1],x);st.pT=mix(a[2],b[2],x);st.held=!!a[3];st.dial=a[3]===2?1:0;if(!!a[6]!==st.on)press();say(a[4],a[5])}
function say(a,b){const k=a+b;if(k===cap)return;cap=k;$('t').textContent=a;$('p').textContent=b}
function words(z){if(demo)return;if(clock-heatAt<1.6)say('מסובבים את הכפתור',st.heat>=HOT?`⁦${HOT}°⁩. זה המקסימום, כדי לא להיכוות.`:'ימינה חם יותר, שמאלה קריר יותר.');else if(!st.on)say('המים סגורים','לחצי על הכפתור כדי לפתוח.');else if(!st.warm)say('המים מתחממים','הם יורדים לרצפה. כשהם חמים, הם עולים למקום של המחוון.');else if(mode==='turn')say('מסובבים',st.pT>.75?'חזק. ימינה מחזק, שמאלה מחליש.':st.pT<.25?'עדין. ימינה מחזק, שמאלה מחליש.':'ימינה מחזק, שמאלה מחליש.');
  else if(st.held&&!st.crossed&&Math.abs(st.sT-STOP)<.004)say('העצירה לפני הראש','המשיכי להחליק רק אם בא לך להרטיב את השיער.');
  else if(st.held&&!st.dial)say('מחליקים','המים הולכים אחרי היד. עצרי איפה שנעים.');
  else if(st.held)return;else if(used)say('עוזבים',`המים נשארים: ${place(z)}. הידיים חופשיות.`);else say('הזיזי את המחוון','החליקי אותו לאורך המסלול, או סובבי את הטבעת שסביבו.')}
const place=z=>st.open<.05?'סגורים':st.fl>.4?'הרצפה':z||'בין אזורים';
let lastZ='',movedAt=-9,seenS=st.sT,seenP=st.pT;
/* the live loop: hand, water, body, then correct or stay */
const LOOP=[...$('loop').children];
function loop(){if(Math.abs(st.sT-seenS)+Math.abs(st.pT-seenP)>.0004){movedAt=clock;seenS=st.sT;seenP=st.pT}const move=st.held&&(clock-movedAt<.4||(st.dial>0&&clock-Math.max(st.since,heatAt)<1)),lag=st.on&&(!st.warm||Math.abs(st.sT-st.s)>.004||Math.abs(st.pT-st.p)>.02);[move,(move&&st.on)||lag,st.held&&!move&&!lag&&land[1]+land[2]+land[3]>0,!st.held&&!lag&&st.open>.5].forEach((o,i)=>LOOP[i].classList.toggle('on',o))}
function sync(){loop();const c=sx(at(st.sT));kn.setAttribute('transform',`translate(${c[0].toFixed(1)} ${c[1].toFixed(1)})`);$('ring').setAttribute('transform',`rotate(${mix(A0,A1,st.pT).toFixed(1)})`);
  $('bar').style.width=(8+92*st.pT)+'%';const z=where(),n=place(z);if(n!==lastZ){lastZ=n;$('zone').textContent=n;$('zl').textContent=st.open<.05?'המים':'המים על'}$('deg').textContent=$('deg2').textContent=st.heat+'°';$('dring').setAttribute('transform',`rotate(${(st.heat-36)*20})`);db.classList.toggle('on',st.on);$('dtx').textContent=st.on?'לחיצה סוגרת':'לחיצה פותחת';db.setAttribute('aria-pressed',st.on);words(z);
  kn.setAttribute('aria-valuenow',Math.round(st.sT*100));kn.setAttribute('aria-valuetext',`${n}, עוצמה ${Math.round(st.pT*100)} אחוז`)}

/* ---------- name tags, camera, loop ---------- */
const TAGS=[['ראש המקלחת',()=>{const q=at(st.s);return[q[0]-q[2]*.02,q[1]+.075,0]}],['המחוון',()=>[QX+.05,QY+.27,BZ+.03]],['כפתור המים',()=>[dialW.x+.03,dialW.y-.03,BZ+.04],1]].map(([n,p,u])=>{const e=document.createElement('span');e.className=u?'tag under':'tag';e.textContent=n;view.append(e);return{e,p,u}}),tv=new T.Vector3;
function tags(){for(const g of TAGS){tv.set(...g.p()).project(cam);g.e.style.transform=`translate(${(tv.x+1)/2*view.clientWidth}px,${(1-tv.y)/2*view.clientHeight}px) translate(-50%,${g.u?35:-135}%)`}}
const ct=new T.Vector3(-.08,1.24,-.12);
function size(){const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(!free){const f=cam.aspect<.85?1.34:1.12;cam.position.set(ct.x+1.55*f,ct.y+.22*f,ct.z+3.05*f)}con.target.copy(ct);con.update()}
new ResizeObserver(size).observe(view);size();
key.color.set('#ffdcb4');key.intensity=34;fill.intensity=3;wl.intensity=2.6;hemi.intensity=.32;S.environmentIntensity=.34;pane.material.color.set('#7fa3b5');R.toneMappingExposure=1.08;
let vis=true,lastT=0,haze=0;new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(view);const f4=[0,0,0,0];
/* the head moves at about half a metre a second. the control is damped to the same pace, so hand and water stay together */
const PACE=.5/LT;
function step(dt){clock+=dt;st.sit+=((st.seat?1:0)-st.sit)*(1-Math.exp(-dt*7));chair.visible=st.seat;if(demo)runDemo(dt);
  /* the nozzle has a motor, so it follows quickly but not instantly */
  if(st.on&&clock-st.since>2.6)st.warm=true;st.fl+=((st.warm?0:1)-st.fl)*(st.on||st.open<.03?1-Math.exp(-dt*3.5):0);
  /* the nozzle waits at the bottom. once warm, it climbs to where the control is */
  if(!demo){const d=st.goal-st.sT;st.sT+=clamp(d,-PACE*dt,PACE*dt)}
  const goal=st.warm?st.sT:st.open<.03||st.on?0:st.s,ds=goal-st.s,m=PACE*dt;st.at+=(st.dial-st.at)*(1-Math.exp(-dt*7));cap3.position.z=-.007*(st.at>.6&&clock-st.since<.35?1:0);st.s+=clamp(ds,-m,m);st.p+=(st.pT-st.p)*(1-Math.exp(-dt*9));st.hand+=((st.held?1:0)-st.hand)*(1-Math.exp(-dt*6));relax+=((st.held||!st.on?0:1)-relax)*(1-Math.exp(-dt*1.2));
  const open=st.on?1:0;st.open+=(open-st.open)*(1-Math.exp(-dt*9));WU.uOn.value=st.open;const cold=clamp((37-st.heat)/7);WU.uC.value.setRGB(mix(.91,.66,cold),mix(.98,.87,cold),1);cap3.rotation.z=(36-st.heat)*.3;
  const q=face(st.s);const n1=at(st.s);noz.position.set(q[0]+n1[2]*OUT,q[1]+n1[3]*OUT,0);carr.position.set(q[0],q[1],0);carr.rotation.z=Math.atan2(n1[3],n1[2]);if(Math.abs(st.s-hoseS)>.0015){hoseS=st.s;hang([q[0]+n1[2]*.012-n1[3]*-.0+(n1[3]*.045),q[1]+n1[3]*.012-n1[2]*.045,.03])}noz.rotation.z=Math.atan2(q[3],q[2]);
  ctl.getPoint(st.sT,knobW);knob.position.copy(knobW);knob.rotation.z=-mix(A0,A1,st.pT)*Math.PI/180;
  person(dt);shoot();const T0=land[1]+land[2]+land[3]||1;[land[1],land[2],land[3],0].forEach((x,i)=>f4[i]+=(Math.min(1,x/T0*1.5)*st.open-f4[i])*(1-Math.exp(-dt*3)));U.uF.value.set(...f4);U.uWet.value=1;U.uT.value=clock;WU.uP.value=st.p;
  haze+=(st.open*mix(.05,.75,clamp((st.heat-30)/12))-haze)*(1-Math.exp(-dt));
  steam.forEach(s=>{const[a,x,z,k]=s.userData,p=(clock*.07*k+a)%1;s.position.set(x*.8+.05,.5+p*1.9,z*.7);s.scale.setScalar(.7+p*.9);s.material.opacity=Math.sin(p*Math.PI)*.3*haze});
  rings.forEach(r=>{const[a,x,z]=r.userData,p=(clock*1.7+a)%1,n=Math.floor(clock*1.7+a);r.position.set(-.3+((x*7+n*.37)%1)*.6,.0275,-.38+((z*5+n*.61)%1)*.76);r.scale.setScalar(.008+p*.05);r.material.opacity=(1-p)*.4*(.4+.6*st.p)*st.open});
  con.update();R.render(S,cam);tags();sync()}
let first=true;function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-lastT)/1000||0);lastT=now;if(!vis&&!first)return;step(dt);if(first){first=false;$('load').remove()}}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)start();else{const C=STOP-.09;st.sT=st.goal=C;press();st.warm=true;st.fl=0;st.s=C}
window.__sim={miss:(x,p)=>{const o=[st.s,st.p,st.fl];st.s=x;st.p=p;st.fl=0;shoot();const n=RN-land[1]-land[2]-land[3]-land[4];[st.s,st.p,st.fl]=o;return n},fit,stop:()=>STOP,press,st,at,where,DEMO,STOP,go(o){demo=null;used=true;Object.assign(st,o);if('seat'in o){st.sit=o.seat?1:0}fit();marks();if('on'in o){st.warm=o.on;st.fl=o.on?0:1;st.open=o.on?1:0;st.since=clock-9}if('sT'in o)st.s=st.goal=o.sT;st.at=st.dial;if('pT'in o)st.p=o.pT;for(let i=0;i<30;i++)step(.05)}};
requestAnimationFrame(frame);
})();
