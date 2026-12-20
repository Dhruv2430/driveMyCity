;(()=>{
 const {clamp,diff,damp,occludes}=Drive
 const {sin,cos,PI}=Math
 function cameraRig(camera,canvas){
  const look={mode:0,zoom:8,yaw:0,pitch:0,delay:0,a:0,snap:true}
  let pointer=null
  canvas.onpointerdown=e=>{pointer=e.pointerId;canvas.setPointerCapture(pointer)}
  canvas.onpointermove=e=>{
   if(e.pointerId!==pointer)return
   look.yaw+=e.movementX*.006;look.pitch=clamp(look.pitch+e.movementY*.005,-.3,.95);look.delay=1.8
  }
  canvas.onlostpointercapture=()=>pointer=null
  canvas.onwheel=e=>{e.preventDefault();look.zoom=clamp(look.zoom+e.deltaY*.012,4.5,18)}
  look.update=(car,dt,rear)=>{
   const {x,z,y,a}=car,mode=look.mode,inside=mode===1||mode===2
   if(look.snap||inside)look.a=a
   else look.a+=diff(a,look.a)*(1-Math.exp(-dt*6))
   if((look.delay-=dt)<0){
    look.yaw=damp(diff(look.yaw,0),0,3.6,dt)
    look.pitch=damp(look.pitch,0,4,dt)
   }
   const h=look.a+look.yaw+(rear?PI:0)+(mode===3?.78:0)
   const L=inside?0:look.zoom*(mode===4?2.2:mode===3?1.34:1)
   const H=[3.55,1.36,1.23,2.05,36][mode]
   const radius=L*cos(look.pitch),side=mode===1?.4:0,front=mode===2?1.3:.1
   const aim=new THREE.Vector3(x,y+1.16,z)
   const pos=new THREE.Vector3(x-radius*sin(h)+side*cos(a)+front*sin(a),y+H+L*sin(look.pitch)+car.bounce,z+radius*cos(h)+side*sin(a)-front*cos(a))
   if(!look.snap&&!rear&&look.last===rear&&!inside)pos.lerp(camera.position,Math.exp(-dt*13))
   const ray=pos.clone().sub(aim),len=ray.length()
   if(!inside)for(let d=.45;d<len;d+=.32){
    const v=aim.clone().addScaledVector(ray,d/len)
    if(occludes(v.x,v.z,v.y)){pos.copy(aim).addScaledVector(ray,Math.max(0,d-.48)/len);break}
   }
   camera.position.copy(pos)
   camera.lookAt(x+sin(h)*7,y+(inside?H-.28+7*(car.pitch-look.pitch):mode===4?0:1.06+car.pitch*6),z-cos(h)*7)
   camera.fov=damp(camera.fov,(camera.aspect<1?76:60)+Math.abs(car.v)*.36,4,dt)
   camera.updateProjectionMatrix()
   look.last=rear;look.snap=false
   return !inside&&camera.position.distanceTo(aim)>2.65
  }
  return look
 }
 Drive.cameraRig=cameraRig
})()
