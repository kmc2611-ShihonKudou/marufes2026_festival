// Timeline keyed by original assembly IDs. Only the exterior changes
// visible in 1004.mov are animated. Unseen work is represented by dissolves.
function installStory(model,T,draw,fit,scene,ctrl,cam,frame){
 const $=s=>document.querySelector(s)
 const movie=$('#movie'),watch=$('#watch'),play=$('#play'),seek=$('#seek')
 const duration=Number(seek.max), rate=$('#rate')
 let setting,time=0,playing=false,request,last,previousRopes
 const meshes=[]
 // Retain stable IDs when parts are removed from the asset.
 const originals=new Map()
 model.traverse(o=>{
   if(!o.isMesh)return
   const id=o.userData.assemblyId
   if(!Number.isInteger(id)||meshes[id])throw Error('Invalid assembly ID')
   meshes[id]=o
   originals.set(o,o.material)
 })
 if(originals.size!==565)throw Error('Unexpected Yagura model revision')
 // Absolute seconds. 1004.mov: 73–103 right-hand work, 104 crossing,
 // 108.1–109.8 lift and transfer, 111–118 spread, 120–132 centre,
 // departure is deferred until after the finished view.
 const keys=[[0,0],[10,4],[16,6.5],[24,10],[30,12.43],[36,13.92],[42,15.41],[48,16.9],[54,19.6],[59,21.9],[64,24.5],[70,28],
 [167,28],[169,49.9],[172.3,50],[172.64,51.3],[173,55],[177,59.8],[181,63.5],[189,64],[193,68.8],
 [197,72.5],[203,75],[214,81.8],[218,82],[222,83],[252,96]]
 // Map playback seconds to the recorded scene cues. All channels use
 // this clock, including camera resume, so seeking never replays a part.
 const pacing=[[0,0],[3.5,10],[10,16],[18,24],[35,48],[45,64],[50,70],
   [57,81],[61,87],[65,96],[68,103],[71,111],[74,118],[93,149],
   [101,157],[111,171],[113,171.9],[120,172.9],[128,181],[132,189],
   [142,203],[150,214],[156,222],[166,234],[180,252]]
 function cue(t){return interpolate(pacing,t)}
 function localTime(t){return interpolate(keys,t)}
 function interpolate(keys,t){
   let i=1
   while(i<keys.length-1&&keys[i][0]<t)i++
   const [a,x]=keys[i-1],[b,y]=keys[i]
   return x+(y-x)*(t-a)/(b-a)
 }
 const views=[
 [0,-4,2,0,25,14,.19,.31],[10,-5,2,0,23,14,.19,.33],
 [12,-2,1.8,-1.6,29,16,.1,.58],[15,0,.8,-1.8,36,16,.08,.71],[17,0,.8,-1.8,36,16,.08,.71],[21,-3,.7,0,21,13,.13,.68],
 [25,0,.7,0,10,7,.08,.53],[29,0,.72,-.6,8,5,.08,.32],
 [34,0,.72,0,8.8,5.6,.66,.38],[36,0,.72,0,8.8,5.6,.66,.38],
 [41,0,.72,0,8.8,5.6,-.66,.38],[43,0,.72,0,8.8,5.6,-.66,.38],
 [47,0,.72,.6,8,5,.03,.32],
 [53,0,1,0,9,7,.27,.76],[63,0,1,0,9,7,.27,.76],
 [66,1.79,1.36,1.79,1.36,.91,.76,.47],[69,1.79,1.36,1.79,1.36,.91,.76,.47],
 [72,1,1.2,0,14,8,.25,.48],[75,9,.9,0,27,16,.11,.71],
 [78,10,.7,0,22,15,.11,.82],
 [84,9.8,.22,0,20,17,.12,1.02],[87,10.05,.2,-.05,2.65,1.95,.44,.93],
 [90,10.4,.17,-.06,1.33,.84,.31,.77],[96,10.4,.17,-.06,1.33,.84,.31,.77],
 [102,3.5,1,0,32,16,.04,.38],[111,3.5,1,0,32,16,.04,.38],
 [117,7.1,3.6,0,24,16,.43,.36],[127,6.2,4.6,0,23,16,.36,.27],
 [139,3,4.6,0,22,16,.08,.24],[146,1,2.8,0,21,14,.13,.33],
 [150,-2,1.6,-2,17,12,-.32,.54],[154,-.8,3.6,-1,16,12,-.48,.32],
 [157,0,3,0,17,12,.16,.31],
 [158,0,2.9,0,19,14,.16,.37],[160,0,4.65,0,1.95,1.42,.16,.24],
 [163,-.18,4.69,-.05,1.82,1.38,.52,.66],
 [164,.085,4.66,-.06,1.08,.8,.42,.44],[167.45,.085,4.66,-.06,1.08,.8,.42,.44],
 [170.5,0,1.7,1.4,15,10,.1,.47],[171.9,0,1.7,1.4,15,10,.1,.47],
 [172.23,-.02,.23,5.8,1.32,.86,.83,.34],
 [172.52,-.02,.23,5.8,1.32,.86,.83,.34],
 [172.65,-.02,.21,5.84,.84,.58,1.18,.32],
 [172.77,-.02,.21,5.84,.84,.58,1.18,.32],[173,1,2.3,0,20,13,-.29,.33],[177,2,1.6,0,14,8,-.35,.36],
 [183,2,2.4,0,22,14,-.12,.34],[188,1,2.4,0,23,14,-.12,.34],[192,-2,1.3,0,11,7,-.28,.42],
 [195,-4.1,1,.37,2.9,2.6,.06,.19],[199,-4.1,1,.37,2.9,2.6,.06,.19],
 [204,0,.9,0,7.5,6.5,.56,.88],[211,0,.9,0,7.5,6.5,.97,.88],
 [215,0,.26,.09,1.65,1.02,.31,.085],[218,0,.26,.09,1.65,1.02,.17,.082],
 [222,0,2.3,0,28,17,.16,.32],[231,0,2.3,0,28,17,.16,.32],
 [234,0,1.75,0,12.7,8.3,.58,.44],[252,0,1.75,0,12.7,8.3,.58,.44]]
 const upper=[
   [155,164,197,[.1,4.68,-.05],[5.908,.001,-.41]],
   [223,232,265,[-.55,4.68,-.05],[-5.906,.002,-.417]],
   [287,288,315,[-.22,4.76,-.38],[-.001,.002,-5.906]],
   [335,336,363,[-.22,4.76,.27],[-.001,.002,5.907]]
 ].map(([id,first,last,a,b])=>{
   const pivot=new T.Vector3(...a),v=new T.Vector3(...b).sub(pivot)
   const axis=new T.Vector3(-v.z,0,v.x).normalize()
   return {id,first,last,pivot,axis,direction:v.clone().normalize(),length:v.length(),angle:Math.atan2(-v.y,Math.hypot(v.x,v.z))}
 })
 // Blend only the affected meshes, including while paused or scrubbing.
 // Restore the original shared GLB materials on both sides of each blend.
 const blends=new Map()
 function dissolve(m,k,retain=false){
   const mat=originals.get(m)
   m.visible=retain||k>0
   if(!m.visible||k>=1){m.material=mat;return}
   if(!blends.has(m)){
     const blend=mat.clone()
     blend.transparent=true
     blend.depthWrite=false
     blends.set(m,blend)
   }
   m.material=blends.get(m)
   m.material.opacity=mat.opacity*k
 }
 function pose(t){
   const ease=(a,b)=>{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k)}
   const lift=ease(118,128),across=ease(128,138),spread=ease(139,149)
   return {x:10.2*(1-across),z:0,y:.115+9.275*lift-2.38*ease(135,139)-3.1*spread+.84*ease(155,161)}
 }
 // Every load is a set of original GLB meshes with one rigid transform.
 // Measure after rotation so the parked object touches the ground.
 const V=T.Vector3,Q=T.Quaternion,identity=new Q()
 function load(first,end,rotation,bedX,lane,layer,x,z,at){
   const low=new V(Infinity,Infinity,Infinity),high=low.clone().negate(),v=new V()
   for(let i=first;i<end;i++){
     const pos=meshes[i].geometry.attributes.position
     for(let j=0;j<pos.count;j++){v.fromBufferAttribute(pos,j).applyQuaternion(rotation);low.min(v);high.max(v)}
   }
   const origin=low.clone().lerp(high,.5);origin.y=low.y
   return {first,end,rotation,origin,bedX,lane,layer,park:new V(x,-.025,z),at}
 }
 // The cross pin is wider than the mast. Rest both ends of the
 // complete rigid assembly on the field, not just its projecting pin.
 function mastRest(){
   let lo=-.18,hi=.18
   const q=new Q(),v=new V(),axis=new V(0,0,1)
   for(let pass=0;pass<18;pass++){
     const pitch=(lo+hi)/2
     q.setFromAxisAngle(axis,-Math.PI/2+pitch)
     let left=Infinity,right=Infinity
     for(let i=94;i<115;i++){
       const pos=meshes[i].geometry.attributes.position
       for(let j=0;j<pos.count;j++){
         v.fromBufferAttribute(pos,j).applyQuaternion(q)
         if(v.x<2.87)left=Math.min(left,v.y)
         else right=Math.min(right,v.y)
       }
     }
     if(right>left)hi=pitch;else lo=pitch
   }
   return q
 }
 const mast=load(94,115,mastRest(),-.72,.63,.57,-4.5,-5.55,10.1)
 const crown=load(115,155,identity,0,0,.19,10.2-.22,-.055,10.4)
 for(const [n,s] of upper.entries()){
   const direction=s.direction
   const flat=new Q().setFromAxisAngle(s.axis,s.angle)
   const q=new Q().setFromUnitVectors(direction.clone().applyQuaternion(flat),new V(n===0?1:-1,0,0)).multiply(flat)
   s.load=load(s.id,s.id+1,q,-1.49,-.8+n*.315,.54,10.1,-5.8+n*.43,10.5+n*.56)
 }
 function upperAt(t,top){
   const fade=(a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k)}
   const {mini,freight}=setting
   function unload(item,tr){
     const {origin,park,bedX,lane,layer,at}=item
     const point=tr.g.position.clone().add(new V(tr.bed+bedX,tr.deck+.022+layer,lane))
     // Leave the side of the bed before crossing the field. Long stock
     // shares the same easing, with separate lanes clear of the cab.
     const leave=fade(at+.22,at+1.03),cross=fade(at+.94,at+3.48)
     const settle=fade(at+3.12,at+3.8)
     const aisle=item===crown?-3.78:item===mast?-2.46:-2.24+lane
     point.x+=(park.x-point.x)*cross
     point.z+=(aisle-point.z)*leave+(park.z-aisle)*fade(at+2.44,at+3.68)
     const high=point.y+.32
     const transit=item===crown?1.4:item===mast?.94:.54
     point.y+=.32*fade(at,at+.22)+(transit-high)*fade(at+1.14,at+1.85)+(park.y-transit)*settle
     if(t>=at+3.8)point.copy(park)
     return point.sub(origin)
   }
   function place(item,delta,rotation=item.rotation){
     for(let i=item.first;i<item.end;i++){
       const m=meshes[i]
       if(item===crown&&i>=123)dissolve(m,fade(164.2,166.5))
       else {m.visible=true;m.material=originals.get(m)}
       m.position.copy(delta);m.quaternion.copy(rotation)
     }
   }
   // A single rigid pose for the mast, pin and base. The intermediate
   // orientation illustrates the rear approach, not a fastening procedure.
   const rear=unload(mast,freight)
   const travel=fade(149,157)
   const diagonal=new Q().setFromUnitVectors(new V(0,1,0),new V(.62,.72,-.58).normalize())
   const rotation=mast.rotation.clone().slerp(diagonal,fade(149,153))
   rotation.slerp(identity,fade(153,157))
   rear.multiplyScalar(1-travel)
   // Clear the upper rail as the foot crosses the frame perimeter.
   rear.y+=1.86*(fade(150,154)-fade(155,157))
   place(mast,rear,rotation)
   const shift=new V(top.x,top.y-4.75,top.z)
   if(t>=161)shift.set(0,0,0)
   // Keep the crown intact. No separate airborne joinery sequence.
   const parked=unload(crown,mini)
   if(t<118)shift.copy(parked)
   else if(t<121)shift.lerp(parked.clone().add(new V(0,top.y-.115,0)),1-fade(118,121))
   place(crown,shift)
   for(const [n,{id,first,last,pivot,axis,length,angle,load:item}] of upper.entries()){
     const tilt=Math.asin(Math.min(.975,Math.max(-.05,(pivot.y+shift.y-.04)/length)))
     const rot=new Q().setFromAxisAngle(axis,(angle-tilt)*(1-fade(159,161)))
     const delta=pivot.clone().sub(pivot.clone().applyQuaternion(rot)).add(shift)
     const at=71+[0,1,3,2][n]*1.34
     if(t<at+4.35){
       const source=unload(item,freight)
       const k=fade(at+.43,at+3.77)
       const c=meshes[id].geometry.boundingBox.getCenter(new V())
       const from=c.clone().applyQuaternion(item.rotation).add(source)
       const to=c.clone().applyQuaternion(rot).add(delta)
       const centre=from.lerp(to,k)
       centre.y+=(.66+.29*(n%2))*(fade(at,at+.55)-fade(at+3.77,at+4.35))
       rot.slerpQuaternions(item.rotation,rot.clone(),k)
       delta.copy(centre).sub(c.applyQuaternion(rot))
       if(t<=at){rot.copy(item.rotation);delta.copy(source)}
     }
     place(item,delta,rot)
     // Only the finished binding is evidenced, not the tying process.
     for(let i=first;i<last;i++){
       const m=meshes[i];dissolve(m,fade(90.3,93.6))
       m.position.copy(delta);m.quaternion.copy(rot)
     }
   }
 }
 const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 let following=true,updateParts
 const follow=$('#follow')
 function takeControl(){
   if(movie.hidden)return
   following=false;follow.hidden=false
 }
 for(const el of [$('canvas'),$('#stick'),$('#in'),$('#out'),$('#orbit'),$('#reset')]){
   el.addEventListener('pointerdown',takeControl)
   el.addEventListener('keydown',takeControl)
 }
 $('canvas').addEventListener('wheel',takeControl,{passive:true})
 for(const id of ['#reset','#orbit'])$(id).addEventListener('click',()=>{
   if(movie.hidden)return
   takeControl()
   frame({left:-6.35,right:6.35,low:-4.25,high:4.05})
   fit(id==='#orbit')
 })
 function direct(t){
   const j=views.findIndex(k=>k[0]>=t),a=views[Math.max(0,j-1)],b=views[j]
   const k=(t-a[0])/(b[0]-a[0]||1)
   const u=k*k*(3-2*k)
   const [,x,y,z,w,h,yaw,tilt]=a.map((v,i)=>v+(b[i]-v)*u)
   const spin=Math.max(0,Math.min(18,t-234))
   const angle=2*Math.PI*(spin<1?spin*spin*.5:spin>17?17-(18-spin)**2/2:spin-.5)/17
   ctrl.target.set(x,y,z)
   cam.zoom=1
   cam.position.setFromSphericalCoords(32,Math.PI/2-tilt,yaw+angle).add(ctrl.target)
   frame({left:-w/2,right:w/2,low:-h/2,high:h/2})
   ctrl.update()
 }
 function resumeCamera(){
   stopOrbit();following=true;follow.hidden=true
   direct(cue(time));draw()
 }
 follow.onclick=resumeCamera
 function render(t){
   time=Math.max(0,Math.min(duration,t))
   const sceneTime=cue(time),local=localTime(sceneTime),top=pose(sceneTime)
   setting.sample(sceneTime,local,top)
   updateParts(local)
   upperAt(sceneTime,top)
   seek.value=time
   seek.setAttribute('aria-valuetext','再生位置、'+clock(time))
   $('#clock').textContent=clock(time)+' / '+clock(duration)
   if(following)direct(sceneTime)
   draw()
 }
 function toggle(on){
   cancelAnimationFrame(request)
   playing=on
   const label=on?'一時停止':time>=duration?'もう一度再生':'再生'
   play.setAttribute('aria-label',label);play.title=label
   play.querySelector('path').setAttribute('d',on?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3L21 12 6 21Z')
   if(on){
     if(time>=duration){stopOrbit();following=true;follow.hidden=true;render(0)}
     last=performance.now()
     request=requestAnimationFrame(tick)
   }
 }
 function tick(now){
   if(!playing)return
   render(time+Math.max(0,now-last)*Number(rate.value)/1000)
   last=now
   if(time>=duration){close();return}
   else request=requestAnimationFrame(tick)
 }
 function stopOrbit(){if($('#orbit').getAttribute('aria-checked')==='true')$('#orbit').click()}
 function close(){
   toggle(false);stopOrbit()
   following=false;render(duration);setting.hide();frame(null)
   movie.hidden=true;document.body.classList.remove('watching')
   if(!previousRopes)$('#after').click()
   fit(false);watch.focus({preventScroll:true})
 }
 watch.disabled=false
 watch.onclick=()=>{
   if(!setting){setting=festivalGround(T,scene);updateParts=makeParts(T,meshes,setting,dissolve)}
   following=true;follow.hidden=true
   previousRopes=$('#after').getAttribute('aria-checked')==='true'
   stopOrbit();following=true;follow.hidden=true
   if(!previousRopes)$('#after').click()
   movie.hidden=false;document.body.classList.add('watching')
   fit(false);render(0);toggle(true);play.focus({preventScroll:true})
 }
 play.onclick=()=>toggle(!playing)
 $('#leave').onclick=close
 seek.oninput=()=>{render(Number(seek.value));toggle(false)}
 document.addEventListener('keydown',e=>{
   if(movie.hidden||e.defaultPrevented)return
   if(e.key==='Escape'){e.preventDefault();close()}
   else if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,input,select')){
     e.preventDefault();toggle(!playing)
   }
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)toggle(false)})
}
