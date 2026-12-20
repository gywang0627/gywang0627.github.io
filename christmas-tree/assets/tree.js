(function(){

'use strict';
const {sin,cos,PI,sqrt,abs,min,max,pow,floor,round,hypot,exp}=Math, tau=PI*2;
let seed=1225;
function R(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function rand(a,b){return a+(b-a)*R()}
function pick(items){return items[floor(R()*items.length)]}
function clamp(v,a=0,b=1){return max(a,min(b,v))}
function mix(a,b,t){t=clamp(t);let m=1-t;return ((a>>16)*m+(b>>16)*t+.5)<<16|((a>>8&255)*m+(b>>8&255)*t+.5)<<8|((a&255)*m+(b&255)*t+.5)}
function path(p,w,c,a=1){for(let i=2;i<p.length;i+=2)line(p[i-2],p[i-1],p[i],p[i+1],w,c,a)}
function box(x,y,w,h,c,a=1){poly([x,y,x+w,y,x+w,y+h,x,y+h],c,a)}
function glint(x,y,r,c=0xfff6cf,alpha=1,q=.64){
 poly([x,y-r,x+r*.09,y-r*.12,x+r*q,y,x+r*.09,y+r*.1,x,y+r,x-r*.09,y+r*.1,x-r*q,y,x-r*.09,y-r*.12],c,alpha);
 dot(x,y,.105*r,c,alpha)
}
let stars=[],lights=[],sparks=[],flakes=[],starsign=198; 
const gold=0xffce62, ivory=0xfffbdc, lemon=0xffec99;
const segments=[
 [-30,258, 60,325, 15],
 [-66,326, 115,431, 34],
 [-113,419, 167,546, 45],
 [-158,531, 211,648, 59],
 [-208,638,264,759,75],
 [-253,732,221,797,61]
];
const ornaments=[
 [-8,294,10,0],[32,316,7,1],[-39,334,8,1],[6,360,13,0,1],
 [-67,375,10,0],[67,375,12,2],[-29,409,8,2],[31,419,8,1],
 [-98,434,12,1],[-56,445,16,0,2],[95,441,14,0],[5,465,11,2],[-82,489,8,1],
 [-132,481,9,0],[65,499,17,1,1],[-30,516,14,0],[128,519,10,2],
 [-117,535,14,2],[24,549,9,1],[93,557,12,0],[-79,564,9,0],
 [-148,594,18,0,1],[-44,605,14,1,2],[37,598,17,0],[158,595,16,1],
 [107,616,9,2],[-183,623,9,2],[0,638,7,2],[-92,650,13,0],[186,643,13,0],
 [-204,667,14,1],[-32,671,16,2],[75,674,13,1],[132,691,16,0,2],[-148,692,12,2],
 [-79,711,10,1],[22,702,17,0,1],[209,705,11,2],[-234,713,15,0],
 [-183,752,18,0,2],[-112,755,13,1],[-46,766,16,0],[51,750,13,2],[160,734,10,1],
 [239,751,16,0],[109,775,18,1,2],[173,792,16,0],[-255,783,13,1],
 [-154,799,12,2],[-64,821,16,1],[26,812,19,0,2],[211,818,9,2],[269,797,11,1]
];


const root=document.getElementById('fir-winter-nocturne'), canvas=root.querySelector('canvas');
const starButton=root.querySelector('[data-star]'),music=root.querySelector('[data-music]'),motion=root.querySelector('[data-motion]'),reader=root.querySelector('[data-greeting]');
const display=canvas.getContext('2d',{alpha:false}),landscape=document.createElement('canvas');
let pen,W=1100,S=1,H=1,currentColor=-1,colors=new Map(),offscreen=false;
let t=0.12,age=10,hover=0,active=false,paused=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let oldHeight=0,oldWidth=0,resizer=0,frameId=0,lastTime=0,activeSound=false;
// 在这里修改或增加祝福语，建议每句不超过 16 个汉字。
const phrases=['愿你岁岁平安，年年欢喜','愿你盼的好消息，正踏雪而来','愿你在乎的人，恰好也在想你','愿你一路有光，心中有暖','愿你今夜好梦，明早睡到自然醒','愿新的一年，有许多值得期待的明天','圣诞快乐，记得给自己一份礼物'];
let choice=0,previous=0;
function rgb(c){
 if(!colors.has(c))colors.set(c,'#'+(c&0xffffff).toString(16).padStart(6,'0'));
 return colors.get(c)
}
function set(c,a=1){
 if(c!==currentColor){pen.fillStyle=pen.strokeStyle=rgb(c);currentColor=c}
 pen.globalAlpha=clamp(a)
}
function line(x,y,X,Y,w,c,a=1){
 set(c,a);pen.lineWidth=w;pen.beginPath();pen.moveTo(x,y);pen.lineTo(X,Y);pen.stroke()
}
function dot(x,y,r,c,a=1){
 if(r<=0||a<=0)return;
 set(c,a);pen.beginPath();pen.arc(x,y,r,0,tau);pen.fill()
}
function oval(x,y,rx,ry,c,a=1){
 set(c,a);pen.beginPath();pen.ellipse(x,y,rx,ry,0,0,tau);pen.fill()
}
function poly(points,c,a=1){
 set(c,a);pen.beginPath();pen.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)pen.lineTo(points[i],points[i+1]);
 pen.closePath();pen.fill()
}
let haze=new Map();
function glow(x,y,rx,ry,c,a){
 if(a<.004||rx<=0||ry<=0)return;
 let d=max(rx,ry)>140?384:80,key=d*0x1000000+c,mat=haze.get(key);
 if(!mat){
  mat=document.createElement('canvas');mat.width=mat.height=d;
  let brush=mat.getContext('2d'),m=d*.5,g=brush.createRadialGradient(m,m,0,m,m,m);
  for(let k=0;k<=20;k++){
    let f=k/20;
    g.addColorStop(f,'rgba('+(c>>16)+','+(c>>8&255)+','+(c&255)+','+(1-f*f)**3+')')
  }
  brush.fillStyle=g;brush.fillRect(0,0,d,d);haze.set(key,mat)
 }
 pen.globalAlpha=clamp(a);pen.drawImage(mat,x-rx,y-ry,rx*2,ry*2)
}
function band(y0,y1,palette){
 let g=pen.createLinearGradient(0,y0,0,y1);palette.forEach((c,i)=>g.addColorStop(i/(palette.length-1),rgb(c)));
 pen.globalAlpha=1;pen.fillStyle=g;pen.fillRect(-W*.5,y0,W,y1-y0);currentColor=-1;
}
function use(context){
 pen=context;pen.setTransform(S,0,0,H,canvas.width*.5,0);pen.globalAlpha=1;pen.lineJoin=pen.lineCap='round';currentColor=-1
}
function build(){
 const width=round(root.getBoundingClientRect().width);
 const available = Math.max(310, window.innerHeight - root.querySelector('.viz-controls').offsetHeight - 20);
 const height = round(Math.min(width * 1.53, Math.max(width * .48, available)));
 if(width<1||(width===oldWidth && height===oldHeight))return;
 oldWidth=width;
 oldHeight=height;
 let dpr=clamp(window.devicePixelRatio||1,1.55,2.45);
 let density=min(2.26,max(1.08,dpr*height/1000),2770*height/width/1000);
 W=1000*width/height;
 canvas.width=landscape.width=round(W*density);
 canvas.height=landscape.height=round(1000*density);
 S=canvas.width/W;H=canvas.height/1000;
 seed=1225;stars=[];lights=[];sparks=[];flakes=[];haze.clear();
 use(landscape.getContext('2d',{alpha:false}));
 paintScenery();prepareWinter();draw()
}
// 画面只在初始化或尺寸变化时重新生成。每帧只刷新灯光、雪花和文字。
function paintScenery(){


const half=W*.5, moonX=-min(half*.72,420),moonY=231;
band(0,1000,[0x030d20,0x071d38,0x0d3b57,0x326783,0x85aec2,0xb3cede]);
glow(-86,478,800,600,0x187b8f,.45);
glow(220,696,840,310,0xffc99c,.31);
glow(moonX,moonY,282,260,0x6093b7,.25);
glow(0,starsign,135,180,0xffc767,.095);
for(let i=0;i<54;i++){
 let x=rand(-half,half),y=rand(376,700);
 glow(x,y,rand(80,330),rand(10,34),0xb3d7e1,rand(.013,.052))
}
for(let i=0;i<round(W*.48);i++){
 let x=rand(-half,half),y=rand(0,695),r=rand(.37,1.27);
 if((abs(x)<283&&y<148)||hypot(x-moonX,y-moonY)<40||hypot(x,y-starsign)<65)continue;
 let a=rand(.3,1);
 dot(x,y,r,0xfff8db,a);
 if(R()<.22)glow(x,y,r*6,r*6,0xa7d9ff,.21);
 if(R()<.10){let s=rand(3,8.5);stars.push({x,y,r:s,p:rand(0,tau)});glint(x,y,s,0xfffce0,.65)}
}
glow(moonX,moonY,110,110,0xffe6b4,.15);
glow(moonX,moonY,59,59,0xffeba4,.16);
{
 let pts=[],angle=.48;
 function pt(x,y){pts.push(moonX+x*cos(angle)-y*sin(angle),moonY+x*sin(angle)+y*cos(angle))}
 for(let i=0;i<=60;i++){let a=1.156+i*(tau-2*1.156)/60;pt(28*cos(a),28*sin(a))}
 for(let i=0;i<=60;i++){let a=-1.517-i*(tau-3.034)/60;pt(10+25.65*cos(a),25.65*sin(a))}
 poly(pts,0xffedbf);
}
function hill(f,y,c,step=6){
 let p=[-half,1000];
 for(let x=-half;x<half+step;x+=step)p.push(x,y+f(x));
 p.push(half+step,1000);poly(p,c)
}
function pine(x,y,h,r,col,snow=0){
 let dx=rand(-.035,.035)*h;
 let trunk= x+dx;
 poly([trunk,y-h,x-r*.12,y,x+r*.12,y],col);
 for(let i=1;i<=10;i++){
  let t=.09*i,tx=x+dx*(1-t),ty=y-h*(1-t),tw=r*(.04+t)*rand(.8,1.13);
  for(let side of [-1,1]){
   let k=side*tw*rand(.83,1.17),v=h*rand(.072,.16),p=[tx-side*r*.045,ty-v,tx+.51*k,ty-v*.29,tx+k*.84,ty-v*.08,tx+k,ty,tx+k*.73,ty+v*.04,tx+k*.84,ty+v*.12,tx+.33*k,ty+v*.045,tx-side*r*.052,ty+v*.2];
   poly(p,col);
   if(snow){let b=mix(col,0xc7e3ed,snow*rand(.46,1));poly([tx,ty-v,tx+k*.55,ty-.25*v,tx+k,ty,tx+k*.51,ty-.08*v,tx+k*.25,ty-v*.26,tx,ty-.18*v],b,.76)}
  }
 }
}
hill(x=>-100*abs(sin(.004*x+.2))+.6*(26*sin(.015*x)+16*sin(.024*x)+6*sin(.083*x))+rand(-2,2),670,0x4d7993);
hill(x=>-117*abs(sin(x*.0026-.27))+13*sin(x*.019)+rand(-3,3),716,0x35627e);
for(let layer=0;layer<3;layer++){
 let yy=719+layer*41, c=[0x295370,0x153e59,0x0d2c41][layer];
 let f=x=>-abs(sin(x*.0037+.41*layer))*65+cos(x*.015+layer)*10;
 hill(f,yy,c);
 for(let x=-half;x<half+36;x+=rand(4+3*layer,12+5*layer)){
  let h=rand(28,70)+layer*rand(6,40);
  pine(x,yy+f(x)+9,h,h*rand(.1,.215),mix(c,0x608aa2,rand(0,.09)),0)
 }
 glow(0,yy-37,W,115,0x76adc9,.21)
}


function cabin(x,y,s,c=0x573638){
 glow(x,y-20*s,132*s,100*s,0xffab55,.17);
 function rect(a,b,w,h,col){box(x+a*s,y+b*s,w*s,h*s,col)}
 function sh(p,col){poly(p.map((v,i)=>(i%2?y:x)+s*v),col)}
 function windowPane(a,b,w,h){
  rect(a-1,b-1,w+2,h+2,0x492321);
  rect(a,b,w,h,0xffba52);
  rect(a+.7,b+.7,w-1.4,h*.52,0xffeb9d);
  rect(a+w*.43,b,.85,h,0x9d5429);rect(a,b+h*.5,w,.85,0x9d5429);
  glow(x+(a+w*.5)*s,y+(b+h*.5)*s,15*s,17*s,0xff9c38,.42)
 }
 rect(9,-57,9,24,0x5e3d3c);rect(7,-58,13,3,0xc9deec);
 for(let i=0;i<14;i++)glow(x+(14+i*.86+2.3*sin(i*.4))*s,y-(61+i*3.3)*s,(4+i*.67)*s,(8+i*.77)*s,0xd7e2ed,.056);
 rect(-38,-29,76,29,0x2d252e);
 sh([-38,0,-38,-29,-11,-56,13,-29,13,0],c);
 sh([-11,-56,20,-56,45,-27,12,-27],0x26384f);
 sh([-44,-28,-12,-61,19,-61,46,-30,12,-30,-12,-51,-42,-24],0x86b1d0);
 sh([-45,-29,-13,-63,20,-63,47,-33,44,-33,18,-56,-9,-56,-42,-25],0xe4f5ff);
 for(let i=0;i<=12;i++)dot(x+(i*2.6+13)*s,y+rand(-32,-30)*s,rand(1,2.4)*s,0xb4cee2);
 windowPane(-16,-38,7,8);
 windowPane(-32,-21,8,12);windowPane(-2,-21,8,12);
 windowPane(18,-21,6,11);windowPane(29,-21,5,11);
 rect(-17,-19,10,19,0x321524);windowPane(-15.5,-17,7,9);
 for(let i=0;i<=6;i++){
   let X=x+s*(13+5*i),Y=y-26.2*s;
   dot(X,Y,.86*s,0xffec87);glow(X,Y,s*4,s*5,0xffad29,.39)
 }
 oval(x,y-1.2*s,48*s,3*s,0x8daeca);
 glow(x,y-9*s,52*s,9*s,0xff9d41,.14);
}
const slope=x=>-40*cos(x*.006+.6)-8*sin(x*.014);
hill(slope,763,0x91b3cb);
for(let i=-1;i<=1;i+=2){
 for(let x=212;x<=half+110;x+=rand(60,108)){
  let X=i*x; cabin(X,746+slope(X)+rand(-10,3),rand(.54,.98));
 }
}
for(let s of [-1,1])for(let x=218;x<half;x+=rand(16,42)){
 let h=rand(75,206);
 pine(x*s,801+slope(x*s)+rand(-10,4),h,h*rand(.13,.22),0x0b293c,.41)
}
hill(x=>-24*abs(sin(.0046*x))+.00016*x*x*sin(.008*x),794,0xb2cadb);
for(let k of [-1,1]){
 let xx=k*max(311,min(half*.72,438));
 cabin(xx,k===1?779:791, k===1?1.19:1.59);
 for(let j=0;j<3;j++){
  let x=xx+k*(67+34*j);
  pine(x,787,rand(128,195)+55*j,34+j*7,0x082538,.64)
 }
}
hill(x=>-48*abs(sin(.0038*x-.36))+9*sin(x*.011),843,0xc9e1eb);
for(let s of [-1,1])for(let x=half+25;x>max(half-145,355);x-=rand(35,70)){
 let h=rand(142,320);
 pine(s*x,810+rand(-18,15),h,h*rand(.16,.22),0x09293b,.66)
}
hill(x=>-28*abs(sin(.005*x+.68))+11*sin(x*.012),854,0x7c9dbb);
band(859,1000,[0x799aba,0x355777,0x142d4b,0x07182f]);
glow(0,863,545,81,0xd8edfd,.8);
glow(-252,847,265,48,0xcbe2ed,.53);
glow(271,835,243,31,0xe8f6f9,.6);
for(let i=0;i<250;i++){
 let x=rand(-half,half),y=rand(838,918);
 glow(x,y,rand(7,55),rand(.8,3.4),0xdbeeff,rand(.018,.14))
}
for(let s of [-1,1])for(let x=390;x<=half+46;x+=25)glow(x*s,828,102,29,0xa4c5dc,.52);
glow(0,865,397,53,0x071b2e,.89);
glow(5,871,302,30,0x061b2d,.81);
for(let x of [-248,-148,72,222])glow(x,871+rand(-1,6),197,45,0xffaf53,.33);
for(let i=0;i<820;i++){
 let x=rand(-half,half),y=rand(826,996);
 if(abs(x)<240&&y>927)continue;
 dot(x,y,rand(.25,1.3),R()<.53?0xeffaff:0x88c6ec,rand(.2,.82));
}


seed=122505;
box(-18,770,36,94,0x331e23);
box(-14,804,4,57,0x694038);box(7,806,6,54,0x150f1b);
function frond(x0,y0,x1,y1,scale,depth,lit,ice){
 let dx=x1-x0,dy=y1-y0,l=hypot(dx,dy);if(l<.001)return;
 let ux=dx/l,uy=dy/l;
 let tint=mix(0x051c29,0x12634e,depth*.76+lit*.36);
 let shade=mix(0x03161d,0x0a493d,depth*.87);
 let light=mix(tint,0x75b99c,rand(.08,.64));
 let width=scale*5;
 poly([x0-uy*width,y0+ux*width,x1,y1,x0+uy*width,y0-ux*width],shade,.86);
 line(x0,y0,x1,y1,2.1*scale,tint);
 let n=max(5,floor(l*.34));
 for(let i=0;i<=n;i++){
  let t=i/n, px=x0+t*dx,py=y0+t*dy;
  for(let sign of [-1,1]){
   let a=sign*rand(.35,1.27)*(1.05-.54*t),
   w=rand(5.8,13.8)*scale*(1-.23*t);
   let tx=px+(ux*cos(a)-uy*sin(a))*w,ty=py+(uy*cos(a)+ux*sin(a))*w;
   let c=mix(shade,light,rand(0,.74)+t*.23-.16+lit*.12);
   line(px,py,tx,ty,rand(.94,2.06)*scale,c,.91);
   if(ice&&ty<=py+1.3&&R()<.61)line((px+tx)*.5,(py+ty)*.5,tx,ty,rand(.47,1.46),0xc1e4db,rand(.36,.91))
  }
 }
}
function bough(x0,y0,x1,y1,scale,dep){
 let dx=x1-x0,dy=y1-y0;
 let droop=(abs(dx)*.23+13)*rand(.7,1.18);
 let len=hypot(dx,dy);
 let n=floor(len/(10.25*scale))+4;
 let lit=rand(-.21,1.1),dir=dx>=0?1:-1;
 let xx=x0,yy=y0;
 for(let i=1;i<=n;i++){
   let t=i/n,f=t*(.7+.3*t);
   let x=x0+dx*f,y=y0+t*(dy+droop*(1-t)*2.32);
   let ax=x-xx,ay=y-yy,d=hypot(ax,ay)||1;
   ax/=d;ay/=d;
   line(xx,yy,x,y,scale*(6-4*t),0x082b29);
   let tw=(1-t*.71)*scale;
   for(let side of [-1,1]){
    let a=side*rand(.63,1.32),l=tw*rand(23,45);
    let X=xx+(ax*cos(a)-ay*sin(a))*l, Y=yy+(ax*sin(a)+ay*cos(a))*l+7*scale;
    let dp=clamp(dep*.58+t*.5+rand(-.18,.08));
    frond(xx,yy,X,Y,scale*rand(.71,1.17),dp,lit,Y<yy&&R()<.42)
   }
   xx=x;yy=y
 }
 frond(x0+dx*.87,y1-(dy-droop*2)*.13,x1+dir*4*scale,y1-4*scale,scale,dep,lit,true);
}
for(let k=10;k>=0;k--){
 let h=252+k*55.3,r=19+k*26.6,u=.60+k*.044;
 let dn=min(99,34+k*17);
 let pts=[0,h-dn-5];
 for(let i=0;i<=52;i++){
  let a=-PI*.5+i*PI/52;
  pts.push(sin(a)*r*rand(.83,.96),h+cos(a)*(.129*r+8)+rand(-18,8))
 }
 glow(0,h+r*.13,r*1.3,94,0x000e1b,.82);poly(pts,0x021b21);
 let n=4+floor(.061*r), perSide=2+floor(k*.5);
 for(let j=0;j<perSide;j++)for(let s of [-1,1]){
   let x=s*r*rand(.7,1.02),y=h-26+rand(-13,21);
   if(k===0)y+=13;
   bough(x*.10,h-dn+6,x,y,u*.92,rand(.27,.64))
 }
 let angles=[];
 for(let i=0;i<=n;i++)angles.push(-1.52+(i+rand(-.3,.3))*3.04/n);
 angles.sort((a,b)=>abs(b)-abs(a));
 for(let a of angles){
   let z=cos(a),v=sin(a),X=v*r*rand(.91,1.04),Y=h+z*(r*.134+9)+rand(-10,11);
   bough(.21*X,h-dn+rand(-5,18),X,Y,u*rand(.86,1.09),.55+z*.31);
 }
}


seed=241252;


function bulb(x,y,r,type,idx){
 const c=[0xffaa27,0xff6225,0xffc35e,0xffffbb,0xff4851][type];
 const co=[0xfff298,0xffbd60,0xfff8c3,0xfffbef,0xffaea1][type];
 let f=rand(.75,1.3);
 glow(x,y,14*r,14*r,c,.14*f);
 glow(x,y,r*7,r*7,c,.25*f);
 glow(x,y,r*3.34,r*3.34,c,.57*f);
 dot(x,y,r*1.26,c,.82);
 dot(x,y,r,co);
 dot(x,y,r*.67,0xfffeec);
 if(r>2.29&&R()<.27)glint(x,y,r*2.53,0xffffd9,.84);
 lights.push({x,y,r,c,p:rand(0,tau),f:rand(.65,1.5),g:idx,flash:R()<.23});
}
function strand(seg,idx){
 let [x0,y0,x1,y1,fall]=seg;
 function loc(t,hang=0){
  let sag=sin(t*PI);
  return [x0+(x1-x0)*t, y0+(y1-y0)*t+fall*sag+sin(t*PI*3)*(.06*fall)+hang*sag]
 }
 let pts=[],beads=[],wire=[];
 let length=hypot(x1-x0,y1-y0)*1.12;
 for(let i=0;i<=90;i++){
  let t=i/90;
  pts.push(...loc(t));beads.push(...loc(t,fall*.37));wire.push(...loc(t,5*sin(t*PI*5)))
 }
 path(beads,1.31,0xe99e26,.8);
 path(pts,3.25,0xc57513,.85);
 path(pts,1.29,0xffeca1);
 path(wire,1,0xffce70,.94);
 let n=round(length/6.7);
 for(let i=0;i<=n;i++){
   let [bx,by]=loc(i/n,fall*.37);
   dot(bx,by,rand(.95,2.57),0xffcf67,.9);dot(bx-.5,by-.7,.89,ivory)
 }
 for(let i=0;i<length*1.12;i++){
  let u=R(),[x,y]=loc(u),v=(R()-.5)*(R()-.5)*rand(20,105);
  dot(x+rand(-6,6),y+v,rand(.4,1.55),pick([ivory,gold,0xf7b746]),rand(.57,1));
 }
 let m=round(length/12.6);
 for(let i=0;i<=m;i++){
  let [x,y]=loc(i/m,rand(-5,5));
  bulb(x+rand(-3,3),y+rand(-3,3),rand(1.54,3.31),pick([0,0,0,1,2,2,3]),idx)
 }
}
for(let k=0;k<=10;k++){
 let r=19+k*26.6,y=252+k*55.3;
 for(let i=0;i<r*.105+3;i++){
  let x=rand(-.96,.96),X=x*r,Y=y+sqrt(1-x*x)*(.126*r+9)+rand(-44,3);
  if(Y<238)continue;
  bulb(X,Y,rand(1.12,3.13),pick([0,0,0,0,1,2,2,3,4]),-1)
 }
}
segments.forEach(strand);
for(let i=0;i<1210;i++){
 let v=sqrt(R()),X=rand(-1,1)*(v*282),Y=245+v*583;
 dot(X,Y,rand(.41,1.12),pick([0xffbf48,0xffeda9,0xf7b243,0xffefca]),rand(.24,.99))
}

function gildedStar(x,y,r,ang=0,big=false){
 const coords=[];
 glow(x,y,3.15*r,3.15*r,0xffb82e,big?.15:.12);glow(x,y,1.75*r,1.75*r,0xffa62b,big?.37:.24);
 glow(x,y,r*.95,r*.98,0xffcf50,.85);
 for(let j=0;j<10;j++){let a=ang+tau*j/10,L=(j%2?.427:1)*r;coords.push(x+L*sin(a),y-L*cos(a))}
 poly(coords,0xffdc69);
 let facets=[0xffef91,0xffc63d,0xffa818,0xffd245,0xffa62a,0xffe467,0xffe794,0xffb032,0xffd05c,0xfffbc5];
 for(let j=0;j<10;j++){
   let i=j*2,k=(i+2)%20;
   poly([x,y,coords[i],coords[i+1],coords[k],coords[k+1]],facets[j]);
   if(!(j%2))line(x,y,coords[i],coords[i+1],big?1.25:.71,0xfffdd3,.87)
 }
 path(coords.concat(coords[0],coords[1]),big?2.45:.92,0xffface);
 glow(x,y,r,r,0xfff49b,.48);glow(x,y,.62*r,.62*r,0xfffbdc,.77);
 if(big){
  for(let i=0;i<122;i++){
    let a=rand(0,tau),rr=rand(r*.68,r*1.75);
    dot(x+rr*cos(a),y+rr*sin(a),rand(.37,1.46),i%2?ivory:gold,rand(.27,.9))
  }
  glint(x,y-r,9,0xffffe8);glint(x-.24*r,y-.15*r,.36*r,0xfffee6);
 }
}
gildedStar(0,starsign,46,0,true);

seed=92121;
const glass=[
 [0x47061b,0xc10c27,0xff3c37,0xffad72],
 [0x6c2b08,0xdf851c,0xffdf62,0xfffacb],
 [0x615645,0xd1bda2,0xfffff1,0xfffef3],
 [0x062532,0x037c81,0x47e4c4,0xbceffd]
];
function ornament(x,y,r,col,pattern=0){
 const [dk,mc,hi,ref]=glass[col];
 glow(x+2,y+5,r*2.16,r*2.12,0x03151b,.8);
 line(x,y-r,x+1.5,y-r*1.78,.81,0xffcc6e,.75);
 box(x-r*.234,y-r*1.17,.468*r,.31*r,0xab5b21);
 box(x-.21*r,y-r*1.14,.41*r,.26*r,gold);
 box(x-.15*r,y-r*1.11,.09*r,.25*r,0xffffc5);
 dot(x,y,r,dk);
 for(let j=1;j<=12;j++){
  let t=j/12;
  dot(x-r*.26*t,y-r*.35*t,r*(1-t*.57),t<.51?mix(dk,mc,t*2):mix(mc,hi,t*2-1))
 }
 glow(x-.27*r,y-.37*r,r*.76,r*.77,hi,.65);
 glow(x+.19*r,y+.69*r,r*.65,r*.28,hi,.53);
 let p=[];for(let i=0;i<=17;i++){let a=i/17*2.14-.62;p.push(x+sin(a)*r*.912,y+cos(a)*r*.924)}
 path(p,r*.067,ref,.54);
 if(pattern===1){
  for(let j=0;j<2;j++){
    let pts=[];
    for(let i=-12;i<=12;i++){
     let t=i/12;
     pts.push(x+t*r*.964,y+r*(.12+j*.15-.28*t*t+.12*t))
    }path(pts,r*.067,0xffdf82,.8)
  }
 }else if(pattern===2){
   for(let i=-2;i<=2;i++)glint(x+i*.355*r,y+r*(.12-(i*i)*.058),r*(i?.12:.24),0xffeab6,.94)
 }
 oval(x-.34*r,y-.5*r,.219*r,.113*r,0xfffce6,.85);
 dot(x-.49*r,y-.36*r,.099*r,0xffffff,.94);
 dot(x+.31*r,y-.58*r,.075*r,0xfff1bb,.97);
 glow(x-.36*r,y-.47*r,.4*r,.4*r,0xfff4d4,.48);
 if(R()<.76)glint(x-.36*r,y-.50*r,.31*r,ivory,.98)
}

for(let o of ornaments)ornament(...o);
for(let p of [[-4,329,7,.21],[42,390,12,-.14],[-30,477,14,.22],[-91,519,10,-.21],[134,564,13,-.32],[-99,606,15,.3],[111,650,12,-.2],[-159,655,10,.24],[-15,722,11,.16],[191,756,13,-.21],[-91,791,13,.21],[68,809,10,.22],[-213,774,9,-.14]])gildedStar(...p)

function present(x,y,w,h,dx,wrap,bandColor,dots=0){
 let d=abs(dx)*.42,z=y-h,l=x-w*.5,r=x+w*.5,side=dx<0?l:r;
 let [dark,base,high,lit]=glass[wrap],[shadow,rib,silk,edge]=glass[bandColor];
 let sw=w*.147,bx=x+dx*.5,by=z-d*.54;
 glow(x+dx*.5,y+2,w*1.09,w*.165,0x00132e,.83);
 oval(x+dx*.42,y,w*.72,w*.045,0x061732,.49);
 poly([side,y,side+dx,y-d,side+dx,z-d,side,z],mix(base,dark,.62));
 box(l,z,w,h,base);
 for(let i=0;i<19;i++)box(l+i*w/19,z,w/19+.3,h,mix(base,dark,.25*i/19));
 box(l,z,1,h,mix(base,high,.63));
 if(dots===1)for(let j=0;j<5;j++)for(let i=0;i<6;i++){
  let X=l+w*.077+(.161*i+(j%2)*.055)*w,Y=z+(.26+.157*j)*h;
  if(i%3===1&&j%2===1)glint(X,Y,w*.049,0xffedbc,.88);else dot(X,Y,w*.014,0xffedbc,.73)
 }
 if(dots===2) for(let i=0;i<8;i++){
  line(l+1,z+h*.54+i*h*.061,r-1,z+h*.54+i*h*.061,w*.011,silk,.75)
 }
 box(l,z,w,h*.269,dark,.31);
 box(l-1,z,w+2,h*.20,mix(base,high,.19));
 poly([side,z,side+dx,z-d,side+dx,z-d+h*.198,side,z+h*.2],mix(base,dark,.46));
 poly([l-1,z,r+1,z,r+dx,z-d,l+dx,z-d],mix(high,base,.57));
 path([l+dx,z-d,r+dx,z-d,r,z,l,z],w*.012,lit,.79);
 box(x-sw*.5,z,sw,h,rib);box(x-sw*.3,z,sw*.52,h,silk);
 box(x-sw*.42,z,sw*.1,h,edge);
 poly([x-sw*.5,z,x+dx-sw*.5,z-d,x+dx+sw*.5,z-d,x+sw*.5,z],silk);
 let a=side+dx*.4,b=side+dx*.62;
 poly([a,z-.4*d,b,z-.62*d,b,y-.62*d,a,y-.4*d],rib);
 poly([l+dx*.4,z-.4*d,r+dx*.4,z-.4*d,r+dx*.62,z-.62*d,l+dx*.62,z-.62*d],silk);
 for(let k of [-1,1]){
  let ew=rand(.22,.32)*w,eh=rand(.12,.21)*w;
  let tail=bx+k*w*.24;
  poly([bx,by,tail-dx*.2,z+8,tail-dx*.2-k*sw*.25,z+7,tail-dx*.2-k*sw*.67,z+11,bx-2,by],rib);
  let loop=[];
  for(let i=0;i<=32;i++){let t=i/32*PI;loop.push(bx+k*ew*sin(t),by-eh*(.61*sin(t)+.42*sin(t*2)))}
  poly(loop,shadow);path(loop,w*.058,rib);
  path(loop.slice(0,42),w*.044,silk);
  path(loop.slice(0,30),w*.018,edge);
  line(bx,by,bx+k*ew*.62,by-eh*.39,w*.028,rib);
 }
 oval(bx,by,w*.078,w*.061,rib);oval(bx,by-w*.024,w*.068,w*.044,silk);dot(bx-w*.029,by-w*.039,w*.015,edge);
}
seed=242423;
present(-187,876,81,73,-24,0,1,1);
present(-258,886,57,52,19,3,1,2);
present(-113,904,84,63,-18,1,0,0);
present(-47,895,47,44,16,3,1,1);
present(-203,913,56,38,13,2,0,0);
present(181,881,76,93,22,3,1,1);
present(253,885,51,53,-14,0,1,0);
present(116,899,76,65,21,2,0,2);
present(204,912,84,51,-17,0,1,1);
present(43,905,43,41,13,0,1,2);
for(let i=0;i<55;i++){
 let x=rand(-362,362),y=rand(851,922);
 if(y<903&&abs(x)<283&&abs(x)>22)continue;
 glow(x,y,7,6,gold,.56);
 dot(x,y,rand(.6,2),ivory,.94)
}


function flourish(){
 let size=min(1.095,(W-74)/554),base=97,pivot=231;
 function write(x,lineData,weight=1){
   let X=lineData[0],Y=lineData[1];
   let pts=[];
   function record(xx,yy){let v=x+xx-.42*yy-pivot;pts.push(size*v,base+size*(yy-.041*v))}
   record(X,Y);
   for(let i=2;i<lineData.length;i+=6){
    let [a,b,c,d,e,f]=lineData.slice(i,i+6),nn=max(8,round((hypot(a-X,b-Y)+hypot(c-a,d-b)+hypot(e-c,f-d))/2.55));
    for(let j=1;j<=nn;j++){
     let t=j/nn,m=1-t;record(m**3*X+3*m*m*t*a+3*m*t*t*c+t**3*e,m**3*Y+3*m*m*t*b+3*m*t*t*d+t**3*f);
    }X=e;Y=f;
   }
   for(let i=2;i<pts.length;i+=2){
    let d=pts[i]-pts[i-2],h=pts[i+1]-pts[i-1],s=hypot(d,h)||1;
    let pressure=clamp((h-.19*d)/s);
    let thick=(1.45+4.35*pressure**1.6)*size*weight;
    let c=mix(0xffd483,0xfff9d0,.44+.56*cos((pts[i+1]-65)*.084));
    line(pts[i-2],pts[i-1],pts[i],pts[i+1],thick,c)
   }
 }
 // M
 write(0,[-23,-24,-38,-2,-54,-33,-20,-45,-4,-50,13,-53,12,-57,10,-34,8,4,-18,4,-33,5,-28,-7,-18,-5],.8);
 write(0,[12,-57,11,-37,16,-15,19,0,23,-12,37,-44,48,-58,42,-40,34,10,53,0,56,-1,60,-6,62,-10]);
 function letter(x,l){
  const shape={
   e:[0,-10,13,-11,21,-25,13,-24,3,-22,-4,-1,8,0,15,.7,23,-7,26,-11],
   r:[0,-10,4,-14,11,-23,8,-25,4,-27,4,-16,17,-19,14,-13,11,3,23,-10],
   y:[0,-11,4,-17,5,-22,7,-23,4,-13,-1,0,6,0,13,0,21,-15,24,-23,21,-8,19,19,3,26,-11,32,-15,20,1,12,10,8,29,-1,34,-12],
   h:[0,-10,14,-25,35,-57,24,-55,11,-53,7,-15,4,0,9,-11,18,-24,24,-23,30,-22,15,-1,24,0,27,0,33,-8,35,-11],
   i:[0,-10,4,-15,6,-20,8,-23,5,-14,1,1,8,0,13,-.7,17,-7,20,-11],
   s:[0,-10,6,-17,11,-23,10,-26,9,-17,21,-7,12,-1,6,4,-2,-2,3,-4,8,-6,11,5,24,-11],
   t:[0,-10,9,-20,13,-36,18,-44,11,-26,0,4,13,0,17,-1,23,-8,25,-11],
   m:[0,-10,4,-15,5,-23,9,-23,10,-23,8,-8,7,0,11,-10,20,-24,24,-23,28,-22,23,-8,22,0,28,-13,35,-24,40,-23,45,-21,33,1,42,0,46,0,51,-8,53,-11],
   a:[19,-18,20,-29,4,-23,2,-10,-2,9,11,0,20,-21,17,-10,15,1,22,0,25,-1,30,-8,32,-11]
  };
  write(x,shape[l]);
  if(l==='i')write(x,[9,-32,10,-35,11,-35,10,-31],1.05);
  if(l==='t')write(x,[-1,-28,14,-29,21,-28,31,-30],.95);
 }
 letter(62,'e');letter(88,'r');letter(111,'r');letter(134,'y');
 // C
 write(198,[19,-38,35,-39,41,-60,25,-59,-.5,-58,-23,-14,-8,-2,2,6,19,-1,28,-13]);
 write(198,[28,-13,38,-26,9,-24,-3,2,-10,16,-5,26,7,24,15,23,24,17,20,15],.46);
 letter(222,'h');letter(257,'r');letter(280,'i');letter(300,'s');letter(324,'t');letter(349,'m');letter(401,'a');letter(433,'s');
 write(433,[24,-11,38,-33,62,-21,55,-15,51,-11,46,-16,52,-18],.7);
 write(131,[2,11,-18,12,-44,7,-60,9,-108,13,-133,34,-156,25,-165,22,-161,16,-155,16],.57);
 write(258,[-12,11,45,3,94,35,174,12,187,8,203,3,209,4],.67);
}
flourish();

}

function prepareWinter(){
 seed=25122026;
 lights=lights.filter(b=>!ornaments.some(o=>(o[0]-b.x)**2+(o[1]-b.y)**2<(o[2]*.96)**2));
 for(let i=0;i<round(.314*W);i++){
   let z=R()**1.8, lace=i%51===0;
   flakes.push({x:rand(-W*.5-60,W*.5+60),y:rand(0,1060),z,p:rand(0,tau),
     v:(15+z*53)*rand(.73,1.21),s:rand(.49,1.1)+z*2.08,drift:rand(7,31),lace});
 }
 for(let i=0;i<218;i++){
   let a=rand(0,tau),v=rand(82,360);
   sparks.push({dx:cos(a)*v,dy:sin(a)*v*.66-84,wait:rand(0,.31),life:rand(1.2,3.6),r:rand(1,3.5),p:rand(0,tau),petal:i%9===0})
 }
}
function crystal(x,y,r,rotation,alpha){
 for(let j=0;j<6;j++){
  let a=rotation+j*PI/3,dx=r*cos(a),dy=r*sin(a);
  line(x,y,x+dx,y+dy,1.22,0xf1fcff,alpha);
  for(let s of [-1,1])line(x+.59*dx,y+.59*dy,x+.77*dx-s*.2*dy,y+.77*dy+s*.2*dx,1,0xf1fcff,alpha)
 }
}
function snow(t){
 for(let f of flakes){
  let y=(f.y+f.v*t)%1060-30;
  let x=f.x+f.drift*sin(t*.59+f.p)+t*(5.7+f.z*11);
  x=((x+W/2+80)%(W+160)+W+160)%(W+160)-W/2-80;
  let a=(.56+.29*sin(f.p+t*.94))*(y<142&&abs(x)<305?.25:y>921?.34:1);
  if(f.lace){crystal(x,y,6+f.z*7,f.p+.28*t,.77*a);continue}
  if(f.z>.85){glow(x,y,f.s*3.4,f.s*3.4,0xd5ecff,a*.33);dot(x,y,1.08*f.s,0xe4f6ff,a*.4)}
  else dot(x,y,f.s,0xf2faff,a);
 }
}
function illuminate(t,age,hover){
 for(let s of stars){
  let m=(1+cos(t*1.49+s.p))*.5;
  glint(s.x,s.y,s.r*(.66+m*.71),0xffffe9,.75*m);
  if(m>.67)glow(s.x,s.y,s.r*1.7,s.r*1.7,0xbdf9ff,.17*m)
 }
 let phase=(t+1.67)%15;
 if(phase<1.8){
   let u=phase/1.8,x=min(W*.56,687)-383*u,y=172+172*u,b=sin(u*PI);
   if(x>130){
    for(let j=0;j<22;j++){
     line(x+j*5.4,y-j*2.43,x+(j+1)*5.4,y-(j+1)*2.43,2-.068*j,0xfffade,b*(1-j/22)**2)
    }
    glint(x,y,6,ivory,b);glow(x,y,13,13,ivory,b*.46)
   }
 }
 let pulse=age<4?exp(-((age-.16)**2)*2.64):0;
 let light=.5+.5*sin(t*2.12);
 let a=.15+.16*light+.2*hover+.53*pulse;
 glow(0,starsign,94,95,0xffd855,a*.59);
 glow(0,starsign,(1+.6*pulse)*42,(1+.6*pulse)*42,0xfff8bd,a*.97);
 glint(0,starsign-46,7+6*light+26*pulse,ivory,.85);
 glint(-11,starsign-7,16+8*cos(t*2),ivory,.78);
 if(pulse>.01){
  glow(0,starsign,170,170,gold,.33*pulse);
  glint(0,starsign,90+30*pulse,ivory,pulse*.77,1.34)
 }
 if(hover)glow(0,starsign,59,59,0xfff7ba,.33*hover);
 for(let b of lights){
  let tw=(.5+.5*cos(t*b.f*2.69+b.p))**3;
  let wave=age<4.1?exp(-(((b.y-220)/343+.09*sin(.018*b.x)-age+.12)**2)*17):0;
  let r=b.r*(.76+.39*tw+.96*wave);
  if(tw>.08||wave>.04){
   glow(b.x,b.y,r*6.7,r*6.7,b.c,(tw*.239+wave*.33));
   dot(b.x,b.y,r,0xfffde1,min(1,tw*.89+.68*wave));
   if(b.flash||wave>.6)glint(b.x,b.y,r*(2+2.63*tw+1.26*wave),ivory,min(1,tw*tw+wave*.83))
  }
 }
 for(let k=0;k<segments.length;k++){
  let [a,b,c,d,h]=segments[k];
  let f=(t*.24+k*.285)%1;
  let x=a+(c-a)*f,y=b+(d-b)*f+h*sin(f*PI)+sin(f*PI*3)*(.06*h),m=sin(f*PI);
  glow(x,y,19,19,0xffea91,m*.44);
  glint(x,y,9+5*m,0xfffff4,m)
 }
 if(age<4.5){
  for(let s of sparks){
    let p=age-s.wait;
    if(p<0||p>s.life)continue;
    let e=(1-exp(-p*1.64))*.86,x=s.dx*e+9*sin(s.p+p*4)*p,y=starsign+s.dy*e+87*p*p;
    let a=(1-p/s.life)*(.77+.23*sin(s.p+9*p))*(y<142?.41:1);
    let r=s.r*(1-p/(s.life*1.54));
    glow(x,y,r*5,r*5,0xffcc43,.49*a);
    dot(x,y,r,ivory,a);
    if(s.petal)glint(x,y,4.58*r,ivory,a)
  }
 }
}


function wish(label,opacity,dy){
 if(opacity<=0)return;
 const chars=Array.from(label);
 let sz=clamp(20.8/max(.44,oldWidth/W),24.6,30.8);
 let step=min(sz*1.22,(W-137)/chars.length),edge=chars.length*step*.5+22;
 set(0xffebbf,opacity);
 pen.font='500 '+sz+'px "Songti SC","STSong","SimSun","Noto Serif CJK SC",serif';
 pen.textAlign='center';pen.textBaseline='middle';
 for(let i=0;i<chars.length;i++)pen.fillText(chars[i],(i-(chars.length-1)*.5)*step,960+dy);
 for(let dir of [-1,1]){
  glint(dir*edge,958+dy,8.3,0xffce77,opacity);
  dot(dir*(edge+15),958+dy,1.85,0xffde8d,opacity)
 }
}
function draw(){
 display.setTransform(1,0,0,1,0,0);display.globalAlpha=1;
 display.drawImage(landscape,0,0);use(display);
 illuminate(t,age,hover);snow(t);giftScene();
 let u=clamp(age/.72);u=u*u*(3-2*u);
 if(u<1)wish(phrases[previous],1-u,-9*u);
 wish(phrases[choice],u,10*(1-u));
}
function run(ms){
 frameId=0;if(paused||document.hidden||offscreen)return;
 if(!lastTime||ms-lastTime>=1000/36){
  let dt=lastTime?clamp((ms-lastTime)/1000,0,.105):1/32;
  lastTime=ms;t+=dt;age+=dt;hover+=((active?1:0)-hover)*(1-exp(-dt*7.5));draw()
 }
 schedule()
}
function schedule(){
 if(!paused&&!document.hidden&&!offscreen&&!frameId)frameId=requestAnimationFrame(run)
}

// 礼物名称、数量和插画编号。每次独立抽取，允许重复。
const gifts = [
 ['炸鸡腿','一只','chicken'],
 ['雪地靴','一双','boots'],
 ['蛋炒饭','一份','rice'],
 ['狗屁王鼠标','一个','mouse'],
 ['圣诞手套','一副','mittens'],
 ['富士 X-M5 相机','一只','camera'],
 ['iPhone 16 Pro','一只','phone'],
 ['圣诞帽','一只','hat'],
 ['奶龙玩偶','一个','plush']
];
const again=root.querySelector('[data-again]');
let prize=null;
const revealAt=1.8;
function rounded(x,y,w,h,r,fill){
 r=min(r,w*.5,h*.5);
 pen.beginPath();
 pen.moveTo(x+r,y);pen.arcTo(x+w,y,x+w,y+h,r);
 pen.arcTo(x+w,y+h,x,y+h,r);pen.arcTo(x,y+h,x,y,r);
 pen.arcTo(x,y,x+w,y,r);pen.closePath();
 pen.fillStyle=typeof fill==='number'?rgb(fill):fill;
 pen.globalAlpha=1;pen.fill();currentColor=-1;
}
function ramp(x,y,w,h,palette){
 const grad=pen.createLinearGradient(x,y,x+w,y+h);
 palette.forEach((c,i)=>grad.addColorStop(i/(palette.length-1),rgb(c)));
 return grad
}
function local(x,y,angle,zoom,fn){
 pen.save();pen.translate(x,y);pen.rotate(angle);pen.scale(zoom,zoom);
 fn();pen.restore();currentColor=-1
}
function presentIcon(key){
 const fur=0xfff7e1,red=0xd4313c,deep=0x902231,blue=0x23465b,ink=0x142734;
 oval(0,78,91,9,0x9a5120,.13);
 if(key==='chicken'){
  local(0,0,-.71,1,()=>{
   line(-90,0,-30,0,23,0xe5b679);line(-88,-2,-29,-2,18,fur);
   for(let s of [-1,1]){dot(-92,11*s,15,0xe7c08a);dot(-94,10*s-2,13,fur)}
   poly([-62,-17,20,-58,26,58,-62,17],0xb34d14);
   dot(40,0,59,0xb4460c);oval(32,-4,66,54,0xe77b13);oval(-9,-5,58,33,0xe77b13);
   oval(24,-16,54,36,0xf49e22);
   for(let j=1;j<103;j++){
    let x=31+sin(3.83*j)*sqrt(j)*6,y=cos(3.83*j)*sqrt(j)*4.94-4;
    dot(x,y,2.5+3.5*sin(j)**2,[0xffce52,0xd85f0f,0xffad22,0xffdc76][j%4],.9)
   }
   for(let i=0;i<10;i++)dot(-53+i*4,15*sin(i),3.3,0xffbf40);
  })
 }else if(key==='boots'){
  for(let s of [-1,1])local(s*39,s*5,s*.085,.95,()=>{
   if(s<0)pen.scale(-1,1);
   rounded(-37,-58,71,119,13,0x99502a);
   rounded(-31,-57,60,106,12,0xd98a45);
   rounded(-38,22,105,47,21,0x914629);
   rounded(-31,23,98,38,19,0xe49956);
   rounded(-41,56,111,15,6,0x642f27);
   for(let i=-31;i<62;i+=15)box(i,69,9,5,0x642f27);
   for(let y=-23;y<18;y+=17)line(-12,y,20,y-5,5,fur);
   rounded(-45,-69,87,34,13,0xebd1aa);
   for(let j=0;j<6;j++)dot(-33+12.8*j,-55,14,fur)
  })
 }else if(key==='rice'){
  oval(0,-13,102,31,blue);
  oval(0,-25,91,41,0xefaa2a);
  for(let i=1;i<250;i++){
    let x=86*cos(i*2.4)*sqrt(i/250),y=-24+38*sin(i*2.4)*sqrt(i/250);
    oval(x,y,i%9?7:5,i%9?3.6:5,i%11===0?0x4d9342:i%9===0?0xe55721:[0xffefab,0xfdb827,0xffdc58][i%3])
  }
  rounded(-44,60,88,15,6,blue);
  for(let i=0;i<=79;i++){
   let r=100*sqrt(1-(i/89)**2);
   line(-r,-10+i,r,-10+i,2.2,mix(0xb9e5ed,0x5589ac,i/79))
  }
  rounded(-105,-16,210,15,7,0x2b6685);
  line(-99,-13,99,-13,4,fur);
  for(let i=-2;i<=2;i++)glint(i*31,27,14,fur,1,.88);
  for(let j=0;j<3;j++)for(let k=0;k<17;k++)dot(-33+j*31+4*sin(k*.34+j),-69-k*1.64,3.1,0xb6814d,.29);
 }else if(key==='mouse'){
  local(0,0,.34,1,()=>{
    rounded(-57,-85,114,168,54,0x8b9ca9);
    rounded(-56,-87,110,164,52,ramp(-56,0,110,0,[0xd3dce5,0xffffff,0xe3edf1,0xbacbd6]));
    line(0,-85,0,-23,2.5,blue);rounded(-12,-67,24,56,12,ink);
    rounded(-7,-62,14,35,6,0x5a6876);
    for(let k=-58;k<-29;k+=6)line(-5,k,5,k,1.6,0x94b4cd);
    for(let k=-20;k<16;k+=24)rounded(-58,k,5,17,2,blue);
    dot(0,36,7,0x88a3b4);dot(3,34,5,0xf3f6fa);
  })
 }else if(key==='mittens'){
  for(let side of [-1,1])local(side*52,0,side*.31,.9,()=>{
   if(side<0)pen.scale(-1,1);
   line(-16,17,-56,-15,31,deep);line(-18,14,-55,-18,27,red);
   rounded(-42,-79,85,144,40,deep);rounded(-42,-79,81,138,40,red);
   crystal(0,-20,27,PI/6,1);
   for(let k=-3;k<=3;k++)dot(10*k,21+4*(k%2),3.4,fur);
   rounded(-42,39,86,35,12,0xe6d1b8);
   for(let j=-3;j<=3;j++)rounded(j*11-7,38,14,31,6,fur)
  })
 }else if(key==='camera'){
  rounded(-109,-53,218,128,15,ink);
  rounded(-110,-60,220,124,13,0x3c4b55);
  rounded(-111,-59,222,29,8,ramp(-110,0,220,0,[0x99acba,0xffffff,0xa3b5bf]));
  for(let x of [-85,-46,74])rounded(x-15,-72,30,15,3,blue);
  poly([-37,-55,-18,-80,37,-80,56,-55],0x9eafbc);rounded(-10,-75,41,8,2,ink);
  rounded(-105,-28,41,87,9,0x16262e);dot(82,-42,8,ink);dot(-79,-45,6,red);
  for(let [r,c] of [[61,0x0f1b23],[56,0xc6d3db],[52,ink],[45,blue],[37,0x091b2b],[29,0x165473],[22,0x0d2340]])dot(11,9,r,c);
  oval(-2,-6,11,7,0xc8f7fa,.85);dot(28,22,5,0x75c8ec);
 }else if(key==='phone'){
  local(24,-2,.16,.96,()=>{
   rounded(-48,-90,96,184,17,ink);
   rounded(-44,-86,88,176,14,ramp(0,-87,53,170,[0x173249,0x27698c,0xc07968,0xffc58d]));
   rounded(-15,-81,30,8,4,ink)
  });
  local(-26,1,-.15,1,()=>{
   rounded(-48,-89,96,182,16,0x856954);
   rounded(-45,-86,90,176,14,ramp(-44,-86,96,170,[0xefddc9,0xc79f79,0xffe7ce]));
   rounded(-40,-80,58,61,12,0xb79980);
   for(let [x,y] of [[-24,-65],[-24,-36],[2,-50]]){
     dot(x,y,14,0xe6c7a4);dot(x,y,12,ink);dot(x,y,7,0x335274);dot(x-3,y-4,3,0xaad9eb)
   }
   dot(4,-70,5,fur);dot(4,-30,4,ink);rounded(47,-27,3,34,1,0xb78e6f)
  })
 }else if(key==='hat'){
  local(-10,0,-.11,1,()=>{
   poly([-80,50,-45,-44,8,-78,52,-64,108,8,47,-18,77,50],deep);
   poly([-80,44,-44,-47,8,-78,45,-62,21,-39,61,43],red);
   poly([7,-78,52,-64,108,8,55,-23,24,-38],0xf24742);
   crystal(-9,-13,23,.2,1);
   dot(104,7,26,0xe3caaa);dot(101,3,24,fur);
   rounded(-93,25,181,49,20,0xe4ceb5);
   for(let i=0;i<8;i++)dot(-72+i*20,46,22,fur)
  })
 }else{
  // 玩偶礼签使用缝线爪印图案。
  dot(0,0,86,0xc67724);dot(0,-3,83,0xffc644);
  for(let j=0;j<36;j++){let a=tau*j/36;line(73*cos(a),73*sin(a)-3,73*cos(a+.087),73*sin(a+.087)-3,3,fur)}
  for(let i=0;i<4;i++)oval((i-1.5)*28,i===0||i===3?-20:-39,11,15,0x914820);
  oval(0,16,28,25,0x914820);dot(-19,26,17,0x914820);dot(19,26,17,0x914820);
  dot(-7,15,8,fur);dot(7,15,8,fur);poly([-14,19,14,19,0,33],fur);
 }
}


function giftBoxTop(){
 const ribbon=ramp(-40,0,80,0,[0xd68920,0xffdf72,0xfff5bc,0xffcb48,0xdb8524]);
 for(const s of [-1,1]){
  local(0,-36,0,1,()=>{
   pen.scale(s,1);
   pen.beginPath();pen.moveTo(0,-4);
   pen.bezierCurveTo(36,-82,128,-104,109,-29);
   pen.bezierCurveTo(104,2,48,-3,0,-4);
   pen.fillStyle=ramp(0,-68,10,68,[0xffe786,0xe89118,0xffca33,0xffeb90]);pen.globalAlpha=1;pen.fill();
   pen.beginPath();pen.moveTo(10,-8);pen.bezierCurveTo(94,-60,143,-11,10,-8);pen.fillStyle='#ad4c12';pen.fill()
  })
 }
 rounded(-175,-41,350,59,10,ramp(-175,0,350,0,[0xa51c30,0xf34243,0xd12236,0x84112c]));
 rounded(-170,-40,340,5,2,0xff7f65);
 rounded(-36,-41,72,59,3,ribbon);
 rounded(-26,-72,52,38,12,ribbon);
}
function giftTicket(){
 rounded(-233,-175,466,411,27,0xa06029);
 rounded(-233,-182,466,411,27,ramp(0,-182,0,411,[0xfffbee,0xffedc3]));
 rounded(-222,-171,444,390,20,0xd49c45);
 rounded(-220,-169,440,386,18,0xfff7df);
 for(let s of [-1,1]){
   glint(142*s,-127,12,0xb5741e);glint(137*s,-30,16,0xf4ac36);
   glint(160*s,14,8,0xe8ae4b);dot(167*s,-127,2.8,0xba7830);
 }
 local(0,-1,0,.94,()=>presentIcon(prize.art));
 function title(str,y,size,color,weight){
   set(color);pen.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
   pen.textBaseline='middle';pen.textAlign='center';pen.fillText(str,0,y,392)
 }
 title('你的圣诞礼物',-126,31,0x996025,500);
 title(prize.name,116,45,0x812335,700);
 title(prize.amount,168,31,0x36624f,600);
}
function finishDraw(){
 if(!prize||prize.shown)return;
 prize.shown=true;
 starButton.disabled=false;starButton.textContent='收下礼物';
 again.hidden=false;again.disabled=false;
 reader.textContent='你抽到了'+prize.name+prize.amount+'。'+phrases[choice];
 if(activeSound&&audio?.state==='running') [84,88,91,96].forEach((n,i)=>chime(n,audio.currentTime+i*.07,.042,1.37))
}
function giftScene(){
 if(!prize)return;
 if(age>=revealAt)finishDraw();
 if(age<.31)return;
 const u=clamp((age-.31)/.52),hop=1+2.65*(u-1)**3+1.65*(u-1)**2;
 const lift=clamp((age-.94)/.48),fly=clamp((age-1.01)/.74);
 const rise=1+2.32*(fly-1)**3+1.32*(fly-1)**2;
 let back=clamp((age-.31)/.43);
 box(-W/2,0,W,1000,0x020b1f,.72*back);
 glow(0,500,520,480,0xf5a53e,.31*back);
 glow(0,starsign,94,94,0xffc22c,.32*back);
 glint(0,starsign,31+6*cos(4*t),ivory,.93*back);
 if(fly>0&&age<4.1){
  const d=age-1.01;
  for(let j=0;j<82;j++){
   let a=j*2.4,v=130+j%11*32;
   let x=sin(a)*v*(1-exp(-2*d)),y=604-(460+cos(a)*280)*d+236*d*d;
   if(y<135||y>898)continue;
   let c=[0xffdc65,0xff6c5d,0x83e8df,0xfff7d8][j%4];
   local(x,y,a+d*(2+j%4),1,()=>{
    if(j%4===0)glint(0,0,10,c);else box(-3,-7,6,14,c,.93)
   })
  }
 }
 let x=age>.72&&age<1.03?7*sin(age*64):0;
 let y=1115-586*hop+141*rise;
 let s=(.28+.72*hop)*(1-.17*rise);
 local(x,y,(1-u)*.23+(.99-lift)*x*.005,s,()=>{
  oval(0,183,221,30,0x02081b,.55);
  rounded(-158,-12,316,176,13,0x65182b);
  oval(0,0,158,19,0x741125);
  if(fly>0){
   glow(0,0,344,295,0xffdb55,min(1,fly*4));
   local(0,-286*rise,-.072*(1-fly),(.27+.73*rise)/s,giftTicket)
  }
  rounded(-159,0,318,177,13,ramp(-159,0,318,0,[0x94152c,0xe02a3c,0xc51d31,0x760f2c]));
  for(let i=-3;i<=3;i++)for(let j=0;j<4;j++){
   if(!i)continue;
   const X=42*i+6*(j%2),Y=25+40*j;
   if((i+j)%3===0)glint(X,Y,10,0xffdc91,.95);else dot(X,Y,2.9,0xffde9b,.8)
  }
  rounded(-31,0,62,177,3,ramp(-31,0,62,0,[0xd47a1b,0xffdc66,0xfff0a6,0xf5bb43,0xb77421]));
  rounded(-157,0,314,7,3,0xff7050);
  if(lift<.99)local(-237*lift,-467*lift+122*lift*lift,-1.32*lift,1-lift**3,giftBoxTop)
 });
}
function acceptGift(){
 if(!prize)return;
 prize=null;again.hidden=true;starButton.textContent='点亮星星';
 starButton.disabled=false;reader.textContent=phrases[choice];age=5;
 draw()
}
function lightTree(){
 if(prize&&!prize.shown)return;
 const [name,amount,art]=gifts[Math.floor(Math.random()*gifts.length)];
 prize={name,amount,art,shown:false};
 starButton.disabled=true;starButton.textContent='拆礼物中…';again.disabled=true;again.hidden=true;
 reader.textContent='正在打开圣诞礼物';
 previous=choice;choice=(choice+1)%phrases.length;
 age=paused?5:0;
 draw();schedule();
 if(activeSound&&audio?.state==='running'){
  [79,84,88,91].forEach((n,i)=>chime(n,audio.currentTime+.08*i,.052,.93))
 }
}

function updateMotion(){
 motion.textContent=paused?'开启动画':'暂停动画';lastTime=0;
 if(paused){
  if(frameId)cancelAnimationFrame(frameId);
  frameId=0;
  if(prize){age=5;draw()}else if(age<.72){age=.91;draw()}
 }
 schedule()
}
starButton.addEventListener('click',()=>{
 if(!prize)lightTree();else if(prize.shown)acceptGift()
});
again.addEventListener('click',()=>{if(prize?.shown)lightTree()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&prize)acceptGift()});
canvas.addEventListener('click',ev=>{
 if(!prize){lightTree();return}
 if(!prize.shown)return;
 const b=canvas.getBoundingClientRect();
 const onStar=ev&&hypot(((ev.clientX-b.left)/b.width-.5)*W,(ev.clientY-b.top)/b.height*1000-starsign)<80;
 if(onStar)lightTree();else acceptGift()
});
canvas.addEventListener('pointermove',ev=>{
 const b=canvas.getBoundingClientRect();
 active=hypot(((ev.clientX-b.left)/b.width-.5)*W,(ev.clientY-b.top)/b.height*1000-starsign)<73
});
canvas.addEventListener('pointerleave',()=>{active=false});
motion.addEventListener('click',()=>{paused=!paused;updateMotion()});


let audio=null,volume=null,clock=0,beat=0,startNote=0;
// 八音盒旋律，每组数字依次为 MIDI 音高和时长。
const melody=[
 [67,2],[72,2],[72,1],[74,1],[72,1],[71,1],[69,2],[69,2],
 [69,2],[74,2],[74,1],[76,1],[74,1],[72,1],[71,2],[67,2],
 [67,2],[76,2],[76,1],[77,1],[76,1],[74,1],[72,2],[69,2],
 [67,1],[67,1],[69,2],[74,2],[71,2],[72,4],
 [67,2],[72,2],[72,2],[72,2],[71,4],[71,2],
 [72,2],[71,2],[69,2],[67,4],[74,2],
 [76,2],[74,1],[74,1],[72,1],[72,1],[79,2],[67,2],
 [67,1],[67,1],[69,2],[74,2],[71,2],[72,6],[0,4]
];
const chords=[[48,55,64],[53,60,65],[50,57,66],[55,59,62],[52,59,67],[53,60,65],[50,55,59],[48,55,64],[48,55,64],[55,59,62],[53,57,65],[55,59,62],[48,55,64],[53,60,65],[50,55,59],[48,55,64],[48,55,64]];
function chime(midi,start,strength,tail){
 if(!audio||!volume||midi===0)return;
 const hz=440*2**((midi-69)/12);
 for(let [mult,amt,len] of [[1,1,1],[2.003,.22,.67],[3.987,.066,.29]]){
   let o=audio.createOscillator(),g=audio.createGain(),end=start+tail*len;
   o.type='sine';o.frequency.value=hz*mult;
   g.gain.setValueAtTime(.00001,start);g.gain.exponentialRampToValueAtTime(strength*amt,start+.008);
   g.gain.exponentialRampToValueAtTime(.00001,end);
   o.connect(g);g.connect(volume);o.start(start);o.stop(end+.024);
   o.onended=()=>{o.disconnect();g.disconnect()}
 }
}
function playNext(){
 if(!audio||!activeSound)return;
 if(audio.state!=='running'){clock=audio.currentTime+.05;return}
 let advance=.249;
 if(clock<audio.currentTime-.14)clock=audio.currentTime+.03;
 while(clock<audio.currentTime+.36){
  let [tone,duration]=melody[startNote];
  chime(tone,clock,.125,1.88);
  for(let i=0;i<duration;i++){
   let k=beat+i-2;
   if(k<0||k%2)continue;
   let chord=chords[floor(k/6)%chords.length];
   chime(chord[k%6/2],clock+i*advance,k%6?.035:.061,2.24)
  }
  clock+=duration*advance;beat+=duration;startNote++;
  if(startNote===melody.length){startNote=0;beat=0;clock+=.93}
 }
}
let ticker=0,wanted=true;
function syncMusicUI(){
 music.textContent=wanted?'关闭八音盒':'播放八音盒';
 music.setAttribute('aria-pressed',wanted?'true':'false');
 music.dataset.waiting=wanted&&!activeSound?'true':'false';
}
function silenceSong(){
 activeSound=false;clearInterval(ticker);ticker=0;
 if(audio&&volume){
  let g=volume;volume=null;
  g.gain.setTargetAtTime(.0001,audio.currentTime,.044);
  setTimeout(()=>{try{g.disconnect()}catch(e){}},380)
 }
 syncMusicUI()
}
function unlockGraph(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return null;
 audio=audio||new AC();
 if(!volume){volume=audio.createGain();volume.gain.value=.78;volume.connect(audio.destination)}
 return audio
}
async function tryStart(fromGesture){
 if(activeSound&&audio&&audio.state==='running')return;
 if(!wanted)return;
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){if(fromGesture){wanted=false;syncMusicUI();reader.textContent='当前浏览器不支持音频播放，仍可点亮星星。'}return}
 try{
  const a=unlockGraph();
  if(a.state!=='running')await a.resume();
  if(!wanted||a.state!=='running'||activeSound)return;
  beat=0;startNote=0;clock=a.currentTime+.05;activeSound=true;
  playNext();clearInterval(ticker);ticker=setInterval(playNext,145);
 }catch(error){
  // 被自动播放策略拦住时不改按钮状态，等下一次触摸/点击或微信桥回调再解锁
 }
 syncMusicUI()
}
function toggleSong(){
 if(wanted&&activeSound){wanted=false;silenceSong();return}
 if(!wanted){wanted=true;syncMusicUI()}
 // 处于「开启但还没解锁」时，这次点击本身当作解锁手势直接开播
 tryStart(true)
}
music.addEventListener('click',toggleSong);
function unlockAudio(ev){
 if(!wanted)return;
 if(ev&&ev.target&&ev.target.closest&&ev.target.closest('[data-music]'))return;
 if(!activeSound||!audio||audio.state!=='running')tryStart(true)
}
['pointerdown','touchstart','touchend','mousedown','click','keydown'].forEach(type=>document.addEventListener(type,unlockAudio,{capture:true,passive:true}));
// 微信内置浏览器（Android X5）：桥就绪后且在 getNetworkType 回调里才允许自动出声
function onWxBridgeReady(){
 if(!wanted||activeSound)return;
 try{
  const bridge=window.WeixinJSBridge;
  if(bridge&&bridge.invoke){
   bridge.invoke('getNetworkType',{},()=>{if(wanted&&(!activeSound||!audio||audio.state!=='running'))tryStart(true)})
  }else tryStart(true)
 }catch(e){}
}
if(/MicroMessenger/i.test(navigator.userAgent||'')){
 if(window.WeixinJSBridge&&window.WeixinJSBridge.invoke)onWxBridgeReady();
 document.addEventListener('WeixinJSBridgeReady',onWxBridgeReady,false);
}
window.addEventListener('pageshow',()=>{if(wanted&&(!activeSound||!audio||audio.state!=='running'))tryStart(false)});
function resizeSoon(){clearTimeout(resizer);resizer=setTimeout(build,130)}
if('ResizeObserver' in window){new ResizeObserver(resizeSoon).observe(root)}
window.addEventListener('resize',resizeSoon);
if('IntersectionObserver' in window){
 new IntersectionObserver(entries=>{
  offscreen=!entries[0].isIntersecting;
  if(!offscreen){lastTime=0;schedule()}
 }).observe(canvas)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(activeSound)silenceSong()}
 else {lastTime=0;schedule();syncMusicUI();if(wanted)tryStart(false)}
});
reader.textContent=phrases[0];
syncMusicUI();tryStart(false);
build();updateMotion();
})();
