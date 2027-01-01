"""Prove della sincronizzazione (v71): due dispositivi nel browser e un OneDrive simulato. Solo dati inventati.
   Uso: python3 tools/prove-sync.py [noif]   (noif = il browser non lascia passare If-Match)"""
import json,os,re,sys,threading,http.server,functools,urllib.parse
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); NOIF='noif' in sys.argv
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_port}/index.html'
MSAL="""window.msal={InteractionRequiredAuthError:class extends Error{},PublicClientApplication:class{async initialize(){}async handleRedirectPromise(){return null}getAllAccounts(){return [{homeAccountId:localStorage.getItem('prova_conto')||'conto1',username:'utente@example.invalid',name:'Utente di prova'}]}async acquireTokenSilent(){return{accessToken:'t'}}}};"""
def attendi(p,espr):
    for _ in range(200):
        try:
            if p.evaluate('()=>'+espr): return
        except Exception as e:
            if 'context' not in str(e): raise
        p.wait_for_timeout(50)
    raise Exception('attesa: '+espr)
class Cloud:
    def __init__(s): s.f={};s.n=0;s.hook={};s.log=[]
    def put(s,p,b,t='application/json'): s.n+=1;s.f[p]=dict(b=b,e='"{G},%d"'%s.n,m='2026-01-01T00:00:%02dZ'%(s.n%60));return s.f[p]
    def recs(s): return {k.split('/')[-1][:-5]:json.loads(v['b']) for k,v in s.f.items() if '/records/' in k}
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*, authorization, content-type'+('' if NOIF else ', if-match, content-range'),'access-control-allow-methods':'*'}
def item(p,x):return {'name':p.split('/')[-1],'size':len(x['b']),'eTag':x['e'],'lastModifiedDateTime':x['m'],'@microsoft.graph.downloadUrl':'https://x.sharepoint.com/dl/'+urllib.parse.quote(p)}
def handler(dev):
    def h(route):
        r=route.request;c=dev.cloud;u=urllib.parse.unquote(r.url)
        def out(s,j=None,b=None): route.fulfill(status=s,headers={**CORS,'content-type':'application/json'},body=b if b is not None else json.dumps(j or {}))
        if r.method=='OPTIONS': return out(200)
        if 'sharepoint.com/dl/' in u:
            p=u.split('/dl/')[1]; dev.fire('get',p); return out(200,b=c.f[p]['b']) if p in c.f else out(404)
        m=re.search(r'approot:/(.*?)(?::/(content|children|createUploadSession))?(?:\?|$)',u)
        if not m: return out(200,{'displayName':'x'})
        p,op=m.group(1),m.group(2)
        if op=='children':
            L=[item(k,v) for k,v in c.f.items() if k.startswith(p+'/') and '/' not in k[len(p)+1:]]; dev.fire('list',p); return out(200,{'value':L})
        if op=='content':
            im=r.headers.get('if-match')
            if NOIF and im: return route.abort('failed')
            dev.fire('put',p); x=c.f.get(p)
            if im and (not x or x['e']!=im): c.log.append(412);return out(412,{'error':{'code':'preconditionFailed','message':'x'}})
            if 'conflictBehavior=fail' in u and x: c.log.append(409);return out(409,{'error':{'code':'nameAlreadyExists','message':'x'}})
            return out(200,item(p,c.put(p,r.post_data_buffer or b'')))
        if p in c.f: return out(200,item(p,c.f[p]))
        return out(404)
    return h
class Dev:
    def __init__(s,br,name,cloud,skew=0):
        s.name=name;s.cloud=cloud;s.hooks={};s.err=[]
        s.cx=br.new_context(locale='it-IT',service_workers='block',viewport={'width':1280,'height':900});
        s.cx.route('**/vendor/msal-browser.min.js',lambda r:r.fulfill(content_type='text/javascript',body=MSAL))
        s.cx.route(re.compile(r'https://.*(graph\.microsoft|sharepoint)\.com/.*'),handler(s))
        s.cx.add_init_script("localStorage.setItem('nembo_entrato','1')") # altrimenti da PC si apre la landing (v72)
        if skew: s.cx.add_init_script('const _n=Date.now;Date.now=()=>_n()+%d'%skew)
        s.p=s.cx.new_page();s.p.on('pageerror',lambda e:s.err.append(str(e)));s.p.goto(URL);attendi(s.p,'typeof Sync!=="undefined"&&typeof newDda!=="undefined"')
        s.js("async()=>{const s={...DEFAULT_SETTINGS,tecnicoNome:'Prova',msClientId:'00000000-0000-0000-0000-000000000001',msTenantId:'00000000-0000-0000-0000-000000000002',cfgOd:false};await DB.set('settings',s);await DB.set('benvenuto_visto',1);await DB.set('novita_vista',APP_VERSION)}")
        s.load()
    def load(s):
        s.p.reload();attendi(s.p,'typeof OD!=="undefined"&&!!OD.account');s.js("()=>{Sync.schedule=()=>{};localStorage.setItem('nembo_od_auto','0')}");s.p.wait_for_timeout(100)
        s.p.evaluate("async()=>{const t=Date.now();while(Sync.state.phase==='run'&&Date.now()-t<5000)await new Promise(r=>setTimeout(r,50))}")
    def js(s,c,a=None): return s.p.evaluate(c,a)
    def fire(s,k,p):
        h=s.hooks.get(k)
        if h and h[0] in p: del s.hooks[k]; h[1]()
    def sync(s,man=False): s.js("m=>Sync.run(m?{manual:true}:{})",man)
    def edit(s,i,t,foto=None,fuori=False): s.js("""async([i,t,f])=>{const r=(await DB.rec(i))||{...newDda([],_settings),id:i,codice:i.toUpperCase()};const x={...r,appunti:t,updatedAt:Date.now()};if(f){await DB.putBlob({id:f,blob:new Blob([new Uint8Array([255,216,255,224,1,2,3,4,5,6,7,8,9])],{type:'image/jpeg'}),type:'image/jpeg',name:'f.jpg'});x.fotoAppunti=[...(x.fotoAppunti||[]),f]}
      if(DB.salva)await DB.salva(x);else await DB.put(x)}""",[i,t,foto])
    def rm(s,i): s.js("async i=>{if(Sync.elimina)await Sync.elimina(i);else{await DB.del(i);await Sync.markDeleted(i)}}",i)
    def v(s): return sorted(s.js("async()=>(await DB.all()).map(r=>(r.copiaDi?'copia:':'')+r.appunti)"))
    def st(s): return s.js("()=>Sync.state.phase+' | '+Sync.state.text")
    def notes(s): return s.js("async()=>((await DB.get('notifiche'))||[]).map(n=>n.title||n.msg||n.t0||JSON.stringify(n))")
res=[]
def ok(n,c,x=''): res.append(bool(c));print(('OK  ' if c else 'KO  ')+n,x if not c else '')
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--lang=it-IT'],channel=os.environ.get('CANALE') or None)
    devs=[]
    def coppia(sk=0,foto=None):
        c=Cloud();A=Dev(br,'A',c,sk);B=Dev(br,'B',c);devs.extend([A,B]);A.edit('x','v1',foto);A.sync();B.sync();return c,A,B
    def giri(A,B,n=3):
        for _ in range(n): B.sync();A.sync()
    def fine(A,B): A.cx.close();B.cx.close()
    def prova(nome,fn):
        try: fn()
        except Exception as e: ok(nome,False,repr(e)[:400])
    def t0():
        c,A,B=coppia(); ok('ricezione semplice',B.v()==['v1'],B.v()); A.edit('x','v2');A.sync();B.sync();ok('aggiornamento semplice',B.v()==['v2'] and not B.notes(),B.v())
        A.edit('x','mA');B.edit('x','mB');A.sync();B.sync();A.sync();ok('conflitto in sequenza',A.v()==B.v()==['copia:mA','mB'],(A.v(),B.v()))
        A.rm('x');giri(A,B);ok('eliminazione',A.v()==B.v()==['copia:mA'],(A.v(),B.v()));fine(A,B)
    prova('base',t0)
    def t1(primoA):
        c,A,B=coppia()
        for d,t in ([(B,'mB'),(A,'mA')] if primoA else [(A,'mA'),(B,'mB')]): d.edit('x',t);d.p.wait_for_timeout(5)
        # B sincronizza dopo che A ha letto l'elenco: lo simulo scrivendo la versione di B sul cloud
        rec=B.js("async()=>{const{_new,...r}=await DB.rec('x');return r}")
        fatto=[]
        def scrive(): fatto.append(c.put('_nembo/records/x.json',json.dumps(dict(app='nembo',kind='sync',version=1,record=rec,blobs={})).encode()))
        A.hooks['list']=('records',scrive)
        A.sync();f=fatto[0]
        # B ha davvero finito il suo giro: nel suo registro c'è la versione che ha inviato
        B.js("async([v,e,m])=>{const st=await DB.get('sync_state');st.x={v,e,m};await DB.set('sync_state',st)}",[rec['updatedAt'],f['e'],f['m']])
        if not NOIF: ok('  OneDrive ha respinto la scrittura di A',412 in c.log,c.log)
        giri(A,B);att=['copia:mB','mA'] if primoA else ['copia:mA','mB']
        ok('scrittura contemporanea, A piu recente='+str(primoA),A.v()==B.v()==att,(A.v(),B.v()));fine(A,B)
    prova('t1a',lambda:t1(True));prova('t1b',lambda:t1(False))
    def t2():
        c,A,B=coppia(300000);B.edit('x','mB');B.sync();A.sync();ok('orologio A avanti 5 min: la modifica di B arriva',A.v()==['mB'],A.v());A.edit('x','mA2');giri(A,B);ok('  e il seguito, senza copie',A.v()==B.v()==['mA2'],(A.v(),B.v()));fine(A,B)
    prova('t2',t2)
    def t3():
        c,A,B=coppia(10**12);B.rm('x');giri(A,B);ok('data nel futuro lontano: si elimina',A.v()==B.v()==[],(A.v(),B.v()));fine(A,B)
    prova('t3',t3)
    def t4():
        c,A,B=coppia();A.edit('x','offline','b_f1');B.rm('x');B.sync();A.sync();giri(A,B)
        ok('modifica offline contro eliminazione: resta con la foto',A.v()==B.v()==['offline'] and '_nembo/blobs/b_f1' in c.f and B.js("async()=>!!(await DB.getBlob('b_f1'))"),(A.v(),B.v()));ok('  avviso',any('eliminat' in n for n in A.notes()),A.notes());fine(A,B)
        c,A,B=coppia();A.edit('x','mA');A.sync();B.rm('x');giri(A,B);ok('eliminata senza aver visto la modifica: torna',A.v()==B.v()==['mA'],(A.v(),B.v()));fine(A,B)
    prova('t4',t4)
    def t5():
        c,A,B=coppia();A.edit('x','mA');B.edit('x','mB');B.sync()
        # modifica di A durante lo scaricamento: rallento getRaw nella pagina
        A.js("()=>{const g=OD.getRaw;OD.getRaw=async p=>{const b=await g(p);if(/records\\/x/.test(p)){OD.getRaw=g;const r=await DB.rec('x');const n={...r,appunti:'mA+agg',updatedAt:Date.now()};await(DB.salva||DB.put)(n)}return b}}")
        A.sync();giri(A,B);ok('modifica durante il giro in conflitto: non si perde',A.v()==B.v()==['copia:mB','mA+agg'],(A.v(),B.v()));fine(A,B)
        c,A,B=coppia();B.edit('x','mB');B.sync()
        A.js("()=>{const g=OD.getRaw;OD.getRaw=async p=>{const b=await g(p);if(/records\\/x/.test(p)){OD.getRaw=g;if(Sync.elimina)await Sync.elimina('x');else{await DB.del('x');await Sync.markDeleted('x')}}return b}}")
        A.sync();ok('eliminata durante lo scaricamento: non ricompare',A.v()==[],A.v());giri(A,B);ok('  e gli altri giri sono coerenti',A.v()==B.v(),(A.v(),B.v()));fine(A,B)
    prova('t5',t5)
    def t6():
        c,A,B=coppia();A.edit('y','y1');A.sync();B.sync();A.rm('x')
        A.js("()=>{const k=OD.putSolo?'putSolo':'putRaw',g=OD[k];OD[k]=async(...a)=>{if(/records\\/x/.test(a[0])){OD[k]=g;if(Sync.elimina)await Sync.elimina('y');else{await DB.del('y');await Sync.markDeleted('y')}}return g(...a)}}")
        A.sync();giri(A,B);ok('due eliminazioni sovrapposte',A.v()==B.v()==[],(A.v(),B.v()));fine(A,B)
        c,A,B=coppia();A.js("async()=>{const r=await DB.rec('x');if(Sync.elimina)await Sync.elimina('x');await(DB.salva||DB.put)({...r,updatedAt:Date.now()})}");giri(A,B);ok('elimina e Annulla: resta',A.v()==B.v()==['v1'],(A.v(),B.v()));fine(A,B)
    prova('t6',t6)
    def t7():
        c,A,B=coppia(foto='b_f1');del c.f['_nembo/blobs/b_f1'];A.sync(True);ok('foto sparita da OneDrive: si ricarica','_nembo/blobs/b_f1' in c.f)
        del c.f['_nembo/records/x.json'];A.edit('z','z');A.sync();A.sync();ok('attivita sparita da OneDrive: si ricarica','x' in c.recs())
        n=c.n;B.sync();A.sync();m=c.n;A.sync();B.sync();ok('a riposo non scrive nulla',c.n==m,(n,m,c.n))
        A.js("()=>DB.del('x')");A.sync();ok('record perso sul dispositivo: torna',len(A.v())==2,A.v());fine(A,B)
    prova('t7',t7)
    def t8():
        c,A,B=coppia(foto='b_f1');n=Cloud();A.cloud=n;A.js("()=>localStorage.setItem('prova_conto','conto2')");A.load();A.sync()
        ok('account diverso: fermo, nulla scritto',A.st().startswith('conto') and not n.f,(A.st(),list(n.f)))
        ok('  «Rimuovi i dati» le segna non caricate',A.js("async()=>(await wipeStatus()).pending.length")==1)
        A.p.evaluate("()=>{location.hash=''}");A.js("()=>Sync.accettaConto()");ok('  dopo la conferma va tutto sul nuovo','x' in n.recs() and '_nembo/blobs/b_f1' in n.f and A.js("async()=>(await wipeStatus()).pending.length")==0,list(n.f));fine(A,B)
        # dispositivo che ha cambiato account quando aveva ancora la v70
        c,A,B=coppia();n=Cloud();A.cloud=n;A.js("()=>DB.set('sync_conto',undefined)");A.sync();ok('account cambiato prima della v71: riconosciuto',A.st().startswith('conto') and not n.f,A.st());fine(A,B)
        c,A,B=coppia();A.js("()=>DB.set('sync_conto',undefined)");A.edit('x','v2');A.sync();ok('aggiornamento da v70, stesso account: nessuna domanda',c.recs()['x']['record']['appunti']=='v2',A.st());fine(A,B)
    prova('t8',t8)
    def t9():
        c,A,B=coppia();p2=A.cx.new_page();p2.goto(URL);attendi(p2,'typeof OD!=="undefined"&&!!OD.account')
        p2.evaluate("()=>{navigator.locks.request('nembo_sync',()=>new Promise(r=>window._l=r))}");p2.wait_for_timeout(100);A.edit('x','v2');A.sync();a=c.recs()['x']['record']['appunti'];p2.evaluate('()=>_l()');p2.wait_for_timeout(100);A.sync();ok('due schede: una alla volta',a=='v1' and c.recs()['x']['record']['appunti']=='v2',a);fine(A,B)
    prova('t9',t9)
    ok('nessun errore in console',not sum([d.err for d in devs],[]),sum([d.err for d in devs],[])[:3])
print(sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
