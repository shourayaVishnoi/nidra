function DSP(){
  // Every sound is computed here from noise and sine waves, then folded so that its end meets its start.
  const TAU=Math.PI*2,F=n=>new Float32Array(n);
  let seed=1,sr=32000,n=0,x=0;
  const R=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
  const W=()=>R()*2-1,U=(a,b)=>a+(b-a)*R();
  const NOISE={
    white:m=>{const a=F(m);for(let i=0;i<m;i++)a[i]=W()*.5;return a},
    pink:m=>{const a=F(m);let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
      for(let i=0;i<m;i++){const w=W();b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;
        a[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}return a},
    brown:m=>{const a=F(m);let b=0;for(let i=0;i<m;i++){b=(b+.02*W())/1.005;a[i]=b*2}return a}
  };
  function bq(a,type,f,q=.707,g=0){
    const w=TAU*Math.min(f,sr*.48)/sr,c=Math.cos(w),s=Math.sin(w),al=s/(2*q),A=Math.pow(10,g/40);let b0,b1,b2,a0,a1,a2;
    if(type=='lp'){b1=1-c;b0=b2=b1/2;a0=1+al;a1=-2*c;a2=1-al}
    else if(type=='hp'){b1=-(1+c);b0=b2=-b1/2;a0=1+al;a1=-2*c;a2=1-al}
    else if(type=='bp'){b0=al;b1=0;b2=-al;a0=1+al;a1=-2*c;a2=1-al}
    else if(type=='pk'){b0=1+al*A;b1=-2*c;b2=1-al*A;a0=1+al/A;a1=b1;a2=1-al/A}
    else{const k=2*Math.sqrt(A)*al;b0=A*((A+1)+(A-1)*c+k);b1=-2*A*((A-1)+(A+1)*c);b2=A*((A+1)+(A-1)*c-k);a0=(A+1)-(A-1)*c+k;a1=2*((A-1)-(A+1)*c);a2=(A+1)-(A-1)*c-k}
    b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;let x1=0,x2=0,y1=0,y2=0;
    for(let i=0;i<a.length;i++){const v=a[i],y=b0*v+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=v;y2=y1;y1=y;a[i]=y}
    return a}
  const fold=a=>{const o=a.slice(0,n);for(let i=0;i<x;i++){const p=i/x*Math.PI/2;o[i]=a[i]*Math.sin(p)+a[n+i]*Math.cos(p)}return o};
  const raw=(kind,fs)=>{const a=NOISE[kind](n+x);for(const f of fs)bq(a,...f);return a};
  const bed=(kind,...fs)=>fold(raw(kind,fs));
  // a smooth wandering curve from 0 to 1 that returns to where it began
  const slow=step=>{const k=Math.max(3,Math.round(n/sr/step)),p=Array.from({length:k},R),a=F(n);
    for(let i=0;i<n;i++){const v=i/n*k,j=v|0;let t=v-j;t=t*t*(3-2*t);a[i]=p[j%k]+(p[(j+1)%k]-p[j%k])*t}return a};
  const mod=(a,m,lo,hi,pw=1)=>{for(let i=0;i<a.length;i++)a[i]*=lo+(hi-lo)*Math.pow(m[i%n],pw);return a};
  const add=(a,b,g=1)=>{for(let i=0;i<n;i++)a[i]+=b[i]*g;return a};
  // two related but not identical channels: wide, never hollow
  const wide=(kind,...fs)=>{const m=bed(kind,...fs),l=bed(kind,...fs),r=bed(kind,...fs);for(let i=0;i<n;i++){l[i]=.72*m[i]+.69*l[i];r[i]=.72*m[i]+.69*r[i]}return[l,r]};
  const both=(p,q,g=1)=>{add(p[0],q[0],g);add(p[1],q[1],g);return p};
  const each=(p,fn)=>{fn(p[0],0);fn(p[1],1);return p};
  const blank=()=>[F(n),F(n)];
  const put=(p,t,len,pan,fn)=>{const s=Math.floor(t*sr),m=Math.floor(len*sr),gl=Math.cos(pan*Math.PI/2),gr=Math.sin(pan*Math.PI/2);
    for(let k=0;k<m;k++){const v=fn(k/sr),i=(((s+k)%n)+n)%n;p[0][i]+=v*gl;p[1][i]+=v*gr}};
  function verb(p,wet,fb,damp=.35){
    const z=sr/44100;p.forEach((a,c)=>{const ds=[1557,1617,1491,1422].map(d=>Math.floor((d+c*23)*z*1.6)),B=ds.map(F),ix=[0,0,0,0],lp=[0,0,0,0],ap=[225,556].map(d=>F(Math.floor((d+c*23)*z))),ai=[0,0],dry=a.slice();
      for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){let o=0;
        for(let k=0;k<4;k++){const b=B[k],y=b[ix[k]];lp[k]=y*(1-damp)+lp[k]*damp;b[ix[k]]=dry[i]*.2+lp[k]*fb;if(++ix[k]>=b.length)ix[k]=0;o+=y}
        for(let k=0;k<2;k++){const b=ap[k],y=b[ai[k]];b[ai[k]]=o+y*.5;o=y-o*.5;if(++ai[k]>=b.length)ai[k]=0}
        if(pass)a[i]=dry[i]*(1-wet*.5)+o*wet}});return p}
  // bring every sound to a similar loudness, judged on its louder moments
  function finish(p,trim=0){
    const en=p.map(a=>{let v=1e-12;for(let i=0;i<n;i+=3)v+=a[i]*a[i];return v}),mid=(en[0]+en[1])/2;p.forEach((a,c)=>{const g=Math.max(.6,Math.min(1.6,Math.sqrt(mid/en[c])));for(let i=0;i<n;i++)a[i]*=g});
    const bl=Math.floor(sr*.4),w=p.map(a=>bq(bq(a.slice(),'hp',90,.6),'hs',1600,.7,4)),e=[];
    for(let s=0;s+bl<=n;s+=bl){let v=0;for(const a of w)for(let i=s;i<s+bl;i+=2)v+=a[i]*a[i];e.push(v/bl)}
    e.sort((a,b)=>b-a);const k=Math.max(2,Math.ceil(e.length*.12));let m=0;for(let i=0;i<k;i++)m+=e[i]/k;
    let g=Math.pow(10,(-25+trim)/20)/Math.sqrt(m+1e-12),pw=0;for(const a of p)for(let i=0;i<n;i+=3)pw+=a[i]*a[i]*3;
    g=Math.min(g,.2/Math.sqrt(pw/n/2+1e-12));
    for(const a of p)for(let i=0;i<n;i++){const v=a[i]*g;a[i]=Math.abs(v)<.5?v:Math.sign(v)*(.5+.42*Math.tanh((Math.abs(v)-.5)/.42))}
    return p}
  const lerp=(a,b,t)=>a+(b-a)*t,clamp01=t=>Math.max(0,Math.min(1,t));
  const lay=(p,t,o,pan,g)=>{const s=Math.floor(t*sr),l=g*Math.cos(pan*Math.PI/2),r=g*Math.sin(pan*Math.PI/2);for(let i=0;i<o.length;i++){const j=(s+i)%n;p[0][j]+=o[i]*l;p[1][j]+=o[i]*r}};
  // one struck note, as a mono take: [partial, level, decay, bloom]
  const strike=(kind,mul=1)=>{const K={bowl:[13,196,[[1,1,4.2,.02],[1.0032,.6,4.2,.02],[2.73,.4,2.6,.01],[2.742,.24,2.6,.01],[5.2,.13,1.2,.005],[8.4,.04,.5,.002]]],temple:[8,720,[[.5,.35,2.6,.01],[1,1,2.2,.002],[1.004,.6,2.2,.002],[2.01,.5,1.3,.001],[2.98,.28,.8,.001],[4.2,.12,.45,.001]]],gong:[26,74,Array.from({length:26},(_,i)=>{const r=1+i*.47+.21*W();return[i?r:1,(i?.75:1)/Math.pow(r,.75)*U(.5,1),8.5/Math.pow(r,.5),.03+.07*r*U(.5,1)]})]}[kind],m=Math.floor(K[0]*sr),o=F(m);
    for(const[r,g,d,bl]of K[2]){const w=TAU*K[1]*mul*r/sr,h=R()*TAU;for(let i=0;i<m;i++){const t=i/sr;o[i]+=g*Math.exp(-t/d)*(1-Math.exp(-t/bl))*Math.sin(w*i+h)}}for(let i=0;i<m;i++)o[i]*=Math.min(1,(m-i)/(1.5*sr));return o};
  const drops=(p,rate,lo,hi,amp,len=.006)=>{const c=rate*n/sr;for(let k=0;k<c;k++){const a=amp*Math.pow(R(),4),f=U(lo,hi),d=len*U(.5,1.6),ph=R()*TAU;put(p,R()*n/sr,d*5,U(.08,.92),t=>a*Math.exp(-t/d)*Math.sin(ph+TAU*f*t)*(1-Math.exp(-t*4000)))}return p};
  const bell=(p,t,f,a,d,pan,parts)=>parts.forEach(([r,g,q])=>put(p,t,d*q*5,pan,u=>a*g*Math.exp(-u/(d*q))*(1-Math.exp(-u*120))*(Math.sin(TAU*f*r*u)+.6*Math.sin(TAU*(f*r+.7)*u))));
  const bird=(p,t,f,pan,a)=>{const k=2+Math.floor(R()*5),st=U(.09,.17),up=U(-.25,.35),vib=U(18,34);for(let j=0;j<k;j++){const g=f*(1+.06*W()),l=st*U(.55,.8);let ph=0;put(p,t+j*st,l,pan,u=>{const q=u/l;ph+=TAU*g*(1+up*q+.03*Math.sin(TAU*vib*u))/sr;return a*Math.pow(Math.sin(Math.PI*q),1.5)*Math.sin(ph)})}};

  const G={
    white:[44100,30,()=>finish(wide('white'))],
    pink:[44100,30,()=>finish(wide('pink'))],
    brown:[44100,34,()=>finish(wide('brown',['hp',25]))],
    green:[44100,30,()=>finish(wide('pink',['bp',520,.55],['lp',3500]))],
    grey:[44100,30,()=>finish(wide('white',['pk',3300,.8,-13],['pk',900,.6,-5],['pk',70,.6,14],['hs',9000,.7,3]))],
    deep:[32000,34,()=>finish(wide('brown',['lp',170],['lp',420],['hp',28]))],

    rain:[36000,36,()=>{const p=wide('white',['hp',700],['lp',6500,.5],['pk',2400,.6,-4]);const m=slow(5);each(p,a=>mod(a,m,.8,1.08));both(p,wide('pink',['lp',600]),.35);return finish(drops(p,260,1400,6500,.9,.003))}],
    downpour:[36000,34,()=>{const p=wide('white',['hp',250],['lp',8000,.5]);const m=slow(3.5);each(p,a=>mod(a,m,.8,1.15));both(p,wide('brown',['hp',60],['lp',900]),1.1);return finish(drops(p,420,700,4200,1,.004),1)}],
    window:[32000,38,()=>{const p=wide('pink',['lp',900],['hp',120]);each(p,a=>{for(let i=0;i<n;i++)a[i]*=.55});drops(p,34,500,1900,.9,.007);drops(p,70,1500,3600,.35,.003);return finish(verb(p,.35,.55))}],
    ocean:[32000,84,()=>{const env=F(n),T=n/sr,c=8;for(let k=0;k<c;k++){const t0=(k+U(-.16,.16))*T/c,a=U(.6,1),up=U(3,4.2),dn=U(2.2,3.2);
        for(let i=0,m=Math.floor((up+dn*5)*sr);i<m;i++){const t=i/sr,v=t<up?Math.pow(t/up,2.4):Math.exp(-(t-up)/dn);env[((Math.floor(t0*sr)+i)%n+n)%n]+=a*v}}
      const hiss=c=>{const a=NOISE.white(n+x),sh=c*Math.floor(sr*.22);let y=0,z=0;for(let i=0;i<n+x;i++){const e=Math.min(1.2,env[(i+sh)%n]),k=1-Math.exp(-TAU*(170+3800*Math.pow(e,1.6))/sr);y+=k*(a[i]-y);z+=k*(y-z);a[i]=z*(.14+e)}return fold(a)};
      const p=[hiss(0),hiss(1)],low=wide('brown',['lp',220],['hp',35]);each(low,a=>{for(let i=0;i<n;i++)a[i]*=.35+.9*Math.min(1.2,env[i])});return finish(both(p,low,.8))}],
    stream:[32000,40,()=>{const p=wide('pink',['hp',350],['lp',3200]);const m=slow(1.2);each(p,a=>mod(a,m,.28,.48));
      for(let k=0,c=95*n/sr;k<c;k++){const f=340*Math.pow(2,U(0,2.5)),d=U(.008,.035),a=.34*Math.pow(R(),2.5),r=U(.5,5);put(p,R()*n/sr,d*5,U(.1,.9),t=>a*(1-Math.exp(-t*900))*Math.exp(-t/d)*Math.sin(TAU*f*(t+r*t*t)))}return finish(verb(p,.18,.4))}],
    falls:[40000,34,()=>{const p=wide('pink',['hp',90],['pk',380,.7,5],['lp',7500,.5]);const m=slow(.7);each(p,a=>mod(a,m,.88,1.06));return finish(both(p,wide('brown',['hp',35],['lp',250]),.7))}],

    wind:[24000,76,()=>{const g=slow(7),h=slow(2.6),q=slow(11);const go=c=>{const a=NOISE.pink(n+x),o=F(n+x);let l=0,b=0,l2=0,b2=0;for(let i=0;i<n+x;i++){const j=(i+c*5000)%n,e=.65*g[j]+.35*h[j],f=2*Math.sin(Math.PI*(150+430*e*e)/sr),f2=2*Math.sin(Math.PI*(420+620*q[j]*e)/sr);
        l+=f*b;b+=f*(a[i]-l-1.1*b);l2+=f2*b2;b2+=f2*(a[i]-l2-.16*b2);o[i]=(b*1.5+l*.5)*(.12+e*e*1.1)+b2*.1*e*e*e}return fold(o)};return finish([go(0),go(1)])}],
    thunder:[22050,132,()=>{const p=blank(),T=n/sr,c=5;for(let k=0;k<c;k++){const t0=(k+U(.05,.5))*T/c,len=U(9,14),m=Math.floor(len*sr),near=U(.5,1),pan=U(.25,.75),a=NOISE.brown(m),pk=Array.from({length:7},()=>[U(0,.6)*len*Math.sqrt(R()),U(.35,1),U(.5,1.6)]);pk.push([.25,.9,1.1]);
        bq(a,'lp',90+170*near);bq(a,'hp',30);let i=0;put(p,t0,len,pan,t=>{let e=0;for(const[s,g,d]of pk)if(t>s)e+=g*(1-Math.exp(-(t-s)*7))*Math.exp(-(t-s)/d);return a[i++]*e*near*Math.min(1,(len-t)/2)})}return finish(verb(p,.5,.8,.5),-2)}],
    leaves:[36000,52,()=>{const g=slow(5),h=slow(.35);const p=wide('white',['hp',1500],['lp',5200,.5]);return finish(each(p,(a)=>{for(let i=0;i<n;i++)a[i]*=.06+Math.pow(g[i],2)*(.55+.45*h[i])}),-2)}],
    crickets:[32000,42,()=>{const p=blank(),T=n/sr;for(let c=0;c<5;c++){const f=U(3900,4700),per=T/Math.round(T/U(.42,.8)),a=U(.15,.6),pan=U(.05,.95),off=R();const gap=slow(6);for(let k=0;k<Math.round(T/per);k++){const t0=(k+off)*per;if(gap[Math.floor(t0*sr)%n]<.22)continue;for(let j=0;j<3;j++)put(p,t0+j*.034+U(0,.003),.024,pan,t=>a*Math.pow(Math.sin(Math.PI*t/.024),2)*Math.sin(TAU*f*t))}}
      const tr=slow(8);for(let i=0;i<n;i++){const t=i/sr,v=.045*(.4+tr[i])*(.5+.5*Math.sin(TAU*Math.round(38*T)/T*t))*Math.sin(TAU*Math.round(2850*T)/T*t);p[0][i]+=v;p[1][i]+=v*.7}
      return finish(both(verb(p,.35,.6),wide('pink',['lp',700]),.12),-5)}],
    frogs:[22050,58,()=>{const p=blank(),T=n/sr;for(let c=0;c<4;c++){const f=U(330,820),rate=U(22,38),pan=U(.1,.9),a=U(.25,.8);let t=R()*5;while(t<T){const k=1+Math.floor(R()*3);for(let j=0;j<k;j++){const l=U(.22,.38);put(p,t,l,pan,u=>a*Math.pow(Math.sin(Math.PI*u/l),.7)*Math.pow(.5+.5*Math.sin(TAU*rate*u),2)*(Math.sin(TAU*f*u*(1+.12*u))+.4*Math.sin(TAU*2.02*f*u)));t+=l+U(.15,.4)}t+=U(3,9)}}return finish(both(verb(p,.45,.7),wide('pink',['lp',500]),.1),-3)}],
    owl:[22050,118,()=>{const p=blank(),T=n/sr;[[.06,.3],[.31,.72],[.5,.32],[.8,.7]].forEach(([q,pan],w)=>{const f=w%2?352:388,a=w%2?.55:1;[[0,.32],[.62,.2],[.92,.2],[1.5,.85]].forEach(([s,l])=>{let ph=0;put(p,q*T+s,l,pan,u=>{const e=u/l;ph+=TAU*f*(1+.035*Math.sin(Math.PI*e))/sr;return a*Math.pow(Math.sin(Math.PI*Math.min(1,e*1.02)),.8)*(Math.sin(ph)+.12*Math.sin(2*ph)+.04*Math.sin(3*ph))})})});return finish(verb(p,.7,.84,.3),-4)}],

    fire:[32000,46,()=>{const m=slow(.16),g=slow(3);const p=wide('brown',['lp',320],['hp',45]);each(p,a=>{for(let i=0;i<n;i++)a[i]*=.5+.5*m[i]+.3*g[i]});const h=wide('pink',['hp',900],['lp',4500]);each(h,a=>mod(a,g,.05,.14));both(p,h);
      for(let k=0,c=7*n/sr;k<c;k++){const t0=R()*n/sr,j=1+Math.floor(Math.pow(R(),3)*9),pan=U(.25,.75);for(let q=0;q<j;q++){const a=.7*Math.pow(R(),3.5),f=U(900,4800),d=U(.0012,.006);put(p,t0+q*U(.008,.05),d*6,pan,t=>a*Math.exp(-t/d)*(.6*W()+.6*Math.sin(TAU*f*t)))}}return finish(verb(p,.2,.5))}],
    fan:[36000,30,()=>{const T=n/sr,q=f=>Math.round(f*T)/T,p=wide('pink',['lp',1900],['hp',70],['pk',240,1.2,5]);return finish(each(p,(a,c)=>{for(let i=0;i<n;i++){const t=i/sr;a[i]=a[i]*(1+.16*Math.sin(TAU*q(17)*t+c))+.011*Math.sin(TAU*q(100)*t)+.006*Math.sin(TAU*q(200)*t+1)}}))}],
    aircon:[32000,36,()=>{const T=n/sr,q=f=>Math.round(f*T)/T,m=slow(9),p=wide('pink',['lp',850,.6],['hp',60]);return finish(each(p,(a,c)=>{for(let i=0;i<n;i++){const t=i/sr;a[i]=a[i]*(.9+.15*m[i])+.02*Math.sin(TAU*q(100)*t+c*.4)*(.8+.2*Math.sin(TAU*q(.4)*t))+.009*Math.sin(TAU*q(150.5)*t)+.004*Math.sin(TAU*q(300)*t)}}))}],
    train:[28000,48,()=>{const T=n/sr,per=T/30,p=wide('brown',['hp',38],['lp',520]),s=slow(4);each(p,(a,c)=>{for(let i=0;i<n;i++)a[i]*=.8+.22*s[i]+.1*Math.sin(TAU*i/sr/per*.5+c*2)});both(p,wide('pink',['hp',500],['lp',2200]),.16);
      for(let k=0;k<30;k++)[[0,1],[.17,.8],[.74,.55],[.9,.45]].forEach(([o,g])=>{const a=.72*g*U(.8,1.1),f=U(82,96);put(p,k*per+o+U(0,.008),.26,o>.5?.62:.4,t=>a*(1-Math.exp(-t*500))*(Math.exp(-t/.045)*Math.sin(TAU*f*t)+.3*Math.exp(-t/.016)*Math.sin(TAU*410*t)+.16*Math.exp(-t/.01)*W()))});return finish(verb(p,.18,.5))}],
    plane:[32000,40,()=>{const T=n/sr,q=f=>Math.round(f*T)/T,p=wide('brown',['hp',45],['lp',1400]),m=slow(8);both(p,wide('pink',['hp',300],['lp',3200]),.45);return finish(each(p,(a,c)=>{for(let i=0;i<n;i++){const t=i/sr;a[i]=a[i]*(.92+.1*m[i])+.022*(Math.sin(TAU*q(86)*t)+Math.sin(TAU*q(86.35)*t+c))+.008*Math.sin(TAU*q(172.4)*t)}}))}],
    clock:[32000,40,()=>{const p=blank();for(let k=0;k<40;k++){const o=k%2;put(p,k,.09,.5,t=>(1-Math.exp(-t*6000))*(.6*Math.exp(-t/.006)*Math.sin(TAU*(o?1750:2150)*t)+.35*Math.exp(-t/.014)*Math.sin(TAU*(o?820:960)*t)+.2*Math.exp(-t/.002)*W()));}return finish(verb(p,.4,.62),-7)}],
    purr:[22050,42,()=>{const p=blank(),T=n/sr,c=14,src=NOISE.pink(n),per=T/c;let ph=0;bq(src,'lp',700);const o=F(n);for(let i=0;i<n;i++){const u=(i/sr%per)/per,ex=u<.52,v=ex?u/.52:(u-.52)/.48,e=Math.pow(Math.sin(Math.PI*v),.45)*(ex?1:.7);ph+=TAU*(ex?25.5:28)/sr;const b=Math.pow(.5+.5*Math.sin(ph),3);o[i]=e*(b*(src[i]*2.2+.22*Math.sin(ph*4)+.12*Math.sin(ph*7))+src[i]*.12)}
      bq(o,'hp',60);p[0].set(o);p[1].set(o);return finish(verb(p,.12,.4),-1)}],
    heart:[22050,42,()=>{const p=wide('brown',['lp',260],['hp',40]),T=n/sr,c=40;const th=(t0,f,a,d)=>put(p,t0,.4,.5,t=>a*(1-Math.exp(-t*140))*Math.exp(-t/d)*(Math.sin(TAU*f*t*(1-.25*t))+.45*Math.sin(TAU*2*f*t)+.18*Math.sin(TAU*3*f*t)));each(p,a=>{for(let i=0;i<n;i++){const u=(i/sr%(T/c))/(T/c);a[i]*=.35+.3*Math.exp(-Math.pow((u-.18)/.16,2))}});for(let k=0;k<c;k++){th(k*T/c+U(0,.012),56,.6,.07);th(k*T/c+.31,70,.4,.05)}return finish(p)}],

    drone:[24000,60,()=>{const T=n/sr,q=f=>Math.round(f*T)/T,p=blank();[[65.4,.8],[98,.6],[130.8,.55],[196,.4],[246.9,.16],[293.7,.2],[392,.1]].forEach(([f,g])=>{for(let d=0;d<3;d++){const fr=q(f*(1+(d-1)*.0022)),r=Math.round(U(1,5))/T,h=R()*TAU,k=R()*TAU,pan=U(.2,.8);for(let i=0;i<n;i++){const t=i/sr,v=g*.1*(.55+.45*Math.sin(TAU*r*t+h))*(Math.sin(TAU*fr*t+k)+.18*Math.sin(TAU*2*fr*t));p[0][i]+=v*(1-pan);p[1][i]+=v*pan}}});return finish(verb(p,.4,.8),-2)}],
    bowls:[24000,96,()=>{const p=blank(),T=n/sr;[174.6,130.8,196,146.8,174.6,220].forEach((f,k)=>bell(p,(k+U(.02,.2))*T/6,f,U(.6,1),6.5,U(.3,.7),[[1,1,1],[2.71,.42,.6],[5.15,.14,.28],[8.3,.04,.12]]));return finish(verb(p,.35,.8),-3)}],
    chimes:[32000,90,()=>{const p=blank(),T=n/sr,s=[523.3,587.3,659.3,784,880,1046.5];for(let g=0;g<11;g++){let t=(g+R()*.8)*T/11;for(let k=1+Math.floor(R()*5);k--;){bell(p,t,s[Math.floor(R()*6)],.25+.6*R()*R(),1.5,U(.15,.85),[[1,1,1],[2.76,.3,.45],[5.4,.1,.2]]);t+=U(.12,.8)}}return finish(verb(p,.45,.78),-6)}],
    delta:[32000,40,()=>{const T=n/sr,q=f=>Math.round(f*T)/T,p=wide('brown',['lp',380],['hp',40]);each(p,(a,c)=>{const f=q(c?142.5:140);for(let i=0;i<n;i++)a[i]=a[i]*.22+.12*Math.sin(TAU*f*i/sr)+.03*Math.sin(TAU*2*f*i/sr)});return finish(p,-3)}],

    om:[16000,84,()=>{const p=blank(),H=22;const chant=(f0,len,br)=>{const m=Math.floor(len*sr),o=F(m),am=new Float32Array(H),tg=new Float32Array(H);let ph=0;for(let i=0;i<m;i++){const t=i/sr,u=t/len;
        if(i%64==0){const a=Math.min(1,u/.42),b=clamp01((u-.42)/.2),f1=lerp(lerp(640,420,a),240,b),f2=lerp(lerp(1080,760,a),900,b),q=lerp(1,.22,b);for(let k=0;k<H;k++){const f=f0*(k+1);tg[k]=(Math.exp(-Math.pow((f-f1)/150,2))+q*.55*Math.exp(-Math.pow((f-f2)/190,2))+.14*q*Math.exp(-Math.pow((f-2400)/350,2))*br+.05*q)/Math.pow(k+1,.45)}}
        ph+=TAU*f0*(1+.0035*Math.sin(TAU*4.6*t)*Math.min(1,t/3)-.012*Math.exp(-t*3))/sr;let v=0;for(let k=0;k<H;k++){am[k]+=(tg[k]-am[k])*.004;v+=am[k]*Math.sin((k+1)*ph)}
        o[i]=v*Math.min(1,t/1.1)*Math.min(1,(len-t)/2.6)}return o};
      const vs=[[98,10.2,1,.4],[98.7,9.7,.7,.64],[146.8,9.9,.8,.3],[196.4,9.4,.5,.72]].map(([f,l,b,pan])=>[chant(f,l,b),pan,f>190?.22:f>140?.4:1]);for(let c=0;c<6;c++)for(const[o,pan,g]of vs)lay(p,c*14+U(.1,.6),o,pan,g);return finish(verb(p,.55,.84,.45),-1)}],
    tanpura:[24000,60,()=>{const p=blank(),sa=138.6;const pluck=(f,len)=>{const H=Math.min(26,Math.floor(5200/f)),m=Math.floor(len*sr),o=F(m);for(let k=1;k<=H;k++){const pk=.05+.055*k,d=len*.36/(1+k*.035),a=(k==1?.55:1)/Math.pow(k,.72)*(.7+.6*R()),w=TAU*f*k*(1+.00002*k*k)/sr,h=R()*TAU;for(let i=0;i<m;i++){const t=i/sr;o[i]+=a*Math.sin(w*i+h)*Math.exp(-t/d)*(.22+.78*(1-Math.exp(-t/pk))*Math.exp(-Math.max(0,t-pk*3)/(d*.8)))}}for(let i=0;i<m;i++)o[i]*=Math.min(1,i/(.004*sr))*Math.min(1,(m-i)/(.4*sr));return o};
      const s=[[sa*.75,.3,1],[sa,.45,.85],[sa*1.0012,.56,.85],[sa/2,.7,1.1]].map(([f,pan,g])=>[pluck(f,7),pan,g]);for(let c=0;c<10;c++)s.forEach(([o,pan,g],i)=>lay(p,c*6+[0,1.35,2.6,3.9][i]+U(0,.05),o,pan,g*U(.85,1)));return finish(verb(p,.3,.75),-2)}],
    flute:[24000,104,()=>{const p=blank(),T=n/sr,sc=[277.2,311.1,349.2,415.3,466.2,554.4,622.3],o=F(n),air=NOISE.white(n);bq(air,'bp',1500,.8);let t=2,deg=3,ph=0;while(t<T-12){const c=3+Math.floor(R()*4),N=[];for(let j=0;j<c;j++){deg=Math.max(0,Math.min(6,deg+[-2,-1,-1,1,1,2][Math.floor(R()*6)]));N.push([sc[j==c-1?[0,3,5][Math.floor(R()*3)]:deg],j==c-1?U(2.6,4):U(.7,1.9)])}
        const len=N.reduce((a,b)=>a+b[1],0),m=Math.floor(len*sr),s0=Math.floor(t*sr);let j=0,e=N[0][1],f=N[0][0]*.97,st=0;for(let i=0;i<m;i++){const u=i/sr;if(u>e&&j<c-1){j++;st=e;e+=N[j][1]}f+=(N[j][0]-f)*.0011;const v=u-st,vib=Math.min(1,Math.max(0,v-.5))*.006*Math.sin(TAU*4.8*u),q=Math.min(1,u/.25)*Math.min(1,(len-u)/.9)*(.82+.18*Math.sin(Math.PI*Math.min(1,v/N[j][1])));ph+=TAU*f*(1+vib)/sr;o[(s0+i)%n]+=q*(Math.sin(ph)+.28*Math.sin(2*ph)+.1*Math.sin(3*ph)+.03*Math.sin(4*ph)+air[(s0+i)%n]*.5)*.5}t+=len+U(2.5,6)}
      p[0].set(o);p[1].set(o);return finish(verb(p,.6,.82,.4),-3)}],
    handpan:[32000,72,()=>{const p=blank(),s=[146.8,220,233.1,261.6,293.7,329.6,349.2,440],T=n/sr,hit=s.map(f=>{const o=F(Math.floor(5.5*sr));for(let i=0;i<o.length;i++){const t=i/sr;o[i]=(1-Math.exp(-t*350))*(Math.exp(-t/1.5)*Math.sin(TAU*f*t)+.42*Math.exp(-t/1)*Math.sin(TAU*2*f*t+.4)+.2*Math.exp(-t/.6)*Math.sin(TAU*3.003*f*t)+.05*Math.exp(-t/.02)*W())*Math.min(1,(5.5-t)*2)}return o});
      const b=T/48;for(let k=0;k<48;k++){if(k%8==0)lay(p,k*b,hit[0],.5,.9);else if(R()<.62)lay(p,k*b+U(0,.02),hit[1+Math.floor(R()*7)],U(.2,.8),U(.3,.7));if(R()<.16)lay(p,(k+.5)*b,hit[1+Math.floor(R()*7)],U(.2,.8),U(.2,.4))}return finish(verb(p,.35,.78),-3)}],
    crystal:[24000,96,()=>{const p=blank();[261.6,392,329.6,261.6,440,392].forEach((f,k)=>put(p,k*16,27,.35+.3*(k%2),t=>{const e=Math.pow(Math.sin(Math.PI*Math.pow(t/27,.6)),2);return e*(.5*Math.sin(TAU*f*t)+.5*Math.sin(TAU*(f+.45)*t)+.07*Math.sin(TAU*2*f*t)+.03*Math.sin(TAU*3*f*t))}));return finish(verb(p,.4,.82),-3)}],
    gong:[22050,128,()=>{const p=blank(),o=strike('gong');for(let k=0;k<4;k++)lay(p,k*32+U(.2,4),o,U(.4,.6),U(.7,1));return finish(verb(p,.35,.8,.5),-2)}],
    templebell:[32000,96,()=>{const p=blank(),o=[0,1,2].map(i=>strike('temple',[1,1.335,.79][i]));let t=1;while(t<90){const c=1+Math.floor(R()*3),i=Math.floor(R()*3);for(let j=0;j<c;j++)lay(p,t+j*U(1.5,1.8),o[i],U(.2,.8),U(.4,.9));t+=c*1.7+U(5,11)}return finish(verb(p,.75,.85,.45),-5)}],
    breath:[32000,60,()=>{const go=()=>{const a=NOISE.pink(n+x);let l=0,b=0,z=0;for(let i=0;i<n+x;i++){const u=(i/sr%10)/10,inn=u<.46,v=inn?u/.46:(u-.5)/.5,e=v<0?0:Math.pow(Math.sin(Math.PI*Math.pow(Math.min(1,v),inn?.8:.6)),1.6),f=2*Math.sin(Math.PI*(inn?700+900*v:1050-600*Math.max(0,v))/sr);l+=f*b;b+=f*(a[i]-l-.9*b);z+=.5*(b*(inn?.75:1)*e-z);a[i]=z}return fold(a)};return finish([go(),go()],-3)}],
    birds:[36000,70,()=>{const p=blank(),T=n/sr;for(let c=0;c<7;c++){const f=U(2100,4300),pan=U(.05,.95),a=.15+.7*R()*R();let t=R()*6;while(t<T){bird(p,t,f,pan,a);t+=U(3,10)}}return finish(both(verb(p,.45,.72),wide('pink',['lp',900]),.1),-5)}],
    theta:[32000,40,()=>{const T=n/sr,q=f=>Math.round(f*T)/T,p=wide('brown',['lp',380],['hp',40]);each(p,(a,c)=>{const f=q(c?156:150);for(let i=0;i<n;i++)a[i]=a[i]*.22+.12*Math.sin(TAU*f*i/sr)+.03*Math.sin(TAU*2*f*i/sr)});return finish(p,-3)}],

    bellBowl:[32000,16,()=>{const p=blank();lay(p,.01,strike('bowl'),.5,1);return finish(verb(p,.25,.7),1)}],
    bellGong:[22050,20,()=>{const p=blank();lay(p,.01,strike('gong').slice(0,17*sr),.5,1);return finish(verb(p,.2,.7,.5),1)}],
    bellTemple:[32000,12,()=>{const p=blank();lay(p,.01,strike('temple'),.5,1);return finish(verb(p,.4,.75),0)}],

    wakeBells:[32000,16,()=>{const p=blank();[392,493.9,587.3,784,587.3,493.9].forEach((f,k)=>bell(p,.2+k*1.15,f,.7,1.4,.35+.06*k,[[1,1,1],[2.01,.35,.6],[4.1,.1,.25]]));[392,587.3,784].forEach((f,k)=>bell(p,9+k*1.15,f,.7,1.6,.5,[[1,1,1],[2.01,.35,.6]]));return finish(verb(p,.4,.75),4)}],
    wakeBirds:[36000,30,()=>{const p=blank();for(let c=0;c<6;c++){const f=U(2300,4600),pan=U(.1,.9),a=U(.3,1);let t=R()*3;while(t<30){bird(p,t,f,pan,a);t+=U(1.4,4.6)}}return finish(both(verb(p,.35,.65),wide('pink',['lp',1500]),.06),3)}],
    wakeDawn:[24000,24,()=>{const p=blank(),T=n/sr,q=f=>Math.round(f*T)/T;[[196,.5],[247,.4],[293.7,.45],[392,.35],[493.9,.2],[587.3,.2]].forEach(([f,g],k)=>{const a=q(f),r=(1+k%3)/T,h=k*1.3;for(let i=0;i<n;i++){const t=i/sr,v=g*.2*Math.pow(.5+.5*Math.sin(TAU*r*t+h),1.5)*(Math.sin(TAU*a*t)+.3*Math.sin(TAU*2*a*t)+.12*Math.sin(TAU*3*a*t));p[0][i]+=v*(.4+.1*(k%3));p[1][i]+=v*(.6-.1*(k%3))}});return finish(verb(p,.4,.78),3)}]
  };
  return{ids:Object.keys(G),make(id){const[r,s,fn]=G[id];seed=0;for(const c of id)seed=(seed*31+c.charCodeAt(0))|0;seed=seed||7;for(let i=0;i<20;i++)R();sr=r;n=r*s;x=r*2;const p=fn();return{id,sr:r,L:p[0],R:p[1]}}};
}
