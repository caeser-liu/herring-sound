/* Herring Sound · the pilot chart.
   Every cell is five centimetres of model space. The pixels are laid down
   separately, so distance and steering stay identical on both lenses. */
'use strict';
const Harbor = (function (water) {
  const {w,h,starts}=water;
  const depth=Uint8Array.from(atob(water.grid),c=>c.charCodeAt(0));
  const cell=(x,y)=> y*w+x;
  const xy=i=>[i%w,Math.floor(i/w)];
  const sq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const point=(a,b,r)=>a.map((v,j)=>v+r*(b[j]-v));
  function clear(x,y) {
    x=Math.round(x);y=Math.round(y);
    return x>=0 && y>=0 && x<w && y<h ? depth[cell(x,y)] : 0;
  }
  function afloat(a,b){
    let steps=Math.ceil(sq(a,b)*3);
    for(let i=0;i<=steps;i++){
      const [x,y]=point(a,b,i/Math.max(1,steps));
      if(!clear(x,y))return false;
    }
    return true;
  }
  // Heap entries are pairs of a tentative f score and a packed chart cell.
  function insert(q,v){
    let i=q.length;
    q.push(v);
    while(i>0){
      const parent=(i-1)>>1;
      if(q[parent][0]<=v[0])break;
      q[i]=q[parent];i=parent;
    }
    q[i]=v;
  }
  function pop(q){
    const result=q[0],last=q.pop();
    if(q.length){
      let i=0;
      while(2*i+1<q.length){
        let k=2*i+1;
        if(k+1<q.length && q[k+1][0]<q[k][0])k++;
        if(last[0]<=q[k][0])break;
        q[i]=q[k];i=k;
      }
      q[i]=last;
    }
    return result[1];
  }
  function route(from,to) {
    const a=cell(...from.map(Math.round)),b=cell(...to.map(Math.round));
    if(!clear(...from)||!clear(...to))return null;
    if(afloat(from,to))return [from,to];
    const cost=new Float64Array(depth.length).fill(Infinity),closed=new Uint8Array(depth.length);
    const prev=new Int32Array(depth.length).fill(-1),q=[[0,a]];
    cost[a]=0;
    while(q.length){
      const p=pop(q);
      if(closed[p])continue;
      if(p===b)break;
      closed[p]=1;
      const [x,y]=xy(p);
      for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
        const i=cell(x+u,y+v),d=depth[i];
        if(!d||closed[i]||(v&&u&&(!depth[p+u]||!depth[p+v*w])))continue;
        const c=cost[p]+(v&&u?Math.SQRT2:1)*(1+.65*Math.exp(-d/25));
        if(c>=cost[i])continue;
        cost[i]=c;prev[i]=p;
        insert(q,[c+Math.hypot(to[0]-x-u,to[1]-y-v),i]);
      }
    }
    if(prev[b]===-1)return null;
    const rev=[to];
    for(let i=prev[b];i!==a;i=prev[i])rev.push(xy(i));
    rev.push(xy(a),from);rev.reverse();
    const path=[from];
    // Keep the broad A* corridor and remove only bends with safe sightlines.
    for(let i=0;i<rev.length-1;){
      let j=rev.length-1;
      while(j>i+1&&!afloat(rev[i],rev[j]))j--;
      if(!afloat(rev[i],rev[j]))return null;
      if(sq(path[path.length-1],rev[j])>.00001)path.push(rev[j]);
      i=j;
    }
    return path;
  }
  function makeCourse(a,b) {
    let raw=route(a,b);
    if(!raw)return null;
    let out=[raw[0]];
    function extend(q){
      const z=out[out.length-1],n=Math.max(1,Math.ceil(sq(z,q)/.4));
      for(let j=1;j<=n;j++)out.push(point(z,q,j/n));
    }
    for(let i=1;i+1<raw.length;i++){
      const u=raw[i-1],v=raw[i],z=raw[i+1];
      const k=Math.min(9,sq(u,v)*.43,sq(v,z)*.43);
      let arc;
      for(let span=k;span>.08;span*=.55){
        const aa=point(v,u,span/sq(u,v)),bb=point(v,z,span/sq(v,z));
        const parts=Math.max(6,Math.ceil(6*span));
        const pts=Array.from({length:parts+1},(_,n)=>{
          let t=n/parts;return point(point(aa,v,t),point(v,bb,t),t);
        });
        if(pts.every((p,i)=>!i||afloat(pts[i-1],p))){arc=pts;break;}
      }
      if(arc)arc.forEach(extend);else extend(v);
    }
    extend(b);
    if(!out.every((p,i)=>!i||afloat(out[i-1],p))){
      out=[raw[0]];raw.slice(1).forEach(extend);
    }
    const ds=[0];
    for(let i=1;i<out.length;i++)ds.push(ds[i-1]+sq(out[i-1],out[i]));
    return {points:out,ds,length:ds[ds.length-1]};
  }
  return {starts,clear,afloat,sq,point,makeCourse};
})(SOUND);
