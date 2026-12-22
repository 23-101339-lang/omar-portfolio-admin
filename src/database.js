const url = 'https://wguzvnyabxpogaqxzuhe.supabase.co'
const apikey = 'sb_publishable_JHbVP2WcX7i3vIq24BPGWw_nE2kFMD6'
export const tables = ['projects', 'categories', 'services', 'skills', 'gallery', 'profile']
export const table = name => 'portfolio_' + name

// Public pages never attach an admin session, even in the owner's browser.
export async function published() {
  const pairs = await Promise.all(tables.map(async name => {
    const response = await fetch(url+'/rest/v1/'+table(name)+'?select=*&published=eq.true&order=position,id',
      {headers:{apikey},cache:'no-store',signal:AbortSignal.timeout(15000)})
    if (!response.ok) throw Error('Could not load '+name)
    return [name,await response.json()]
  }))
  return Object.fromEntries(pairs)
}
export async function connect() {
  if (!window.supabase) await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js'
    script.onload=resolve
    script.onerror=()=>reject(Error('Unable to load Supabase. Check your connection and reload.'))
    document.head.append(script)
  })
  return window.supabase.createClient(url,apikey,{auth:{detectSessionInUrl:false}})
}
