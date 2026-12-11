/* Gestão SST · adaptador para rodar fora do claude.ai (Netlify + Firebase).
   Implementa window.claude.use("db" | "user" | "assets" | "downloads") sobre Firebase Auth, Firestore e Storage. */
(function(){
  "use strict";
  window.APP_STANDALONE = true;
  var CFG = window.APP_CONFIG || {};
  var MASTERS = (CFG.masters || []).map(function(e){ return String(e).trim().toLowerCase(); });
  var configurado = CFG.firebase && CFG.firebase.apiKey && CFG.firebase.apiKey.indexOf("COLE_") !== 0;

  /* ---------- tela de login ---------- */
  var css = document.createElement("style");
  css.textContent = ".lg-wrap{position:fixed;inset:0;z-index:100;background:#0A0A0A;display:flex;align-items:center;justify-content:center;padding:16px;font-family:Barlow,'Segoe UI',Arial,sans-serif}"+
    ".lg-box{background:#161616;color:#F2F2F2;border:1px solid #2A2A2A;border-radius:14px;padding:28px;width:100%;max-width:380px;display:flex;flex-direction:column;gap:12px}"+
    ".lg-box img{height:54px;align-self:center;mix-blend-mode:screen}.lg-box h1{font-family:Montserrat,Arial,sans-serif;font-size:20px;margin:6px 0 0;text-align:center}"+
    ".lg-box p{margin:0;color:#A6A6A6;font-size:14px;text-align:center}.lg-box label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#A6A6A6}"+
    ".lg-box input{background:#0A0A0A;color:#F2F2F2;border:1px solid #2A2A2A;border-radius:8px;padding:10px;font:inherit}"+
    ".lg-btn{background:#F28C28;color:#000;border:0;border-radius:8px;padding:11px;font-weight:700;cursor:pointer;font:inherit;font-weight:700}"+
    ".lg-link{background:none;border:0;color:#F28C28;cursor:pointer;font:inherit;font-size:14px;padding:2px}.lg-msg{font-size:14px;color:#F2726F;text-align:center;min-height:18px}.lg-msg.ok{color:#4CC28A}"+
    ".lg-sair{background:transparent;border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:5px;padding:2px 8px;cursor:pointer;font-size:12px;margin-left:8px}";
  document.head.appendChild(css);
  var wrap = null, modo = "entrar";
  function logoSrc(){ var i=document.querySelector(".logoimg"); return i?i.src:""; }
  function telaLogin(msg, ok){
    if(!wrap){ wrap=document.createElement("div"); wrap.className="lg-wrap"; document.body.appendChild(wrap); }
    if(!configurado){ wrap.innerHTML='<div class="lg-box"><img src="'+logoSrc()+'" alt="DuoSST"><h1>Falta configurar o Firebase</h1><p>Abra o arquivo <b>config.js</b>, cole a configuração do seu projeto Firebase e o seu e-mail de usuário master, e publique de novo. O passo a passo está no LEIAME.</p></div>'; return; }
    var criar = modo==="criar";
    wrap.innerHTML='<form class="lg-box" id="lgForm"><img src="'+logoSrc()+'" alt="DuoSST Soluções Empresariais"><h1>Gestão SST</h1><p>'+(criar?"Crie sua senha. Seu e-mail precisa ter sido liberado pela gestora.":"Entre com seu e-mail e senha.")+'</p>'+
      '<label>E-mail ou usuário<input type="text" id="lgEmail" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>'+
      '<label>Senha<input type="password" id="lgSenha" autocomplete="'+(criar?"new-password":"current-password")+'" minlength="6" required></label>'+
      '<button class="lg-btn">'+(criar?"Criar conta":"Entrar")+'</button><div class="lg-msg'+(ok?" ok":"")+'" id="lgMsg">'+(msg||"")+'</div>'+
      '<button type="button" class="lg-link" id="lgTroca">'+(criar?"Já tenho conta: entrar":"Primeiro acesso? Criar conta")+'</button>'+
      (criar?"":'<button type="button" class="lg-link" id="lgEsqueci">Esqueci a senha</button>')+'<a class="lg-link" style="display:block;text-align:center;font-size:12px;margin-top:10px;opacity:.75" href="privacidade.html" target="_blank" rel="noopener">'+(criar?"Ao criar a conta você concorda com os ":"")+'Termos de uso e Política de privacidade</a></form>';
    document.getElementById("lgTroca").onclick=function(){ modo=criar?"entrar":"criar"; telaLogin(); };
    var esq=document.getElementById("lgEsqueci"); if(esq) esq.onclick=function(){ var em=document.getElementById("lgEmail").value.trim(); if(!em){ telaLogin("Digite seu e-mail e clique de novo em \"Esqueci a senha\"."); return; }
      firebase.auth().sendPasswordResetEmail(em).then(function(){ telaLogin("Enviamos um e-mail para você criar uma nova senha.",true); }).catch(function(){ telaLogin("Não foi possível enviar. Confira o e-mail."); }); };
    document.getElementById("lgForm").onsubmit=function(ev){ ev.preventDefault(); var em=document.getElementById("lgEmail").value.trim().toLowerCase(), se=document.getElementById("lgSenha").value; if(em&&em.indexOf("@")<0) em=em+"@duosst.app";
      var p = criar ? firebase.auth().createUserWithEmailAndPassword(em,se) : firebase.auth().signInWithEmailAndPassword(em,se);
      document.getElementById("lgMsg").textContent="Aguarde…";
      p.then(function(cred){ if(window.__verificarAcesso) window.__verificarAcesso(cred&&cred.user||firebase.auth().currentUser); });
      p.catch(function(e){ var c=(e&&e.code)||""; telaLogin(c.indexOf("email-already")>=0?"Este e-mail já tem conta. Use \"Entrar\".":c.indexOf("weak-password")>=0?"A senha precisa ter pelo menos 6 caracteres.":c.indexOf("invalid")>=0||c.indexOf("wrong")>=0||c.indexOf("not-found")>=0?"E-mail ou senha incorretos.":"Não foi possível entrar. Tente de novo."); }); };
  }
  function semAcesso(email){
    if(!wrap){ wrap=document.createElement("div"); wrap.className="lg-wrap"; document.body.appendChild(wrap); }
    wrap.innerHTML='<div class="lg-box"><img src="'+logoSrc()+'" alt="DuoSST"><h1>Acesso ainda não liberado</h1><p>O e-mail <b>'+email+'</b> entrou, mas ainda não foi liberado pela gestora em Acessos ao portal.</p><p>Assim que ela liberar, clique em "Tentar de novo".</p>'+
      '<button class="lg-btn" id="lgTenta">Tentar de novo</button><button type="button" class="lg-link" id="lgOutro">Entrar com outro e-mail</button></div>';
    document.getElementById("lgTenta").onclick=function(){ location.reload(); };
    document.getElementById("lgOutro").onclick=function(){ firebase.auth().signOut().then(function(){ modo="entrar"; telaLogin(); }); };
  }
  function fechaLogin(){ if(wrap){ wrap.remove(); wrap=null; } }
  function botaoSair(){ var who=document.getElementById("who"); if(!who||document.getElementById("lgSair")) return; var b=document.createElement("button"); b.id="lgSair"; b.className="lg-sair"; b.textContent="Sair"; b.onclick=function(){ firebase.auth().signOut().then(function(){ location.reload(); }); }; who.parentNode.appendChild(b); }

  if(!configurado){ document.addEventListener("DOMContentLoaded",function(){ telaLogin(); }); if(document.readyState!=="loading") telaLogin(); window.claude={use:function(){ return new Promise(function(){}); }}; return; }

  firebase.initializeApp(CFG.firebase);
  var auth=firebase.auth(), fs=firebase.firestore(), st=CFG.usarFotos===false?null:firebase.storage();
  var FP=firebase.firestore.FieldPath;
  var pronto, prontoP=new Promise(function(r){ pronto=r; }), usuario=null, master=false;
  var entrou=false;
  window.__verificarAcesso=function(u){
    if(!u){ if(entrou){ location.reload(); return; } telaLogin(); return; }
    if(entrou){ var atual=String(usuario&&usuario.email||"").toLowerCase(), novo=String(u&&u.email||"").toLowerCase(); if(atual&&novo!==atual) location.reload(); return; }
    var email=String(u.email||"").toLowerCase(); master=MASTERS.indexOf(email)>=0;
    var ok = master ? Promise.resolve(true) : fs.collection("acessos").doc(email).get().then(function(s){ return s.exists; }).catch(function(){ return false; });
    ok.then(function(lib){ if(!lib){ semAcesso(email); return; }
      entrou=true; usuario=u; fechaLogin();
      fs.collection("perfis").doc(u.uid).set({email:email,nome:u.displayName||email.split("@")[0]},{merge:true}).catch(function(){});
      setTimeout(botaoSair,500); pronto(u); });
  };
  auth.onAuthStateChanged(function(u){ window.__verificarAcesso(u); });

  /* ---------- db ---------- */
  function erro(e){ var c=(e&&e.code)||""; var code=c==="permission-denied"||c==="not-found"||c==="invalid-argument"?"invalid_argument":c==="resource-exhausted"?"resource_exhausted":c==="unavailable"?"unavailable":"invalid_argument"; return {code:code,message:(e&&e.message)||String(e)}; }
  function limpa(o){ return JSON.parse(JSON.stringify(o,function(k,v){ return v===undefined?null:v; })); }
  function snapDoc(s){ var d=s.exists?s.data():undefined; return {id:s.id,exists:!!s.exists,data:function(){ return d; },metadata:{fromCache:s.metadata.fromCache,hasPendingWrites:s.metadata.hasPendingWrites}}; }
  function folhas(obj,pref,out){ Object.keys(obj).forEach(function(k){ var v=obj[k], p=pref.concat([k]);
      if(v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length) folhas(v,p,out); else out.push([p,v===undefined?null:v]); }); return out; }
  function Doc(path){
    var ref=fs.doc(path);
    return {id:ref.id,path:path,
      get:function(){ return ref.get().then(snapDoc).catch(function(e){ if(e&&e.code==="permission-denied") return {id:ref.id,exists:false,data:function(){},metadata:{fromCache:false,hasPendingWrites:false}}; throw erro(e); }); },
      set:function(d){ return ref.set(limpa(d)).catch(function(e){ throw erro(e); }); },
      update:function(d){ var f=folhas(limpa(d),[],[]); if(!f.length) return Promise.resolve(); var args=[]; f.forEach(function(x){ args.push(new (Function.prototype.bind.apply(FP,[null].concat(x[0])))(),x[1]); });
        return ref.update.apply(ref,args).catch(function(e){ throw erro(e); }); },
      delete:function(){ return ref.delete().catch(function(e){ throw erro(e); }); },
      onSnapshot:function(next,err){ return ref.onSnapshot({includeMetadataChanges:false},function(s){ next(snapDoc(s)); },function(e){ if(e&&e.code==="permission-denied"){ next({id:ref.id,exists:false,data:function(){},metadata:{fromCache:false,hasPendingWrites:false}}); return; } if(err) err(erro(e)); }); },
      collection:function(sub){ return Col(path+"/"+sub); },
      acquire:function(){ return Promise.resolve({acquired:true}); }
    };
  }
  var OPS={"==":function(a,b){return a===b;},"!=":function(a,b){return a!==b;},"<":function(a,b){return a<b;},"<=":function(a,b){return a<=b;},">":function(a,b){return a>b;},">=":function(a,b){return a>=b;},
    "in":function(a,b){return b.indexOf(a)>=0;},"not-in":function(a,b){return b.indexOf(a)<0;},"array-contains":function(a,b){return Array.isArray(a)&&a.indexOf(b)>=0;}};
  function Query(path,filtros,ordem,lim){
    function montar(){ var q=fs.collection(path), usouLista=false;
      filtros.forEach(function(f){ if(f[1]==="=="){ q=q.where(f[0],"==",f[2]); } else if((f[1]==="in"||f[1]==="array-contains")&&!usouLista){ usouLista=true; q=q.where(f[0],f[1],f[2]); } }); return q; }
    function aplicar(docs){ var l=docs.map(function(s){ return {id:s.id,data:s.data()}; }).filter(function(x){ return filtros.every(function(f){ return OPS[f[1]](x.data[f[0]],f[2]); }); });
      if(ordem){ l.sort(function(a,b){ var va=a.data[ordem[0]], vb=b.data[ordem[0]]; if(va===vb) return 0; if(va===undefined) return 1; if(vb===undefined) return -1; return (va<vb?-1:1)*(ordem[1]==="desc"?-1:1); }); }
      else l.sort(function(a,b){ return a.id<b.id?-1:a.id>b.id?1:0; });
      if(lim) l=l.slice(0,lim);
      return l.map(function(x){ var d=x.data; return {id:x.id,exists:true,data:function(){ return d; },metadata:{fromCache:false,hasPendingWrites:false}}; }); }
    function snap(qs){ var docs=aplicar(qs.docs); return {docs:docs,size:docs.length,empty:!docs.length,metadata:{fromCache:qs.metadata.fromCache,hasPendingWrites:qs.metadata.hasPendingWrites},docChanges:function(){ return docs.map(function(d,i){ return {type:"added",doc:d,oldIndex:-1,newIndex:i}; }); }}; }
    return {
      where:function(f,op,v){ return Query(path,filtros.concat([[f,op,v]]),ordem,lim); },
      orderBy:function(f,dir){ return Query(path,filtros,[f,dir||"asc"],lim); },
      limit:function(n){ return Query(path,filtros,ordem,n); },
      get:function(){ return montar().get().then(snap).catch(function(e){ throw erro(e); }); },
      onSnapshot:function(next,err){ return montar().onSnapshot(function(qs){ next(snap(qs)); },function(e){ if(err) err(erro(e)); }); }
    };
  }
  function Col(path){ var q=Query(path,[],null,0);
    return Object.assign({},q,{path:path,
      doc:function(id){ return Doc(path+"/"+(id||fs.collection(path).doc().id)); },
      add:function(d){ var r=fs.collection(path).doc(); return r.set(limpa(d)).then(function(){ return Doc(path+"/"+r.id); }).catch(function(e){ throw erro(e); }); } }); }
  var dbApi={doc:function(p){ return Doc(p); },collection:function(p){ return Col(p); }};

  /* ---------- user ---------- */
  var nomes={};
  var userApi={
    id:function(){ return Promise.resolve(usuario?usuario.uid:null); },
    me:function(){ return Promise.resolve({id:usuario.uid,name:usuario.displayName||usuario.email,email:usuario.email}); },
    isOwner:function(){ return master; }, canEdit:function(){ return master; }, can:function(){ return true; },
    profiles:function(ids){ var out={}; return Promise.all(ids.map(function(id){ if(nomes[id]){ out[id]={name:nomes[id]}; return; }
        return fs.collection("perfis").doc(id).get().then(function(s){ var n=s.exists?(s.data().nome||s.data().email||""):""; nomes[id]=n; out[id]={name:n}; }).catch(function(){ out[id]={name:""}; }); })).then(function(){ return out; }); },
    search:function(){ return Promise.resolve([]); }
  };

  /* ---------- assets (fotos e PDFs) ---------- */
  var assetsApi={
    upload:function(blob,opt){ var tipo=(opt&&opt.type)||blob.type||"application/octet-stream"; var ext=tipo.indexOf("pdf")>=0?".pdf":tipo.indexOf("png")>=0?".png":tipo.indexOf("webp")>=0?".webp":".jpg";
      var ref=st.ref().child("uploads/"+Date.now().toString(36)+Math.random().toString(36).slice(2,8)+ext);
      if(blob.size>20*1024*1024) return Promise.reject({code:"too_large",message:"Arquivo acima de 20 MB"});
      return ref.put(blob,{contentType:tipo}).then(function(){ return ref.getDownloadURL(); }).then(function(url){ return {id:url,url:url,sizeBytes:blob.size,contentType:tipo}; }).catch(function(e){ throw {code:e&&e.code==="storage/quota-exceeded"?"quota_or_state":"upstream_error",message:String(e&&e.message)}; }); },
    delete:function(id){ try{ return st.refFromURL(id).delete().then(function(){ return {deleted:true}; }).catch(function(){ return {deleted:false}; }); }catch(e){ return Promise.resolve({deleted:false}); } },
    list:function(){ return Promise.resolve({assets:[],usage:{}}); }
  };

  /* ---------- downloads ---------- */
  var downloadsApi={ save:function(r){ var b=r.data instanceof Blob?r.data:new Blob([r.data]); var u=URL.createObjectURL(b); var a=document.createElement("a"); a.href=u; a.download=r.filename; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(u); a.remove(); },1500); return Promise.resolve({status:"saved"}); } };

  /* ---------- arquivos guardados no próprio Firestore (sem Storage / plano gratuito) ---------- */
  var PARTE=700000, LIMITE=5*1024*1024;
  function lerBase64(blob){ return new Promise(function(ok,err){ var r=new FileReader(); r.onload=function(){ ok(String(r.result).split(",")[1]||""); }; r.onerror=err; r.readAsDataURL(blob); }); }
  var fsArquivos={
    upload:function(blob,opt){ var tipo=(opt&&opt.type)||blob.type||"application/octet-stream";
      if(blob.size>LIMITE) return Promise.reject({code:"too_large",message:"Arquivo acima de 5 MB"});
      var ref=fs.collection("arquivos").doc();
      return lerBase64(blob).then(function(b64){ var partes=[]; for(var i=0;i<b64.length;i+=PARTE) partes.push(b64.slice(i,i+PARTE));
        var p=Promise.resolve(); partes.forEach(function(pt,i){ p=p.then(function(){ return ref.collection("p").doc(String(i)).set({d:pt}); }); });
        return p.then(function(){ return ref.set({tipo:tipo,tamanho:blob.size,partes:partes.length,criadoEm:new Date().toISOString(),por:usuario?usuario.uid:""}); });
      }).then(function(){ return {id:"fs:"+ref.id,url:"#fsfile-"+ref.id,sizeBytes:blob.size,contentType:tipo}; }).catch(function(e){ throw {code:e&&e.code==="too_large"?"too_large":"upstream_error",message:String(e&&e.message)}; }); },
    delete:function(id){ var fid=String(id).replace(/^fs:/,""); var ref=fs.collection("arquivos").doc(fid);
      return ref.get().then(function(s){ var n=s.exists?(s.data().partes||0):0; var ps=[]; for(var i=0;i<n;i++) ps.push(ref.collection("p").doc(String(i)).delete()); return Promise.all(ps); }).then(function(){ return ref.delete(); }).then(function(){ return {deleted:true}; }).catch(function(){ return {deleted:false}; }); },
    list:function(){ return Promise.resolve({assets:[],usage:{}}); }
  };
  var cacheUrl={};
  function urlArquivo(fid){ if(cacheUrl[fid]) return cacheUrl[fid];
    var ref=fs.collection("arquivos").doc(fid);
    cacheUrl[fid]=ref.get().then(function(s){ if(!s.exists) throw new Error("sem arquivo"); var m=s.data(); var ps=[]; for(var i=0;i<m.partes;i++) ps.push(ref.collection("p").doc(String(i)).get());
      return Promise.all(ps).then(function(docs){ var b64=docs.map(function(d){ return d.exists?d.data().d:""; }).join(""); var bin=atob(b64); var arr=new Uint8Array(bin.length); for(var k=0;k<bin.length;k++) arr[k]=bin.charCodeAt(k);
        return URL.createObjectURL(new Blob([arr],{type:m.tipo})); }); });
    cacheUrl[fid].catch(function(){ delete cacheUrl[fid]; }); return cacheUrl[fid]; }
  window.__urlArquivo=urlArquivo;
  function resolverArquivos(raiz){ (raiz||document).querySelectorAll('img[src*="#fsfile-"],a[href*="#fsfile-"]').forEach(function(el){
      var attr=el.tagName==="IMG"?"src":"href"; var v=el.getAttribute(attr)||""; var fid=v.split("#fsfile-")[1]; if(!fid||el.dataset.fsres===fid) return; el.dataset.fsres=fid;
      if(el.tagName==="IMG") el.removeAttribute("src");
      urlArquivo(fid).then(function(u){ el.setAttribute(attr,u); var pai=el.closest(".tb"); if(pai) pai.classList.remove("err"); }).catch(function(){ if(el.tagName==="IMG"){ var pai=el.closest(".tb"); if(pai) pai.classList.add("err"); } }); }); }
  new MutationObserver(function(){ resolverArquivos(); }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","href"]});
  document.addEventListener("click",function(ev){ var a=ev.target.closest&&ev.target.closest('a[href*="#fsfile-"]'); if(a){ ev.preventDefault(); var fid=a.getAttribute("href").split("#fsfile-")[1]; var w=window.open("about:blank","_blank"); urlArquivo(fid).then(function(u){ if(w) w.location=u; else location.href=u; }); } },true);

  window.claude={use:function(n){ return prontoP.then(function(){ return n==="db"?dbApi:n==="user"?userApi:n==="assets"?(CFG.usarFotos===false?fsArquivos:assetsApi):n==="downloads"?downloadsApi:null; }); }};
})();
