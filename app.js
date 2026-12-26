const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const sb=window.SUPABASE_URL&&!SUPABASE_URL.includes('YOUR_')&&window.supabase?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;
let t,user=null,me=null,mine=[],visitor=false,login=false;
function toast(x){$('toast').textContent=x;clearTimeout(t);t=setTimeout(()=>$('toast').textContent='',4000)}
const need=()=>sb?false:(toast('Database not connected: edit config.js'),true);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const demo=[['LunaDream',14.99,'2.5M'],['SaraLove',12.99,'1.8M'],['BellaRose',11.99,'1.2M'],['EvaFox',9.99,'980K']].map(([name,price,f])=>({name,price,f}));
function cards(list){all('.cards').forEach(g=>g.replaceChildren(...list.map(c=>{const b=el('div','box');const ph=el('div','ph');ph.dataset.k='c'+list.indexOf(c);b.append(ph,el('b','',c.name+(c.verified?' ✔':'')),el('p','',c.f?c.f+' followers':'Creator'),el('button','btn demo',`Subscribe $${c.price}/mo`));return b})))}
let pics=load('pics',{});
function paint(){all('.ph[data-k]').forEach(p=>{const k=p.dataset.k,l=el('label','up','⬆ Upload'),i=el('input');i.type='file';i.accept='image/*';l.append(i);p.replaceChildren(l);p.style.backgroundImage=pics[k]?`url(${pics[k]})`:'';
i.onchange=()=>{const u=URL.createObjectURL(i.files[0]),img=new Image();img.onload=()=>{const r=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*r;c.height=img.height*r;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);pics[k]=c.toDataURL('image/jpeg',.75);save('pics',pics);paint()};img.src=u}})}
function online(list){const one=c=>{const d=el('div','on1');d.append(el('div','av',c.name[0]),el('span','',c.name));return d};$('online').replaceChildren(...[...list,...list].map(one))}
function gallery(){const g=$('gallery');if(!mine.length)return g.replaceChildren(el('p','','Nothing yet. Upload your first photo or video.'));
g.replaceChildren(...mine.map(m=>{const b=el('div','box');let v;if(visitor&&m.vip)v=el('div','media','🔒 VIP only');else{v=el(m.kind==='video'?'video':'img','media');v.src=m.url||'';if(m.kind==='video')v.controls=true;else v.alt='Upload'}b.append(v,el('p','',m.vip?'👑 VIP':'🌍 Public'));
if(!visitor){const a=el('button','btn',m.vip?'Make public':'Make VIP'),d=el('button','btn ghost','Delete');a.onclick=async()=>{const{error}=await sb.from('media').update({vip:!m.vip}).eq('id',m.id);if(error)return toast(error.message);refresh()};d.onclick=async()=>{const{error}=await sb.storage.from('media').remove([m.path]);if(error)return toast(error.message);await sb.from('media').delete().eq('id',m.id);refresh()};b.append(a,' ',d)}return b}))}
async function refresh(){if(!sb)return gallery();
user=(await sb.auth.getSession()).data.session?.user??null;me=null;mine=[];
const{data:cr}=await sb.from('profiles').select('*').eq('role','creator').eq('verified',true);
if(cr?.length){cards(cr);online(cr);paint()}
if(user){me=(await sb.from('profiles').select('*').eq('id',user.id).single()).data;
const{data}=await sb.from('media').select('*').eq('creator',user.id).order('created_at',{ascending:false});
mine=await Promise.all((data||[]).map(async m=>({...m,url:(await sb.storage.from('media').createSignedUrl(m.path,3600)).data?.signedUrl})));
if(me)$('price').value=me.price}
all('a[href="#join"].ghost').forEach(a=>a.textContent=user?'Account':'Log in');$('out').hidden=!user;gallery()}
$('files').onchange=async e=>{const files=[...e.target.files];e.target.value='';if(need())return;
if(!user)return toast('Please log in first');if(!me?.verified)return toast('Your age and identity must be verified before uploading');
if(!$('ok').checked)return toast('Please tick the confirmation box first');
for(const f of files){if(!/^(image|video)\//.test(f.type)||f.size>50e6){toast('Photos or videos up to 50 MB only');continue}
toast('Uploading…');const path=`${user.id}/${crypto.randomUUID()}.${f.name.split('.').pop().replace(/\W/g,'')}`;
let{error}=await sb.storage.from('media').upload(path,f);if(!error)({error}=await sb.from('media').insert({creator:user.id,path,kind:f.type.split('/')[0],vip:$('vis').value==='vip'}));
toast(error?error.message:'Uploaded')}refresh()};
$('form').onsubmit=async e=>{e.preventDefault();if(need())return;const email=$('email').value,password=$('pass').value;
const{data,error}=login?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password,options:{data:{name:$('name').value,role:$('role').value}}});
if(error)return toast(error.message);if(!data.session)return toast('Check your email to confirm your account');
e.target.reset();await refresh();location.hash=me?.role==='creator'?'dashboard':'creators'};
$('mode').onclick=()=>{login=!login;$('role').hidden=$('name').hidden=login;$('name').required=!login;$('mode').textContent=login?'Create a new account':'I already have an account'};
$('out').onclick=async()=>{await sb.auth.signOut();refresh()};
$('pf').onsubmit=async e=>{e.preventDefault();if(need())return;if(!user)return toast('Please log in first');const{error}=await sb.from('profiles').update({price:+$('price').value}).eq('id',user.id);toast(error?error.message:'Price saved')};
function tab(n){all('[data-p]').forEach(p=>p.hidden=p.dataset.p!==n);all('.side button').forEach(b=>b.classList.toggle('on',b.dataset.t===n))}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t)tab(b.dataset.t);if(b.id==='view'){visitor=!visitor;b.textContent=visitor?'Back to editing':'View as visitor';gallery()}if(b.classList.contains('demo'))toast('Payments are not active yet')});
$('yes').onclick=()=>{$('gate').hidden=true;save('adult',1)};
$('no').onclick=()=>$('nomsg').textContent='You can close this page.';
if(load('adult',0))$('gate').hidden=true;
function route(){const h=location.hash.slice(1);const id=['creators','join','dashboard'].includes(h)?h:'home';all('section').forEach(s=>s.classList.toggle('on',s.id===id));scrollTo(0,0)}
addEventListener('hashchange',route);cards(demo);online(demo);paint();route();refresh();
