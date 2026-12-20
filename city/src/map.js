;(()=>{
 const {db,guide,coords,clamp,target,dist}=Drive
 const {cos,sin,hypot,PI}=Math
 const $=s=>document.getElementById(s)
 const format=m=>m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m'
 const bounds=p=>{
  const x=p.map(v=>v[0]),z=p.map(v=>v[1])
  return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]
 }
 const lines=[]
 for(const r of [...db.roads,...db.rails,...db.streams]){
  const p=r.p.filter((v,i)=>v[3]>=0||v[3]<-10000000||!v[3]||i===0||i===r.p.length-1)
  lines.push({...r,p,box:bounds(p)})
 }
 const poi=[...db.places].sort((a,b)=>rank(a)-rank(b))
 function rank(p){return p.name.includes('Road ')||p.name==='NH56 bridge'&&p.x>0?-1:({Rail:0,Water:1,Education:2,Bus:3,Town:4,Recreation:5,Shop:6,Health:9})[p.category]??7}
 function atlas(car,toast,warp,changed){
  const canvas=$('big'),state={x:0,z:0,s:.41,rot:0,light:false,heading:false},touch=new Map()
  const tour=['Dahod Railway Station','Chakaliya Road underbridge','Bus station · central','Chab Talav','Government Engineering College']
  let dest=null,path=null,pick=null,preview=null,leg=-1,redraw=true,moved=false
  const open=()=>!$('atlas').hidden
  function center(){
   state.x=car.x;state.z=car.z;state.rot=state.heading?-car.a:0;redraw=true
  }
  function choose(p,pan=true){
   pick=p;preview=guide(car,p)
   if(pan){state.x=p.x;state.z=p.z}
   const offset=target(p).d,loc=coords(p.x,p.z)
   $('details').textContent=p.name+' · '+(preview?format(preview.length):'No connected route')+'\n'+p.status+' · '+loc.map(v=>v.toFixed(5)).join(', ')+(offset>3?'\nNearest road '+format(offset)+' from pin':'')
   $('navigate').disabled=!preview
   $('travel').disabled=false;redraw=true
  }
  function list(){
   const text=$('search').value.trim().toLowerCase(),category=$('category').value
   const root=$('results');root.replaceChildren()
   if(/^[-+.0-9]+[, ]+[-+.0-9]+$/.test(text)){
    const [lat,lon]=text.split(/[, ]+/).map(Number)
    const x=(lon-db.origin[1])*db.scale[0],z=(db.origin[0]-lat)*db.scale[1]
    if(Math.max(Math.abs(x),Math.abs(z))<6085){
     const b=document.createElement('button')
     b.textContent='Pin '+lat+', '+lon
     b.onclick=()=>choose({x,z,name:'Coordinate pin',status:'User coordinates'})
     root.append(b)
    }
   }
   for(const p of poi.filter(p=>(!category||p.category===category)&&(p.name+' '+p.category).toLowerCase().includes(text))){
    const b=document.createElement('button'),small=document.createElement('small')
    b.textContent=p.name;small.textContent=p.category+' · '+format(hypot(p.x-car.x,p.z-car.z))+' away'
    b.append(small);root.append(b)
    b.onclick=()=>{root.querySelector('.selected')?.classList.remove('selected');b.classList.add('selected');choose(p)}
   }
   if(!root.children.length)root.textContent='No matching mapped places'
  }
  for(const cat of [...new Set(poi.map(p=>p.category))].sort())$('category').add(new Option(cat,cat))
  $('category').onchange=$('search').oninput=list
  function show(value){
   $('atlas').hidden=!value
   if(value){
    center();list()
    if(dest)choose(dest,false)
    $('pano').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+coords(car.x,car.z).join('%2C')+'&heading='+((car.a*180/PI%360+360)%360)
   }else $("search").blur();changed?.()
  }
  function clear(){
   dest=path=pick=preview=null;leg=-1
   $('gps').hidden=true;$('details').textContent='Choose a destination or tap the map'
   $('navigate').disabled=$('travel').disabled=true;$('tour').textContent='City tour';redraw=true
  }
  function update(){
   if(!dest)return
   path=guide(car,dest)
   $('gps').hidden=false
   if(!path){$('turn').textContent='No connected route';$('remain').textContent='Return to a mapped road';return}
   if(path.length<12&&path.offset<12&&hypot(car.x-path.end.x,car.z-path.end.z)<16&&Math.abs(car.y-path.end.y)<1.5){
    if(leg>=0&&leg<tour.length-1){leg++;dest=poi.find(p=>p.name===tour[leg]);update();return}
    toast(leg>=0?'Tour complete':'Reached the nearest road');clear();return
   }
   $('turn').textContent=(path.offset>8?'Return to road':path.next)+' · '+format(path.offset>8?path.offset:path.meters)
   $('remain').textContent=(leg>=0?(leg+1)+'/5 · ':'')+dest.name+' · '+format(path.length)+' · ~'+Math.max(1,Math.ceil(path.length/420))+' min'
  }
  $('navigate').onclick=()=>{dest=pick;leg=-1;$('tour').textContent='City tour';show(false);update()}
  $('travel').onclick=()=>{const q=target(pick);clear();warp(q);show(false);toast('Fast travel · nearest road')}
  $('clear').onclick=clear
  $('tour').onclick=()=>{
   if(leg>=0){clear();return}
   leg=0;dest=poi.find(p=>p.name===tour[0]);$('tour').textContent='End tour';show(false);update()
  }
  $('center').onclick=center
  $('theme').onclick=()=>{state.light=!state.light;$('theme').textContent=state.light?'Dark':'Light';redraw=true}
  $('orient').onclick=()=>{state.heading=!state.heading;$('orient').textContent=state.heading?'Heading up':'North up';center()}
  function origin(){return innerWidth<=620?[innerWidth/2,innerHeight*.245]:[innerWidth/2+(innerWidth>900?135:88),innerHeight/2]}
  function unproject(x,z){
   const [u,v]=origin(),s=state.s,c=cos(state.rot),m=sin(state.rot)
   return [state.x+((x-u)*c+(z-v)*m)/s,state.z+((z-v)*c-(x-u)*m)/s]
  }
  function zoom(f,x=origin()[0],z=origin()[1]){
   const a=unproject(x,z)
   state.s=clamp(state.s*f,.026,6)
   const b=unproject(x,z)
   state.x+=a[0]-b[0];state.z+=a[1]-b[1];redraw=true
  }
  $('zoomIn').onclick=()=>zoom(1.55);$('zoomOut').onclick=()=>zoom(1/1.55)
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0025),e.clientX,e.clientY)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);moved=touch.size>1}
  canvas.onpointermove=e=>{
   if(!touch.has(e.pointerId))return
   const a=touch.get(e.pointerId),b=[e.clientX,e.clientY]
   if(!moved&&dist(a,b)<4)return
   moved=true
   const other=[...touch.values()].find(x=>x!==a)
   if(other)zoom(dist(b,other)/Math.max(1,dist(a,other)),(b[0]+other[0])/2,(b[1]+other[1])/2)
   else{const p=unproject(...a),q=unproject(...b);state.x+=p[0]-q[0];state.z+=p[1]-q[1]}
   touch.set(e.pointerId,b);redraw=true
  }
  canvas.onpointercancel=e=>touch.delete(e.pointerId)
  canvas.onpointerup=e=>{
   touch.delete(e.pointerId)
   if(moved)return
   const [x,z]=unproject(e.clientX,e.clientY)
   const p=markers.find(p=>hypot(p.x-x,p.z-z)*state.s<13)
   if(!p&&Drive.snap(x,z).d>250){toast('Pick a point closer to a mapped road');return}
   choose(p||{x,z,name:'Waypoint',status:'Map pin'},false)
  }
  let markers=[]
  function draw(big){
   if(big&&!redraw&&canvas.width===Math.round(innerWidth*ratio()))return
   const cvs=big?canvas:$('mini'),g=cvs.getContext('2d'),dpr=big?ratio():2
   const W=big?innerWidth:190,H=big?innerHeight:164
   if(big){redraw=false;markers=[];cvs.width=Math.round(W*dpr);cvs.height=Math.round(H*dpr)}
   const [u,v]=big?origin():[95,99]
   const {x,z,s,rot,light}=big?state:{...car,s:.78/(1+Math.abs(car.v)*.033),rot:-car.a,light:false}
   const c=cos(rot),m=sin(rot),R=hypot(W,H)/s
   const screen=(X,Z)=>[u+((X-x)*c-(Z-z)*m)*s,v+((Z-z)*c+(X-x)*m)*s]
   g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=light?'#e4ebea':'#172a33';g.fillRect(0,0,W,H)
   g.save();g.translate(u,v);g.rotate(rot);g.scale(s,s);g.translate(-x,-z);g.lineCap=g.lineJoin='round'
   function line(p){g.moveTo(p[0][0],p[0][1]);for(let j=1;j<p.length;j++)g.lineTo(p[j][0],p[j][1])}
   function fill(p,color){g.beginPath();line(p);g.fillStyle=color;g.fill()}
   for(const p of db.water)fill(p,light?'#8ad4e8':'#225670')
   for(const b of db.parks)fill(b.p,light?'#a4d5ac':'#295a47')
   if(s>.51)for(const b of db.blocks)if(!b.hidden&&Math.abs(x-b.p[0][0])<R&&Math.abs(z-b.p[0][1])<R)fill(b.p,light?'#c1cecf':'#344851')
   const visible=lines.filter(({box:b})=>b[0]<x+R&&b[1]<z+R&&b[2]>x-R&&b[3]>z-R)
   const styles=[
    [r=>!r.kind,'#3888af',1.5],[r=>r.kind==='rail','#ab9892',1,[4,3]],
    [r=>r.kind&&r.kind!=='rail'&&!r.restricted&&!r.grade&&r.w<6,light?'#fff':'#536874',1.8],
    [r=>r.kind&&r.kind!=='rail'&&!r.restricted&&!r.grade&&r.w>=6,light?'#a8b5bd':'#a1b2ba',3.2],
    [r=>r.restricted,'#e1857d',1.7,[2,3]],[r=>r.grade<0,'#c8a4fd',4,[6,3]],[r=>r.grade>0&&r.kind!=='rail','#f5b565',4]]
   for(const [test,color,w,dash=[]]of styles){
    g.beginPath();for(const r of visible)if(test(r))line(r.p)
    g.strokeStyle=color;g.setLineDash(dash.map(v=>v/s));g.lineWidth=Math.max(w/s,w*1.56);g.stroke()
   }
   g.setLineDash([])
   const route=big&&pick?preview:path
   if(route){g.beginPath();line(route.points);g.lineWidth=7/s;g.strokeStyle='#113736';g.stroke();g.lineWidth=4.5/s;g.strokeStyle='#47ebbc';g.stroke()}
   g.restore()
   const used=[],ink=light?'#193039':'#f0f6fb'
   function label(txt,X,Y){
    g.font='600 12px system-ui';g.textAlign='left'
    const w=g.measureText(txt).width
    if(used.some(([a,b,l])=>Math.abs(Y-b)<19&&X<a+l+10&&X+w+10>a))return
    used.push([X,Y,w]);g.strokeStyle=light?'#fff':'#0d222c';g.lineWidth=3;g.strokeText(txt,X,Y);g.fillStyle=ink;g.fillText(txt,X,Y)
   }
   const active=big?pick:dest
   for(const p of (active?[active,...poi.filter(v=>v!==active)]:poi)){
    const [X,Y]=screen(p.x,p.z)
    if(X<0||X>W||Y<0||Y>H||p!==active&&rank(p)>5&&s<.34)continue
    const selected=p===active
    
    if(!selected&&used.some(([a,b])=>hypot(X-a,Y-b)<22))continue
    if(big)markers.push(p)
    g.fillStyle=selected?'#fe764c':p.category==='Health'?'#f89696':p.category==='Rail'?'#9cbafd':'#ffc477'
    g.strokeStyle='#1d3440';g.lineWidth=1.5;g.beginPath();g.arc(X,Y,selected?7:big?4:2.8,0,2*PI);g.fill();g.stroke()
    if(big&&(selected||rank(p)<6||s>.85))label(p.name,X+9,Y+4)
   }
   if(big&&s>.85){
    g.fillStyle=light?'#415567':'#273846'
    for(const r of visible)if(r.dir&&!r.restricted){
     let prev=null
     for(let i=1;i<r.p.length;i++){
      const a=r.p[i-1],b=r.p[i],pos=screen((a[0]+b[0])/2,(a[1]+b[1])/2)
      if(prev&&dist(prev,pos)<55)continue
      prev=pos
      g.save();g.translate(...pos);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0])+(r.dir<0?PI:0))
      g.beginPath();g.moveTo(5,0);g.lineTo(-3,-3);g.lineTo(-3,3);g.fill();g.restore()
     }
    }
   }
   if(big&&s>.18)for(const r of visible)if(r.name&&r.kind!=='rail'){const p=r.p[r.p.length>>1];label(r.name,...screen(...p))}
   const [X,Y]=screen(car.x,car.z)
   g.save();g.translate(X,Y);g.rotate(car.a+rot);g.beginPath();g.moveTo(0,-13);g.lineTo(9,10);g.lineTo(0,6);g.lineTo(-9,10);g.closePath();g.fillStyle='#9effdc';g.strokeStyle='#092527';g.lineWidth=3;g.stroke();g.fill();g.restore()
   if(big){
    const scale=[10,20,50,100,200,500,1000,2000,5000].find(m=>m*s>=56)||5000
    const y=H*(innerWidth<621?.39:.9),a=innerWidth>620?W-155:18
    g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.moveTo(a,y-4);g.lineTo(a,y);g.lineTo(a+scale*s,y);g.lineTo(a+scale*s,y-4);g.stroke()
    g.fillStyle=ink;g.font='bold 12px system-ui';g.textAlign='center';g.fillText(format(scale),a+scale*s/2,y-8)
   }
   const nx=big?W-61:21,ny=big?Math.min(302,H*.41):21
   g.fillStyle='#102330';g.beginPath();g.arc(nx,ny,16,0,2*PI);g.fill()
   g.font='bold 10px system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText('N',nx,ny+3);g.fillStyle='#ff956d';g.beginPath();g.arc(nx+sin(rot)*12,ny-cos(rot)*12,2.6,0,2*PI);g.fill()
  }
  function ratio(){return Math.min(2,devicePixelRatio)}
  return {show,open,update,draw,clear,get path(){return path},resize(){redraw=true}}
 }
 Drive.atlas=atlas
})()
