/* 苏伊温德日历 V1.4.0 · 轻量本地 Supabase 客户端
 * 只实现本日历实际使用的 Auth + PostgREST 接口，避免依赖外部 CDN。
 * 浏览器仍需能够访问项目自身的 *.supabase.co 域名才能登录/同步。
 */
(function(global){
  'use strict';

  function trimSlash(v){ return String(v||'').trim().replace(/\/+$/,''); }
  function errObj(message,status,raw){ return {message:message||'请求失败',status:status||0,raw:raw||null}; }
  async function parseBody(res){
    const text=await res.text();
    if(!text)return null;
    try{return JSON.parse(text)}catch{return text}
  }
  function messageOf(body,fallback){
    if(!body)return fallback||'请求失败';
    if(typeof body==='string')return body;
    return body.message||body.msg||body.error_description||body.error||body.code||fallback||'请求失败';
  }
  function sessionFromResponse(body){
    if(!body||!body.access_token)return null;
    const expiresIn=Number(body.expires_in||3600);
    return {
      access_token:body.access_token,
      refresh_token:body.refresh_token||'',
      token_type:body.token_type||'bearer',
      expires_in:expiresIn,
      expires_at:Number(body.expires_at||Math.floor(Date.now()/1000)+expiresIn),
      user:body.user||null
    };
  }

  function createClient(projectUrl,anonKey,options){
    const url=trimSlash(projectUrl), key=String(anonKey||'').trim();
    if(!/^https:\/\/[^/]+\.supabase\.co$/i.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(url))throw new Error('Supabase Project URL 格式不正确');
    if(!key)throw new Error('Supabase key 不能为空');

    let projectId='default';
    try{projectId=new URL(url).hostname.split('.')[0]||'default'}catch{}
    const authOptions=options?.auth||{};
    const persistSession=authOptions.persistSession!==false;
    const autoRefreshToken=authOptions.autoRefreshToken!==false;
    const storageKey=authOptions.storageKey||('suiwind_supabase_session_'+projectId);
    let listeners=[];
    let refreshPromise=null;
    let refreshTimer=null;

    function loadSession(){
      if(!persistSession)return null;
      try{return JSON.parse(localStorage.getItem(storageKey)||'null')}catch{return null}
    }
    function clearRefreshTimer(){
      if(refreshTimer){clearTimeout(refreshTimer);refreshTimer=null}
    }
    function scheduleRefresh(session){
      clearRefreshTimer();
      if(!autoRefreshToken||!session?.refresh_token||!Number(session.expires_at||0))return;
      const delay=Math.max(30000,Number(session.expires_at)*1000-Date.now()-120000);
      refreshTimer=setTimeout(()=>{refreshSession(true).catch(()=>{})},delay)
    }
    function saveSession(session){
      if(persistSession){
        try{
          if(session)localStorage.setItem(storageKey,JSON.stringify(session));
          else localStorage.removeItem(storageKey);
        }catch{}
      }
      if(session)scheduleRefresh(session);else clearRefreshTimer()
    }
    function emit(event,session){
      listeners.slice().forEach(fn=>{try{fn(event,session)}catch{}});
    }
    function baseHeaders(token,extra){
      const h={apikey:key,...(extra||{})};
      if(token)h.Authorization='Bearer '+token;
      return h;
    }
    async function doFetch(path,opts){
      try{return await fetch(url+path,opts)}
      catch(e){throw errObj('无法连接 Supabase，请检查当前网络是否能访问 '+new URL(url).hostname,0,e)}
    }
    async function refreshSession(force){
      let session=loadSession();
      if(!session?.refresh_token)return session;
      const now=Math.floor(Date.now()/1000);
      if(!force && session.access_token && Number(session.expires_at||0)>now+60){scheduleRefresh(session);return session}
      if(refreshPromise)return refreshPromise;
      refreshPromise=(async()=>{
        const latest=loadSession()||session;
        const res=await doFetch('/auth/v1/token?grant_type=refresh_token',{
          method:'POST',
          headers:baseHeaders('',{'content-type':'application/json'}),
          body:JSON.stringify({refresh_token:latest.refresh_token})
        });
        const body=await parseBody(res);
        if(!res.ok){
          if(res.status===400||res.status===401){saveSession(null);emit('SIGNED_OUT',null);return null}
          throw errObj(messageOf(body,'登录续期暂时失败'),res.status,body)
        }
        const next=sessionFromResponse(body);
        if(next){
          next.user=next.user||latest.user||null;
          saveSession(next);emit('TOKEN_REFRESHED',next);return next
        }
        scheduleRefresh(latest);
        return latest;
      })();
      try{return await refreshPromise}finally{refreshPromise=null}
    }
    async function validSession(){
      let s=loadSession();
      if(!s)return null;
      const now=Math.floor(Date.now()/1000);
      if(!s.access_token || Number(s.expires_at||0)<=now+60)s=await refreshSession(true);
      return s;
    }
    async function authRequest(path,payload){
      const res=await doFetch(path,{
        method:'POST',
        headers:baseHeaders('',{'content-type':'application/json'}),
        body:JSON.stringify(payload||{})
      });
      const body=await parseBody(res);
      if(!res.ok)return {data:{user:null,session:null},error:errObj(messageOf(body,'认证失败'),res.status,body)};
      const session=sessionFromResponse(body);
      if(session){saveSession(session);emit('SIGNED_IN',session)}
      const user=body?.user||session?.user||body||null;
      return {data:{user,session},error:null};
    }

    const auth={
      getSessionSync(){return loadSession()},
      async getSession(){
        const cached=loadSession();
        try{return {data:{session:await validSession()},error:null}}
        catch(e){return {data:{session:cached},error:e?.message?e:errObj(String(e))}}
      },
      async getUser(){
        try{
          let session=await validSession();
          if(!session?.access_token)return {data:{user:null},error:null};
          let res=await doFetch('/auth/v1/user',{headers:baseHeaders(session.access_token)});
          if(res.status===401 && session.refresh_token){
            session=await refreshSession(true);
            if(session?.access_token)res=await doFetch('/auth/v1/user',{headers:baseHeaders(session.access_token)});
          }
          const body=await parseBody(res);
          if(!res.ok)return {data:{user:null},error:errObj(messageOf(body,'读取账号失败'),res.status,body)};
          if(session){session={...session,user:body};saveSession(session)}
          return {data:{user:body},error:null};
        }catch(e){return {data:{user:null},error:e?.message?e:errObj(String(e))}}
      },
      signUp({email,password}){return authRequest('/auth/v1/signup',{email,password})},
      signInWithPassword({email,password}){return authRequest('/auth/v1/token?grant_type=password',{email,password})},
      async signOut(){
        const session=loadSession();
        try{
          if(session?.access_token)await doFetch('/auth/v1/logout',{method:'POST',headers:baseHeaders(session.access_token)});
        }catch{}
        saveSession(null);emit('SIGNED_OUT',null);
        return {error:null};
      },
      onAuthStateChange(callback){
        if(typeof callback==='function')listeners.push(callback);
        return {data:{subscription:{unsubscribe(){listeners=listeners.filter(x=>x!==callback)}}}};
      }
    };

    const initialSession=loadSession();
    if(initialSession)scheduleRefresh(initialSession);

    async function restFetch(table,method,params,body,prefer,extraOpts){
      let session;
      try{session=await validSession()}catch(e){return {data:null,error:e?.message?e:errObj(String(e))}}
      if(!session?.access_token)return {data:null,error:errObj('云端登录已失效，请重新登录。',401)};
      const q=params&&String(params)?'?'+params.toString():'';
      const headers=baseHeaders(session.access_token,{Accept:'application/json'});
      if(method!=='GET')headers['content-type']='application/json';
      if(prefer)headers.Prefer=prefer;
      const bodyStr=body===undefined?undefined:JSON.stringify(body);
      const useKeepalive=!!(extraOpts?.keepalive && bodyStr!==undefined && new Blob([bodyStr]).size<=60000);
      const fetchOpts={method,headers,body:bodyStr};
      if(useKeepalive)fetchOpts.keepalive=true;
      let res;
      try{res=await doFetch('/rest/v1/'+encodeURIComponent(table)+q,fetchOpts)}
      catch(e){return {data:null,error:e?.message?e:errObj(String(e))}}
      if(res.status===401 && session.refresh_token){
        session=await refreshSession(true);
        if(session?.access_token){
          headers.Authorization='Bearer '+session.access_token;
          try{res=await doFetch('/rest/v1/'+encodeURIComponent(table)+q,fetchOpts)}
          catch(e){return {data:null,error:e?.message?e:errObj(String(e))}}
        }
      }
      const parsed=await parseBody(res);
      if(!res.ok)return {data:null,error:errObj(messageOf(parsed,'云端请求失败'),res.status,parsed)};
      return {data:parsed,error:null};
    }

    function from(table){
      return {
        select(columns){
          const filters=[];
          return {
            eq(col,val){filters.push([col,val]);return this},
            async maybeSingle(){
              const p=new URLSearchParams();p.set('select',columns||'*');filters.forEach(([c,v])=>p.set(c,'eq.'+v));p.set('limit','2');
              const r=await restFetch(table,'GET',p);
              if(r.error)return r;
              const rows=Array.isArray(r.data)?r.data:[];
              if(rows.length>1)return {data:null,error:errObj('云端返回了多条记录')};
              return {data:rows[0]||null,error:null};
            }
          };
        },
        upsert(row,options){
          let columns='*';
          return {
            select(c){columns=c||'*';return this},
            async single(){
              const p=new URLSearchParams();
              if(options?.onConflict)p.set('on_conflict',options.onConflict);
              p.set('select',columns);
              const r=await restFetch(table,'POST',p,row,'resolution=merge-duplicates,return=representation',{keepalive:!!options?.keepalive});
              if(r.error)return r;
              const rows=Array.isArray(r.data)?r.data:[r.data];
              if(rows.length!==1)return {data:rows[0]||null,error:rows.length?null:errObj('云端未返回更新结果')};
              return {data:rows[0],error:null};
            }
          };
        },
        upsertKeepaliveSync(row,options){
          const session=loadSession();
          if(!session?.access_token)return Promise.resolve({data:null,error:errObj('未登录',401)});
          const p=new URLSearchParams();
          if(options?.onConflict)p.set('on_conflict',options.onConflict);
          p.set('select','updated_at');
          const bodyStr=JSON.stringify(row);
          const size=new Blob([bodyStr]).size;
          const headers=baseHeaders(session.access_token,{
            Accept:'application/json',
            'content-type':'application/json',
            Prefer:'resolution=merge-duplicates,return=representation'
          });
          return fetch(url+'/rest/v1/'+encodeURIComponent(table)+'?'+p.toString(),{
            method:'POST',
            headers,
            body:bodyStr,
            keepalive:size<=60000
          }).then(async res=>{
            const parsed=await parseBody(res);
            if(!res.ok)return {data:null,error:errObj(messageOf(parsed,'云端请求失败'),res.status,parsed)};
            const rows=Array.isArray(parsed)?parsed:[parsed];
            return {data:rows[0]||null,error:null};
          }).catch(e=>({data:null,error:errObj('后台抢传失败',0,e)}));
        }
      };
    }

    const realtime={
      subscribe(topic,onEvent,onStatus){
        let ws=null,hbTimer=null,reconTimer=null,closed=false,connected=false,retryIdx=0,refCounter=0;
        const backoffs=[2000,5000,12000,30000];
        const chTopic='realtime:'+String(topic||'default');
        const notifyStatus=st=>{try{if(typeof onStatus==='function')onStatus(st)}catch{}};
        const clearTimers=()=>{
          if(hbTimer){clearInterval(hbTimer);hbTimer=null}
          if(reconTimer){clearTimeout(reconTimer);reconTimer=null}
        };
        const nextRef=()=>String(++refCounter);
        const scheduleReconnect=()=>{
          if(closed||reconTimer)return;
          if(typeof document!=='undefined'&&document.hidden)return;
          const delay=backoffs[Math.min(retryIdx++,backoffs.length-1)];
          reconTimer=setTimeout(()=>{reconTimer=null;connect()},delay);
        };
        function connect(){
          if(closed)return;
          clearTimers();
          const session=loadSession();
          if(!session?.access_token){notifyStatus('disconnected');return}
          try{
            const wsUrl=url.replace(/^http/i,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0';
            ws=new WebSocket(wsUrl);
            notifyStatus('connecting');
            ws.onopen=()=>{
              if(closed){try{ws.close()}catch{}return}
              retryIdx=0;
              try{
                ws.send(JSON.stringify({
                  topic:chTopic,
                  event:'phx_join',
                  payload:{config:{broadcast:{self:false,ack:false}},access_token:session.access_token},
                  ref:nextRef()
                }));
              }catch{}
              hbTimer=setInterval(()=>{
                if(ws&&ws.readyState===1){
                  try{ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:nextRef()}))}catch{}
                }
              },25000);
            };
            ws.onmessage=ev=>{
              try{
                const msg=JSON.parse(ev.data);
                if(msg?.event==='phx_reply'&&msg?.topic===chTopic&&msg?.payload?.status==='ok'){
                  connected=true;
                  notifyStatus('connected');
                }else if(msg?.event==='broadcast'&&msg?.payload?.event){
                  if(typeof onEvent==='function')onEvent(msg.payload.event,msg.payload.payload);
                }
              }catch{}
            };
            ws.onerror=()=>{};
            ws.onclose=()=>{
              connected=false;
              clearTimers();
              notifyStatus('disconnected');
              scheduleReconnect();
            };
          }catch{
            connected=false;
            notifyStatus('disconnected');
            scheduleReconnect();
          }
        }
        const onVis=()=>{
          if(closed)return;
          if(!document.hidden&&!connected)connect();
        };
        const onOnline=()=>{
          if(closed)return;
          if(!connected)connect();
        };
        if(typeof document!=='undefined')document.addEventListener('visibilitychange',onVis);
        if(typeof global.addEventListener==='function')global.addEventListener('online',onOnline);
        connect();
        return {
          send(eventName,payload){
            if(!ws||ws.readyState!==1)return false;
            try{
              ws.send(JSON.stringify({
                topic:chTopic,
                event:'broadcast',
                payload:{type:'broadcast',event:eventName,payload:payload||{}},
                ref:nextRef()
              }));
              return true;
            }catch{return false}
          },
          isConnected:()=>connected,
          reconnect(){if(!closed&&!connected)connect()},
          close(){
            closed=true;connected=false;clearTimers();
            if(typeof document!=='undefined')document.removeEventListener('visibilitychange',onVis);
            if(typeof global.removeEventListener==='function')global.removeEventListener('online',onOnline);
            try{if(ws)ws.close()}catch{}
            ws=null;
          }
        };
      }
    };

    return {auth,from,realtime};
  }

  global.supabase={createClient};
})(window);
