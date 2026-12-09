import {WebGLRenderer,Scene,PerspectiveCamera,BufferGeometry,BufferAttribute,MeshStandardMaterial,MeshPhysicalMaterial,Mesh,Group,Points,ShaderMaterial,AdditiveBlending,PMREMGenerator,Vector3,DirectionalLight,AmbientLight,SRGBColorSpace,ACESFilmicToneMapping} from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export async function start({canvas,hero,slot,src,onReady}){
  const mobile=matchMedia('(max-width:899px)').matches||matchMedia('(pointer:coarse)').matches;
  const renderer=new WebGLRenderer({canvas,antialias:!mobile,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile?1.5:2));
  renderer.outputColorSpace=SRGBColorSpace;
  renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  const scene=new Scene();
  const pm=new PMREMGenerator(renderer);
  scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
  const cam=new PerspectiveCamera(30,1,1,4000);cam.position.set(0,0,600);
  scene.add(new AmbientLight(0xffffff,.15));
  const key=new DirectionalLight(0xfff1d0,1.5);key.position.set(200,300,400);scene.add(key);
  const rim=new DirectionalLight(0xe8d38a,1.6);rim.position.set(-300,150,-200);scene.add(rim);

  // troféu
  const buf=await (await fetch(src)).arrayBuffer();
  const dv=new DataView(buf);const n=[0,1,2].map(i=>dv.getUint32(i*4,true));
  const mn=[0,1,2].map(i=>dv.getFloat32(12+i*4,true)),sc=dv.getFloat32(24,true);
  const all=new Int16Array(buf,28);
  const mats=[
    new MeshPhysicalMaterial({color:0xffc44a,metalness:1,roughness:.12,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:2.2,flatShading:true}),
    new MeshStandardMaterial({color:0x6a7f3c,metalness:0,roughness:.6,envMapIntensity:.22}),
    new MeshStandardMaterial({color:0xf4f4f0,metalness:0,roughness:.45,envMapIntensity:.45})];
  const trophy=new Group();let off=0;
  n.forEach((cnt,k)=>{
    const p=new Float32Array(cnt*3);
    for(let i=0;i<cnt;i++){const a=(off+i)*3;
      const x=(all[a]+32500)*sc+mn[0],y=(all[a+1]+32500)*sc+mn[1],z=(all[a+2]+32500)*sc+mn[2];
      p[i*3]=x;p[i*3+1]=z-65;p[i*3+2]=-y;}
    off+=cnt;const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(p,3));g.computeVertexNormals();
    trophy.add(new Mesh(g,mats[k]));});
  const pivot=new Group();pivot.add(trophy);scene.add(pivot);

  // partículas douradas (brilhos + bokeh)
  function field(count,sizeMin,sizeMax,depth,alpha){
    const g=new BufferGeometry(),p=new Float32Array(count*3),s=new Float32Array(count),ph=new Float32Array(count);
    for(let i=0;i<count;i++){p[i*3]=(Math.random()-.5)*900;p[i*3+1]=(Math.random()-.5)*900;p[i*3+2]=depth[0]+Math.random()*(depth[1]-depth[0]);
      s[i]=sizeMin+Math.random()*(sizeMax-sizeMin);ph[i]=Math.random()*6.28;}
    g.setAttribute('position',new BufferAttribute(p,3));g.setAttribute('size',new BufferAttribute(s,1));g.setAttribute('ph',new BufferAttribute(ph,1));
    const m=new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,
      uniforms:{t:{value:0},pr:{value:renderer.getPixelRatio()},a:{value:alpha},rise:{value:0}},
      vertexShader:`attribute float size;attribute float ph;uniform float t;uniform float pr;uniform float rise;varying float tw;
        void main(){vec3 q=position;q.y=mod(q.y+450.+t*8.+rise,900.)-450.;q.x+=sin(t*.3+ph)*12.;
        vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;gl_PointSize=size*pr*(600./-mv.z);
        tw=.55+.45*sin(t*1.6+ph*3.);}`,
      fragmentShader:`uniform float a;varying float tw;void main(){vec2 c=gl_PointCoord-.5;float d=length(c);
        float f=smoothstep(.5,0.,d);f=f*f;gl_FragColor=vec4(vec3(1.,.86,.5)*f,f*a*tw);}`});
    const pts=new Points(g,m);pts.frustumCulled=false;scene.add(pts);return m;}
  const sparks=field(mobile?160:420,2,6,[-300,250],.9);
  const bokeh=field(mobile?18:40,30,70,[-500,-100],.18);

  // posição do troféu acompanha o espaço reservado na página
  let W=1,H=1,base=new Vector3(),scale=1;
  function layout(){
    const hr=hero.getBoundingClientRect(),sr=slot.getBoundingClientRect();if(!hr.width||!sr.height)return;
    W=hr.width;H=hr.height;renderer.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
    const cx=(sr.left-hr.left+sr.width/2)/W*2-1,cy=-((sr.top-hr.top+sr.height/2)/H*2-1);
    const v=new Vector3(cx,cy,.5).unproject(cam).sub(cam.position).normalize();
    base.copy(cam.position).add(v.multiplyScalar(-cam.position.z/v.z));
    const worldH=2*Math.tan(cam.fov*Math.PI/360)*cam.position.z;
    scale=(sr.height/H*worldH)*(mobile?.74:.8)/130;pivot.scale.setScalar(scale);
  }
  layout();new ResizeObserver(layout).observe(hero);

  // interação: arrastar gira, mouse inclina, scroll dá parallax
  let rotY=-.35,vel=0,drag=false,lx=0,tiltX=0,tiltY=0,mx=0,my=0;
  slot.addEventListener('pointerdown',e=>{drag=true;lx=e.clientX;slot.setPointerCapture(e.pointerId)});
  slot.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-lx;lx=e.clientX;rotY+=dx*.01;vel=dx*.01});
  const up=()=>drag=false;slot.addEventListener('pointerup',up);slot.addEventListener('pointercancel',up);
  if(!mobile)addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});

  let visible=true,t0=performance.now(),last=t0;
  new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)loop()}).observe(hero);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loop()});
  let running=false;
  function loop(){if(running)return;running=true;requestAnimationFrame(frame)}
  function frame(now){
    if(!visible||document.hidden||!document.body.contains(canvas)||hero.offsetParent===null){running=false;return;}
    const dt=Math.min(.05,(now-last)/1000);last=now;const t=(now-t0)/1000;
    if(!drag){vel*=.95;rotY+=dt*.45+vel*.2;}
    tiltX+=(my*.25-tiltX)*.06;tiltY+=(mx*.4-tiltY)*.06;
    const sy=Math.max(0,-hero.getBoundingClientRect().top);
    const worldPerPx=(2*Math.tan(cam.fov*Math.PI/360)*cam.position.z)/H;
    pivot.position.set(base.x,base.y-sy*worldPerPx*(mobile?0:.25)+Math.sin(t*1.2)*4*scale,0);
    pivot.rotation.set(tiltX,rotY+tiltY,0);
    sparks.uniforms.t.value=t;bokeh.uniforms.t.value=t;
    sparks.uniforms.rise.value=sy*.5;bokeh.uniforms.rise.value=sy*.2;
    renderer.render(scene,cam);requestAnimationFrame(frame);
  }
  renderer.render(scene,cam);onReady&&onReady();loop();
  return {layout};
}
