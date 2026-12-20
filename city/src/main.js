;(()=>{
 const $=s=>document.getElementById(s),D=Drive
 const settings={survey:false,quality:1,time:16.6,cycle:true,weather:'Clear',traffic:true,sound:false,display:true,sensitivity:1}
 try{Object.assign(settings,JSON.parse(localStorage.getItem('dahod-v2')||'{}'))}catch{}
 const save=()=>{try{localStorage.setItem('dahod-v2',JSON.stringify(settings))}catch{}}
 const car=D.vehicle(),world=D.world($('world'),settings)
 const rig=D.cameraRig(world.camera,$('world')),body=D.player(world.scene),audio=D.audio(),traffic=D.traffic(world.scene,settings)
 let keys={},timer,paused=false,frames=0,clock=0,accrued=0,uiTime=0,gpsTime=0,last=performance.now(),buttons=[]
 const toast=text=>{$('toast').textContent=text;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2700)}
 function reset(q){
  D.recover(car,q);rig.snap=true;world.stream(car.x,car.z,true);atlas.update()
 }
 const atlas=D.atlas(car,toast,reset,visibility)
 function visibility(){
  $('surveyInfo').hidden=!settings.survey
  $('hud').hidden=paused||atlas.open()||!settings.display
  $('touch').hidden=paused||atlas.open()
  for(const k of ['cockpit','hood'])$(k).hidden=paused||atlas.open()||rig.mode!==(k==='hood'?2:1)
 }
 function release(){
  keys={};for(const b of document.querySelectorAll('[data-key]'))b.classList.remove('active')
  audio.update(car,false)
 }
 function pause(value){
  release();paused=value;$('menu').hidden=!value
  if(value)$('time').value=settings.time
  visibility()
 }
 function map(value){release();atlas.show(value);visibility()}
 $('map').onclick=$('mini').onclick=()=>map(true)
 $('closeMap').onclick=()=>map(false)
 $('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false)
 $('reset').onclick=()=>{reset();pause(false);toast('Recovered on the nearest road')}
 $('cam').onclick=()=>{
  rig.mode=(rig.mode+1)%5;rig.yaw=rig.pitch=0;visibility()
  toast(['Chase','Cockpit','Bonnet','Cinematic','Aerial'][rig.mode])
 }
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is unavailable in this browser')}
 }
 $('lights').onclick=()=>{car.lights=!car.lights;toast(car.lights?'Headlights on':'Headlights off')}
 for(const [k,v]of Object.entries(settings)){
  const el=$(k),attr=k==='quality'?'selectedIndex':typeof v==='boolean'?'checked':'value'
  el[attr]=v
  el.oninput=()=>{
   settings[k]=typeof v==='number'?Number(el[attr]):el[attr]
   if(k==='sound'&&settings.sound)audio.start()
   if(k==='quality')world.resize()
   visibility();save()
  }
 }
 function action(k){
  if(k==='escape'){if(atlas.open())map(false);else pause(!paused);return}
  if(k==='m'&&!paused){map(!atlas.open());return}
  if(paused||atlas.open())return
  const id={c:'cam',l:'lights',r:'reset'}[k]
  if(id)$(id).click()
  if(k==='u'){$('display').checked=!settings.display;$('display').oninput()}
 }
 window.onkeydown=e=>{
  const k=e.key.toLowerCase()
  if(e.target===$('search')&&k!=='escape')return
  if(k===' '||k.startsWith('arrow'))e.preventDefault()
  if(!e.repeat){if(settings.sound)audio.start();action(k)}
  keys[k]=true
 }
 window.onkeyup=e=>keys[e.key.toLowerCase()]=false
 window.onblur=()=>{release();if(!atlas.open())pause(true)}
 window.onresize=()=>{world.resize();atlas.resize()}
 for(const b of document.querySelectorAll('[data-key]')){
  const k=b.dataset.key
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);if(settings.sound)audio.start();keys[k]=true;b.classList.add('active')}
  b.onpointercancel=b.onlostpointercapture=b.onpointerup=()=>{keys[k]=false;b.classList.remove('active')}
 }
 function input(){
  let gp
  try{gp=navigator.getGamepads?.()?.[0]}catch{}
  const axis=gp?.axes[0]||0,press=i=>gp?.buttons[i]?.value||0
  for(const [i,k]of [[3,'c'],[2,'r'],[8,'m'],[9,'escape'],[5,'l']]){
   if(press(i)>.5&&!buttons[i])action(k)
   buttons[i]=press(i)>.5
  }
  return {steer:Number(!!(keys.d||keys.arrowright))-Number(!!(keys.a||keys.arrowleft))+(Math.abs(axis)>.12?axis:0),
   gas:keys.w||keys.arrowup?1:press(7),reverse:keys.s||keys.arrowdown?1:press(6),hand:keys[' ']||press(0)>.4,
   rear:keys.b||press(4)>.4,horn:keys.h||press(1)>.4,sensitivity:settings.sensitivity}
 }
 function hud(){
  const v=Math.abs(car.v),r=car.road
  if(settings.survey){
   const pos=D.coords(car.x,car.z).map(n=>n.toFixed(6)).join(', ')
   const rel=car.y-D.ground(car.x,car.z)
   $('surveyInfo').textContent=pos+'  ·  '+(r?'OSM way '+r.id+'  ·  ~'+r.w.toFixed(1)+' m wide':'Off road')+'  ·  '+(rel>0?'+':'')+rel.toFixed(1)+' m model offset'
  }
  $('street').textContent=r?.name||(r?r.kind.replace('_',' ')+' road':'Off road')
  let near=null,best=400
  for(const p of D.db.places){
   if(!['Rail','Education','Water','Bus','Town','Recreation'].includes(p.category))continue
   const d=Math.hypot(p.x-car.x,p.z-car.z)
   if(d<best){near=p;best=d}
  }
  $('area').textContent=near?'Near '+near.name:'Dahod · Gujarat'
  $('gear').textContent=car.gear<0?'R':v<.05?'N':car.gear
  $('speed').textContent=Math.round(v*3.6)
  $('rev').style.width=Math.min(100,car.rpm/65)+'%'
  $('rpm').textContent=Math.round(car.rpm/10)*10+' rpm'
  $('odo').textContent=(car.distance/1000).toFixed(2)+' km'
  const pad=n=>String(Math.floor(n)).padStart(2,'0')
  $('clock').textContent=pad(settings.time)+':'+pad(settings.time*60%60)+'  ·  '+settings.weather.toUpperCase()+(car.lights?'  ◉':'')
  if(car.distance>35||clock>16)$('hint').style.opacity=0
  atlas.draw(false)
 }
 const marker=new THREE.Mesh(new THREE.TorusGeometry(2.8,.1,6,32),new THREE.MeshBasicMaterial({color:0x86ffc8}))
 marker.rotation.x=Math.PI/2;world.scene.add(marker)
 let sample=0,total=0,count=0
 function frame(now){
  const real=Math.max(0,(now-last)/1000),dt=Math.min(.10,real);last=now
  const controls=input()
  if(atlas.open())atlas.draw(true)
  else if(!paused){
   if(settings.cycle)settings.time=(settings.time+dt/90)%24
   clock+=dt;accrued+=dt
   traffic.update(dt,car)
   while(accrued>=D.step){D.tick(car,controls,D.step,traffic);accrued-=D.step}
   if(now-gpsTime>500){atlas.update();gpsTime=now}
   marker.visible=!!atlas.path&&settings.display
   if(marker.visible){const {x,y,z}=atlas.path.end;marker.position.set(x,y+.25,z)}
   body(car,dt,rig.update(car,dt,controls.rear))
   $('cockpit').hidden=rig.mode!==1||controls.rear;$('hood').hidden=rig.mode!==2||controls.rear
   if(now-uiTime>80&&settings.display){hud();uiTime=now}
   audio.update(car,settings.sound,controls.horn,traffic.trainDistance,settings.weather==='Rain')
   world.render(car,clock)
   if(real>0&&real<1){sample+=real;frames++;total+=real;count++}
   if(sample>=1){
    $('perf').textContent=Math.round(frames/sample)+' FPS · '+(count/total).toFixed(1)+' session average · '+world.renderer.info.render.calls+' draws'
    frames=sample=0
   }
   $('boot').hidden=true
  }
  requestAnimationFrame(frame)
 }
 visibility();world.stream(car.x,car.z,true);requestAnimationFrame(frame)
})()
