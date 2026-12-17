'use strict';

// Milímetros. Cara exterior en +Z. Las copias comparten geometrías y materiales.
function rueda(T, mats) {
  const wheel = new T.Group(), tau = 2 * Math.PI;
  wheel.name = "Rueda";
  const batches = [];
  function paint(name, color, metalness, roughness) {
    const b = {name, mat: new T.MeshStandardMaterial({color, metalness, roughness}), pos: [], nor: [], idx: []};
    batches.push(b);
    return b;
  }
  const rubber = paint("Neumático", 0x222428, .02, .81);
  const tread = paint("Banda de rodadura", 0x2c2d30, 0, .89);
  const graphite = paint("Llanta de aleación", 0x42474d, .65, .35);
  const alloy = paint("Cara mecanizada", 0xc5c9cb, .74, .26);
  const steel = paint("Freno de disco", 0x71757b, .58, .46);
  const dark = paint("Buje y alojamientos", 0x191b1d, .29, .47);
  const red = paint("Pinza de freno", 0xb83822, .31, .31);
  function add(b,g) {
    const p = g.attributes.position, n = g.attributes.normal, start = b.pos.length/3;
    for(let i=0;i<p.count;i++){
      b.pos.push(p.getX(i),p.getY(i),p.getZ(i));
      b.nor.push(n.getX(i),n.getY(i),n.getZ(i));
    }
    const count = g.index ? g.index.count : p.count;
    for(let i=0;i<count;i++) b.idx.push(start+(g.index ? g.index.getX(i) : i));
    g.dispose();
  }
  function lathe(b,path,segments=80){
    add(b,new T.LatheGeometry(path.map(([r,z])=>new T.Vector2(r,z)),segments).rotateX(Math.PI/2));
  }
  function disk(b,r,z,h,n=48,x=0,y=0){
    add(b,new T.CylinderGeometry(r,r,h,n).rotateX(Math.PI/2).translate(x,y,z));
  }
  function panel(b,xy,z,h,bevel,angle=0,raise=0){
    const profile=new T.Shape(xy.map(([x,y])=>new T.Vector2(x,y)));
    const geom=new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    if(raise){
      const p=geom.attributes.position;
      for(let k=0;k<p.count;k++){
        const rr=Math.hypot(p.getX(k),p.getY(k));
        p.setZ(k,p.getZ(k)+raise * Math.min(1, Math.max(0,(rr-67)/115)));
      }
      geom.computeVertexNormals();
    }
    add(b,geom.rotateZ(angle).translate(0,0,z));
  }
  // Carcasa, pestaña de asiento, relieves del flanco y nervio central.
  const side = [[213,92],[220,96],[228,100],[234,102],[236,104],[238,103.3],[251,106.8],[264,107.5],[277,106.8],[283,105.5],[285,106],[287,104.6],[296,101.5],[303,97],[309,90],[312,82],[315,70],[315,16],[320,15],[322,13]];
  lathe(rubber,[...side.map(([r,z])=>[r,-z]),...side.slice().reverse()],96);
  // Bandas con tacos biselados y canales oblicuos. Cada canal tiene profundidad real.
  function band(profile,s,phase) {
    const N=52,step=tau/N,xyz=[],indices=[];
    for(let i=0;i<N;i++){
      const start=xyz.length/3;
      for(let j=0;j<profile.length;j++){
        const [r,z,angle]=profile[j];
        for(let k=0;k<3;k++){
          const a=(i+phase)*step+s*(angle+(k-1)*(step*.5-.006));
          xyz.push(r*Math.cos(a),r*Math.sin(a),z*s);
          if(k && j){
            const m=start+j*3+k;
            indices.push(m-4,m-3,m,m-4,m,m-1);
          }
        }
      }
      for(let k=0;k<=2;k+=2){
        const q=xyz.length/3;
        for(let j=0;j<profile.length;j++){
          const l=(start+j*3+k)*3, f=(profile[j][0]-8)/profile[j][0];
          xyz.push(xyz[l],xyz[l+1],xyz[l+2],xyz[l]*f,xyz[l+1]*f,xyz[l+2]);
          if(j){
            const m=q+j*2;
            if(!k) indices.push(m-2,m,m+1,m-2,m+1,m-1);
            else indices.push(m-2,m+1,m,m-2,m-1,m+1);
          }
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(tread,g);
  }
  for(const s of [-1,1]){
    band([[314,21,0],[321,23,.001],[322,26,.005],[321.4,50,.054],[314,53,.058]],s,s*.2);
    band([[314,60,.018],[321,62,.02],[320,75,.035],[317,85,.044],[311,93,.05],[302,96,.054]],s,s*.2+.35);
  }
  // Barril y labios diamantados, con disco y pinza detrás de los radios.
  lathe(graphite,[[202,-93],[221,-93],[221,95],[204,95],[201,89],[201,-90],[202,-93]]);
  lathe(alloy,[[214,90],[223,91],[224,96],[222,99],[214,99],[212,97],[214,90]]);
  disk(steel,156,21,17,72);
  disk(graphite,87,32,12);
  disk(dark,64,12,75);
  lathe(steel,[[151,29],[148,30.8],[94,30.8],[91,29]],72);
  for(let i=0;i<22;i++){
    for(let j=0;j<2;j++){
      const a=tau*i/22+.067*j, R=119+20*j;
      add(dark,new T.CircleGeometry(3.3,7).translate(R*Math.cos(a),R*Math.sin(a),31.1));
    }
  }
  panel(red,[[109,-44],[123,-59],[152,-57],[166,-39],[168,31],[156,56],[124,60],[108,41]],37,20,5,2.92);
  panel(red,[[152,-37],[164,-35],[169,32],[151,39]],-4,45,4,2.92);
  panel(dark,[[120,-13],[128,-17],[154,-12],[154,13],[120,15]],62.3,1,0,2.92);
  // Cinco pares de radios de sección inclinada, cara pulida y receso oscuro.
  disk(graphite,72,63,41);
  lathe(alloy,[[64,79],[72,80],[70,85],[64,87],[62,86],[64,79]],56);
  for(let i=0;i<5;i++){
    const a=tau*i/5+.27;
    for(const s of [-1,1]){
      const flip=v=>v.map(([x,y])=>[x,y*s]);
      panel(graphite,flip([[41,0],[64,0],[154,24],[204,28],[208,59],[162,48],[101,26],[69,21],[50,16]]),65,18,2.8,a,11);
      panel(alloy,flip([[48,1.5],[65,1.5],[155,27],[204,32],[204,49],[157,40],[96,18],[58,13]]),85.5,1.6,.8,a,11);
    }
    const x=49*Math.cos(a+tau/10),y=49*Math.sin(a+tau/10);
    disk(dark,13,84,6,16,x,y);
    disk(alloy,8.9,88,7,6,x,y);
    disk(graphite,4.4,91.8,1,6,x,y);
  }
  disk(alloy,32,87,9);
  disk(dark,28,91,5);
  disk(graphite,22,93.8,2);
  for(const b of batches) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(b.pos,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(b.nor,3));
    g.setIndex(b.idx);
    const m=new T.Mesh(g,b.mat);
    m.name=b.name;
    m.castShadow=b===rubber;
    m.receiveShadow=true;
    wheel.add(m);
  }
  return wheel;
}


// Modelo de referencia a escala visual. Coordenadas locales en milímetros.
function carroceria(T) {
  const car = new T.Group(), batches = [];
  car.name="Cupé de referencia";
  const lerp=(a,b,t)=>a+(b-a)*t, clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const V=(p)=>new T.Vector3(...p);
  function material(name,c,m,r,extra={}){
    const b={name,mat:new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,side:T.DoubleSide,...extra}),p:[],n:[],i:[]};
    batches.push(b);return b;
  }
  const paint=material("Plata mineral",0x91a4b4,.62,.235);
  const glass=material("Cristales",0x18242f,.52,.118);
  const satin=material("Molduras",0x15191d,.26,.34);
  const black=material("Caucho",0x090b0e,.035,.78);
  const chrome=material("Metal pulido",0xbcc7cf,.74,.17);
  const gun=material("Difusor",0x333d45,.51,.31);
  const led=material("Luz delantera",0xe8f4ff,.18,.18,{emissive:0xc9e7ff,emissiveIntensity:1.8});
  const red=material("Luz trasera",0xf11b17,.2,.18,{emissive:0xeb130e,emissiveIntensity:.66});
  const ruby=material("Ópticas traseras",0x810d0b,.33,.24);
  function add(b,g){
    const p=g.getAttribute("position"),n=g.getAttribute("normal"),start=b.p.length/3;
    for(let i=0;i<p.count;i++){b.p.push(p.getX(i),p.getY(i),p.getZ(i));b.n.push(n.getX(i),n.getY(i),n.getZ(i));}
    const count=g.index?g.index.count:p.count;
    for(let i=0;i<count;i++)b.i.push(start+(g.index?g.index.getX(i):i));
    g.dispose();
  }
  function patch(b,uCount,vCount,fn){
    const g=new T.BufferGeometry(),p=[],idx=[];
    for(let i=0;i<=uCount;i++)for(let j=0;j<=vCount;j++){
      p.push(...fn(i/uCount,j/vCount));
      if(i*j){const n=p.length/3-1;idx.push(n-vCount-2,n-1,n,n-vCount-2,n,n-vCount-1);}
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();add(b,g);
  }
  function bead(b,pts,rad=2,closed=false,segments=6){
    const ptsV=pts.map(V),path=new T.CatmullRomCurve3(ptsV,closed,'centripetal');
    add(b,new T.TubeGeometry(path,Math.max(12,pts.length*2),rad,segments,closed));
  }
  function line(b,n,fn,r){bead(b,Array.from({length:n+1},(_,i)=>fn(i/n)),r);}
  function oval(b,ctr,sizes,pitch=0,yaw=0){
    add(b,new T.SphereGeometry(1,24,16).scale(...sizes).rotateZ(pitch).rotateY(yaw).translate(...ctr));
  }
  function spline(a,x,j=1){
    let k=0;while(k<a.length-2 && a[k+1][0]<x)k++;
    const l=a[k],r=a[k+1],ll=a[Math.max(0,k-1)],rr=a[Math.min(a.length-1,k+2)];
    const d=r[0]-l[0],t=clamp((x-l[0])/d),m=(r[j]-ll[j])/(r[0]-ll[0]),n=(rr[j]-l[j])/(rr[0]-l[0]);
    return lerp(l[j],r[j],smooth(t))+d*t*(1-t)*(m*(1-t)-n*t);
  }
  // Líneas de la cintura, el hombro y el techo.
  const stations=[
    [-2130,824,851,0],[-2030,849,886,0],[-1780,876,910,2],[-1550,893,919,61],[-1310,898,924,166],
    [-996,887,910,321],[-780,876,898,389],[-550,867,889,429],[-218,854,885,449],[35,848,885,419],
    [250,842,887,347],[600,829,894,159],[790,823,899,53],[970,817,907,2],[1310,810,921,0],
    [1650,776,911,0],[1900,709,889,0],[2060,644,863,0],[2150,595,829,0]];
  const Y=x=>spline(stations,x,1),W=x=>spline(stations,x,2),H=x=>Math.max(0,spline(stations,x,3));
  const roll=[[0,1],[.25,.994],[.54,.976],[.67,.95],[.748,.911],[.785,.864],[.831,.741],[.921,.365],[1,0]];
  const shoulder=[[0,70],[.022,42],[.053,19],[.1,6],[.134,1],[.151,2],[.176,10],[.225,11],[.41,1],[.58,4],[.72,15],[.816,32],[.85,34],[.894,21],[.954,15],[.985,25],[1,49]];
  const frontForm=[[170,22],[206,18],[279,38],[352,35],[425,22],[475,16],[530,22],[597,85],[623,130]];
  const rearForm=[[170,111],[274,42],[345,18],[461,7],[521,19],[639,61],[743,53],[790,62],[855,109]];
  const wrap=(x,y,z)=>{
    const e=x>0?2150:-2130,q=clamp((Math.abs(x)-1685)/(Math.abs(e)-1685));
    return x-Math.sign(x)*q*q*((x>0?188:150)*(z/W(e))**4+spline(x>0?frontForm:rearForm,y));
  };
  function top(x,f,off=0){
    const a=Math.abs(f),z=f*(W(x)-70),h=H(x);
    const crease=smooth((x-835)/280)*smooth((2120-x)/200)*(6*Math.exp(-(((a-.652)/.08)**2))-3*Math.exp(-(((a-.746)/.068)**2)));
    const y=Y(x)+27*(1-a*a)+spline(roll,a)*h+crease;
    return [wrap(x,y,z),y+off,z+Math.sign(f)*off*smooth((a-.69)/.2)];
  }
  function sideZ(x,y){
    const a=clamp((Y(x)-y)/(Y(x)-170));
    const bulge=Math.exp(-(((Math.abs(x)-1310)/510)**2)),dy=Y(x)-y;
    return W(x)-spline(shoulder,a)+bulge*(13*smooth(dy/128)-5*smooth((dy-265)/180));
  }
  function side(s,x,y,off=0){const z=sideZ(x,y);return [wrap(x,y,z),y,(z+off)*s];}
  function bottom(x){
    const dx=Math.abs(Math.abs(x)-1310);
    return dx<=358?322+Math.sqrt(Math.max(0,358**2-dx*dx)):Math.max(170,322-9.5*(dx-358));
  }
  patch(paint,150,86,(u,v)=>top(lerp(-2130,2150,u),v*2-1));
  const xs=[-2130];
  function to(x){const a=xs[xs.length-1],n=Math.ceil((x-a)/30);for(let i=1;i<=n;i++)xs.push(lerp(a,x,i/n));}
  for(const xw of [-1310,1310]){
    to(xw-374);
    for(let k=0;k<=54;k++)xs.push(xw-358*Math.cos(Math.PI*k/54));
    to(xw+374);
  }
  to(2150);
  for(const s of [-1,1]){
    patch(paint,xs.length-1,52,(u,v)=>{
      const x=xs[Math.round(u*(xs.length-1))];
      const y=lerp(Y(x),170,v),base=bottom(x);
      return side(s,x,y>base+35?y:base+35*((y-170)/(base+35-170))**((base+35-170)/35));
    });
    // Reborde de las aletas y caja interior de cada rueda.
    for(const xw of [-1310,1310]){
      function lip(u,d=0){
        const a=Math.PI*u,rad=358+d;
        if(u<0)return [xw-rad+16*u,322+152*u];
        if(u>1)return [xw+rad+16*(u-1),322-152*(u-1)];
        return [xw-rad*Math.cos(a),322+rad*Math.sin(a)];
      }
      const wheelU=i=>i<2?i/2-1:i>56?1+(i-56)*.5:(i-2)/54;
      patch(paint,58,6,(u,v)=>{const [x,y]=lip(wheelU(Math.round(u*58)),v*25);return side(s,x,y,2+6*Math.sin(Math.PI*(v+.29)*.77));});
      patch(black,58,2,(u,v)=>{const [x,y]=lip(wheelU(Math.round(u*58)));return side(s,x,y,7-340*v);});
      patch(black,54,6,(u,v)=>{const [x,y]=lip(u);return [x,lerp(170,y,v),s*576];});
    }
    for(const [x0,x1] of [[-2130,-1684],[-936,936],[1684,2150]]){
      patch(satin,32,5,(u,v)=>{const x=lerp(x0,x1,u),z=lerp(sideZ(x,170),555,v);return [wrap(x,170,z),170,s*z];});
    }
    patch(satin,64,5,(u,v)=>{const x=lerp(-936,936,u),y=170+v*(29+20*(x/936)**4);return side(s,x,y,7+3*Math.sin(v*Math.PI));});
    // Marcos laterales, cristales de puerta y custodia.
    function pane(u,v,off=3){
      const lower=lerp(-1376,724,u),upper=lerp(-836,-68,u),x=lerp(lower,upper,v);
      const f=lerp(.979,.789+(.012*(2*u-1)**2),v);
      return top(x,s*f,off);
    }
    patch(satin,66,24,(u,v)=>pane(u,v,3));
    for(const [l,h] of [[.017,.286],[.34,.978]]){
      patch(glass,40,22,(u,v)=>pane(lerp(l,h,u),lerp(.029,.957,v),5.6));
    }
    line(chrome,51,t=>pane(t,0,5.5),3.6);
    line(satin,31,t=>pane(t,1,4),6);
    line(satin,16,t=>pane(0,t,4),5);
    line(satin,16,t=>pane(1,t,4),5);
    const gap=[[-691,0],[-705,95],[-727,258],[-746,477],[-720,565],[-650,600],[-440,600],[328,596],[655,590],[700,567],[740,434],[775,207],[786,78],[773,0]];
    const dh=new T.CatmullRomCurve3(gap.map(([x,y])=>new T.Vector3(x,y,0)));
    line(black,125,t=>{const p=dh.getPoint(t);return side(s,p.x,Y(p.x)-p.y,2.15);},2.45);
    line(black,10,t=>top(lerp(-691,-662,t),s*(1-.021*t),1.9),2.2);
    line(black,10,t=>top(lerp(773,709,t),s*(1-.021*t),1.9),2.2);
    if(s>0)line(black,50,t=>side(s,-1630+64*Math.cos(t*2*Math.PI),682+64*Math.sin(t*2*Math.PI),1.55),1.9);
    oval(black,side(s,-552,755,3),[96,19,7],.02);
    oval(paint,side(s,-550,758,7),[85,12,9],.02);
    // Espejos sobre soportes y molduras de capó.
    bead(satin,[top(563,.976*s,6),[544,888,s*881],[512,913,s*959]],20);
    oval(satin,[498,920,s*1001],[74,53,107],.106,-s*.16);
    oval(paint,[511,934,s*1004],[65,44,104],.09,-s*.16);
    oval(glass,[447,924,s*1002],[16,38,85],.17,-s*.16);
    line(black,42,t=>top(lerp(793,2102,t),(.807-.11*t)*s,1.9),2.3);
    line(black,27,t=>top(lerp(-2038,-1592,t),(.756-.042*t)*s,1.9),2.3);
  }
  // Parabrisas, luneta y película de borde.
  for(const right of [true,false]){
    function wind(u,v,off){
      const span=lerp(.687,.92,v),f=span*u;
      const x=right?lerp(94-93*u*u,944-196*u*u,v):lerp(-894+115*u*u,-1713+201*u*u,v);
      return top(x,f,off);
    }
    patch(satin,50,42,(u,v)=>wind(u*2-1,v,3));
    patch(glass,50,42,(u,v)=>wind((u*2-1)*.974,lerp(.025,.946,v),5.6));
    for(const s of [-1,1])line(black,35,t=>wind(s,t,3),4.8);
    line(black,36,t=>wind(t*2-1,1,3),3.5);
  }
  line(black,30,u=>top(2102,(u*2-1)*.698,1.7),2.4);
  line(black,36,u=>top(-2038,(u*2-1)*.756,1.7),2.4);
  // Tapas de morro y cola. Los apliques siguen la curvatura del paragolpes.
  function fascia(d,z,y,off=0){const x=d>0?2150:-2130;return [wrap(x,y,z)+d*off,y,z];}
  for(const d of [-1,1]){
    const x=d>0?2150:-2130;
    patch(paint,64,48,(u,v)=>{
      const y=lerp(170,Y(x),v),z=sideZ(x,y)*(u*2-1);
      return fascia(d,z,y,0);
    });
    patch(paint,64,8,(u,v)=>{const f=2*u-1;return fascia(d,(W(x)-70)*f,Y(x)+27*v*(1-f*f));});
    patch(satin,64,4,(u,v)=>fascia(d,(u*2-1)*(sideZ(x,170+v*39)-2),170+v*39,9));
  }
  add(satin,new T.BoxGeometry(4020,73,1160).translate(0,206.5,0));
  for(const d of [-1,1]){
    patch(satin,32,3,(u,v)=>{
      const x=lerp(1950*d,d===1?2150:-2130,v),z=580*(2*u-1);
      return [wrap(x,170,z),170,z];
    });
    for(const s of [-1,1]){
      add(gun,new T.CylinderGeometry(23,23,234,12).rotateX(Math.PI/2).translate(1310*d,322,635*s));
      bead(satin,[[1480*d,224,s*535],[1310*d,212,s*711],[1130*d,222,s*535]],22);
      add(gun,new T.CylinderGeometry(35,35,172,16).rotateX(Math.PI/2).translate(1310*d,322,637*s));
    }
  }
  for(const s of [-1,1]){
    add(gun,new T.BoxGeometry(1770,7,83).translate(0,167,s*455));
    add(black,new T.BoxGeometry(1750,7,13).translate(0,164,s*455));
    bead(gun,[[1110,187,s*172],[810,182,s*83],[-957,182,s*83],[-1482,180,s*213],[-1705,188,s*477],[-1874,182,s*497],[-2008,249,s*497]],23);
    oval(gun,[-1742,185,s*466],[192,44,105]);
    for(const x of [-1080,-547,23,531,1073])add(black,new T.BoxGeometry(23,6,259).translate(x,169,s*276));
  }
  patch(black,40,22,(u,v)=>fascia(1,(u*2-1)*(498+20*v-25*(v**8)),236+174*v,3));
  for(let i=0;i<7;i++)line(gun,48,t=>fascia(1,(t*2-1)*(488+i*2),253+i*22,6),4);
  patch(black,32,12,(u,v)=>fascia(1,(u*2-1)*(382+54*v),455+72*v,4));
  for(let i=0;i<4;i++)line(gun,34,t=>fascia(1,(t*2-1)*(390+10*i),464+i*17,7),3);
  patch(gun,36,15,(u,v)=>fascia(-1,(u*2-1)*(666-42*v),186+149*v,3));
  patch(black,32,16,(u,v)=>fascia(-1,(u*2-1)*275,422+122*v,3));
  for(const s of [-1,1]){
    patch(satin,20,17,(u,v)=>fascia(1,s*lerp(546+23*v,751-8*v,u),239+168*v+17*u,5));
    for(let i=0;i<4;i++)line(gun,14,t=>fascia(1,s*lerp(570+i*3,743,t),265+i*40+t*16,9),7);
    function light(u,v,off){
      const y=452+69*u+(83-26*u)*v,z=lerp(364+90*(1-v),sideZ(2150,y)+3,u);
      return fascia(1,s*z,y,off);
    }
    patch(satin,26,8,(u,v)=>light(u,v,7));
    patch(glass,26,8,(u,v)=>light(.03+.94*u,.074+.84*v,10));
    line(led,26,t=>light(.043+t*.957,.785,12),7.4);
    line(led,10,t=>light(.04,.136+.649*t,12),6.8);
    for(let i=0;i<3;i++)line(chrome,6,t=>light(.287+.179*i+.073*t,.264,14),9);
    function eye(u,v){
      const pt=side(s,2150-246*u,521+119*u+(57-43*u)*v,5);
      pt[0]+=9*(1-u);return pt;
    }
    patch(satin,32,9,eye);
    line(led,32,t=>eye(t*.89,.785),5);
    patch(ruby,35,10,(u,v)=>{const y=635+79*v+11*u;return fascia(-1,s*lerp(283+48*(1-v),sideZ(-2130,y)+3,u),y,6);});
    line(red,31,t=>fascia(-1,s*lerp(303,845,t),696+11*t,9),7.5);
    line(red,31,t=>fascia(-1,s*lerp(425,844,t),659+11*t,9),5.4);
    function tail(u,v){
      const pt=side(s,-2130+269*u,646+65*u+(79-48*u)*v,5);
      pt[0]-=7*(1-u);return pt;
    }
    patch(ruby,30,8,tail);
    line(red,31,t=>tail(.95*t,.77),6.1);
    line(red,31,t=>tail(.95*t,.31),5.3);
    const x0=fascia(-1,s*497,252,20)[0];
    add(chrome,new T.CylinderGeometry(51,48,112,36,1,true).rotateZ(Math.PI/2).translate(x0+27,255,497*s));
    add(black,new T.CylinderGeometry(43,43,98,36).rotateZ(Math.PI/2).translate(x0+23,255,497*s));
    add(chrome,new T.TorusGeometry(47,4.5,7,40).rotateY(Math.PI/2).translate(x0-29,255,497*s));
    for(let i=0;i<3;i++)add(satin,new T.BoxGeometry(120,81,19).translate(-2025,210,(i+.5)*141*s));
  }
  for(const b of batches){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));
    g.setIndex(b.i);
    const m=new T.Mesh(g,b.mat);m.name=b.name;m.castShadow=b===paint||b===satin;m.receiveShadow=true;
    car.add(m);
  }
  return car;
}


async function ensamblar(T,modelo){
 const raiz=new T.Group(), lista=[], materiales={}, geos={};
 raiz.name="A00 • rev. 2";
 function acabado(n,color,metalness,roughness){
  return materiales[n]=new T.MeshStandardMaterial({color,metalness,roughness,name:n});
 }
 const pintura=acabado('Esmalte rojo',0xc51b19,.36,.275),
 oscuro=acabado('Rojo óxido',0x97100b,.38,.31),
 acero=acabado('Galvanizado',0xb6c1c8,.84,.31),
 pulido=acabado('Acero pulido',0xd9e1e3,.92,.205),
 pavon=acabado('Pavonado',0x465267,.74,.325),
 hierro=acabado('Fundición azul',0x224876,.5,.37),
 bronce=acabado('Bronce',0xb77a38,.77,.28),
 tope=acabado('Grafito',0x292e34,.15,.6),
 nylon=acabado('Polímero',0xe6ddcb,.12,.36);
 const looks=[pulido,pintura,bronce,pavon,pintura,pintura,pintura,pintura,pintura,nylon,[acero,tope],acero,acero,acero,acero,acero,acero,oscuro,pintura,acero,acero,acero,oscuro,oscuro,hierro,pulido,acero,acero,hierro];
 await Promise.all(Object.entries(modelo.g).map(async([k,g])=>{
  const a=Uint8Array.from(atob(g.d),s=>s.charCodeAt(0));
  const raw=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  const geo=new T.BufferGeometry(),p=new Float32Array(g.v*3),pi=new Uint16Array(raw,0,p.length),ni=new Int8Array(raw,p.length*2,p.length);
  for(let i=0;i<p.length;i++)p[i]=g.o[i%3]+g.s[i%3]*pi[i]/65535;
  const ii=new (g.v<=65535?Uint16Array:Uint32Array)(raw.slice(p.length*3));
  geo.setAttribute('position',new T.BufferAttribute(p,3));
  geo.setAttribute('normal',new T.BufferAttribute(ni,3,true));
  if(g.name.startsWith("P14")){
   const base=[],sup=[];
   for(let i=0;i<ii.length;i+=3){
    let id=ii[i]*3;
    (ni[id+1]>126 && p[id+1]>g.o[1]+g.s[1]-.1?sup:base).push(ii[i],ii[i+1],ii[i+2]);
   }
   geo.setIndex([...base,...sup]);geo.addGroup(0,base.length,0);geo.addGroup(base.length,sup.length,1);
  }else geo.setIndex(new T.BufferAttribute(ii,1));
  geo.computeBoundingSphere();geos[k]=geo;
 }));
 const group=(label,p=raiz)=>{let g=new T.Group();g.name=label;p.add(g);return g};
 const levels=[-1,1].map((_,j)=>{
  const side=group(j?'Lateral derecho':'Lateral izquierdo');
  const armA=group("P09",side),armB=group("P10",side),shoe=group("P14",side),tube=group("P06",side),roll=group("P13",side),rod=group("P04",side),shaft=group("Transmisión",side);
  return {side,armA,armB,shoe,tube,roll,rod,shaft};
 });
 // CAD Y up. In the viewer X follows the length of the screw and Z goes across the vehicle.
 const originZ=430.8739501417,originY=-132.0795479281,originX=854.0978361194;
 const fromCAD=new T.Matrix4().set(0,0,1,-originZ,0,1,0,-originY,-1,0,0,originX,0,0,0,1);
 const A=[480.6739501-originZ,-27.0795479-originY],B=[1072.0996929-originZ,-72.0795479-originY];
 const C=[852.1759578-originZ,361.401479-originY],R=[1119.366024-originZ,-154.6379754-originY];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],plus=(a,b)=>[a[0]+b[0],a[1]+b[1]];
 const norm=a=>Math.hypot(...a),arg=a=>Math.atan2(a[1],a[0]);
 const rot=(v,t)=>[v[0]*Math.cos(t)-v[1]*Math.sin(t),v[0]*Math.sin(t)+v[1]*Math.cos(t)];
 const L=norm(sub(C,A)),M=norm(sub(C,B)),fi=arg(sub(C,A)),be=arg(sub(C,B)),delta=sub(R,B);
 // At the parallel-arm pose the two horizontal offsets in the STEP
 // add up to the span between A and B. The thread end is then inside P05.
 const axis09=Math.asin(modelo.parts[18][1][4]);
 const axis10=Math.asin(modelo.parts[6][1][4]);
 const maxRun=rot(sub(C,A),-axis09)[0]-rot(sub(C,B),-axis10)[0]-(B[0]-A[0]);
 const center08=[510.46037-originZ,5.5];
 for(let i=0;i<modelo.parts.length;i++){
  const [k,m]=modelo.parts[i],j=i<58?+(i>=29):+(i<63||(i>=69&&i<=74)), h=levels[j],id=i%29;
  let owner=h.side,mat=i<58?looks[id]:i>=74?acero:k==="29"?oscuro:pintura;
  if(i>=74)owner=h.shaft;
  else if(i>=58)owner=i<66?h.armA:h.armB;
  else if([0,25].includes(id))owner=h.rod;
  else if([26,27].includes(id))owner=h.shaft;
  else if([1,2,19,20,21].includes(id))owner=h.tube;
  else if([6,7,8].includes(id))owner=h.armB;
  else if(id===9)owner=h.roll;
  else if([10,11,12].includes(id))owner=h.shoe;
  else if([18,22,23].includes(id))owner=h.armA;
  const mesh=new T.Mesh(geos[k],mat);
  mesh.name=modelo.g[k].name.split('_')[0];
  mesh.castShadow=mesh.receiveShadow=true;
  const tr=new T.Matrix4().set(...m,0,0,0,1).premultiply(fromCAD);
  mesh.matrixAutoUpdate=false;mesh.matrix.copy(tr);
  owner.add(mesh);lista.push(mesh);
 }
 function rigid(g,a,b,theta){
  const p=sub(b,rot(a,theta));g.position.x=p[0];g.position.y=p[1];g.rotation.z=theta;
 }
 const cut=pintura.clone(),nutCut=bronce.clone(),plane=new T.Plane();
 for(const mat of [cut,nutCut]){mat.clippingPlanes=[plane];mat.side=T.DoubleSide}
 let frame;
 function mover(t,withCar=false,open=false,asCAD=false,fold=0){
  // The two circles with radii equal to the STEP link lengths close the planar linkage.
  const run=asCAD?0:(1-t)*maxRun;
  const b=plus(B,[run,0]),u=sub(b,A),D=norm(u),q=(L*L-M*M+D*D)/(2*D),alt=Math.sqrt(Math.max(0,L*L-q*q));
  const c=plus(A,rot([q,alt],arg(u)));
  const angle1=arg(sub(c,A))-fi,angle2=arg(sub(c,b))-be;
  const rr=plus(b,rot(delta,angle2));
  // Resolve contact of the gear-side foot and the roller with a horizontal floor.
  let pitch=Math.asin(22/norm(rr))-arg(rr);
  const base=pitch<0?[4.8,0]:[0,0];
  if(pitch<0)pitch=Math.asin(22/norm(sub(rr,base)))-arg(sub(rr,base));
  let oy=-rot(base,pitch)[1];
  // At the very bottom the radiused corner of P08 meets the floor before P07.
  if(rot(center08,pitch)[1]+oy<5){
   const dir=sub(rr,center08);
   pitch=Math.asin((22-5)/norm(dir))-arg(dir);
   oy=5-rot(center08,pitch)[1];
  }
  const offset=-488;
  // P20, P21, P22 and P23 are attached to their respective side frames.
  // The two rigid halves slide symmetrically; no part changes size.
  const inset=withCar?175:Math.max(0,Math.min(1,fold))*400;
  const world=a=>plus(rot(a,pitch),[offset,oy]);
  const w=world(c),rw=world(rr),dx=world([0,60]),dy=world([-39,100]);
  raiz.rotation.z=pitch;raiz.position.set(offset,oy,0);
  for(let j=0;j<2;j++){
   const h=levels[j];
   h.side.position.z=(j?1:-1)*inset;
   rigid(h.armA,A,A,angle1);rigid(h.armB,B,b,angle2);
   rigid(h.shoe,C,c,asCAD?0:-pitch-Math.asin(.0244159459));
   rigid(h.roll,R,rr,-(rw[0]-200)/22-pitch);
   h.tube.position.x=run;
   const z=949.65-j*1900;
   const spin=asCAD?0:-2*Math.PI*run/(25.4/6);
   h.rod.rotation.x=spin;
   h.rod.position.set(0,60-60*Math.cos(spin)+z*Math.sin(spin),z-z*Math.cos(spin)-60*Math.sin(spin));
   const twist=asCAD?0:spin*2.25;
   rigid(h.shaft,[-39,100],[-39,100],twist);
   if(!j){
    plane.normal.set(.43*Math.sin(pitch),-.43*Math.cos(pitch),-1).normalize();
    plane.constant=-plane.normal.dot(new T.Vector3(dx[0],dx[1],949.65-inset))-2;
    lista[1].material=open?cut:pintura;
    lista[2].material=open?nutCut:bronce;
   }
  }
  frame={x:w[0],height:w[1]+40,roll:rw,gear:dy,dy:dx,c:c,run,pitch,armA:angle1,armB:angle2,far:950-inset};
  return frame;
 }
 function pivotear(angulo){
  for(const h of levels)rigid(h.shoe,C,frame.c,angulo-frame.pitch-Math.asin(.0244159459));
 }
 return {root:raiz,parts:lista,mover,levels,pivotear,get frame(){return frame}};
}


function estudio(T,canvas,dark,film){
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:film,powerPreference:'high-performance'});
 const advanced=r.capabilities.isWebGL2&&r.extensions.has('EXT_color_buffer_float');
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
 r.toneMappingExposure=.90;r.localClippingEnabled=true;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,15,42000);
 scene.background=new T.Color(dark?0x454d59:0xc8cfd6);
 scene.fog=new T.FogExp2(scene.background,0.000029);
 // Large area lights, reflector cards and a studio cyclorama, baked into a high dynamic range environment.
 const W=768,H=W/2,buf=new Float32Array(W*H*4);
 const cards=[
  [-.62,.74,.28,.82,.225,3.7],[.03,.44,-.93,.85,.135,4.0],[.78,.48,.42,.125,.5,3.2],
  [-.94,.075,-.23,.38,.086,2.1],[.25,.20,.96,.31,.085,1.55],[.04,.96,-.17,.45,.32,1.7]
 ].map(([x,y,z,a,b,p])=>{
  const n=new T.Vector3(x,y,z).normalize(),u=new T.Vector3(-z,0,x).normalize(),v=n.clone().cross(u);
  return {n,u,v,a,b,p};
 });
 const vec=new T.Vector3();
 for(let j=0;j<H;j++){
  const phi=Math.PI*(j/H-.5),y=Math.sin(phi);
  for(let i=0;i<W;i++){
   const theta=2*Math.PI*(i/W-.5),offset=(j*W+i)*4;
   vec.set(Math.cos(theta)*Math.cos(phi),y,Math.sin(theta)*Math.cos(phi));
   let val=y<0?.10-.19*y:.12+.22*y;
   for(const {n,u,v,a,b,p} of cards){
    let d=n.dot(vec);if(d<=.35)continue;
    let q=Math.max(Math.abs(u.dot(vec)/(d*a)),Math.abs(v.dot(vec)/(d*b)));
    val+=p*Math.max(0,Math.min(1,(1.04-q)*11));
   }
   buf.set([val*.95,val,val*1.065,1],offset);
  }
 }
 const tex=new T.DataTexture(buf,W,H,T.RGBAFormat,T.FloatType);
 tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
 const pm=new T.PMREMGenerator(r);
 scene.environment=pm.fromEquirectangular(tex).texture;tex.dispose();pm.dispose();
 const key=new T.DirectionalLight(0xfff5e6,2.32);
 key.position.set(-1750,4600,2400);key.castShadow=true;
 const size=film?4096:2048;
 key.shadow.mapSize.set(size,size);key.shadow.normalBias=.64;key.shadow.bias=-.00009;
 Object.assign(key.shadow.camera,{left:-1640,right:1640,top:1640,bottom:-1640,near:330,far:11000});key.shadow.camera.updateProjectionMatrix();
 scene.add(key,key.target);
 const rim=new T.DirectionalLight(0xd6e5ff,.95);rim.position.set(1200,1350,-2100);scene.add(rim);
 const blue=new T.DirectionalLight(0xf9fcff,.48);blue.position.set(1200,430,200);scene.add(blue);
 // Subtle variation of the epoxy floor in world space.
 const ftex=document.createElement('canvas');ftex.width=ftex.height=1024;
 const fcx=ftex.getContext('2d'),im=fcx.createImageData(1024,1024);
 let seed=349678;
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let i=0;i<im.data.length;i+=4){
  const v=219+33*(rand()+rand()-1)-(rand()<.004?rand()*75:0);
  im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;
 }
 fcx.putImageData(im,0,0);
 for(let i=0;i<340;i++){
  fcx.strokeStyle='rgba(80,84,88,0.11)';fcx.lineWidth=rand()*1.1;
  let x=rand()*1024,y=rand()*1024;
  fcx.beginPath();fcx.moveTo(x,y);fcx.lineTo(x+rand()*42-21,y+rand()*24-12);fcx.stroke();
 }
 const grain=new T.CanvasTexture(ftex);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(124,124);grain.anisotropy=4;
 const floorM=new T.MeshStandardMaterial({map:grain,color:dark?0x4c525b:0x818991,roughness:.78,metalness:.045});
 if(advanced)floorM.onBeforeCompile=shader=>{
  let chunk=T.ShaderChunk.shadowmap_pars_fragment;
  chunk=chunk.replace('if ( frustumTest ) {',`
   vec3 sx=dFdx(shadowCoord.xyz),sy=dFdy(shadowCoord.xyz);
   float det=sx.x*sy.y-sy.x*sx.y;
   vec2 slope=vec2(sx.z*sy.y-sy.z*sx.y,sy.z*sx.x-sx.z*sy.x)/det;
   if(frustumTest){
    float a=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 uv=vec2(cos(a),sin(a));
    mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
    float oc=0.;
    for(int j=0;j<N_FLOOR;j++){
     uv=turn*uv;
     float rad=(float(j)+.33)/float(N_FLOOR);
     vec2 off=uv*(.00015+.022*rad*rad);
     float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+off));
     float dz=shadowCoord.z+dot(off,slope)-d;
     if(dz>.00008){
      float sigma=clamp(.32*dz,.00046,.009);
      oc+=.022*rad*length(off)*exp(-.5*dot(off,off)/(sigma*sigma))/(sigma*sigma);
     }
    }
    return max(.015,1.-2.*oc/float(N_FLOOR));
   }
   if(frustumTest){`.replaceAll('N_FLOOR',film?'84':'32'));
  shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',chunk)
   .replace('#include <opaque_fragment>',`
   float broad=length(vViewPosition.xz);
   outgoingLight*=.77+.24*smoothstep(1100.,6200.,broad);
   #include <opaque_fragment>`);
 };
 const floor=new T.Mesh(new T.PlaneGeometry(110000,110000),floorM);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.position.y=-.17;scene.add(floor);
 const darks=document.createElement('canvas');darks.width=darks.height=128;
 const cx=darks.getContext('2d'),gr=cx.createRadialGradient(64,64,0,64,64,64);
 for(const [q,a] of [[0,1],[.27,.62],[.7,.14],[1,0]])gr.addColorStop(q,'rgba(255,255,255,'+a+')');
 cx.fillStyle=gr;cx.fillRect(0,0,128,128);
 const falloff=new T.CanvasTexture(darks),shadows=[];
 function soft(){
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x091021,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,map:falloff}));
  m.rotation.x=-Math.PI/2;scene.add(m);shadows.push(m);
 }
 for(let i=0;i<14;i++)soft();
 function ambient(frame,auto){
  const {x,height,roll,far}=frame;
  let k=0;
  function shade(xx,z,ww,hh,o){const m=shadows[k++];m.scale.set(ww,hh,1);m.position.set(xx,.05,z);m.material.opacity=o;m.visible=o>.002}
  shade(auto?auto.x:x,0,auto?6000:2540,auto?3500:far*2+1110,auto?.86:.31);
  shade(-513,0,410,far*2+1050,.105);
  for(const sign of [-1,1]){
   shade(-506,far*sign,297,290,.84);
   shade(roll[0],far*sign,186,185,.79);
   shade((roll[0]-510)/2,far*sign,1820,330,.38);
   shade(x,far*sign,1010,540,.13*(1-(height-200)/700));
   for(const dir of [0,1]){
    const a=auto?.axle[dir];
    shade(a?.x??0,sign*(a?.z??0),518,447,a?.76*Math.exp(-a.drop*.012):0);
   }
  }
 }
 let target,quad,post,cam2,uni;
 if(advanced){
  target=new T.WebGLRenderTarget(64,64,{type:T.HalfFloatType,depthBuffer:true,depthTexture:new T.DepthTexture(64,64),samples:Math.min(4,r.capabilities.maxSamples)});
  uni={image:{value:target.texture},depthMap:{value:target.depthTexture},nearZ:{value:cam.near},farZ:{value:cam.far},ratio:{value:1},zoomK:{value:1},texel:{value:new T.Vector2()}};
  const m=new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`
 varying vec2 st;
 uniform sampler2D image,depthMap;
 uniform float nearZ,farZ,ratio,zoomK;
 uniform vec2 texel;
 vec3 pointAt(vec2 uv){
  float d=texture2D(depthMap,uv).x;
  float z=nearZ*farZ/((nearZ-farZ)*d+farZ);
  return vec3((uv-.5)*vec2(ratio,1.)*zoomK*z,-z);
 }
 void main(){
  vec3 c=texture2D(image,st).rgb;
  vec3 o=pointAt(st);
  vec3 a=pointAt(st+vec2(texel.x,0.))-o,b=o-pointAt(st-vec2(texel.x,0.));
  vec3 u=pointAt(st+vec2(0.,texel.y))-o,v=o-pointAt(st-vec2(0.,texel.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(u.z)<abs(v.z)?u:v));
  float angle=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float occ=0.;
  float radius=clamp(-o.z*.036,14.,130.);
  vec2 k=vec2(cos(angle),sin(angle));
  mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
  for(int j=0;j<SAMPLES;j++){
   float d=(float(j)+.65)/float(SAMPLES);
   k=turn*k;
   vec2 stepUV=k*(d*d*radius/(-o.z*zoomK)+texel.y*1.5)/vec2(ratio,1.);
   vec3 dv=pointAt(st+stepUV)-o;
   float len=max(length(dv),.006);
   occ+=max(0.,dot(n,dv)/len-.08)*max(0.,1.-len/radius);
  }
  c*=max(.28,1.-occ*(2.55/float(SAMPLES)));
  c*=1.-.29*dot(st-.5,st-.5);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,defines:{SAMPLES:film?40:18}});
  post=new T.Scene();cam2=new T.OrthographicCamera(-1,1,1,-1,0,2);
  quad=new T.Mesh(new T.PlaneGeometry(2,2),m);quad.frustumCulled=false;post.add(quad);
 }
 let big=false;
 function draw(auto=false){
  if(auto!==big){
   const a=auto?3860:1640;
   Object.assign(key.shadow.camera,{left:-a,right:a,top:a,bottom:-a});key.shadow.camera.updateProjectionMatrix();big=auto;
  }
  if(!advanced){r.render(scene,cam);return}
  uni.ratio.value=cam.aspect;uni.zoomK.value=2*Math.tan(cam.fov*Math.PI/360);
  r.setRenderTarget(target);r.render(scene,cam);r.setRenderTarget(null);r.render(post,cam2);
 }
 function sizeTo(w,h){
  r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  if(advanced){target.setSize(w,h);uni.texel.value.set(1/w,1/h)}
 }
 return {scene,cam,r,draw,sizeTo,ambient,advanced};
}


async function displayLift(T,data,canvas,night=false,film=false){
 const model=await ensamblar(T,data),env=estudio(T,canvas,night,film);
 const {cam,scene}=env;
 scene.add(model.root);
 const rest=model.mover(0).height;
 // Keep the car to scale while the lower end of the stroke passes under it.
 const radius=322*1.15,halfBase=1310*1.15,bodyBottom=170*1.15,nearAxle=795,track=990;
 let lo=0,hi=1;
 for(let i=0;i<22;i++){
  const mid=(lo+hi)/2;
  if(model.mover(mid).height<bodyBottom)lo=mid;else hi=mid;
 }
 const contactX=model.mover(hi).x;
 let vehicle,body,wheels=[];
 function addCar(){
  vehicle=new T.Group();
  body=carroceria(T);body.scale.set(1.15,1.15,1.212);
  vehicle.add(body);
  const w=rueda(T);
  for(const f of [-1,1])for(const z of [-1,1]){
   const g=w.clone();g.scale.set(1.15,1.15,1.12);g.rotation.order='ZYX';g.rotation.y=z>0?0:Math.PI;
   g.position.set(f*halfBase,radius,z*track);
   g.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;}});
   vehicle.add(g);wheels.push(g);
  }
  scene.add(vehicle);
 }
 function placeCar(f,axis,pivot){
  // P14 and the car share a hinge. The planar contact equation for the
  // wheel on the opposite axle determines the angle at each height.
  const sign=axis==='trasero'?-1:1,offset=sign*nearAxle;
  const over=Math.max(0,f.height-bodyBottom);
  const d=halfBase+nearAxle,c=radius-bodyBottom+40;
  const theta=over>0?sign*pivot*(Math.atan2(c,d)+Math.asin((over-c)/Math.hypot(c,d))):0;
  const sn=Math.sin(theta),cs=Math.cos(theta);
  const cx=over>0?f.x:contactX,cy=bodyBottom+over-40;
  const x0=cx-offset*cs+(bodyBottom-40)*sn,y0=cy-offset*sn-(bodyBottom-40)*cs;
  model.pivotear(theta);
  vehicle.position.set(x0,y0,0);vehicle.rotation.z=theta;
  const axle=[];
  for(const wheel of wheels){
   const x=wheel.position.x;
   const lift=Math.max(0,y0+x*sn+radius*cs-radius);
   const sag=56*(1-Math.exp(-lift/56));
   wheel.position.y=radius-sag;
   const drop=Math.max(0,lift-sag*cs),worldX=x0+x*cs-wheel.position.y*sn;
   const travel=worldX-(contactX-offset+x);
   wheel.rotation.z=-theta-travel/radius;
   if(wheel.position.z>0)axle.push({x:worldX,z:track,drop});
  }
  return {x:x0-810*sn,y:y0+810*cs,angle:theta,axle};
 }
 const states={
  general:[-1.075,.437,3110,43,182,0],
  lateral:[-.065,.123,1620,12,235,931],
  motor:[-.46,.29,735,-291,123,930],
  apoyo:[.47,.27,843,0,0,950],
  auto:[.32,.116,6210,0,858,0],
  portatil:[-.72,.95,3790,45,66,0],
  cad:[-.88,.512,3450,0,245,0]
 };
 function pose(t,view,v=null,params={}){
  const car=view==='auto',clip=view==='motor',cad=view==='cad',portable=view==='portatil';
  if(car&&!vehicle)addCar();
  const f=model.mover(t,car,clip,cad,portable?params.fold:0);
  if(vehicle)vehicle.visible=car;
  const carPose=car?placeCar(f,params.axis,params.pivot??1):null;
  if(car)f.car=carPose;
  env.ambient(f,carPose);
  let [a,e,d,x,h,z]=v||states[view];
  if(!v){
   if(view==='apoyo'){x+=f.x;h+=f.height-63}
   if(car){x=carPose.x;h=carPose.y+30}
   if(view==='lateral'){x+=f.x*.73;h+=.32*(f.height-380)}
   if(view==='general'||view==='cad'){x+=f.x*.56;h+=.27*(f.height-380)}
   if(clip){x-=t*65;h+=18*t}
   if(portable){
    h+=(f.height-135)*.42;x+=(f.x-102)*.35;
    if(cam.aspect<1.12){a=-.14;e=1.05;d=3650*Math.max(1.3,.92/cam.aspect)}
    else d*=Math.max(1.05,1.54/cam.aspect);
    if(cam.aspect>1.12&&canvas?.clientHeight<370){h+=130;d*=1.10}
   }else if(view==='general' && cam.aspect<1.12){
    const mix=Math.min(1,(1.12-cam.aspect)/.47);
    a+=.85*mix;e+=.54*mix;
    d*=Math.max(1.30, (1.65-.55*mix)/cam.aspect);
    h+=54*mix;
   }else d*=Math.max(1.06,1.63/cam.aspect);
   if(cam.aspect>2.4)d*=1.07;
   if(car&&canvas?.clientHeight<300&&cam.aspect>1.6){h+=110;d*=1.045}
  }
  a+=params.yaw||0;e+=params.elev||0;d*=params.zoom||1;
  x+=params.px||0;h+=params.py||0;z+=params.pz||0;
  e=Math.max(.022,Math.min(1.565,e));
  cam.position.set(x+Math.sin(a)*d*Math.cos(e),h+d*Math.sin(e),z+Math.cos(a)*d*Math.cos(e));
  cam.lookAt(x,h,z);
  env.draw(car);
  return [a,e,d,x,h,z];
 }
 return {pose,model,env,rest,states};
}


(async function(){
 const id=s=>document.getElementById(s),canvas=id('model'),stage=id('stage'),play=id('playback'),pos=id('position'),amount=id('amount'),movie=id('movie'),video=movie.querySelector('video');
 const buttons=Array.from(document.querySelectorAll('[data-mode]'));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const zero=()=>({yaw:0,elev:0,zoom:1,px:0,py:0,pz:0});
 const caption={general:'',lateral:'Brazos P09 y P10 con rodillo P13',motor:'Husillo P04 y tuerca P05 en corte',apoyo:'Apoyo pivotante P14',auto:'Auto de referencia',portatil:'Ancho de los laterales'};
 let view='general',mode=reduce?'paused':'cycle',direction=1,t=.62,last=0,speed=1,camera=zero(),dirty=true,pose,viewer,canRender=true,raf=0;
 const axisButtons=Array.from(document.querySelectorAll('[data-axle]'));
 let axis='delantero',pivot=1,lower=0;
 const portable=()=>view==='portatil',targetAngle=()=>+id('pivot').checked;
 const touch=new Map();
 let pointerTravel=0,dragOrigin=null,scale=1,lowCount=0,skipTime=0;
 const share=id('share'),sharing=id('sharing'),link=id('link');
 share.hidden=!['http:','https:'].includes(location.protocol);
 share.onclick=()=>{
  const hash=new URLSearchParams({vista:view,recorrido:String(Math.round(t*1000)),mov:mode==='paused'?'0':String(direction),vel:String(speed)});
  if(view==='auto'){hash.set('eje',axis);hash.set('pivote',String(targetAngle()))}
  if(portable()){hash.set('altura',String(Math.round(lower*1000)));hash.set('ciclo',mode==='cycle'?'1':'0')}
  for(const key in camera)hash.set(key,String(+camera[key].toFixed(4)));
  const url=new URL(location.href);url.hash=hash.toString();link.value=url.href;
  id('copied').textContent='';sharing.showModal();link.select();
 };
 id('closeLink').onclick=()=>sharing.close();
 sharing.onclose=()=>{last=0;invalidate()};
 id('copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(link.value);id('copied').textContent='Enlace copiado.'}
  catch{link.focus();link.select();id('copied').textContent='Copiá el enlace seleccionado.'}
 };
 function restore(){
  const h=new URLSearchParams(location.hash.slice(1));
  const b=buttons.find(b=>b.dataset.mode===h.get('vista'));if(!b)return;
  b.click();
  const num=(key,lo,hi,def)=>h.has(key)&&Number.isFinite(+h.get(key))?clamp(+h.get(key),lo,hi):def;
  t=num('recorrido',0,1000,620)/1000;
  if(view==='auto'){
   setAxis(h.get('eje')==='trasero'?'trasero':'delantero');
   id('pivot').checked=h.get('pivote')!=='0';pivot=targetAngle();
  }
  if(portable()){lower=num('altura',0,1000,0)/1000;if(lower>0)t=1;recenter()}
  const dir=num('mov',-1,1,1);direction=dir<0?-1:1;
  const rate=num('vel',.25,2,1);speed=[.25,.5,1,2].includes(rate)?rate:1;id('speed').value=speed;
  for(const key of ['px','py','pz'])camera[key]=num(key,-5000,5000,0);
  camera.yaw=num('yaw',-1e4,1e4,0);camera.elev=num('elev',-1,1.46,0);camera.zoom=num('zoom',.18,2.4,1);
  skipTime=0;setMode(!dir||reduce?'paused':portable()&&h.get('ciclo')==='0'?(dir>0?'up':'down'):'cycle');
 }
 if(!document.fullscreenEnabled)id('fullscreen').hidden=true;
 id('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await id('viewer').requestFullscreen()}catch{ id('fullscreen').hidden=true }
 };
 document.addEventListener('fullscreenchange',()=>{
  const f=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';
  id('fullscreen').title=f;id('fullscreen').setAttribute('aria-label',f);
 });
 function beginMovie(){
  if(movie.showModal){movie.showModal();video.play().catch(()=>{});}
  else location.href='/elevador/assets/elevador.mp4';
 }
 id('openVideo').onclick=beginMovie;
 id('closeVideo').onclick=()=>movie.close();
 movie.addEventListener('close',()=>{video.pause();last=0;invalidate()});
 movie.addEventListener('click',e=>{if(e.target===movie)movie.close()});
 const fallback=msg=>{
  canRender=false;id('loader').hidden=false;id('loadingText').textContent=msg;id('alternative').hidden=false;
  document.querySelectorAll('#controls button,#controls input,#controls select,#carSettings button,#carSettings input').forEach(s=>s.disabled=true);
 };
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('Se interrumpió la vista 3D. Podés seguir viendo el video.')});
 canvas.addEventListener('webglcontextrestored',()=>location.reload());
 function setMode(state){
  mode=state;
  const paused=state==='paused',label=paused?'Reproducir ciclo':'Pausar';
  play.querySelector('use').setAttribute('href',paused?'#play':'#pause');
  play.setAttribute('aria-label',label);play.title=label;
  id('up').setAttribute('aria-pressed',state==='up');
  id('down').setAttribute('aria-pressed',state==='down');
  last=0;invalidate();
 }
 function invalidate(){
  dirty=true;
  if(!raf&&canRender&&viewer)raf=requestAnimationFrame(loop);
 }
 function refresh(){
  pos.value=Math.round(t*1000);
  const v=(t*100).toFixed(1);
  pos.style.setProperty('--travel',v+'%');
  amount.value=Math.round(100*t)+' %';pos.setAttribute('aria-valuetext',amount.value);
  id('down').disabled=t<.00001;id('up').disabled=t>.99999;
 }
 function draw(){
  pose=viewer.pose(portable()?lower:t,view,null,{...camera,axis,pivot,fold:portable()?1-t:0});
  refresh();dirty=false;
 }
 function step(x,dir,tick){
  const phase=clamp(Math.acos(clamp(1-2*x,-1,1))/Math.PI+dir*tick,0,1);
  return .5-.5*Math.cos(phase*Math.PI);
 }
 function loop(stamp){
  raf=0;if(!canRender||movie.open||sharing.open||document.hidden)return;
  const lag=last?stamp-last:0,dt=Math.min(100,lag)/1000;last=stamp;
  if(view==='auto'&&pivot!==targetAngle()){
   pivot=reduce?targetAngle():step(pivot,targetAngle()?1:-1,dt/.66);dirty=true;
  }
  if(mode!=='paused'){
   if(lag>60&&lag<350)lowCount++;else lowCount=Math.max(0,lowCount-1);
   if(lowCount>=12&&scale>.58){scale*=.8;lowCount=0;resize()}
   if(skipTime>0)skipTime-=dt*speed;
   else if(portable()&&lower>0){
    lower=step(lower,-1,speed*dt/2.6);dirty=true;
    if(lower===0){skipTime=.25;id('caption').textContent=caption.portatil}
   }else{
    t=step(t,direction,speed*dt/(portable()?3.1:5.65));
    if((t>=1&&direction===1)||(t<=0&&direction===-1)){
     direction*=-1;if(mode==='cycle')skipTime=.75;else setMode('paused');
    }
    dirty=true;
   }
  }
  if(dirty)draw();
  if((mode!=='paused'||view==='auto'&&pivot!==targetAngle())&&!raf)raf=requestAnimationFrame(loop);
 }
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||!viewer)return;
  const fine=matchMedia('(pointer:fine)').matches;
  const px=Math.min(devicePixelRatio||1,2,Math.sqrt((fine?2250000:1120000)/(w*h)))*scale;
  const W=Math.max(1,Math.round(px*w)),H=Math.max(1,Math.round(px*h));
  if(canvas.width!==W||canvas.height!==H)viewer.env.sizeTo(W,H);
  invalidate();
 }
 function requestMove(which){
  skipTime=0;direction=which;setMode(which>0?'up':'down');
 }
 id('up').onclick=()=>requestMove(1);
 id('down').onclick=()=>requestMove(-1);
 play.onclick=()=>{
  if(t>=1)direction=-1;else if(t<=0)direction=1;
  skipTime=0;setMode(mode==='paused'?'cycle':'paused');
 };
 id('speed').onchange=e=>speed=Number(e.target.value);
 pos.oninput=()=>{
  if(portable()){lower=0;id('caption').textContent=caption.portatil}
  t=Number(pos.value)/1000;setMode('paused');refresh();
 };
 const hideHint=()=>id('hint').style.opacity='0';
 function recenter(){camera=zero();id('caption').textContent=portable()&&lower>0?'Descenso previo al cierre':caption[view];invalidate()}
 id('recenter').onclick=recenter;
 function setAxis(next){
  axis=next;
  axisButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.axle===axis)));
  invalidate();
 }
 axisButtons.forEach(b=>b.onclick=()=>setAxis(b.dataset.axle));
 id('pivot').onchange=invalidate;
 function updateControls(){
  const fold=portable();
  id('carSettings').hidden=view!=='auto';
  id('down').querySelector('span').textContent=fold?'Compactar':'Bajar';
  id('up').querySelector('span').textContent=fold?'Abrir':'Subir';
  id('down').querySelector('use').setAttribute('href',fold?'#inward':'#arrow');
  id('up').querySelector('use').setAttribute('href',fold?'#outward':'#arrow');
  document.querySelector('label[for="position"]').textContent=fold?'Apertura':'Recorrido';
  pos.setAttribute('aria-label',fold?'Apertura de los laterales':'Posición del elevador');
 }
 for(const b of buttons)b.onclick=()=>{
  const before=portable();
  view=b.dataset.mode;buttons.forEach(k=>k.setAttribute('aria-pressed',k===b));
  if(!before&&portable()){
   lower=reduce?0:t;t=1;direction=-1;skipTime=0;
   setMode(reduce?'paused':'down');
  }else if(before&&!portable()){
   t=lower;lower=0;direction=1;skipTime=0;setMode('paused');
  }
  if(view==='auto')pivot=targetAngle();
  updateControls();
  recenter();if(view!=='general')hideHint();
 };
 function zoom(f){camera.zoom=clamp(camera.zoom*f,.18,2.4);hideHint();invalidate()}
 id('plusZoom').onclick=()=>zoom(.80);id('minusZoom').onclick=()=>zoom(1.25);
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.035:.0012),-.36,.36)))},{passive:false});
 canvas.oncontextmenu=e=>e.preventDefault();
 const xy=e=>({x:e.clientX,y:e.clientY});
 function separation(){
  const [a,b]=[...touch.values()];return Math.max(10,Math.hypot(b.x-a.x,b.y-a.y));
 }
 function pan(dx,dy){
  if(!pose)return;
  const a=pose[0],s=.59*pose[2]/canvas.clientHeight;
  camera.px-=dx*s*Math.cos(a);camera.pz+=dx*s*Math.sin(a);camera.py+=dy*s;invalidate();
 }
 function rotate(x,y){camera.yaw+=x;camera.elev=clamp(camera.elev+y,-1,1.46);invalidate()}
 canvas.onpointerdown=e=>{
  if(!viewer)return;
  canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,xy(e));
  if(touch.size===1){dragOrigin=xy(e);pointerTravel=0}else pointerTravel=100;
 };
 canvas.onpointermove=e=>{
  const old=touch.get(e.pointerId);if(!old)return;
  const count=touch.size,dist=count===2?separation():0;touch.set(e.pointerId,xy(e));
  let dx=e.clientX-old.x,dy=e.clientY-old.y;
  pointerTravel+=Math.abs(dx)+Math.abs(dy);if(pointerTravel<3)return;hideHint();
  if(count===2){zoom(dist/separation());pan(dx/2,dy/2)}
  else if(count===1){
   if((e.buttons&2)||e.shiftKey)pan(dx,dy);
   else rotate(-dx*.0075,dy*.0065);
  }
 };
 function selectPart(e){
  if(view==='auto'||!viewer)return;
  const box=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2),viewer.env.cam);
  const pick=ray.intersectObjects(viewer.model.parts,false)[0];
  const labels={P04:'Varilla roscada',P05:'Tuerca',P06:'Tubo inferior',P07:'Placa del reductor',P08:'Soporte con ojal',P09:'Brazo delantero',P10:'Brazo trasero',P12:'Placa del rodillo',P13:'Rodillo doble',P14:'Apoyo pivotante',P15:'Refuerzo de placa',P18:'Placa de vinculación',P19:'Conector',P20:'Travesaño perforado',P21:'Travesaño',P22:'Tubo de transmisión fijo',P23:'Tubo de transmisión ajustable'};
  let txt=caption[view];
  if(pick){
   const n=pick.object.name,q=n.slice(0,3);
   txt=labels[q]?q+' · '+labels[q]:n.startsWith('hex bolt')?'Bulón hexagonal':n.startsWith('hex')?'Tuerca hexagonal':n.startsWith('040-')?'Eje del reductor':'Caja reductora';
  }
  id('caption').textContent=txt;
 }
 canvas.onpointerup=e=>{if(pointerTravel<6&&touch.size===1&&dragOrigin)selectPart(e);touch.delete(e.pointerId)};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>touch.delete(e.pointerId);
 canvas.onkeydown=e=>{
  const actions={'ArrowLeft':()=>rotate(.1,0),'ArrowRight':()=>rotate(-.1,0),'ArrowDown':()=>rotate(0,-.08),'ArrowUp':()=>rotate(0,.08),'+':()=>zoom(.85),'-':()=>zoom(1.18),'Home':recenter,' ':()=>play.click()};
  if(actions[e.key]){e.preventDefault();actions[e.key]();hideHint()}
 };
 try {
  viewer=await displayLift(THREE,CAD_DATA,canvas);
  resize();setMode(mode);restore();draw();id('loader').hidden=true;
  window.addEventListener('hashchange',restore);
  new ResizeObserver(resize).observe(stage);
  document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)invalidate()});
 }catch(e){
  console.error(e);
  fallback('Este dispositivo no pudo iniciar la vista 3D. Probá con un navegador actualizado y aceleración gráfica.');
 }
})();
