
for(const modal of document.querySelectorAll('dialog')){
 const content=modal.querySelector('.sheet')
 const refresh=()=>{content.tabIndex=content.scrollHeight>content.clientHeight+1?0:-1}
 new ResizeObserver(refresh).observe(content)
 modal.addEventListener('close',()=>{content.scrollTop=0})
 modal.addEventListener('keydown',e=>{
   if(!['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key)||e.defaultPrevented)return
   e.preventDefault()
   const page=content.clientHeight*.8
   content.scrollTop+={ArrowDown:48,ArrowUp:-48,PageDown:page,PageUp:-page,Home:-content.scrollHeight,End:content.scrollHeight}[e.key]
 })
}
const tabs = [...document.querySelectorAll('[role=tab]')]
function selectDevice(current){
 for(const tab of tabs){
   const selected = tab === current
   tab.setAttribute('aria-selected', String(selected))
   tab.tabIndex = selected ? 0 : -1
   document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected
 }
}
for(const tab of tabs){
 tab.onclick = () => selectDevice(tab)
 tab.onkeydown = event => {
   const next = {ArrowLeft:tabs[1-tabs.indexOf(tab)],ArrowRight:tabs[1-tabs.indexOf(tab)],Home:tabs[0],End:tabs[1]}[event.key]
   if(next){event.preventDefault(); selectDevice(next); next.focus()}
 }
}
const touchDevice=matchMedia('(pointer:coarse)').matches ||
  (navigator.maxTouchPoints>1 && (navigator.platform==='MacIntel' || /Android|iPhone|iPad/.test(navigator.userAgent)))
selectDevice(tabs[touchDevice ? 1 : 0])
document.getElementById('about').onclick=()=>document.getElementById('modelInfo').showModal()
