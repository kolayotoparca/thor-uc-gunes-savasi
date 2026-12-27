#!/usr/bin/env python3
"""Hikâyenin bütün sözlerini tek araçla, her kişiye SABİT bir sesle kaydeder (çevrimdışı, ücretsiz: Kokoro-82M, Apache 2.0).
  python3 tools/seslendir.py uret [parça] [parça sayısı]   eksik ham kayıtları üretir (önbellek: $GOKSES, yoksa /tmp/gok-ses/k)
  python3 tools/seslendir.py paketle                       duygu + kişi tınısı + düzey işler, data/ses.json içindeki sözleri yeniler
  python3 tools/seslendir.py oku                           okunuşları denetlemek için ses birimlerini yazar
Söz metni ve yönetmen notu: tools/senaryo_en.json. Duygu: js/senaryo.js (d). Model dosyaları: $KOKORO/kokoro.onnx, $KOKORO/voices.bin"""
import sys,os,re,json,hashlib,subprocess,base64,concurrent.futures as cf
import numpy as np
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));ON=os.environ.get('GOKSES','/tmp/gok-ses/k');MD=os.environ.get('KOKORO','/tmp/gok-ses/model');SR=24000
# kişi: ses karışımı, perde ortası (Hz), boğaz boyu (1 = aynı), ezgi genişliği, konuşma hızı
KISI={
 'Thor':({'am_fenrir':.58,'am_onyx':.42},101,.94,1.22,1.00),'Heimdall':({'bm_george':1},96,.93,.80,.93),'Tyr':({'bm_lewis':1},86,.95,1.05,.95),'Loki':({'bm_fable':1},126,1.0,1.28,1.05),
 'Viktor':({'bm_daniel':.6,'am_onyx':.4},84,.91,.95,.92),'Odin':({'bm_lewis':.5,'bm_george':.5},80,.89,1.0,.86),
 'Umay':({'af_heart':.72,'bf_emma':.28},188,1.0,1.10,.97),'Freya':({'bf_isabella':.7,'af_bella':.3},205,1.0,1.05,.98),'Asena':({'af_sky':.5,'af_jessica':.5},238,1.07,1.15,1.02)}
for k,m in (('Sis',.98),('Ayna',1.04),('Kor',.86)): a=KISI['Umay'];KISI[k]=(a[0],a[1]*m,a[2]*(.96 if k=='Kor' else 1),a[3],a[4]*(.90 if k!='Ayna' else .95))
# duygu: hız, perde (yarım ses), ezgi genişliği, gerilim (0-1), parlaklık (dB), düzey (dB)
DUY={None:(1,0,1,0,0,0),'notr':(1,0,1,0,0,0),'haykiris':(1.02,3.4,1.45,.62,5,2.2),'ofke':(1.05,1.5,1.30,.38,3,1.2),'azim':(.98,.2,1.12,.14,1.5,.5),'gurur':(.96,-.2,1.12,.06,.8,0),'gulus':(1.05,1.1,1.42,0,.8,0),'alay':(1.03,.5,1.48,0,.4,0),
 'saskin':(1.03,1.5,1.40,0,.6,0),'korku':(1.07,1.1,1.18,.06,.8,-.4),'sefkat':(.93,-.3,.92,0,-1.2,-1.6),'huzun':(.89,-.9,.78,0,-1.6,-2),'aci':(.88,-.3,1.15,.12,-.6,-1),'duygulu':(.90,-.3,1.05,0,-1,-1.4),'yorgun':(.88,-1.0,.74,.04,-1.8,-2),'fisilti':(.91,-1.2,.62,0,-3,-5)}
OKU=[(r'\bLale\b','Lahleh'),(r'\bUmay\b','Oomai'),(r'\bSungur\b','Soongur'),(r"\bTyr\b",'Teer'),(r'\bAsena\b','Ahsenna'),(r'\bHeimdall\b','Himedahl'),(r'\bViktor\b','Victor'),(r'\bMj[oö]lnir\b','Myolneer'),(r'\bBifr[oö]st\b','Beefrost'),(r'—\s*$','...'),(r'\s*—\s*',', ')]
def okunus(s):
    for a,b in OKU: s=re.sub(a,b,s)
    return s.strip()
def isler():
    E=json.load(open(KOK+'/tools/senaryo_en.json',encoding='utf8'));S=json.loads(subprocess.check_output(['node','-e',f"import('{KOK}/js/senaryo.js').then(m=>console.log(JSON.stringify(m.SN)))"]));D={}
    for sn in S:
        for l in S[sn]: D.setdefault(l['k']+'|'+l['t'],l.get('d'))
    # taht sahnesinin (yenilgi sonu) senaryo dışındaki iki sözü
    for t,en,d in (('Diz çökün.','Kneel.','azim'),('Kahramanlar... Her evrende diz çökmeyi en geç siz öğrenirsiniz.','Heroes... In every universe, you are the last to learn how to kneel.','gurur')): E['Viktor|'+t]=[en,''];D['Viktor|'+t]=d
    L=[]
    for k,(en,yon) in E.items():
        w=k.split('|')[0]
        if w not in KISI: print('sesi yok',k);continue
        d=D.get(k);r=KISI[w];h=round(r[4]*DUY.get(d,DUY[None])[0],3);m=okunus(en);L.append(dict(k=k,w=w,d=d,en=m,h=h,o=f"{ON}/{hashlib.sha1(json.dumps([m,r[0],h],sort_keys=True).encode()).hexdigest()[:16]}.npy"))
    return L
def uret(i=0,n=1):
    import onnxruntime as rt
    from kokoro_onnx import Kokoro
    os.makedirs(ON,exist_ok=True);o=rt.SessionOptions();o.intra_op_num_threads=1;o.inter_op_num_threads=1;K=Kokoro.from_session(rt.InferenceSession(MD+'/kokoro.onnx',o,providers=['CPUExecutionProvider']),MD+'/voices.bin');B={}
    L=[j for q,j in enumerate(isler()) if q%n==i and not os.path.exists(j['o'])];print('eksik',len(L),flush=True)
    for q,j in enumerate(L):
        w=j['w'];v=B.setdefault(w,sum(K.get_voice_style(a)*b for a,b in KISI[w][0].items()).astype(np.float32))
        x,sr=K.create(j['en'],voice=v,speed=j['h'],lang='en-us' if w in('Asena',) else 'en-gb',trim=False);assert sr==SR;np.save(j['o'],x.astype(np.float16))
        if q%20==19: print(q+1,'/',len(L),flush=True)
    print('BİTTİ',flush=True)
def oku():
    from kokoro_onnx.tokenizer import Tokenizer
    t=Tokenizer();[print(w,'→',t.phonemize(okunus(w),'en-gb')) for w in ['Lale','Umay','Sungur','Tyr','Asena','Heimdall','Viktor','Mjölnir','Bifröst','Loki','Freya','Odin','Thor']]
# ---------------------------------------------------------------- işleme
def sos(y,tur,f,q=2):
    from scipy.signal import butter,sosfilt
    return sosfilt(butter(q,f,tur,fs=SR,output='sos'),y)
def raf(y,f,db): # yüksek raf: parlaklık
    F=np.fft.rfft(y);fr=np.fft.rfftfreq(len(y),1/SR);g=10**(db/20)-1;return np.fft.irfft(F*(1+g*(fr**2/(fr**2+f**2))),len(y))
def zarf(x,w=128): n=len(x)//w;return np.sqrt(np.mean(x[:n*w].reshape(n,w)**2,1)+1e-12)
def kirp(x,once=.02,son=.10):
    e=zarf(x);p=e.max();q=np.nonzero(e>p*.035)[0];a=max(0,q[0]*128-int(once*SR));b=min(len(x),(q[-1]+1)*128+int(son*SR));y=x[a:b].copy();n=int(.006*SR);y[:n]*=np.linspace(0,1,n);m=min(len(y)//4,int(.08*SR));y[-m:]*=np.linspace(1,0,m)**1.4;return y
def sikis(x): # yumuşak sıkıştırma: fısıltı da haykırış da müziğin üstünde duyulsun
    e=np.sqrt(np.convolve(x**2,np.ones(480)/480,'same')+1e-9);r=np.sqrt(np.mean(x**2));return x*np.clip((r*1.4/np.maximum(e,r*.25)),.45,1.5)**.38
def salon(y,sn,k,f=3800,tohum=3): # kısa oda
    from scipy.signal import fftconvolve
    t=np.arange(int(sn*SR))/SR;ir=np.random.default_rng(tohum).standard_normal(len(t))*np.exp(-t*6.9/sn)*np.minimum(1,t/.008);ir=sos(sos(ir,'low',f),'high',160);ir/=np.sqrt(np.sum(ir**2));z=np.concatenate([y,np.zeros(int(sn*SR*.8))]);return z+fftconvolve(z,ir)[:len(z)]*k
def kaydir(y,yr): # perde kaydır (süre aynı)
    import parselmouth;from parselmouth.praat import call
    s=parselmouth.Sound(y.astype(np.float64),SR);m=call(s,'To Manipulation',.01,60,500);t=call(m,'Extract pitch tier');call(t,'Multiply frequencies',0,s.duration,2**(yr/12));call([t,m],'Replace pitch tier');return call(m,'Get resynthesis (overlap-add)').values[0]
def gecik(y,ms,k): d=int(ms*SR/1000);z=np.zeros(len(y)+d);z[d:]=y*k;return z
def topla(*L): n=max(map(len,L));o=np.zeros(n);[np.add(o[:len(a)],a,out=o[:len(a)]) for a in L];return o
def tin(w,y,d):
    r=np.random.default_rng(abs(hash(w))%99)
    if w=='Viktor': # demir maske
        y=sos(y,'high',70);y=topla(y,gecik(y,3.1,.24),gecik(y,5.3,.16),gecik(y,8.9,.09));F=np.fft.rfft(y);f=np.fft.rfftfreq(len(y),1/SR);F*=1+.5*np.exp(-((f-140)/70)**2)+.4*np.exp(-((f-1150)/260)**2)-.25*np.exp(-((f-420)/120)**2);return salon(np.fft.irfft(F,len(y)),.7,.10,3000)
    if w=='Umay': return salon(sos(y,'high',130),1.1,.13,5200) # uzaktan, ama kulağın dibinde
    if w=='Sis': e=np.repeat(zarf(y,64),64);e=np.pad(e,(0,len(y)-len(e)));f=sos(r.standard_normal(len(y)),'high',2400)*e*.22;return salon(topla(y,f,gecik(kaydir(y,.35),23,.24),gecik(kaydir(y,-.4),41,.18)),1.8,.20,4600)
    if w=='Ayna': y=sos(y,'high',180);return salon(topla(y,gecik(y,1.6,.42),gecik(y,2.9,-.30),gecik(kaydir(y,.12),14,.38),gecik(raf(y,3500,6),62,.16)),.9,.20,8000)
    if w=='Kor': g=np.tanh(y/np.abs(y).max()*3.2)*.34*np.abs(y).max();c=(r.random(len(y))>.9992)*r.standard_normal(len(y));c=sos(c,'high',1500)*np.abs(y).max()*1.1;return salon(topla(y*.8,sos(g,'low',2600),c,gecik(kaydir(y,-12),9,.24)),.8,.12,2600)
    if w=='Odin':
        al=kaydir(y,-12);n=np.concatenate([y,np.zeros(int(1.2*SR))]);b=topla(n*.88,np.concatenate([sos(al,'low',420),np.zeros(1)])*.55);z=topla(b,gecik(sos(b,'low',2400),290,.30),gecik(sos(b,'low',1700),550,.20),gecik(sos(b,'low',1100),930,.13));return salon(z,3.6,.52,2800,7)
    return salon(y,.35,.05,4500)
def isle(j):
    import parselmouth;from parselmouth.praat import call
    if not os.path.exists(j['o']): return None
    x=np.load(j['o']).astype(np.float64);w=j['w'];_,hz,bg,gn,_h=KISI[w];hiz,yr,ez,ger,par,db=DUY.get(j['d'],DUY[None]);x=kirp(x,.03,.12)
    lo,hi=(60,330) if hz<150 else (110,560);y=call(parselmouth.Sound(x,SR),'Change gender',lo,hi,bg,hz*2**(yr/12),gn*ez,1.0).values[0]
    q=np.abs(y).max() or 1;y=y/q
    if ger: y=(1-ger*.6)*y+ger*.6*np.tanh(y*(1.5+4*ger))/np.tanh(1.5+4*ger)
    if j['d']=='fisilti' and w not in('Sis','Kor'): e=np.repeat(zarf(y,64),64);e=np.pad(e,(0,len(y)-len(e)));y=.80*y+sos(np.random.default_rng(5).standard_normal(len(y)),'high',1900)*e*.45
    if par: y=raf(y,2600,par)
    y=sos(y,'high',60);y=sikis(y);y=tin(w,y,j['d']);n=len(y);y=kirp(y,.012,.25 if w not in('Odin','Sis') else 1.2);e=zarf(y,512);r=np.sqrt(np.mean(np.sort(e)[-max(1,len(e)//4):]**2));y=y*10**((-15+db*.8)/20)/r;m=np.abs(y).max();y=np.tanh(y/.97)*.97 if m>.97 else y
    b=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','64k' if w!='Odin' else '96k','-f','mp3','-'],input=y.astype(np.float32).tobytes(),capture_output=True).stdout
    # söz süresi: kuyruk (yankı) sayılmaz
    e=zarf(y);s=np.nonzero(e>e.max()*.06)[0][-1]*128/SR;return j['k'],[base64.b64encode(b).decode(),round(min(len(y)/SR,s+.08),2)]
def paketle():
    F=KOK+'/data/ses.json';P=json.load(open(F,encoding='utf8'));L=isler();V={}
    with cf.ProcessPoolExecutor(3) as ex:
        for r in ex.map(isle,L,chunksize=8):
            if r: V[r[0]]=r[1]
    P['v']=V;s=json.dumps(P,ensure_ascii=False,separators=(',',':'));open(F+'.y','w',encoding='utf8').write(s);os.replace(F+'.y',F);t=sum(v[1] for v in V.values());print('söz',len(V),'/',len(L),f'{t/60:.1f} dk',f'{len(s)/1e6:.1f} MB')
if __name__=='__main__':
    a=sys.argv[1:] or ['oku'];{'uret':lambda:uret(*map(int,a[1:3])) if len(a)>2 else uret(),'paketle':paketle,'oku':oku}[a[0]]()
