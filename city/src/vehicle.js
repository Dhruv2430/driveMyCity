;(()=>{
 const {clamp,mix,nearest,snap,ground,building,surface,water,db}=Drive
 const {sin,cos,abs,sign,min,max,exp}=Math
 const damp=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt))
 const diff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
 const step=1/120
 function vehicle(){
  const c={distance:0,lights:false}
  recover(c,snap(-621,-1010),Math.PI+.14)
  return c
 }
 function recover(c,q=nearest(c.x,c.z,c.y)||snap(c.x,c.z),heading=c.a){
  let a=q.e.angle
  if(q.e.way.dir===-1||!q.e.way.dir&&cos(a-heading)<0)a+=Math.PI
  const offset=q.e.way.dir?0:max(0,q.e.half*.46-.25)
  Object.assign(c,{x:q.x-cos(a)*offset,z:q.z-sin(a)*offset,y:q.y,a,v:0,steer:0,slip:0,roll:0,pitch:0,bounce:0,vz:0,drive:0,rpm:850,gear:1,brake:false,road:q.e.way,hold:0,impact:0})
 }
 function collision(c,x,z,y,a,traffic){
  if(abs(x)>6090||abs(z)>6090)return true
  for(const l of [-1.7,0,1.7])for(const w of [-.88,.88]){
   const X=x+sin(a)*l+cos(a)*w,Z=z-cos(a)*l+sin(a)*w
   if(building(X,Z,y+.5))return true
   if(Drive.piers.some(p=>y<p.y-1.2&&Math.abs(p.x-X)<1.02&&Math.abs(p.z-Z)<1.02))return true
  }
  return traffic?.blocked(x,z,y,a,c)
 }
 function tick(c,input,dt=step,traffic){
  const {x,z,y,v}=c, speed=abs(v),q=surface(x,z,y)
  const steer=clamp(input.steer,-1,1),gas=input.gas,reverse=input.reverse,hand=input.hand
  c.steer=damp(c.steer,steer,steer?5.8:8.4,dt)
  const lock=clamp(.53*(input.sensitivity||1)/(1+.014*speed*speed),.042,.65)
  c.wheel=c.steer*lock
  c.brake=hand||gas>0&&v<-.05||reverse>0&&v>.05
  if(c.brake&&speed>.05)c.hold=.21
  else c.hold=max(0,c.hold-dt)
  const target=c.brake||c.hold?0:gas-reverse
  c.drive=damp(c.drive,target,target?5:14,dt)
  const throttle=c.drive*(c.drive>0?5.9/(1+speed*.035):3.8)
  const drag=hand?8.6:c.brake?9.8:.34+speed*speed*.0036+(!target?.68:0)
  const slope=q?.e?(q.e.b[2]-q.e.a[2])/q.e.l*cos(q.e.angle-c.a):0
  const accel=(c.brake||c.hold?0:throttle)-9.81*slope
  let next=v+accel*dt
  if(c.brake&&v*next<0)next=0
  c.v=clamp(sign(next)*max(0,abs(next)-dt*(drag+(!q?.e&&speed>6?8:0))),-8,38)
  if(!target&&abs(c.v)<.05)c.v=0
  const yaw=c.v*Math.tan(c.wheel)/2.68*(hand?1.55:1)
  const a=c.a+yaw*dt
  c.slip=damp(c.slip,clamp(-yaw*(hand?.54:.058),-.49,.49),hand?4:8,dt)
  const travel=c.v*dt,X=x+sin(a+c.slip)*travel,Z=z-cos(a+c.slip)*travel
  const hit=surface(X,Z,y)
  let bad=!hit||abs(hit.y-y)>.32||!hit.e&&water(X,Z)
  if(hit?.e&&!hit.e.open&&abs(hit.y-ground(X,Z))>.38&&hit.d>hit.e.half-.99)bad=true
  if(!bad&&collision(c,X,Z,hit.y,a,traffic))bad=true
  if(bad){
   c.v=-v*.12;c.drive=0;c.slip=0;c.impact=Math.max(c.impact||0,speed)
   // A glancing impact guides the nose back parallel to the barrier.
   if(q?.e&&abs(y-ground(x,z))>.3&&q.d>q.e.half-1.12){
    const tangent=q.e.angle+(cos(q.e.angle-a)<0?Math.PI:0)
    c.a+=clamp(diff(tangent,a),-.045,.045)
    c.x=mix(x,q.x,.04);c.z=mix(z,q.z,.04)
   }
  }else{
   c.x=X;c.z=Z;c.y=hit.y;c.a=a;c.distance+=abs(travel);c.road=hit.e?.way
  }
  c.vz+=(-125*c.bounce-18*c.vz-(c.v-v)/dt*.08)*dt
  c.bounce=clamp(c.bounce+c.vz*dt,-.046,.046)
  c.pitch=damp(c.pitch,Math.atan(slope)+(c.brake?-.025:.012*c.drive),10,dt)
  c.roll=damp(c.roll,clamp(yaw*c.v*.006,-.07,.07),7,dt)
  c.gear=c.v<-.04?-1:min(5,1+Math.floor(abs(c.v)/7.6))
  c.rpm=damp(c.rpm,820+speed*445/max(1,c.gear*.8)+abs(c.drive)*530,9,dt)
 }
 Object.assign(Drive,{vehicle,recover,tick,step,damp,diff})
})()
