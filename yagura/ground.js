// A separate, removable diorama. Coordinates use the GLB's metre scale.
function festivalGround(T,scene){
 const V=T.Vector3, forward=new V(0,0,1)
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const root=group(scene);root.visible=false
 const cube=new T.BoxGeometry(),materials=new Map()
 function material(color){
   if(typeof color!=='string')return color
   if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.82}))
   return materials.get(color)
 }
 function piece(g,geo,c,x,y,z){
   const m=new T.Mesh(geo,material(c))
   m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m
 }
 function box(g,c,x,y,z,w,h,d){
   const m=piece(g,cube,c,x,y,z);m.scale.set(w,h,d);return m
 }
 // Closed lathed profiles along local Z, used for tyres, hubs, and foliage.
 function lathe(profile,n=24){
   const geo=new T.PlaneGeometry(1,1,n,profile.length-1),p=geo.attributes.position
   profile.forEach(([r,z],j)=>{
     for(let i=0;i<=n;i++){
       const a=-2*Math.PI*i/n
       p.setXYZ(j*(n+1)+i,r*Math.cos(a),r*Math.sin(a),z)
     }
   })
   geo.computeVertexNormals();geo.computeBoundingSphere();return geo
 }
 const disk=lathe([[0,-.5],[.94,-.5],[1,-.42],[1,.42],[.94,.5],[0,.5]])
 function round(g,c,x,y,z,r,l){
   const m=piece(g,disk,c,x,y,z);m.scale.set(r,r,l);return m
 }
 function link(mesh,a,b){
   const v=b.clone().sub(a)
   mesh.position.copy(a).lerp(b,.5)
   mesh.scale.z=Math.max(.001,v.length())
   mesh.quaternion.setFromUnitVectors(forward,v.normalize())
 }
 let seed=234
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function texture(w,h,paint){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
   paint(canvas.getContext('2d'),w,h)
   const t=new T.Texture(canvas);t.colorSpace='srgb';t.needsUpdate=true;return t
 }
 const scenerySeed=seed
 const grit=texture(2304,1536,(c,w,h)=>{
   c.fillStyle='#e2bf88';c.fillRect(0,0,w,h)
   for(let i=0;i<2600;i++){
     c.fillStyle=random()<.5?'#fff4d210':'#965d2a08'
     c.beginPath();c.ellipse(random()*w,random()*h,random()*60,random()*20,0,0,7);c.fill()
   }
   const img=c.getImageData(0,0,w,h),d=img.data
   for(let i=0;i<d.length;i+=4){
     const v=(random()-.5)*26
     d[i]+=v;d[i+1]+=v;d[i+2]+=v
   }
   c.putImageData(img,0,0)
   c.translate(w/2,h/2);c.scale(32,32)
   for(const z of [-9.5,9.5]){
     c.fillStyle='#fff9dc9c';c.fillRect(-18,z,36,.065)
   }
   for(let n=0;n<3;n++){
     c.strokeStyle='#fdf4db90';c.lineWidth=.06;c.beginPath();c.arc(0,0,11.3+n*.86,.45,2.62);c.stroke()
   }
   c.fillStyle='#98a262';c.fillRect(-22,-18,44,7.2)
   for(let i=0;i<4000;i++){
     c.fillStyle=random()<.5?'#78885060':'#d6c77950'
     c.fillRect(random()*44-22,-11-random()*5,.18,.23)
   }
   c.save();c.scale(1.75,1)
   const mask=c.createRadialGradient(0,0,10,0,0,20)
   mask.addColorStop(0,'#fff0');mask.addColorStop(.45,'#ffffff25');mask.addColorStop(1,'#fff')
   c.fillStyle=mask;c.fillRect(-24,-24,48,48);c.restore()
 })
 seed=scenerySeed
 const groundMat=new T.MeshBasicMaterial({map:grit,transparent:true,depthWrite:false})
 const field=piece(root,new T.PlaneGeometry(72,48),groundMat,0,-.025,0)
 field.rotation.x=-Math.PI/2;field.castShadow=false;field.renderOrder=-5
 // A low backdrop along one side only, leaving the orbit unobstructed.
 const edge=group(root,0,0,-10.95)
 const leaves=lathe([[0,-.5],[.72,-.43],[1,-.12],[.9,.16],[.48,.41],[0,.5]],9)
 for(let i=0;i<36;i++){
   const h=.8+random()*2.35
   const tree=piece(edge,leaves,['#61784b','#76894d','#899a57','#506e51'][i%4],-13+i*.75,h*.42,-1-random()*1.6)
   tree.rotation.x=-Math.PI/2;tree.scale.set(.7+random()*.6,.86,h)
 }
 const fence='#778984'
 for(let i=-12;i<=12;i+=2)box(edge,fence,i,.89,0,.046,1.78,.046)
 for(const y of [.18,1.68])box(edge,fence,0,y,0,24,.035,.035)
 const netMap=texture(1024,80,(c,w,h)=>{
   c.strokeStyle='#53676288';c.lineWidth=.7;c.beginPath()
   for(let x=-h;x<w+h;x+=7){c.moveTo(x,0);c.lineTo(x+h,h);c.moveTo(x,0);c.lineTo(x-h,h)}
   c.stroke()
 })
 const net=piece(edge,new T.PlaneGeometry(24,1.5),new T.MeshBasicMaterial({map:netMap,transparent:true,side:2,depthWrite:false}),0,.93,0)
 net.castShadow=false
 const ivory='#f5f6f1',steel='#a3adb1',dark='#32383b',glass='#354e5c',blue='#2355a4',yellow='#e69c2a'
 const tyre=lathe([[0,-.5],[.82,-.5],[.96,-.42],[1,-.28],[1,.28],[.96,.42],[.82,.5],[0,.5]])
 const contact=texture(128,64,(c,w,h)=>{
   c.scale(2,1)
   const v=c.createRadialGradient(32,32,2,32,32,32)
   v.addColorStop(0,'#36291470');v.addColorStop(.65,'#36291440');v.addColorStop(1,'#36291400')
   c.fillStyle=v;c.fillRect(0,0,w,h)
 })
 const shade=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false})
 function truck(length,width,r,crane=false){
   // Local +X points to the cab.
   const g=group(root),front=length/2,back=-front,deck=r*2+.16
   const shadow=piece(g,new T.PlaneGeometry(length*1.37,width*1.62),shade,0,-.006,0)
   shadow.rotation.x=-Math.PI/2;shadow.castShadow=false;shadow.renderOrder=-3
   const cab=width*.79,mid=front-cab/2,roof=deck+width*.74
   const bedEnd=front-cab-(crane?.93:.12),bed=(bedEnd+back)/2,bedLen=bedEnd-back
   box(g,dark,0,deck-.31,0,length-.13,.27,width*.74)
   box(g,steel,bed,deck-.09,0,bedLen,.15,width)
   box(g,'#887c69',bed,deck,0,bedLen-.04,.04,width-.08)
   box(g,ivory,mid,deck+.02,0,cab,.82,width)
   box(g,glass,mid-.03,(deck+.43+roof)/2,0,cab-.09,roof-deck-.41,width-.08)
   box(g,ivory,mid-.03,roof,0,cab+.02,.115,width+.035)
   box(g,ivory,front-cab+.06,roof-.38,0,.14,.75,width)
   // Slightly recessed windscreen surround, wipers and door seams.
   for(const side of [-1,1]){
     box(g,steel,front-.12,roof-.09,side*width*.47,.06,.06,.1)
     box(g,'#607680',mid-.29,roof-.28,side*(width/2-.034),.05,.5,.024)
     box(g,'#acb5b7',front-cab+.15,deck+.085,side*width*.5,.02,.61,.016)
     const blade=box(g,dark,front-.064,deck+.515,width*.22*side,.04,.026,width*.36)
     blade.rotation.x=-.18
     box(g,steel,front-cab+.48,deck-.37,side*width*.48,.59,.06,.16)
   }
   box(g,steel,front,.5,0,.1,.19,width+.02)
   box(g,dark,front+.015,deck-.06,0,.06,.28,width*.6)
   for(let i=0;i<3;i++)box(g,steel,front+.055,deck-.16+i*.095,0,.035,.024,width*.56)
   box(g,crane?ivory:yellow,front+.074,.51,0,.025,.13,.32)
   box(g,steel,back-.03,.48,0,.08,.11,width)
   box(g,ivory,back,deck+.17,0,.07,.36,width)
   const wheels=[],rails=[]
   for(const sign of [-1,1]){
     const z=sign*width/2
     box(g,ivory,front-.09,(roof+deck+.41)/2,z*.96,.09,roof-deck-.39,.08)
     box(g,dark,mid-.38,deck+.29,z,.17,.04,.025)
     box(g,steel,mid,deck+.42,z,cab-.05,.048,.04)
     box(g,dark,front-.14,roof-.36,z*1.12,.07,.09,.27)
     box(g,dark,front-.12,roof-.3,z*1.23,.10,.24,.15)
     box(g,'#fff4cd',front+.04,deck+.035,z*.78,.075,.15,.27)
     box(g,'#d94a26',back-.05,.62,z*.79,.09,.12,.24)
     const rail=group(g,bed,deck+.02,z);rails.push(rail)
     box(rail,ivory,0,.16,0,bedLen,.32,.06)
     for(const u of [-.46,0,.46])box(rail,steel,u*bedLen,.12,.035*sign,.054,.28,.03)
     for(const axle of [front-cab*.58,back+length*.24]){
       const hub=group(g,axle,r,z*.885);wheels.push(hub)
       piece(hub,tyre,'#20252a',0,0,0).scale.set(r,r,r*.66)
       round(hub,steel,0,0,r*.34*sign,r*.59,.045)
       round(hub,dark,0,0,r*.41*sign,r*.27,.06)
       box(hub,ivory,0,r*.41,r*.43*sign,r*.19,r*.10,.015)
     }
   }
   for(const sign of [-1,1])box(g,ivory,bedEnd,deck+.56,sign*(width*.46),.055,1.12,.055)
   for(let i=0;i<6;i++)box(g,ivory,bedEnd,deck+.43+i*.14,0,.055,.052,width*.95)
   function drive(x,z,reverse=false){
     g.position.set(x,0,z);g.rotation.y=reverse?Math.PI:0
     wheels.forEach(m=>m.rotation.z=(reverse?x:-x)/r)
   }
   return {g,deck,bed,drive,rails}
 }
 // One white flatbed with a blue boom, seen on both sides of the field.
 const freight=truck(7.46,2.02,.39,true),mini=truck(3.38,1.46,.28)
 const truckBody=freight.g
 const pivot=1.58
 box(truckBody,blue,pivot,1.21,0,.76,.58,1.94)
 round(truckBody,blue,pivot,1.79,0,.32,.93).rotation.x=-Math.PI/2
 const outriggers=[]
 for(const sign of [-1,1]){
   const unit=group(truckBody,pivot,0,0)
   box(unit,blue,0,.84,0,.22,.24,1.1)
   box(unit,steel,0,.52,.48*sign,.115,.58,.115)
   box(unit,dark,0,.19,.48*sign,.36,.08,.32)
   outriggers.push(unit)
 }
 const boom=group(root),stages=[]
 for(const [i,color] of [blue,'#344f79','#434c5a'].entries()){
   const w=.26-i*.048
   stages.push(box(boom,color,0,0,0,w,w,1))
 }
 const head=box(boom,blue,0,0,0,.28,.24,.26)
 const cable=round(boom,dark,0,0,0,.014,1)
 const weight=box(boom,yellow,0,0,0,.1,.14,.1)
 function placeCrane(hub,end,hook,reach){
   const arm=end.clone().sub(hub)
   for(let i=0;i<3;i++){
     link(stages[i],hub.clone().addScaledVector(arm,i/3),hub.clone().addScaledVector(arm,(i+1)/3+.005))
   }
   head.position.copy(end)

   link(cable,end,hook);weight.position.copy(hook)
   outriggers.forEach((u,i)=>{u.position.z=(i?1:-1)*(.48+.67*reach);u.position.y=.26*(1-reach)-.15*reach})
 }
 function fadeObject(g,amount){
   g.visible=amount>.001
   if(!g.visible)return
   g.traverse(m=>{
     if(!m.isMesh)return
     if(!m.userData.fade){
       m.material=m.material.clone()
       m.userData.fade=true
     }
     if(m!==net&&m.material.map!==contact&&m.material.transparent!==(amount<1)){
       m.material.transparent=amount<1;m.material.needsUpdate=true
     }
     m.material.opacity=amount;m.castShadow=amount>.6
   })
 }
 function sample(t,local,top){
   const ease=(a,b,value=t)=>{const k=Math.max(0,Math.min(1,(value-a)/(b-a)));return k*k*(3-2*k)}
   root.visible=t<234
   groundMat.opacity=1-ease(230,234)
   fadeObject(edge,1-ease(161,194))
   net.material.transparent=true
   mini.drive(-10.2-17*(1-ease(0,7)+ease(226,233)),-4.65)
   mini.g.visible=t<234
   // The crossing is visible at 104.2–104.7 s. Cuts omit obscured turns.
   const cross=ease(103.5,110.5),exit=ease(226,233)
   const x=t<103?-8.15-20*(1-ease(1,9.5)):t<111?-8+14.7*cross:6.7+24*exit*exit
   const z=t<103?-.6:t<111?8.7:4.8-9*exit*(2-exit)
   freight.drive(x,z)
   truckBody.rotation.y=t>=111?Math.atan2(18*(1-exit),48*exit):0
   // Conceal the two undocumented changes of vehicle orientation without
   // flashing the whole scene or interrupting the timber animation.
   const visibility=1-Math.max(...[103,111].map(at=>1-ease(.08,.92,Math.abs(t-at))))
   const amount=t>1&&t<234?visibility:0
   fadeObject(freight.g,amount)
   fadeObject(boom,amount)
   freight.rails[1].rotation.x=2.6*(ease(10,14)-ease(65,70))
   const hub=new V(pivot,2.16,0).applyQuaternion(truckBody.quaternion).add(truckBody.position)
   const rest=new V(-1.32,4.12,0).applyQuaternion(truckBody.quaternion).add(hub)
   // Fold over the bed while stationary. The stowed pose stays in truck space.
   const folded=new V(-4.55,.32,0).applyQuaternion(truckBody.quaternion).add(hub)
   rest.lerp(folded,ease(222.9,225.8))
   const deployed=ease(111,117)-ease(222.9,225.8)
   const follow=ease(116,118)-ease(161,165)
   const aim=new V(top.x-.22,Math.max(8.55,top.y+1.4),top.z)
   if(t>161)aim.lerp(new V(.5,8.6,-.5),ease(161,165))
   const end=rest.lerp(aim,deployed)
   const hook=end.clone();hook.y+=-.58+(top.y+.23-end.y+.58)*follow
   placeCrane(hub,end,hook,deployed)
 }
 return {sample,freight,mini,hide(){root.visible=false}}
}
