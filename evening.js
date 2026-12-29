/* Last Post. Both views use one continuous model-space simulation.
   The clock advances only while underway or loading. */
'use strict';
const get=id=>document.getElementById(id);
const ctx=get('glass').getContext('2d',{alpha:false});
const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=1200;
const ice=sheet.getContext('2d');
const art={},TWO=Math.PI*2;
const names=['South Slip','Mill Wharf','Fish Market','Brass Yard'];
const {starts,sq,point,makeCourse}=Harbor;
const colors=['#b5edde','#ffe2a1','#ed9981','#f8d169'];

let ready=false,clock=0,journey=0,focus=0,heading=1.5,pos,chart=false,paused=false,boatTo=-1,bags=[],clockText='',track=[],wake=[],warning=0,arrived=false,hover=-1,since=0,course=null,distance=0,v=0;
const project=([x,y])=>[4.8*x,600+4.8*(chart?(y-130):(y-118.8)*.8191520443)];
const unproject=([x,y])=>[x/4.8,chart?130+(y-600)/4.8:118.8+(y-600)/3.93192981];
const pins=names.map((n,i)=>{
  const b=document.createElement('button');
  b.type='button';b.className='pin';b.title=(i?'Pick up post at ':'Return to ')+n+' ('+i+')';
  b.innerHTML='<b>'+i+'</b>'+n;
  get('pins').appendChild(b);
  b.onclick=()=>sail(i);
  b.onpointerenter=()=>hover=i;b.onpointerleave=()=>hover=-1;
  return b;
});
function pinxy(i){
  const [x,y]=project(starts[i]),offsets=chart?[[155,16],[-58,-111],[0,-103],[47,-126]]:[[158,66],[-68,-111],[-1,-104],[59,-132]];
  return [x+offsets[i][0],y+offsets[i][1]];
}
function camera(c){
  chart=c;
  get('chart').setAttribute('aria-pressed',String(c));
  get('game').setAttribute('aria-pressed',String(!c));
  pins.forEach((pin,i)=>{
    const [x,y]=pinxy(i);
    pin.style.left=x/19.2+'%';pin.style.top=y/12+'%';
  });
}
const timeOf=n=>String((18+Math.floor(Math.ceil(n)/60))%24).padStart(2,'0')+':'+String(Math.ceil(n)%60).padStart(2,'0');
function tip(t){
  get('message').textContent=t;get('message').hidden=false;warning=2.18;
}
function instruments(){
  pins.forEach((b,i)=>{
    b.classList.toggle('done',bags.includes(i));
    b.classList.toggle('target',boatTo===i||(!i&&bags.length===3&&!arrived));
    b.firstChild.textContent=bags.includes(i)?'✓':i?i:'⚓';
  });
  Array.from(get('mail').children).forEach((b,i)=>{
    b.classList.toggle('yes',bags.includes(i+1));
    b.textContent=bags.includes(i+1)?'✓':i+1;
  });
  get('pause').textContent=paused?'Resume':'Pause';
  get('action').textContent=paused?'HOLDING POSITION':arrived?'ROUND COMPLETE':course?'UNDER WAY':bags.length===3?'LAST LEG':'EVENING RUN';
  get('goal').textContent=paused?'Resume to continue. The clock is stopped.':arrived?'All three mail bags are ashore.':
    course?(boatTo>=0?'Bound for '+names[boatTo]+'   ·   ':'On passage   ·   ')+'Back at South Slip by 19:00.':
    bags.length===3?'All aboard. Choose South Slip to deliver the post.':
    bags.length?'Choose the next pier. Return home by 19:00.':'Choose a stop. Collect all three bags and get home by 19:00.';
  get('clock').textContent=timeOf(clock);
}
function pause(){
  if(arrived)return;
  paused=!paused;instruments();
}
function reset(){
  pos=[...starts[0]];bags=[];clock=0;journey=0;distance=0;v=0;track=[pos];wake=[];
  heading=Math.PI*.5;course=null;paused=false;arrived=false;boatTo=-1;focus=0;hover=-1;
  get('message').hidden=true;get('finish').hidden=true;warning=0;get('clock').classList.remove('warn');
  clockText='';instruments();
}
function sail(i,p){
  if(!ready||arrived)return;
  if(paused){tip('Resume before setting a course.');return;}
  const target=i>=0?starts[i]:p;
  if(sq(pos,target)<.25){tip('Already here. Try another berth.');return;}
  const candidate=makeCourse(pos,target);
  if(!candidate){tip('Too shallow. Choose open water or a marked pier.');return;}
  course=candidate;distance=0;boatTo=i;focus=1;warning=0;get('message').hidden=true;
  instruments();
}
function land(){
  if(boatTo>0&&!bags.includes(boatTo)){
    bags.push(boatTo);clock+=2;
    tip(names[boatTo]+'   /   Mail loaded   +2 min');
  }else if(!boatTo){
    if(bags.length===3){
      arrived=true;
      get('message').hidden=true;
      get('finish').hidden=false;
      get('arrival').textContent=clock<=60?'Right on time.':'Missed the post.';
      const miles=journey/20*.068;
      get('timetable').textContent=bags.map(i=>names[i]).join(' → ')+' → South Slip. '+(miles.toFixed(2))+' nautical miles. Alongside at '+timeOf(clock)+'. '+(clock<=60?'The last mail boat is still here.':'Try taking the two outer ports on different legs.');
      get('replay').focus();
    }else tip('Collect the remaining mail before returning.');
  }
  course=null;distance=0;boatTo=-1;v=0;instruments();
}
function advance(dt){
  if(warning>0){warning-=dt;if(warning<=0)get('message').hidden=true;}
  if(paused||arrived)return;
  since+=dt;
  for(let w of wake)w.age+=dt;
  while(wake.length&&wake[0].age>1.36)wake.shift();
  if(!course)return;
  const {ds,points,length}=course;
  v=Math.min(45,v+78*dt,Math.max(7,Math.sqrt(2*105*(length-distance))));
  const moved=Math.min(length-distance,v*dt);
  distance+=moved;journey+=moved;
  clock+=moved/20*1.61;
  while(focus<ds.length-1&&ds[focus]<distance)focus++;
  const a=points[focus-1],b=points[focus];
  const t=(distance-ds[focus-1])/(ds[focus]-ds[focus-1]||1);
  pos=point(a,b,Math.min(1,t));
  const want=Math.atan2(a[1]-b[1],b[0]-a[0]);
  const diff=Math.atan2(Math.sin(want-heading),Math.cos(want-heading));
  heading+=Math.max(-dt*9.1,Math.min(dt*9.1,diff));
  if(sq(track[track.length-1],pos)>2.13){
    track.push(pos);
    if(track.length>1900)track.shift();
  }
  if(!wake.length||sq(wake[wake.length-1].p,pos)>1.08)wake.push({p:pos,age:0,heading});
  if(distance>=length-.000001){pos=points[points.length-1];track.push(pos);land();}
  const tcode=timeOf(clock);
  if(tcode!==clockText){clockText=tcode;get('clock').textContent=tcode;get('clock').classList.toggle('warn',clock>55);}
}
function path(g,pts,c,w,dash=[],off=0){
  if(!pts.length)return;
  g.save();g.beginPath();g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.strokeStyle=c;
  g.setLineDash(dash);g.lineDashOffset=off;g.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);
  g.stroke();g.restore();
}
function circle(g,x,y,r,st,wd=2,fill=null){
  g.beginPath();g.arc(x,y,r,0,TWO);
  if(fill){g.fillStyle=fill;g.fill();}
  if(st){g.strokeStyle=st;g.lineWidth=wd;g.stroke();}
}
function headingAt(p,h,d,b=0){
  return [p[0]+d*Math.cos(h)+b*Math.sin(h),p[1]-d*Math.sin(h)+b*Math.cos(h)];
}
function paint(){
  const width=1920,height=1200;
  ctx.drawImage(art[chart?'chart':'play'],0,0,width,height);
  ice.clearRect(0,0,width,height);
  if(!get('port').classList.contains('clear')){
    if(track.length>2)path(ice,track.map(project),'#fffae672',2.4,[3,10]);
    if(course){
      const trail=[project(pos)];
      for(let i=focus;i<course.points.length;i+=3)trail.push(project(course.points[i]));
      trail.push(project(course.points[course.points.length-1]));
      path(ice,trail,'#0626368f',7);
      path(ice,trail,'#ffd677',4,[9,14],-since*25);
      if(boatTo<0)circle(ice,...trail[trail.length-1],9,'#fff8d6',3);
    }
  }
  for(const s of [-1,1]){
    for(let k=0;k<wake.length;k++){
      let a=wake[k],t=a.age/1.36;
      const p=headingAt(a.p,a.heading,-7, s*(3.69+7.7*t));
      const [x,y]=project(p);
      circle(ice,x,y,1.4+2.73*t,null,0,'rgba(235,255,247,'+(.73*(1-t))+')');
      let [sx,sy]=project(headingAt(a.p,a.heading,-8,s*(2.47+4.12*t)));
      circle(ice,sx,sy,2.72+4.1*t,null,0,'rgba(220,249,236,'+(.43*(1-t))+')');
    }
  }
  const [x,y]=project(pos);
  const k=(Math.round(heading/TWO*32)%32+32)%32;
  ice.save();ice.translate(x+3,y+4);ice.scale(1,chart?1:.819);ice.rotate(-heading);
  ice.shadowColor='#073744bb';ice.shadowBlur=9;
  ice.beginPath();ice.ellipse(0,0,48,19,0,0,TWO);ice.fillStyle='#00263780';ice.fill();ice.restore();
  ice.drawImage(art[chart?'chart-launch':'play-launch'],(k%8)*192,Math.floor(k/8)*192,192,192,x-67.2,y-67.2+1.023*Math.sin(2.7*since),134.4,134.4);
  if(!chart){
    ice.globalCompositeOperation='destination-out';ice.drawImage(art.reef,0,0,width,height);
    ice.globalCompositeOperation='source-over';
  }
  ctx.drawImage(sheet,0,0);
  if(get('port').classList.contains('clear'))return;
  for(let i=0;i<4;i++){
    const [px,py]=project(starts[i]),[lx,ly]=pinxy(i);
    const hot=boatTo===i||hover===i||(!i&&bags.length===3),isHere=sq(starts[i],pos)<10.51;
    const c=hot?'#ffda76':bags.includes(i)?'#b5fbe0':'#fff9df';
    let l=Math.hypot(px-lx,py-ly),r=isHere?49:18;
    path(ctx,[[lx,ly],[px+(lx-px)*r/l,py+(ly-py)*r/l]],'#17354495',5);
    path(ctx,[[lx,ly],[px+(lx-px)*r/l,py+(ly-py)*r/l]],c,2);
    if(!isHere){
      circle(ctx,px,py,14,c,3.4,'#073643b0');
      circle(ctx,px,py,5,null,0,c);
      circle(ctx,px,py,19+4*Math.sin(since*2+i),hot?'#fbe288c4':'#fffde46d',2.2);
    }
  }
  if(course){
    let v=project(headingAt(pos,heading,14));
    circle(ctx,...v,5.8,'#112b3c',2,'#ffe891');
  }
  if(!chart&&pos[1]<75&&pos[0]>185&&pos[0]<270){
    ctx.save();ctx.setLineDash([6,7]);circle(ctx,x,y,50,'#fff5c6',2.8);ctx.restore();
  }
}
get('glass').addEventListener('click',e=>{
  if(get('port').classList.contains('clear')){get('port').classList.remove('clear');return;}
  const b=get('glass').getBoundingClientRect();
  const here=[1920*(e.clientX-b.left)/b.width,1200*(e.clientY-b.top)/b.height];
  const hit=starts.findIndex(p=>sq(project(p),here)<61);
  sail(hit,unproject(here).map(Math.round));
});
get('game').onclick=()=>camera(false);get('chart').onclick=()=>camera(true);
get('pause').onclick=pause;get('again').onclick=get('replay').onclick=reset;
window.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(k==='m')camera(!chart);
  else if(k==='r')reset();
  else if(k==='h')get('port').classList.toggle('clear');
  else if(k===' '){e.preventDefault();pause();}
  else if(k.length===1&&'0123'.includes(k))sail(Number(k));
});
reset();camera(false);
let previous;
function frame(t){
  advance(previous!==undefined?Math.min(.08,(t-previous)/1000):0);
  previous=t;paint();requestAnimationFrame(frame);
}
Promise.all(['chart','play','chart-launch','play-launch','reef'].map(n=>{
  const img=new Image();art[n]=img;img.src=n+(n==='reef'?'.png':'.webp');return img.decode();
})).then(()=>{ready=true;get('loading').hidden=true;requestAnimationFrame(frame);}).catch(()=>{
  get('loading').textContent='Missing harbour art. Open index.html with its original files alongside it.';
});
