// Scenes: [id, name, what keeps the time, the palette it arrives in]
const SCENES=[['lake','Moonlit lake','The moon wanes','Mulberry'],['jharokha','Jharokha','A palace moon wanes','Dusk'],['shore','Shore','The sun goes down','Ember'],['seat','Window seat','The candle burns down','Midnight'],['zen','Zen garden','The circle unwinds','Moonstone'],['orbit','Orbit','A small moon goes round','Aurora'],['gompa','Mountain monastery','The butter lamps go out','Glacier'],['balcony','Monsoon balcony','The city goes to sleep','Monsoon'],['kettu','Backwaters','The boat drifts home','Peacock']];
const dress=w=>document.documentElement.dataset.world=SCENES.some(s=>s[0]==w)?w:'lake';
// Palettes. Every colour in the app is written once, in Mulberry; a theme keeps its lightness and gives it new colour,
// so contrast stays the same everywhere. Each stop is [lightness, strength, hue] in OKLCH.
const THEMES=[['Mulberry',null],
 ['Dusk',[[.2,.032,268],[.38,.055,285],[.56,.075,355],[.76,.06,45],[.92,.03,72]]],
 ['Midnight',[[.2,.034,262],[.4,.06,264],[.6,.065,256],[.8,.035,240],[.92,.02,90]]],
 ['Peacock',[[.2,.032,212],[.4,.058,208],[.58,.06,195],[.78,.06,92],[.92,.04,90]]],
 ['Deodar',[[.2,.024,168],[.4,.042,162],[.6,.05,145],[.8,.05,108],[.92,.032,95]]],
 ['Lavender',[[.2,.032,298],[.4,.06,302],[.6,.07,314],[.8,.045,335],[.92,.02,60]]],
 ['Bordeaux',[[.2,.045,14],[.4,.092,17],[.58,.098,24],[.8,.065,42],[.92,.032,68]]],
 ['Sandalwood',[[.2,.026,55],[.4,.056,52],[.6,.082,60],[.8,.07,78],[.92,.035,86]]],
 ['Ember',[[.2,.04,330],[.38,.08,350],[.57,.105,22],[.78,.09,58],[.92,.045,80]]],
 ['Aurora',[[.2,.04,285],[.38,.065,265],[.56,.066,205],[.78,.06,165],[.92,.03,110]]],
 ['Glacier',[[.2,.03,250],[.42,.042,240],[.62,.036,225],[.82,.022,210],[.94,.01,210]]],
 ['Monsoon',[[.2,.018,175],[.4,.028,168],[.6,.032,150],[.8,.055,82],[.92,.03,85]]],
 ['Saffron',[[.2,.04,12],[.4,.085,22],[.6,.12,48],[.8,.11,72],[.92,.05,86]]],
 ['Moonstone',[[.2,.007,265],[.5,.012,255],[.8,.012,85],[.92,.012,85]]]];
let ramp=null,hues=new Map;
const LAMP=/^#(ffd9b5|ffdfc4|ffdcbf|ffe9d2)/; // lamplight stays warm in every theme
const tint=(r,g,b)=>{if(!ramp)return[r,g,b];const f=v=>(v/=255)<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),R=f(r),G=f(g),B=f(b),l=Math.cbrt(.4122214708*R+.5363325363*G+.0514459929*B),m=Math.cbrt(.2119034982*R+.6806995451*G+.1073969566*B),s=Math.cbrt(.0883024619*R+.2817188376*G+.6299787005*B),L=.2104542553*l+.793617785*m-.0040720468*s;
  let i=0;while(i<ramp.length-2&&L>ramp[i+1][0])i++;const p=ramp[i],q=ramp[i+1],t=Math.min(1,Math.max(0,(L-p[0])/(q[0]-p[0]))),ab=k=>{const c=x=>x[1]*Math[k](x[2]*Math.PI/180);return(c(p)+(c(q)-c(p))*t)*Math.min(1,L/.16)*Math.min(1,(1.01-L)/.06)},a=ab('cos'),e=ab('sin');
  const x=Math.pow(L+.3963377774*a+.2158037573*e,3),y=Math.pow(L-.1055613458*a-.0638541728*e,3),z=Math.pow(L-.0894841775*a-1.291485548*e,3),h=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055)));
  return[h(4.0767416621*x-3.3077115913*y+.2309699292*z),h(-1.2684380046*x+2.6097574011*y-.3413193965*z),h(-.0041960863*x-.7034186147*y+1.707614701*z)]};
const C=c=>{let v=hues.get(c);if(!v){v=!ramp||LAMP.test(c)?c:'#'+tint(parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)).map(n=>n.toString(16).padStart(2,'0')).join('')+c.slice(7);hues.set(c,v)}return v},CT=t=>tint(...t.split(',').map(Number)).join(',');
const own=H=>[[.2,.032,H],[.4,.062,H],[.6,.076,H+18],[.8,.055,H+42],[.92,.03,75]]; // a palette from one hue
const useRamp=(name,hue=200)=>{ramp=name=='Custom'?own(hue):(THEMES.find(t=>t[0]==name)||THEMES[0])[1];hues=new Map};
const paintPage=()=>{for(const c of PAGE)document.documentElement.style.setProperty('--c-'+c,C('#'+c));const m=document.querySelector('meta[name=theme-color]');if(m)m.content=C('#21151b')};
