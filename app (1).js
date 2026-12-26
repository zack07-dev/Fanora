const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let t,user=null,me=null,creators=[],login=false,current=null;
function toast(x){$('toast').textContent=x;clearTimeout(t);t=setTimeout(()=>$('toast').textContent='',4000)}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const bg=(e,path)=>{e.style.backgroundImage=path?`url("${sb.storage.from('profile').getPublicUrl(path).data.publicUrl}")`:''};
function avatar(c){const a=el('div','av',c.avatar?'':c.name[0]);bg(a,c.avatar);a.style.backgroundSize='cover';return a}
function lists(){all('.cards').forEach(g=>g.replaceChildren(...(creators.length?creators.map(c=>{const b=el('div','box'),ph=el('div','ph',c.avatar?'':c.name[0]),a=el('a','btn',`View · $${c.price}/mo`);bg(ph,c.avatar);a.href='#creator-'+c.id;b.append(ph,el('b','',c.name+' ✔'),el('p','',c.bio.slice(0,60)),a);return b}):[el('p','','No verified creators yet. Be the first.')])));
const one=c=>{const a=el('a','on1');a.href='#creator-'+c.id;a.append(avatar(c),el('span','',c.name));return a};$('online').replaceChildren(...creators.map(one));$('online').style.animation=creators.length<5?'none':'';$('online').closest('.strip').previousElementSibling.textContent='Our creators'}
async function posts(id,box,own){const{data,error}=await sb.from('media').select('*').eq('creator',id).order('created_at',{ascending:false});if(error)return toast(error.message);
const cards=await Promise.all(data.map(async m=>{const b=el('div','box'),v=el(m.kind==='video'?'video':'img','media');v.src=(await sb.storage.from('media').createSignedUrl(m.path,3600)).data?.signedUrl||'';if(m.kind==='video')v.controls=true;else v.alt=m.caption||'Post';b.append(who(m.creator),el('p','',(m.vip?'👑 ':'🌍 ')+m.caption),v);
if(own){const a=el('button','btn',m.vip?'Make public':'Make VIP'),d=el('button','btn ghost','Delete');a.onclick=async()=>{const{error}=await sb.from('media').update({vip:!m.vip}).eq('id',m.id);error?toast(error.message):refresh()};d.onclick=async()=>{let{error}=await sb.storage.from('media').remove([m.path]);if(!error)({error}=await sb.from('media').delete().eq('id',m.id));error?toast(error.message):refresh()};b.append(a,' ',d)}return b}));
if(!own){const total=(await sb.rpc('vip_count',{c:id})).data||0;for(let i=data.filter(m=>m.vip).length;i<total;i++)cards.push(el('div','box media','🔒 Subscribers only'))}
box.replaceChildren(...(cards.length?cards:[el('p','','No posts yet.')]));return data.length}
async function page(id){current=creators.find(c=>c.id===id)||(me?.id===id?me:null);if(!current){location.hash='creators';return}
$('cname').textContent=current.name;$('cbio').textContent=current.bio;bg($('cover'),current.cover);$('cav').replaceWith(Object.assign(avatar(current),{id:'cav'}));
const s=user?(await sb.from('subscriptions').select('expires_at').eq('fan',user.id).eq('creator',id).maybeSingle()).data:null,active=s&&new Date(s.expires_at)>new Date();
$('msg').hidden=!active;$('msg').href='#messages';$('msg').onclick=()=>peer=current;$('sub').hidden=user?.id===id;$('sub').disabled=!!active;$('sub').textContent=active?'Subscribed ✔':`Subscribe $${current.price}/mo (TEST)`;await posts(id,$('cposts'),false)}
function route(){const h=location.hash.slice(1);let id=['creators','join','dashboard','messages'].includes(h)?h:h.startsWith('creator-')?'creator':'home';
if(id==='dashboard'&&me?.role!=='creator'){id='join';toast('Log in with a creator account')}
all('section').forEach(s=>s.classList.toggle('on',s.id===id));if(id==='creator')page(h.slice(8));if(id==='messages'){if(user)inbox();else{location.hash='join';toast('Log in to see messages')}}if(id==='home')feed();scrollTo(0,0)}
async function refresh(){user=(await sb.auth.getSession()).data.session?.user??null;me=null;
const{data,error}=await sb.from('profiles').select('*').eq('role','creator').eq('verified',true);if(error)toast(error.message);creators=data||[];lists();
if(user)me=(await sb.from('profiles').select('*').eq('id',user.id).single()).data;
all('a[href="#dashboard"]').forEach(a=>a.hidden=me?.role!=='creator');all('a[href="#join"].ghost').forEach(a=>a.textContent=user?'Account':'Log in');$('out').hidden=!user;
if(me?.role==='creator'){$('status').textContent=me.verified?'✔ Verified creator':'⏳ Waiting for age and identity verification. Posting is locked until then.';$('dname').value=me.name;$('bio').value=me.bio;$('price').value=me.price;$('mylink').href='#creator-'+me.id;
$('nposts').textContent=await posts(me.id,$('gallery'),true)??0;const n=(await sb.from('subscriptions').select('*',{count:'exact',head:true}).eq('creator',me.id).gt('expires_at',new Date().toISOString())).count||0;$('nsubs').textContent=n;$('rev').textContent='$'+(n*me.price).toFixed(2);
const p=(await sb.from('creator_private').select('*').eq('id',me.id).maybeSingle()).data;$('legal').value=p?.legal_name||'';$('birth').value=p?.birth_date||'';$('country').value=p?.country||''}
route()}
const done=(error,msg)=>{if(error)return toast(error.message);toast(msg);refresh()};
async function send(bucket,f,max){if(!/^(image|video)\//.test(f.type)||f.size>max){toast('This file type or size is not allowed');return}const path=`${user.id}/${crypto.randomUUID()}.${f.name.split('.').pop().replace(/\W/g,'')}`;const{error}=await sb.storage.from(bucket).upload(path,f);if(error){toast(error.message);return}return path}
$('files').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!me.verified)return toast('Your account must be verified first');if(!$('ok').checked)return toast('Please tick the confirmation box first');toast('Uploading…');const path=await send('media',f,50e6);if(!path)return;const{error}=await sb.from('media').insert({creator:user.id,path,kind:f.type.split('/')[0],vip:$('vis').value==='vip',caption:$('caption').value});if(!error)$('caption').value='';done(error,'Posted')};
$('prof').onsubmit=async e=>{e.preventDefault();const up={name:$('dname').value,bio:$('bio').value};for(const[input,col]of[['avatar','avatar'],['coverf','cover']]){const f=$(input).files[0];if(!f)continue;if(!me.verified)return toast('Photos unlock after verification');const path=await send('profile',f,5e6);if(!path)return;up[col]=path;$(input).value=''}done((await sb.from('profiles').update(up).eq('id',user.id)).error,'Profile saved')};
$('info').onsubmit=async e=>{e.preventDefault();const{error}=await sb.from('creator_private').upsert({id:user.id,legal_name:$('legal').value,birth_date:$('birth').value,country:$('country').value});toast(error?'Could not save. You must be 18 or older.':'Saved')};
$('pf').onsubmit=async e=>{e.preventDefault();done((await sb.from('profiles').update({price:+$('price').value}).eq('id',user.id)).error,'Price saved')};
$('sub').onclick=async()=>{if(!user){location.hash='join';return toast('Create an account first')}if(!confirm('TEST subscription for 30 days. No money is charged. Continue?'))return;const{error}=await sb.rpc('test_subscribe',{c:current.id});if(error)return toast(error.message);toast('Test subscription active');page(current.id)};
$('form').onsubmit=async e=>{e.preventDefault();const email=$('email').value,password=$('pass').value;const{data,error}=login?await sb.auth.signInWithPassword({email,password}):await sb.auth.signUp({email,password,options:{data:{name:$('name').value,role:$('role').value},emailRedirectTo:location.origin+location.pathname}});if(error)return toast(error.message);if(!data.session)return toast('Check your email to confirm your account');e.target.reset();await refresh();location.hash=me?.role==='creator'?'dashboard':'creators'};
$('mode').onclick=()=>{login=!login;$('role').hidden=$('name').hidden=login;$('name').required=!login;$('mode').textContent=login?'Create a new account':'I already have an account'};
$('out').onclick=async()=>{await sb.auth.signOut();location.hash='home';refresh()};
document.addEventListener('click',e=>{const n=e.target.closest('button')?.dataset.t;if(!n)return;all('[data-p]').forEach(p=>p.hidden=p.dataset.p!==n);all('.side button').forEach(b=>b.classList.toggle('on',b.dataset.t===n))});
$('yes').onclick=()=>{$('gate').hidden=true;try{localStorage.setItem('adult','1')}catch(e){}};
$('no').onclick=()=>$('nomsg').textContent='You can close this page.';
try{if(localStorage.getItem('adult'))$('gate').hidden=true}catch(e){}
addEventListener('hashchange',route);refresh();

let peer=null;
function who(id){const c=creators.find(x=>x.id===id)||me,a=el('a','who');if(!c)return a;a.href='#creator-'+c.id;a.append(avatar(c),el('b','',c.name));return a}
async function feed(){$('landing').hidden=!!user;if(!user)return $('feed').replaceChildren();
const{data}=await sb.from('media').select('*').order('created_at',{ascending:false}).limit(20);
const items=await Promise.all((data||[]).map(async m=>{const b=el('div','box'),v=el(m.kind==='video'?'video':'img','media');v.src=(await sb.storage.from('media').createSignedUrl(m.path,3600)).data?.signedUrl||'';if(m.kind==='video')v.controls=true;else v.alt=m.caption||'Post';b.append(who(m.creator),el('p','',m.caption),v);return b}));
$('feed').className='feed';$('feed').replaceChildren(el('h2','','Home'),...(items.length?items:[el('p','','No posts yet. Discover creators.')]))}
async function inbox(){$('send').hidden=!peer;$('mtitle').textContent=peer?peer.name:'Messages';
if(peer){$('chats').replaceChildren(Object.assign(el('button','btn ghost','← All chats'),{onclick:()=>{peer=null;inbox()}}));return chat()}
$('chat').replaceChildren();const{data}=await sb.from('subscriptions').select('fan,creator').gt('expires_at',new Date().toISOString());
const ids=(data||[]).map(s=>s.fan===user.id?s.creator:s.fan);const p=ids.length?(await sb.from('profiles').select('*').in('id',ids)).data||[]:[];
$('chats').replaceChildren(...(p.length?p.map(c=>{const b=el('button','btn ghost who');b.style.width='100%';b.append(avatar(c),el('b','',c.name));b.onclick=()=>{peer=c;inbox()};return b}):[el('p','','Chats open when a subscription is active.')]))}
async function chat(){if(!peer||!user)return;const id=peer.id,{data}=await sb.from('messages').select('*').or(`and(sender.eq.${user.id},recipient.eq.${id}),and(sender.eq.${id},recipient.eq.${user.id})`).order('created_at');if(peer?.id===id)$('chat').replaceChildren(...(data||[]).map(m=>el('div',m.sender===user.id?'m mine':'m',m.body)))}
$('send').onsubmit=async e=>{e.preventDefault();const{error}=await sb.from('messages').insert({sender:user.id,recipient:peer.id,body:$('text').value});if(error)return toast(error.message);$('text').value='';chat()};
setInterval(()=>{if(location.hash==='#messages'&&!document.hidden)chat()},5000);
$('asmedia').onclick=()=>$('cposts').classList.add('three');$('asposts').onclick=()=>$('cposts').classList.remove('three');
