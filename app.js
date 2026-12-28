const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mk=(name,folder='Work',text='')=>({id:Date.now()+Math.random().toString(36).slice(2),name,folder,text,size:new Blob([text]).size,time:Date.now(),fav:false,trash:false});
let S=JSON.parse(localStorage.docora||'null')||{user:'Alex Morgan',email:'alex.morgan@email.com',dark:false,opt:{'Auto-sync over Wi-Fi':true,'Keep recent files offline':true,'Sync reminders':false,'Share and comment alerts':true},
files:['Project Proposal.txt','Meeting Notes.txt','Q4 Strategy.txt'].map(n=>mk(n,'Work','Sample: '+n))};
let tab='All',q='',folder='',cur,stream,shot,smart=true;
const save=()=>localStorage.docora=JSON.stringify(S);
const toast=m=>{const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2500)};
const db=new Promise((r,j)=>{const o=indexedDB.open('docora',1);o.onupgradeneeded=()=>o.result.createObjectStore('b');o.onsuccess=()=>r(o.result);o.onerror=j});
const idb=async(m,fn)=>{const d=await db;return new Promise((r,j)=>{const t=d.transaction('b',m),x=fn(t.objectStore('b'));t.oncomplete=()=>r(x.result);t.onerror=j})};
const blobOf=async f=>await idb('readonly',s=>s.get(f.id))||new Blob([f.text],{type:'text/plain'});
async function add(file,name=file.name){const f=mk(name,folder||'Personal');f.size=file.size;f.blob=true;await idb('readwrite',s=>s.put(file,f.id));S.files.unshift(f);save()}
const size=n=>n<1e6?(n/1e3).toFixed(1)+' KB':(n/1e6).toFixed(1)+' MB';
const ext=f=>f.name.split('.').pop().toUpperCase().slice(0,4);
const btn=(a,label,id='',c='')=>`<button class="${c}" data-a="${a}" data-id="${id}">${label}</button>`;
const card=(t,h)=>`<section class="card"><h3>${t}</h3>${h}</section>`;
const head=(t,s)=>`<h1>${esc(t)}</h1><small>${s}</small>`;
const row=f=>`<div class="item"><div class="tag">${esc(ext(f))}</div><div class="grow" data-a="open" data-id="${f.id}">${esc(f.name)}<br><small>${size(f.size)} · ${esc(f.folder)} · ${new Date(f.time).toLocaleDateString()}</small></div>${f.trash?btn('restore','Restore',f.id)+btn('purge','Delete forever',f.id):btn('fav',f.fav?'★':'☆',f.id)+btn('rename','Rename',f.id)+btn('move','Move',f.id)+btn('del','🗑',f.id)}</div>`;
const list=a=>a.map(row).join('')||'<p class="mute">No files yet. Import, scan or create one.</p>';
const live=()=>S.files.filter(f=>!f.trash);
const used=()=>{const n=S.files.reduce((a,f)=>a+f.size,0);return `<b>${size(n)}</b> <small>of 200 GB used</small><progress max="2e11" value="${n}"></progress>`};
const shown=()=>S.files.filter(f=>(tab=='Trash'?f.trash:!f.trash)&&(tab!='Favorites'||f.fav)&&(!folder||f.folder==folder)&&f.name.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.time-a.time);
const V={
home:()=>head('Good morning, '+S.user.split(' ')[0],'Everything you need, in one workspace.')+`<div class="grid card">${btn('go','📁<br><b>Open</b>','files','tile')}${btn('go','⛶<br><b>Scan</b>','scan','tile pri')}${btn('new','✎<br><b>Create</b>','','tile')}${btn('import','⇧<br><b>Import</b>','','tile')}</div>`+card('Recent files',list(live().slice(0,5)))+card('Favorites',list(live().filter(f=>f.fav)))+card('Storage',used()),
files:()=>head('My Documents',live().length+' files')+`<div class="row card"><input class="grow" id="q" placeholder="Search in My Documents" value="${esc(q)}">${btn('new','+ New','','pri')}${btn('import','Import')}</div><div class="row card">${['All','Favorites','Trash'].map(t=>btn('tab',t,t,tab==t?'on':'')).join('')}${['Work','Personal','Scans'].map(t=>btn('folder','📁 '+t,t,folder==t?'on':'')).join('')}</div><section class="card" id="list">${list(shown())}</section>`,
editor:()=>cur?head(cur.name,'Changes are saved on this device')+`<div class="row card noprint">${btn('save','Save','','pri')}${btn('print','Print')}${btn('export','Export')}${btn('share','Share')}</div><section class="card" id="doc">Loading…</section>`:head('Editor','Open a file or create a new one.')+card('',btn('new','Create document','','pri')),
scan:()=>head('Scanner','Choose a mode, then capture.')+`<div class="row card">${btn('mode','Original Scan','0',smart?'':'on')}${btn('mode','Smart Scan','1',smart?'on':'')}<select id="fmt"><option>PDF</option><option>JPG</option></select><select id="paper"><option>A4</option><option>A3</option><option>A5</option><option>Letter</option><option>Legal</option></select></div><section class="card"><video autoplay playsinline muted hidden></video><canvas hidden></canvas><div class="row">${btn('cam','Start camera')}${btn('snap','Capture','','pri')}${btn('pick','Use a photo')}${btn('keep','Save scan')}</div></section>`,
devices:()=>head('Connected Devices','Keyboards, mice and styluses work through your operating system.')+card('This device',`<p>${navigator.onLine?'Online':'Offline'} · ${innerWidth}×${innerHeight} · ${navigator.maxTouchPoints?'Touch':'No touch'}</p>${btn('bt','Find Bluetooth device','','pri')} ${btn('print','Test print')}`),
cloud:()=>head('Cloud Workspace','Demo mode: files stay in this browser until a server is connected.')+card('Cloud storage',used())+card('Backup',btn('backup','Download backup','','pri')+' <small>File list and typed text only</small>')+card('Recent files',list(live().slice(0,5))),
settings:()=>head('Settings','Manage your account and preferences.')+card('Account',`<p>${esc(S.user)}<br><small>${esc(S.email)}</small></p>${btn('profile','Edit profile')}`)+card('Appearance',btn('theme',S.dark?'Use light theme':'Use dark theme'))+card('Sync & notifications <small>(preferences only)</small>',Object.entries(S.opt).map(([k,v])=>`<div class="item"><span class="grow">${k}</span>${btn('opt',v?'On':'Off',k,v?'on':'')}</div>`).join(''))+card('More',btn('go','Cloud Workspace','cloud'))
};
const NAV=[['home','⌂','Home'],['files','📁','Files'],['editor','✎','Editor','x'],['scan','⛶','Scan'],['devices','🖥','Devices'],['cloud','☁','Cloud','x'],['settings','⚙','Settings']];
function render(){const p=V[location.hash.slice(1)]?location.hash.slice(1):'home';if(p!='scan')stop();document.documentElement.classList.toggle('dark',S.dark);
$('#nav').innerHTML='<b>Docora</b>'+NAV.map(([k,i,n,c=''])=>`<a href="#${k}" class="${c} ${k==p?'on':''}">${i} <span>${n}</span></a>`).join('');
$('#app').innerHTML=V[p]();if(p=='editor'&&cur)show()}
async function show(){const f=cur,b=await blobOf(f),el=$('#doc');if(!el||f!==cur)return;
if(/\.(txt|md|csv)$/i.test(f.name))el.innerHTML=`<textarea>${esc(await b.text())}</textarea>`;
else if(b.type.startsWith('image/'))el.innerHTML=`<img class="prev" src="${URL.createObjectURL(b)}" alt="">`;
else if(b.type=='application/pdf')el.innerHTML=`<iframe src="${URL.createObjectURL(b)}"></iframe>`;
else el.textContent='Preview is not available for this format. Use Export to open it in another app.'}
function stop(){stream?.getTracks().forEach(t=>t.stop());stream=null}
function draw(src,w,h){const c=$('canvas'),k=Math.min(1,2000/Math.max(w,h));c.width=w*k;c.height=h*k;const x=c.getContext('2d');x.filter=smart?'grayscale(1) contrast(1.4) brightness(1.1)':'none';x.drawImage(src,0,0,c.width,c.height);c.hidden=false;shot=c}
function download(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function pick(accept,done){const i=$('#file');i.value='';i.accept=accept;i.onchange=()=>done([...i.files]);i.click()}
const go=p=>location.hash==='#'+p?render():location.hash=p;
const A={
go:go,tab:t=>{tab=t;render()},folder:t=>{folder=folder==t?'':t;render()},
new(){const n=prompt('Document name','Untitled');if(!n)return;cur=mk(n+'.txt');S.files.unshift(cur);save();go('editor')},
import:()=>pick('',async l=>{for(const f of l)await add(f);toast('Imported');render()}),
open(id){const f=S.files.find(f=>f.id==id);if(!f.trash){cur=f;go('editor')}},
async save(){const t=$('textarea');if(!t)return toast('This format is view only');cur.text=t.value;cur.size=new Blob([t.value]).size;cur.time=Date.now();if(cur.blob)await idb('readwrite',s=>s.put(new Blob([t.value],{type:'text/plain'}),cur.id));save();toast('Saved')},
print:()=>print(),
async export(){download(await blobOf(cur),cur.name)},
async share(){const file=new File([await blobOf(cur)],cur.name,{type:'text/plain'});if(navigator.canShare?.({files:[file]}))navigator.share({files:[file]}).catch(()=>{});else toast('Sharing is not supported here. Use Export.')},
mode:v=>{smart=v=='1';stop();render()},
async cam(){try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const v=$('video');v.srcObject=stream;v.hidden=false}catch{toast('Camera unavailable. Allow access or use a photo.')}},
snap(){const v=$('video');if(!stream||!v.videoWidth)return toast('Start the camera first');draw(v,v.videoWidth,v.videoHeight)},
pick:()=>pick('image/*',async([f])=>{const i=await createImageBitmap(f);draw(i,i.width,i.height)}),
async keep(){if(!shot?.isConnected||shot.hidden)return toast('Capture or choose a photo first');const n='Scan '+new Date().toISOString().slice(0,19).replace(/:/g,'-');let b,e;
if($('#fmt').value=='PDF'){if(!window.jspdf)return toast('PDF needs internet. Choose JPG.');const d=new jspdf.jsPDF({format:$('#paper').value.toLowerCase(),orientation:shot.width>shot.height?'l':'p'}),W=d.internal.pageSize.getWidth(),H=d.internal.pageSize.getHeight(),k=Math.min(W/shot.width,H/shot.height);d.addImage(shot.toDataURL('image/jpeg',.9),'JPEG',0,0,shot.width*k,shot.height*k);b=d.output('blob');e='.pdf'}
else{b=await new Promise(r=>shot.toBlob(r,'image/jpeg',.9));e='.jpg'}
folder='Scans';await add(b,n+e);tab='All';q='';go('files')},
async bt(){if(!navigator.bluetooth)return toast('Bluetooth is not supported in this browser');try{const d=await navigator.bluetooth.requestDevice({acceptAllDevices:true});toast('Selected: '+(d.name||'unnamed device'))}catch{}},
backup:()=>download(new Blob([JSON.stringify(S,null,2)]),'docora-backup.json'),
theme(){S.dark=!S.dark;save();render()},
opt(k){S.opt[k]=!S.opt[k];save();render()},
profile(){S.user=prompt('Name',S.user)||S.user;S.email=prompt('Email',S.email)||S.email;save();render()}
};
for(const [a,fn] of Object.entries({fav:f=>f.fav=!f.fav,del:f=>f.trash=true,restore:f=>f.trash=false,
rename:f=>{const n=prompt('New name',f.name);if(n)f.name=n},
move:f=>{const n=prompt('Folder: Work, Personal or Scans',f.folder);if(['Work','Personal','Scans'].includes(n))f.folder=n},
purge:f=>{if(confirm('Delete forever?')){S.files=S.files.filter(x=>x!==f);idb('readwrite',s=>s.delete(f.id));if(cur===f)cur=null}}}))
A[a]=id=>{fn(S.files.find(f=>f.id==id));save();render()};
document.onclick=e=>{const t=e.target.closest('[data-a]');if(t)A[t.dataset.a](t.dataset.id)};
document.oninput=e=>{if(e.target.id=='q'){q=e.target.value;$('#list').innerHTML=list(shown())}};
onhashchange=render;render();
