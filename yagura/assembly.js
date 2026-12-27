// Travel is a diagram of the original meshes, not a rigging simulation.
// IDs remain stable across model revisions. All poses are evaluated from absolute time.
function makeParts(T,meshes,setting,dissolve){
 const V=T.Vector3,Q=T.Quaternion
 const clamp=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>{const k=clamp(x);return k*k*(3-2*k)}
 const parts=meshes.map((m,id)=>{
   const geo=m.geometry
   if(!geo.boundingBox)geo.computeBoundingBox()
   const b=geo.boundingBox
   return {m,id,b,c:b.getCenter(new V()),size:b.getSize(new V()),p:m.position.clone(),q:m.quaternion.clone(),mat:m.material}
 })
 const plans=new Map()
 function add(i,t,d,offset){
   if(plans.has(i))throw Error('Duplicate part '+i)
   plans.set(i,{t,d,offset:new V(...offset)})
 }
 // Rotate the actual, pre-textured timber onto its local long axis and measure
 // its full envelope in that orientation (the round spars are tapered).
 function cargo(i,truck,t,d,dir,z,y=0,x=0){
   add(i,t,d,[0,0,0])
   const part=parts[i], plan=plans.get(i)
   const q=new Q().setFromUnitVectors(new V(...dir).normalize(),new V(1,0,0))
   const v=new V(),pos=part.m.geometry.attributes.position
   const lo=new V(Infinity,Infinity,Infinity),hi=lo.clone().negate()
   for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyQuaternion(q);lo.min(v);hi.max(v)}
   const offset=new V(x-(hi.x+lo.x)/2,truck.deck+.022+y-lo.y,z-(hi.z+lo.z)/2)
   const centre=part.c.clone().applyQuaternion(q).add(offset)
   Object.assign(plan,{truck,centre,rotation:q})
 }
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
 const {mini,freight}=setting
 const side0=[4,5,15,23],side1=[30,31,34,42],side2=[49,50,60,68],side3=[75,76,79,87]
 const faces=[side0,side1,side2,side3]
 // Camera looks down -Z. Each beam has one truck, one staging lane
 // and one destination. Staging is schematic, not a lifting procedure.
 const frameOrder=[1,0,2,3], deckOrder=[2,0,1,3]
 function stage(id,tr,slot,dir,lane,layer,x,z,resume){
   cargo(id,tr,6.55+slot*.092,.91,dir,lane,layer)
   const a=plans.get(id),p=parts[id]
   a.park=new V(x,(dir===Y?p.size.x:p.size.y)/2+.012,z)
   a.rest=dir===Y?a.rotation:p.q
   a.resume=resume
   a.duration=.94
 }
 ;[1,3,2,0].forEach((id,n)=>{
   const c=parts[id].c
   stage(id,mini,n,Y,-.56+n*.192,0,c.x*1.62,c.z*1.38,[10,10.22,11.52,13.05][n])
 })
 faces.forEach(([low,high,a,b],n)=>{
   const dir=n%2?X:Z,order=frameOrder.indexOf(n),deck=deckOrder.indexOf(n)
   const sign=n<2?1:-1
   const lane=r=>n%2?[0,-sign*r]:[sign*r,0]
   const start=10.94+order*1.49
   stage(low,freight,order,dir,(n-1.5)*.2,.197,...lane(2.18),start)
   stage(high,freight,4+order,dir,(n-1.5)*.2,.07,...lane(2.43),start+.74)
   // Start the side boards as the last screw settles. Keep the
   // original front/back board cues and all subsequent chapters.
   const deckStart=deck<2?18.07+deck*1.915:19.6+deck*1.15
   stage(a,freight,8+2*deck,dir,(n*2-3.5)*.16,0,...lane(2.67),deckStart)
   stage(b,freight,9+2*deck,dir,(n*2-2.5)*.16,0,...lane(2.88),deckStart+(deck<2?.75:.45))
   if(deck<2)plans.get(a).duration=plans.get(b).duration=1.48
   const post=[13,32,58,77][n]
   stage(post,mini,4+order,Y,.16+n*.14,0,...lane(3.14),start+.31)
   for(const id of [low,post,high]){
     Object.assign(plans.get(id),{frame:true,duration:id===low?.66:.72})
   }
   plans.get(post).rest=new Q().setFromUnitVectors(new V(...Y),new V(...dir))
 })
 // In 1004.mov the diagonals are visible through the open frame.
 // Keep each pair with its own face, without implying a fastening order.
 const braces=[[14,22],[33,41],[59,67],[78,86]]
 frameOrder.forEach((face,n)=>{
   for(const id of braces[face]){
     const c=parts[id].c,alongX=face%2===1
     const side=Math.sign(alongX?c.z:c.x),end=Math.sign(alongX?c.x:c.z)
     const dir=alongX?[1,-end,0]:[0,-end,1]
     const lane=2*n+Number(end>0)
     cargo(id,freight,6.51+lane*.065,.98,dir,(lane-3.5)*.17,.38)
     const a=plans.get(id)
     a.rest=new Q().setFromUnitVectors(new V(...dir).normalize(),new V(...(alongX?X:Z)))
     a.park=alongX?new V(end*.62,.075,side*3.44):new V(side*3.44,.075,end*.62)
     a.resume=11.49+n*1.49+(end>0?.15:0)
     a.duration=.68
     a.inset=true
   }
 })
 ;[7,8,9,10,52,53,54,55].forEach((i,j)=>add(i,16.9+j*.1,.48,[i<50?-.23:.23,0,0]))
 const heads=parts.slice(0,94).filter(p=>p.m.name.startsWith('Deck_'))
 heads.forEach(({id},n)=>add(id,25.8+n*.013,.71,[0,.26,0]))
 // Four bridge planks are parked beside the frame, ready for the second view.
 ;[383,387,409,413].forEach((id,n)=>{
   cargo(id,freight,8.05+n*.21,1.1,X,(n<2?-1:1)*(.68+.16*(n%2)))
   plans.get(id).park=new V(n<2?-3.83:3.83,.044,3.65+(n%2)*.23)
   plans.get(id).resume=56.3+n%2*.34+(n<2?9:0)
 })
 // The crown and the four spars are now controlled by the continuous lift.
 // Their cargo, staging and transfer share the timeline in story.js.
 const feet=[197,265,315,363],legs=[155,223,287,335]
 for(let n=0;n<4;n++){
   for(let i=feet[n];i<(legs[n+1]||383);i++){
     // Preserve each complete cluster of hooks, eyes, stakes and wire.
     add(i,50.04,.96,[0,0,0])
   }
 }
 for(const [first,end] of [[156,164],[224,232],[435,439]]){
   for(let i=first;i<end;i++){add(i,82,.95,[0,0,0])}
 }
 for(const base of [383,409]){
   const side=base===383?-1:1
   const step=base===383?9:0
   for(const j of [1,5])add(base+j,55+step+j*.085,1.18,[side*.7,1.26,j===1?.38:-.38])
   add(base+8,56+step,.71,[side*.46,.25,0])
   for(let j=0;j<16;j++)if(!plans.has(base+j))add(base+j,59+step+j*.061,.44,[0,.15,0])
   for(const j of [21,22])add(base+j,59.8+step+(j-21)*.22,1.1,[side*.44,.36,1.15])
   for(let j=0;j<5;j++)add(base+16+j,61+step+j*.26,.57,[0,.12,.61])
   for(let j=23;j<26;j++)add(base+j,62.7+step+(j-23)*.09,.42,[0,.09,.15])
 }
 for(let i=439;i<537;i++)add(i,72.5+(i-439)*.018,.45,[0,.18,0])
 for(let i=537;i<569;i++)add(i,75+(i-537)*.172,1.22,[0,.085,0])
 // Each side rail is exported as two ends and a separate centre.
 // Both meshes use the same model-space origin, so share the full transform.
 const rails=new Map([[6,5],[51,50]])
 for(const [middle,ends] of rails)plans.set(middle,plans.get(ends))
 const lifted=parts.filter(p=>!plans.has(p.id))
 if(lifted.some(p=>p.id<94||p.id>=383))throw Error('Unexpected part')

 // Convert the side and deck plans to truck-to-ground-to-frame paths.
 // Preserve the same mesh and material across all three states.
 function stock(id,lane,x,layer,slot,dir,park,rest){
   const original=plans.get(id)
   if(!original||original.truck)throw Error('Duplicate stock '+id)
   plans.delete(id)
   cargo(id,freight,6.49+slot*.069,1.02,dir,lane,layer,x)
   Object.assign(plans.get(id),{park,rest,resume:original.t,duration:original.d,sideStock:true})
 }
 const upright=new Q().setFromUnitVectors(new V(...Y),new V(...Z))
 for(const [n,base] of [383,409].entries()){
   const side=n?1:-1
   for(const [k,j] of [1,5,8].entries()){
     const dir=j===8?Z:Y
     stock(base+j,side*(.58+.12*k),j===8?1.66:-.7,.27,6+n*3+k,dir,
       new V(side*(4.58+.15*k),0,2.03),j===8?new Q():upright)
   }
   const ladderIds=[base+16,base+17,base+18,base+19,base+20,base+21,base+22]
   const pivot=new V(0,0,parts[base+16].c.z)
   const park=new V(side*4.28,0,1.65)
   const angle=new Q().setFromAxisAngle(new V(0,1,0),side<0?-.2:.2)
   for(const id of ladderIds){
     const a=plans.get(id);a.t=64.5+n*1.8;a.d=.74;a.park=park.clone();a.rest=angle.clone();a.resume=a.t+.74;a.duration=.8;a.ladder=pivot.clone()
   }
 }
 // Contact with the dirt is computed from actual rotated vertices.
 const point=new V()
 for(const [id,a] of plans){
   if(!a.park||rails.has(id))continue
   const pos=parts[id].m.geometry.attributes.position
   let bottom=Infinity
   for(let j=0;j<pos.count;j++){
     point.fromBufferAttribute(pos,j).sub(parts[id].c).applyQuaternion(a.rest||parts[id].q)
     bottom=Math.min(bottom,point.y)
   }
   a.park.y=-.025-bottom
 }
 for(const [middle,ends] of rails){
   plans.get(ends).park.y+=parts[ends].b.min.y-parts[middle].b.min.y
 }
 const centre=new V(),rotated=new V(),q=new Q(),start=new V(),target=new V()
 function place(p,at,rotation){
   p.m.quaternion.copy(rotation)
   p.m.position.copy(at).sub(rotated.copy(p.c).applyQuaternion(rotation))
 }
 function travel(p,a,t){
   const k=clamp((t-a.t)/a.d)
   if(a.park&&t>=a.t+a.d){
     const u=clamp((t-a.resume)/(a.duration||1.7))
     if(a.frame||a.inset){
       // Lift clear of neighbouring stock while approaching the frame.
       // Ease only at the endpoints so there is no pause in mid-air.
       const move=smooth(u)
       centre.copy(a.park).lerp(p.c,move)
       centre.y+=(p.c.y-a.park.y)*(smooth(u/.82)-move)+.12*Math.sin(Math.PI*move)
       place(p,centre,q.copy(a.rest).slerp(p.q,smooth(u/.85)))
       return
     }
     if(a.rest){
       if(a.ladder){
         const u=smooth((u-.12)/.88)
         const origin=a.ladder.clone().applyQuaternion(a.rest).add(a.park)
         const dest=a.ladder.clone().applyQuaternion(p.q).add(p.p)
         centre.copy(origin).lerp(dest,u)
         q.copy(a.rest).slerp(p.q,u)
         place(p,centre,q);return
       }
       if(a.sideStock){
         const reach=smooth((u-.5)/.5)
         centre.copy(a.park).lerp(p.c,reach)
         centre.y=a.park.y+(p.c.y-a.park.y)*smooth(u/.49)+.18*Math.sin(Math.PI*u)
         place(p,centre,q.copy(a.rest).slerp(p.q,smooth((u-.19)/.42)))
         return
       }
       const high=p.c.y+(p.id<4?.48:.32)
       centre.copy(a.park).lerp(p.c,smooth((u-.34)/.44))
       centre.y=a.park.y+(high-a.park.y)*smooth(u/.55)+(p.c.y-high)*smooth((u-.78)/.22)
       place(p,centre,q.copy(a.rest).slerp(p.q,smooth((u-.12)/.47)));return
     }
     centre.copy(a.park).lerp(p.c,smooth((u-.32)/.68))
     centre.y=a.park.y+(p.c.y-a.park.y)*smooth(u/.32)
     place(p,centre,p.q);return
   }
   const tr=a.truck
   start.copy(a.centre);start.x+=tr.g.position.x+(tr.bed)
   start.z+=tr.g.position.z
   target.copy(a.park||p.c)
   if(!tr.g.visible&&k===0){p.m.visible=false;return}
   const rise=smooth(k/.265),slide=smooth((k-.265)/.49),settle=smooth((k-.755)/.245)
   const height=a.inset?3.85+.18*(p.id%3):2.95+(.22*(p.id%4))
   centre.copy(start).lerp(target,slide)
   centre.y=start.y+(height-start.y)*rise+(target.y-height)*settle
   q.copy(a.rotation).slerp(a.rest||p.q,smooth((k-.285)/.41))
   place(p,centre,q)
 }
 const activeParts=parts.filter(Boolean)
 function update(t){
   for(const p of activeParts){
     const a=plans.get(p.id),m=p.m
     if(!a){m.visible=false;continue}
     const end=a.park?a.resume+(a.duration||1.7):a.t+a.d
     m.visible=true;m.material=p.mat;m.quaternion.copy(p.q);m.position.copy(p.p)
     if(t>=end){
       m.position.copy(p.p);m.quaternion.copy(p.q);continue
     }
     if(rails.has(p.id)){
       const ends=parts[rails.get(p.id)].m
       m.visible=ends.visible;m.position.copy(ends.position);m.quaternion.copy(ends.quaternion)
       continue
     }
     if(a.truck){travel(p,a,t);continue}
     if(t<=a.t){m.visible=false;continue}
     const progress=smooth((t-a.t)/a.d)
     // Only bindings, fixings and ornaments remain. These are recorded
     // in their installed pose, never flying in from an arbitrary offset.
     dissolve(m,progress)
   }
 }
 return update
}
