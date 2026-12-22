import React,{useEffect,useState,useRef} from 'react'
import {table,tables,connect} from './database'
import './admin.css'

const fields={
 projects:'title description category_id image alt technologies link video wide',
 categories:'title',
 services:'title image alt',
 skills:'title image',
 gallery:'title image video',
 profile:'headline tagline email prompt hero portrait interior behance linkedin instagram'
}
const labels={category_id:'Category',image:'Cover image',alt:'Image description',video:'Preview video',wide:'Full width',link:'Project link',position:'Display order',published:'Published',headline:'Headline · four lines, *italic* accent',prompt:'Footer question',hero:'About banner',portrait:'Portrait',interior:'Second portrait'}
const media=['image','hero','portrait','interior','video']
const optional=['link','video','behance','linkedin','instagram','technologies']
const flags=['wide','published']
const cap=s=>s[0].toUpperCase()+s.slice(1)
const singular=s=>({categories:'category',gallery:'gallery item',profile:'profile'}[s]||s.slice(0,-1))
const name=row=>row.title||row.tagline
const photo=row=>row.image||row.hero
const status=row=>row.published?'Published':'Draft'
function readRoute(){
 return location.pathname.split('/')[2]||'overview'
}
function jump(to,replace=false){
 history[replace?'replaceState':'pushState']({},'', '/admin'+(to==='overview'?'':'/'+to))
 window.dispatchEvent(new Event('popstate'))
}
async function checked(call){
 const {data,error}=await call
 if(error)throw Error(error.code==='23503'?'Move the linked projects to another category first.':error.code==='23505'?'That name is already in use.':error.message)
 return data
}
function Brand(){
 return <span className="brand"><img src="/assets/about-logo.svg" width="134" height="46" alt="Omar Adham"/></span>
}
function Arrow(){
 return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 14 14 2M3 2h11v11"/></svg>
}
function Password(){
 const [shown,show]=useState(false)
 return <div className="password-field">
  <label htmlFor="admin-password">Password</label>
  <div><input id="admin-password" required type={shown?'text':'password'} name="password" autoComplete="current-password"/>
   <button type="button" aria-label={shown?'Hide password':'Show password'} onClick={()=>show(!shown)}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
     <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>{shown&&<path d="M3 3 21 21"/>}
    </svg>
   </button>
  </div>
 </div>
}
export default function Admin(){
 const [client,setClient]=useState(),[account,setAccount]=useState(),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 useEffect(()=>{
  let sub,active=true,version=0
  connect().then(c=>{
   if(!active)return
   setClient(c)
   sub=c.auth.onAuthStateChange((event,session)=>{
    const v=++version
    if(!session){setAccount(null);if(readRoute()!=='login')jump('login',true);return}
    setTimeout(async()=>{
     try{
      const ok=await checked(c.rpc('portfolio_is_admin'))
      if(!active||v!==version)return
      if(!ok){setError('This account has no portfolio admin access.');await c.auth.signOut({scope:'local'});return}
      setAccount(session.user)
      if(readRoute()==='login')jump('overview',true)
     }catch(e){setError(e.message);setAccount(null);jump('login',true)}
    },0)
   }).data.subscription
  }).catch(e=>{setError(e.message);setAccount(null)})
  return ()=>{active=false;sub?.unsubscribe()}
 },[])
 async function login(e){
  e.preventDefault()
  const values=new FormData(e.currentTarget)
  setBusy(true);setError('')
  try{await checked(client.auth.signInWithPassword({email:values.get('email').trim(),password:values.get('password')}))}
  catch(e){setError(e.message)}finally{setBusy(false)}
 }
 if(account)return <Workspace db={client} user={account}/>
 return <main className="cms gate">
  <div className="gate-photo"><img src="/assets/about-portrait.png" fetchPriority="high" alt=""/></div>
  <div className="gate-inner">
   <header><Brand/><a href="/">View portfolio <Arrow/></a></header>
   <div className="gate-body">{account===undefined?<p role="status">Checking session…</p>:<form onSubmit={login}>
    <small>Portfolio admin</small>
    <h1>Sign <em>in</em></h1>
    <label>Email<input required type="email" name="email" autoComplete="username" autoCapitalize="none" spellCheck="false"/></label>
    <Password/>
    {error&&<p role="alert">{error}</p>}
    <button className="primary" disabled={busy||!client}>{busy?'Signing in…':'Sign in'}<Arrow/></button>
   </form>}</div>
  </div>
 </main>
}
function Workspace({db,user}){
 const [page,setPage]=useState(readRoute),[data,setData]=useState(),[loading,load]=useState(false),[err,fail]=useState(''),[note,say]=useState('')
 const [editor,edit]=useState(null),[search,find]=useState(''),[filter,select]=useState('All')
 const home=!tables.includes(page),section=home?'projects':page
 async function refresh(){
  load(true);fail('')
  try{
   const entries=await Promise.all(tables.map(async k=>[k,await checked(db.from(table(k)).select('*').order('position').order('id'))]))
   setData(Object.fromEntries(entries))
  }catch(e){fail(e.message)}finally{load(false)}
 }
 useEffect(()=>{
  refresh()
  function route(){const next=readRoute();if(next==='login')return jump('overview',true);setPage(next);find('');select('All');edit(null);window.scrollTo(0,0)}
  window.addEventListener('popstate',route)
  return ()=>window.removeEventListener('popstate',route)
 },[])
 useEffect(()=>{if(note){const t=setTimeout(()=>say(''),3500);return ()=>clearTimeout(t)}},[note])
 const switchable=section!=='profile'
 const stateLabel=r=>r.published?'Enabled':'Disabled'
 async function toggleVisibility(row){
  if(loading)return
  fail('');load(true)
  try{
   const updated=await checked(db.from(table(section)).update({published:!row.published})
    .eq('id',row.id).eq('published',row.published).select('*').single())
   setData(current=>({...current,[section]:current[section].map(p=>p.id===updated.id?updated:p)}))
   say(updated.title+(updated.published?' enabled.':' disabled.')+(section==='projects'&&updated.published&&!categoryFor(updated)?.published?' Hidden until its category is enabled.':''))
  }catch(e){fail(e.message)}finally{load(false)}
 }
 const rows=data?.[section]||[]
 const visible=rows.filter(r=>(filter==='All'||stateLabel(r)===filter)&&[name(r),r.description,r.technologies,data.categories.find(c=>c.id===r.category_id)?.title].join(' ').toLowerCase().includes(search.toLowerCase()))
 const categoryFor=r=>data.categories.find(c=>c.id===r.category_id)
 const count=c=>data.projects.filter(p=>p.category_id===c.id).length
 return <div className="cms board">
 <aside><Brand/><small>Portfolio admin</small><nav>{['overview',...tables].map((k,i)=><button key={k} aria-current={(home?k==='overview':k===page)?'page':undefined} onClick={()=>jump(k)}><span>0{i+1}</span>{k==='profile'?'Site settings':cap(k)}</button>)}</nav>
 <div className="identity"><p>{user.email}</p><button onClick={async()=>{try{await checked(db.auth.signOut({scope:'local'}))}catch(e){fail(e.message)}}}>Sign out <Arrow/></button></div></aside>
 <main><header><small>Portfolio / {home?'Overview':cap(page)}</small><a target="_blank" rel="noopener" href="/">View site <Arrow/></a></header>
 <div className="heading"><h1>{home?<>Over<em>view</em></>:page==='profile'?<>Site <em>settings</em></>:cap(page)}</h1>
 {data&&section!=='profile'&&<button className="primary" disabled={loading} onClick={()=>edit({row:{published:false,position:(rows.at(-1)?.position||0)+10}})}>+ Add {singular(section)}</button>}</div>
 {loading&&<p role="status">Loading content…</p>}{err&&<p role="alert">{err} <button onClick={refresh}>Retry</button></p>}
 {note&&<div className="toast" role="status">{note}</div>}
 {data&&<>
 {home&&<><div className="stats">{[['Projects',rows.length],['Enabled',rows.filter(r=>r.published).length],['Disabled',rows.filter(r=>!r.published).length],['Categories',data.categories.length]].map(([title,n])=><button key={title} onClick={()=>{jump(title==='Categories'?'categories':'projects');select(['Enabled','Disabled'].includes(title)?title:'All')}}><small>{title} ↗</small><strong>{String(n).padStart(2,'0')}</strong></button>)}</div>
 <div className="heading"><h2>Selected work</h2><button onClick={()=>jump('projects')}>All projects ↗</button></div></>}
 {!home&&page!=='profile'&&<div className="tools"><input aria-label="Search" type="search" value={search} onChange={e=>find(e.target.value)} placeholder={'Search '+page+'…'}/><select aria-label="Status" value={filter} onChange={e=>select(e.target.value)}>{['All','Enabled','Disabled'].map(s=><option key={s}>{s}</option>)}</select></div>}
 {section==='categories'&&<p className="scope-note">Disabling a category hides its projects. Enabling it again restores only projects with their own switch on.</p>}
 <div className="listing">{(home?visible.slice(0,5):visible).map(r=><div key={r.id} className="record">
 {photo(r)&&<img src={photo(r)} alt=""/>}
 <div className="title"><b>{name(r)}</b><p>{section==='projects'?(categoryFor(r)?.title||'')+(categoryFor(r)?.published?'':' · Hidden by category'):section==='categories'?count(r)+' linked projects':r.email||r.alt||(r.video?'Video':'')}</p></div>
 {switchable?<button type="button" className="visibility" role="switch" aria-label={'Show '+r.title+' on portfolio'} aria-checked={r.published} disabled={loading} onClick={()=>toggleVisibility(r)}><span aria-hidden="true"/>{r.published?'Disable':'Enable'}</button>:<span className={'status '+(r.published?'live':'')}>{status(r)}</span>}
 <button disabled={loading} onClick={()=>edit({row:r})}>Edit</button>{section!=='profile'&&<button disabled={loading} className="danger" onClick={()=>edit({row:r,remove:true})}>Delete</button>}
 </div>)}{!visible.length&&<p className="empty">{rows.length?'No matching records.':'No '+section+' yet.'}</p>}</div>
 {editor&&<Editor {...editor} section={section} db={db} data={data} close={()=>edit(null)} done={message=>{edit(null);say(message);refresh()}}/>}
 </>}</main></div>
}
function Editor({section,row,remove,data,db,close,done}){
 const ref=useRef(),[busy,setBusy]=useState(false),[error,fail]=useState(''),[values,set]=useState(row)
 useEffect(()=>{ref.current.showModal()},[])
 const kind=singular(section),keys=fields[section].split(' ').concat(section==='profile'?[]:['position','published'])
 const blocked=remove&&section==='categories'&&data.projects.some(p=>p.category_id===row.id)
 async function submit(event){
  event.preventDefault()
  if(busy||blocked)return
  setBusy(true);fail('')
  try{
   const collection=db.from(table(section))
   if(remove)await checked(collection.delete().eq('id',row.id).select('id').single())
   else{
    const change={}
    for(const k of keys){
     const v=String(values[k]??'').trim()
     if(flags.includes(k)){change[k]=!!values[k];continue}
     if(!v&&!optional.includes(k))throw Error((labels[k]||cap(k))+' is required.')
     if(v&&(media.includes(k)||optional.includes(k)&&k!=='technologies')){
      if(!/^(https:\/\/[^\s]+|\/(?!\/)[^\s\\]*)$/.test(v)||new URL(v,location.origin).username)throw Error('Use an HTTPS URL or a local path starting with /.')
     }
     if(k==='headline'&& (v.split('\n').length!==4||v.split('\n').some(x=>!x.replaceAll('*','').trim()||x.length>18)))throw Error('Use four short headline lines, up to 18 characters each.')
     change[k]=['position','category_id'].includes(k)?Number(v):v||null
    }
    await checked((row.id?collection.update(change).eq('id',row.id):collection.insert(change)).select('id').single())
   }
   done(cap(kind)+(remove?' deleted.':' saved.'))
  }catch(e){fail(e.message);setBusy(false)}
 }
 async function upload(k,file){
  if(!file)return
  const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm'}
  if(!types[file.type]||file.type.startsWith('video')!==(k==='video')||file.size>25000000)return fail('Choose a supported file under 25 MB.')
  setBusy(true);fail('')
  try{
   const bucket=db.storage.from('portfolio-media')
   const path=crypto.randomUUID()+'.'+types[file.type]
   await checked(bucket.upload(path,file))
   set({...values,[k]:bucket.getPublicUrl(path).data.publicUrl})
  }catch(e){fail(e.message)}finally{setBusy(false)}
 }
 return <dialog ref={ref} aria-labelledby="edit-title" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <form onSubmit={submit}><div className="heading"><h2 id="edit-title">{remove?'Delete':row.id?'Edit':'Add'} {kind}</h2><button type="button" disabled={busy} onClick={close} aria-label="Close">✕</button></div>
 {section==='categories'&&!remove&&<p className="scope-note">Disabled categories hide their projects without changing individual project switches.</p>}
 {remove?<p>{blocked?'Move the linked projects to another category before deleting this one.':'Permanently delete “'+name(row)+'”? This cannot be undone.'}</p>:
 <fieldset disabled={busy}>{keys.map(k=>{
 const label=k==='published'?'Enabled on portfolio':labels[k]||cap(k)
 const props={value:values[k]??'',onChange:e=>set({...values,[k]:e.target.value}),required:!optional.includes(k),maxLength:k==='description'?1800:k==='title'?80:500}
 if(flags.includes(k))return <label key={k} className="flag"><input type="checkbox" checked={!!values[k]} onChange={e=>set({...values,[k]:e.target.checked})}/>{label}</label>
 return <React.Fragment key={k}><label>{label}{!props.required?' (optional)':''}
 {k==='category_id'?<select {...props}><option value="">Choose a category</option>{data.categories.map(c=><option key={c.id} value={c.id}>{c.title}{!c.published?' · Disabled':''}</option>)}</select>:
 ['description','headline'].includes(k)?<textarea {...props} rows={4}/>:<input {...props} type={k==='position'?'number':k==='email'?'email':'text'} min="0" max="32767" placeholder={media.includes(k)||['link','behance','linkedin','instagram'].includes(k)?'https://… or /assets/…':''}/>}</label>
 {media.includes(k)&&<div className="upload">{values[k]&&k!=='video'&&<img alt="" src={values[k]}/>}<input aria-label={'Upload '+label} type="file" accept={k==='video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp'} onChange={e=>upload(k,e.target.files[0])}/></div>}
 </React.Fragment>
 })}{keys.includes('image')&&<p>Uploads are public, including files used in drafts. Up to 25 MB per file.</p>}</fieldset>}
 <footer>{error&&<p role="alert">{error}</p>}<button type="button" disabled={busy} onClick={close}>Cancel</button>
 {!blocked&&<button disabled={busy} className={'primary '+(remove?'red':'')}>{busy?'Working…':remove?'Delete':'Save changes'}</button>}</footer></form></dialog>
}
