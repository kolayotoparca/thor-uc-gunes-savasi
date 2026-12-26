#!/usr/bin/env python3
"""Özgün film müziği: çalgılar burada sentezlenir, parçalar burada bestelenir. Dış kayıt ya da hazır örnek kullanılmaz.
  python3 tools/muzik.py            hepsini üretir
  python3 tools/muzik.py menu odin yalnız adı geçenleri üretir
Çıktı data/muzik/<ad>.mp3 ve data/muzik/liste.json (ad: döngü uzunluğu sn, 0 = bir kez çalar).
Döngüler kendi kuyruğunu başına sarar; dosyada x(t+L)=x(t) olduğundan oyundaki ek yeri duyulmaz."""
import sys,os,re,json,subprocess,functools
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));CIK=KOK+'/data/muzik';SR=44100;TB=4096
AD={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11};rs=np.random.default_rng(11)
def nt(s): m=re.match(r'([A-G])([#b]?)(-?\d)',s);return 12*(int(m[3])+1)+AD[m[1]]+{'#':1,'b':-1,'':0}[m[2]]
def hz(m): return 440*2**((m-69)/12)
AK={'':(0,4,7),'m':(0,3,7),'s':(0,5,7),'d':(0,3,6),'5':(0,7,12),'M':(0,4,7,11),'n':(0,3,7,10)}
def ak(s,o=3): m=re.match(r'([A-G][#b]?)(.*)',s);r=nt(m[1]+str(o));return [r+i for i in AK[m[2]]]
bant=lambda x,a,b,n=2:sosfilt(butter(n,[a,b],'band',fs=SR,output='sos'),x)
alc=lambda x,f,n=2:sosfilt(butter(n,f,fs=SR,output='sos'),x)
yuk=lambda x,f,n=2:sosfilt(butter(n,f,'high',fs=SR,output='sos'),x)
def egri(f,P): return 10**(sum(g*np.exp(-((np.log2(f/c))/w)**2) for c,w,g in P)/20)
GOVDE=[(280,.35,5),(520,.3,3),(1100,.5,2),(2600,.45,5)];AH=[(620,.22,17),(1060,.18,13),(2600,.16,12),(3200,.2,9)];OH=[(420,.25,17),(760,.2,12),(2500,.18,4)]
@functools.lru_cache(None)
def tablo(cins,mb):
    f0=hz(mb*3+1.5);h=np.arange(1,max(2,int(15000/f0))+1);f=h*f0;k={'yay0':h**-1.75*egri(f,GOVDE),'yay1':h**-1.02*egri(f,GOVDE),'ah':h**-1.35*egri(f,AH),'oh':h**-1.5*egri(f,OH),'bak0':h**-2.1*egri(f,[(500,.8,6)]),'bak1':h**-.72*egri(f,[(700,.8,5),(1500,.7,7)])/(1+(f/5200)**4),'harpa':h**-.85*egri(f,[(420,.3,8),(980,.3,7),(1900,.3,6),(3400,.4,5)])/(1+(f/6500)**2),'org':np.where(np.isin(h,(1,2,3,4,6,8,10,12,16)),1/(1+h*.16),.02),'org2':np.where(np.isin(h,(1,2,4)),1/(1+h*.4),0.)}[cins]
    s=np.zeros(TB//2+1,complex);n=min(len(h),TB//2-1);ph=np.random.default_rng(mb+7).uniform(0,6.283,n)*(.9 if cins not in('bak1',) else .15);s[1:n+1]=k[:n]*np.exp(1j*ph);w=np.fft.irfft(s);return np.append(w,w[0])/np.sqrt(np.mean(w**2))
def oku(cins,m,faz): w=tablo(cins,int(m//3));p=(faz%1.)*TB;i=p.astype(np.int32);r=p-i;return w[i]*(1-r)+w[i+1]*r
def gez(n,hiz,g=1.): # yavaş rastgele gezinti
    k=max(4,int(n/SR*hiz)+4);return np.interp(np.linspace(0,k-1,n),np.arange(k),rs.standard_normal(k))*g
def zrf(n,a,r,s=1.): # n basılı süre + r bırakış
    A=max(1,int(a*SR));Q=int(r*SR);e=np.ones(n+Q)*s;A=min(A,n);e[:A]*=np.sin(np.linspace(0,np.pi/2,A))**1.4;e[n:]*=np.exp(-np.linspace(0,5.2,Q))*np.linspace(1,0,Q);return e
def yayli(m,d,v,ses=5,a=.10,r=.5,tit=0.,koyu=.0):
    n=int(d*SR);e=zrf(n,a,r);N=len(e);t=np.arange(N)/SR;L=np.zeros((2,N));f=hz(m);pr=(.25+.6*v)*(1-koyu)
    for i in range(ses):
        c=2**((rs.normal(0,5.5)+gez(N,3,2.2)+np.sin(t*2*np.pi*rs.uniform(5,6.1)+rs.uniform(0,6))*7*np.minimum(1,t/.35))/1200);p=np.cumsum(f*c)/SR+rs.uniform();b=np.clip(pr*(.55+.45*e)+gez(N,6,.05),0,1);x=oku('yay0',m,p)*(1-b)+oku('yay1',m,p)*b
        if tit: x*=.62+.38*np.abs(np.sin(np.pi*t*rs.uniform(9,11)+rs.uniform(0,3)))
        q=rs.uniform(.15,.85);L[0]+=x*np.cos(q*1.57);L[1]+=x*np.sin(q*1.57)
    hs=bant(rs.standard_normal(N),1800,6500)*.05*v;return (L/np.sqrt(ses)+hs)*e*v*.16
def spik(m,v): # kısa, ısıran yay
    x=yayli(m,.10,v,4,.006,.16);n=x.shape[1];x+=bant(rs.standard_normal(n),900,5000)*np.exp(-np.arange(n)/SR*60)*.10*v;return x*1.25
def koro(m,d,v,unlu='ah',ses=7,a=.35,r=1.1):
    n=int(d*SR);e=zrf(n,a,r);N=len(e);t=np.arange(N)/SR;L=np.zeros((2,N));f=hz(m)
    for i in range(ses):
        c=2**((rs.normal(0,9)+gez(N,4,5)+np.sin(t*2*np.pi*rs.uniform(4.6,5.8)+rs.uniform(0,6))*rs.uniform(9,20)*np.minimum(1,t/.5))/1200);x=oku(unlu,m,np.cumsum(f*c)/SR+rs.uniform())*(1+gez(N,5,.10));q=rs.uniform(.05,.95);s=int(rs.uniform(0,.035)*SR);x=np.roll(x,s);L[0]+=x*np.cos(q*1.57);L[1]+=x*np.sin(q*1.57)
    nf=bant(rs.standard_normal(N),700,4200)*.05;return (L/np.sqrt(ses)+nf)*e*v*.15
def bakir(m,d,v,ses=4,a=.06,r=.35,sis=0.):
    n=int(d*SR);e=zrf(n,a,r);N=len(e);t=np.arange(N)/SR;L=np.zeros((2,N));f=hz(m);w=np.minimum(1,t/(a*2.2))*(.8+.2*np.exp(-t*3)) if not sis else np.clip(t/d,0,1)**1.8
    for i in range(ses):
        c=2**((rs.normal(0,5)+gez(N,4,3)-26*np.exp(-t/.035)+np.sin(t*2*np.pi*5.1+i)*4*np.clip(t-.5,0,1))/1200);p=np.cumsum(f*c)/SR+rs.uniform(0,.08);b=np.clip(w*(.15+.95*v)*e,0,1);x=oku('bak0',m,p)*(1-b)+oku('bak1',m,p)*b;q=rs.uniform(.25,.75);L[0]+=x*np.cos(q*1.57);L[1]+=x*np.sin(q*1.57)
    y=L/np.sqrt(ses)*e*v*(w if sis else 1);return np.tanh(y*.55)*.30
def braam(m,d,v): # karanlık, yırtıcı bakır yığını
    x=0
    for o,g in((-12,1.),(0,.9),(7,.35),(12,.4)): y=bakir(m+o,d,min(1,v),5,.03,1.2);x=x+y*g
    n=x.shape[1];t=np.arange(n)/SR;x=np.tanh(x*3.2)*.34;x+=np.sin(2*np.pi*hz(m-12)*t)*np.exp(-t*1.1)*.30*v;return x*v
def solo(m0,d,v,m1=None,cins='harpa',a=.07,r=.35):
    n=int(d*SR);e=zrf(n,a,r);N=len(e);t=np.arange(N)/SR;kay=(m0-m1)*100*np.exp(-t/.045) if m1 is not None else 0;c=2**((kay+gez(N,3,3)+np.sin(2*np.pi*5.3*t+rs.uniform(0,6))*16*np.clip((t-.22)/.5,0,1))/1200);p=np.cumsum(hz(m0)*c)/SR;x=oku(cins,m0,p)*.7+oku(cins,m0,p*1.0021+.3)*.3;x*=1+gez(N,9,.05);h=bant(rs.standard_normal(N),1500,6000)*.07
    sem=oku('yay0',m0,p*.5)*.0;return np.array([x+h+sem,x*.92+h*.8])*e*v*.13
def tel(m,v,d=3.2): # kantele
    n=int(d*SR);t=np.arange(n)/SR;f=hz(m);x=np.zeros(n)
    for h in range(1,15):
        F=f*h*np.sqrt(1+.00012*h*h)
        if F>12000: break
        x+=np.sin(2*np.pi*F*t+rs.uniform(0,6))*np.sin(np.pi*h*.17)/h**.75*np.exp(-t*(1.0+h*.55)*(f/260)**.35)
    x+=bant(rs.standard_normal(n),1500,7000)*np.exp(-t*150)*.25;x*=np.minimum(1,t/.0015)*np.linspace(1,0,n)**.5;q=rs.uniform(.25,.75);return np.array([x*np.cos(q*1.57),x*np.sin(q*1.57)])*v*.17
def org(m,d,v,a=.05,r=.4):
    n=int(d*SR);e=zrf(n,a,r);N=len(e);t=np.arange(N)/SR;L=np.zeros((2,N))
    for i,(c,g,dt) in enumerate((('org',1,0),('org',.7,3.5),('org2',.8,-2.5))): p=hz(m)*2**(dt/1200)*t+rs.uniform();x=oku(c,m,p);x=x*g;L[0]+=x*(.8 if i%2 else .55);L[1]+=x*(.55 if i%2 else .8)
    return L*e*v*.10*(1+.03*np.sin(2*np.pi*6.1*t))
def taiko(v,f=58,s=1.):
    n=int(1.7*SR*s);t=np.arange(n)/SR;f1=f*(1+.75*np.exp(-t*34));x=np.sin(2*np.pi*np.cumsum(f1)/SR)*np.exp(-t*4.6/s)
    for q,g,dd in((1.59,.40,8),(2.14,.26,11),(2.65,.16,14),(3.5,.10,18)): x+=np.sin(2*np.pi*f*q*t+rs.uniform(0,6))*g*np.exp(-t*dd/s)
    w=rs.standard_normal(n);x+=bant(w,500,3200)*np.exp(-t*70)*.75*v+alc(w,260)*np.exp(-t*16)*.55;x=np.tanh(x*1.5*(.6+v*.6))*v;q=rs.uniform(.35,.65);return np.array([x*np.cos(q*1.57),x*np.sin(q*1.57)])*.62
def tok(v): # küçük davul kenarı
    n=int(.35*SR);t=np.arange(n)/SR;x=np.sin(2*np.pi*(185+60*np.exp(-t*60))*t)*np.exp(-t*22)+bant(rs.standard_normal(n),900,5500)*np.exp(-t*55)*.9;q=rs.uniform(.1,.9);return np.array([x*np.cos(q*1.57),x*np.sin(q*1.57)])*v*.30
def ors(v): # demir örs
    n=int(1.6*SR);t=np.arange(n)/SR;x=sum(np.sin(2*np.pi*F*t+rs.uniform(0,6))*g*np.exp(-t*k) for F,g,k in((412,.5,5),(1130,.8,6),(1874,.7,8),(2960,.6,11),(4310,.5,14),(6020,.3,19)));x+=yuk(rs.standard_normal(n),3000)*np.exp(-t*130)*1.2;return np.array([x*.8,x])*v*.075
def zil(d,v,ters=False):
    n=int(d*SR);t=np.arange(n)/SR;L=[]
    for c in(0,1): x=yuk(rs.standard_normal(n),3500)*.6+sum(np.sin(2*np.pi*F*t+rs.uniform(0,6)) for F in rs.uniform(2400,9800,26))*.09;L.append(x)
    e=np.exp(-t*2.4/d*1.6)*np.linspace(1,0,n) if not ters else (t/d)**2.8;return np.array(L)*e*v*.16
def patla(v,d=5.5): # dev vuruş: alt frekans düşüşü + gövde + kuyruk
    n=int(d*SR);t=np.arange(n)/SR;x=np.sin(2*np.pi*np.cumsum(31+62*np.exp(-t*7))/SR)*np.exp(-t*1.15)*1.1;w=rs.standard_normal((2,n));y=np.array([alc(w[c],900)*np.exp(-t*4.5)*1.5+alc(w[c],190)*np.exp(-t*1.0)*1.7+bant(w[c],700,4800)*np.exp(-t*26)*.9 for c in(0,1)]);return np.tanh((x+y)*1.1)*v*.55
def tirman(d,v,f0=60,f1=900):
    n=int(d*SR);t=np.arange(n)/SR/d;L=[]
    for c in(0,1):
        w=rs.standard_normal(n);y=sum(bant(w,F,F*1.7)*np.exp(-((np.log2(f0*(f1/f0)**t)-np.log2(F*1.3))/.8)**2) for F in(60,110,200,370,680,1250,2300,4200));L.append(y)
    s=sum(oku('yay1',45+i*7,np.cumsum(hz(33+i*7+12*t**1.6+rs.normal(0,.12)))/SR) for i in range(4))*.13;return (np.array(L)*1.1+s)*t**2.2*v*.6
def alt(m,d,v,a=.3,r=.8): n=int(d*SR);e=zrf(n,a,r);t=np.arange(len(e))/SR;x=np.sin(2*np.pi*hz(m)*t)+.35*np.sin(4*np.pi*hz(m)*t+.4)+.12*np.sin(6*np.pi*hz(m)*t);x=x*e*v*.22;return np.array([x,x])
def nabiz(v): n=int(1.3*SR);t=np.arange(n)/SR;g=lambda s,k:np.where(t>s,np.sin(2*np.pi*np.cumsum(38+40*np.exp(-np.clip(t-s,0,9)*26))/SR)*np.exp(-np.clip(t-s,0,9)*9)*k,0);x=np.tanh((g(0,1)+g(.24,.7))*1.6);return np.array([x,x])*v*.7
@functools.lru_cache(None)
def salon(uz=3.4):
    n=int(uz*SR);t=np.arange(n)/SR;q=np.random.default_rng(3);L=[]
    for c in(0,1):
        w=q.standard_normal(n);y=alc(w,520)*np.exp(-t*1.55)*1.5+bant(w,500,2600)*np.exp(-t*2.0)+yuk(w,2500)*np.exp(-t*4.2)*.45;y*=np.minimum(1,t/.018);y[int(.011*SR)+c*170]+=6;y[int(.027*SR)+c*310]-=4.4;y[int(.043*SR)-c*200]+=3.4;L.append(y/np.sqrt(np.sum(y**2)))
    return L
class Parca:
    """vuruş (beat) tabanlı çok izli tuval; her izin yankı payı ayrı"""
    def __init__(s,bpm,bar,vb=4,dongu=True,kuy=5.): s.b=60/bpm;s.vb=vb;s.L=s.b*vb*bar if dongu else bar;s.dongu=dongu;s.n=int(round(s.L*SR));s.N=s.n+int(kuy*SR);s.iz={}
    def koy(s,v,x,k=1.,y=.3,sn=False):
        i=int((v if sn else v*s.b)*SR+(rs.normal(0,.0035) if not sn else 0)*SR);i=max(0,i)
        if y not in s.iz: s.iz[y]=np.zeros((2,s.N))
        m=min(x.shape[1],s.N-i)
        if m>0: s.iz[y][:,i:i+m]+=x[:,:m]*k
    def bitir(s,ad,db=-15.5,br='112k'):
        kuru=np.zeros((2,s.N));gon=np.zeros((2,s.N))
        for y,x in s.iz.items(): kuru+=x*(1-y*.35);gon+=x*y
        h=salon();z=np.array([fftconvolve(yuk(gon[c],110),h[c])[:s.N] for c in(0,1)]);x=kuru+z*.95
        if s.dongu: # kuyruk başa sarılır
            k=x[:,s.n:].copy();x=x[:,:s.n];K=min(k.shape[1],s.n);x[:,:K]+=k[:,:K]
        else: q=int(.8*SR);x=x[:,:s.n+int(2.6*SR)].copy();x[:,-q:]*=np.linspace(1,0,q)**2
        x=yuk(np.concatenate([x[:,-SR//2:],x],1) if s.dongu else x,26);x=x[:,SR//2:] if s.dongu else x
        # yapıştırıcı sıkıştırma: ortak zarf, yumuşak
        w=2048;P=np.concatenate([x,x[:,:w*8]],1) if s.dongu else x;e=np.sqrt(np.mean(P**2,0));e=np.convolve(e,np.hanning(w)/np.sum(np.hanning(w)),'same')[:x.shape[1]];r=np.sqrt(np.mean(np.sort(e)[-len(e)//3:]**2))+1e-9;x=x/r*10**(db/20);e=e/r;x=x*np.where(e>1,e**-.45,np.maximum(e,.02)**-.12)
        x=np.where(np.abs(x)>.72,np.sign(x)*(.72+.26*np.tanh((np.abs(x)-.72)/.26)),x);
        if s.dongu: x=np.concatenate([x[:,-int(.3*SR):],x,x[:,:int(.6*SR)]],1)
        os.makedirs(CIK,exist_ok=True);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a',br,f'{CIK}/{ad}.mp3'],input=x.T.astype(np.float32).tobytes(),check=True)
        print(f"{ad:7s} {x.shape[1]/SR:6.2f} sn  tepe {np.abs(x).max():.2f}  rms {20*np.log10(np.sqrt(np.mean(x**2))):.1f} dB  {os.path.getsize(f'{CIK}/{ad}.mp3')/1e6:.2f} MB",flush=True);return s.n/SR if s.dongu else 0
def diz(s,o=0): # "D4:1 A4:.5 -:1" -> (vuruş, nota, süre)
    t=0;L=[]
    for p in s.split():
        a,d=p.split(':');d=float(d)
        if a!='-': L.append((t,nt(a)+o,d))
        t+=d
    return L
# ---- ezgiler
THOR='D4:1.5 A4:.5 G4:.5 F4:.5 E4:1 F4:1.5 D4:.5 C4:1 D4:1 F4:1.5 C5:.5 Bb4:.5 A4:.5 G4:1 A4:3 -:1'          # 4 ölçü
THORB='Bb4:1.5 A4:.5 G4:1 F4:1 A4:1.5 G4:.5 F4:1 E4:1 G4:1.5 F4:.5 E4:1 D4:1 E4:1 C#4:1 A3:2'
THORM='D4:1.5 A4:.5 G4:.5 F#4:.5 E4:1 F#4:1.5 D4:.5 B3:1 D4:1 F#4:1.5 D5:.5 B4:.5 A4:.5 G4:1 A4:4'
MOR='C4:3 Db4:1 C4:2 G3:2 Gb3:3 G3:1 C4:4'
def ezgi(P,b,s,cal,o=0,k=1.,y=.35,uz=1.):
    for t,m,d in diz(s,o): P.koy(b+t,cal(m,d*P.b*uz),k,y)
def pad(P,b,A,vb,v,cal=yayli,o=3,k=1.,y=.45,**w):
    for i,c in enumerate(A):
        for j,m in enumerate(ak(c,o)): P.koy(b+i*vb,cal(m,vb*P.b*1.02,v,**w),k*(1 if j else 1.1),y)
def bas(P,b,A,vb,v,o=1,k=1.):
    for i,c in enumerate(A): r=ak(c,o)[0];P.koy(b+i*vb,yayli(r+12,vb*P.b,v,4,.05,.3),k*1.1,.2);P.koy(b+i*vb,alt(r+(0 if r>=31 else 12),vb*P.b*.96,v*.75,.03,.15),k,0.)
def ost(P,b,A,vb,desen,ad,v,o=2,k=1.):
    for i,c in enumerate(A):
        N=ak(c,o);T=[N[0],N[1],N[2],N[0]+12,N[0]+1,N[0]-2,N[0]+14]
        for q in range(int(vb/ad)):
            d=desen[(q)%len(desen)]
            if d=='.': continue
            P.koy(b+i*vb+q*ad,spik(T[int(d)],v*(1 if q%4==0 else .72 if q%2==0 else .58)),k,.18)
def dav(P,b,olc,vb,desen,ad,v,k=1.):
    for i in range(olc):
        for q,c in enumerate(desen):
            if c=='.': continue
            z=b+i*vb+q*ad
            if c=='X': P.koy(z,taiko(v,50,1.25),k,.28)
            elif c=='x': P.koy(z,taiko(v*.62,68,.8),k,.24)
            elif c=='o': P.koy(z,taiko(v*.45,88,.55),k,.22)
            elif c=='t': P.koy(z,tok(v*.8),k,.2)
            elif c=='a': P.koy(z,ors(v),k,.35)
def vur(P,b,v=1.): P.koy(b,patla(v),.9,.3);P.koy(b,zil(2.6,v),.8,.3)
def gir(P,b,vb,v): P.koy(b-vb,zil(vb*P.b,v,True),1,.3)
# ---- döngüler
def menu():
    P=Parca(66,16);A='Dm Dm Bb F Gm Dm As A Dm Bb F C Gm Bb A Dm'.split();S=lambda m,d:solo(m,d,.95)
    P.koy(0,alt(26,64*P.b,.55,1,1),1,0);pad(P,0,A,4,.42,koyu=.35,a=.5,r=1.2);bas(P,0,A,4,.36);pad(P,16,A[4:],4,.38,koro,3,.75,.75,unlu='oh');pad(P,32,A[8:],4,.42,koro,4,.55,.8)
    ezgi(P,0,THOR,S,0,1,.55);ezgi(P,16,THORB,S,0,1,.55);ezgi(P,32,THOR,lambda m,d:yayli(m,d,.75,6,.09,.4),12,.8,.5);ezgi(P,32,THOR,lambda m,d:bakir(m,d,.38,3,.10),0,.75,.6);ezgi(P,48,THORB,lambda m,d:yayli(m,d,.7,6,.1,.5),12,.8,.5);ezgi(P,48,THORB,S,0,.7,.55)
    for i,c in enumerate(A):
        N=ak(c,4);[P.koy(i*4+q*.5,tel((N+[N[0]+12,N[1]+12])[k],.5 if q%4 else .75),.8,.5) for q,k in enumerate((0,1,2,3,4,3,2,1))]
    for i in range(0,64,8): P.koy(i,taiko(.6,46,1.5),.9,.5);P.koy(i+6.5,taiko(.3,46,1.3),.9,.5)
    gir(P,32,4,.5);P.koy(32,taiko(.95,44,1.6),1,.5);return P.bitir('menu',-17)
def calm():
    P=Parca(60,14);P.koy(0,alt(26,56,.55,2,1),1,0);A='Dm Dm Bbn Bbn Gm Gm F F Bb Bb Gm As A Dm'.split();pad(P,0,A,4,.30,koyu=.5,a=1.4,r=1.8,k=.9);pad(P,16,A[4:8],4,.3,koro,3,.6,.9,unlu='oh',a=1.5,r=2)
    for b,m in((0,81),(12,82),(24,77),(36,81),(48,76)): P.koy(b,yayli(m,8,.22,4,2.5,3,koyu=.3),.8,.8)
    for b,m,v in((1,62,.6),(1.75,69,.5),(2.5,74,.6),(6,65,.5),(6.75,69,.45),(10,70,.6),(11,65,.4),(17,67,.6),(17.75,74,.5),(18.5,70,.5),(22,69,.4),(25,72,.6),(26,69,.5),(26.75,65,.5),(33,70,.6),(34,74,.5),(35,77,.5),(41,67,.55),(42.5,70,.45),(45,69,.6),(46,73,.45),(49,69,.5),(52,62,.7),(53,69,.4)): P.koy(b,tel(m,v,4.5),1,.75)
    ezgi(P,28,'A4:3 G4:1 F4:2 E4:2',lambda m,d:solo(m,d,.5),0,.8,.8);return P.bitir('calm',-20.5)
def tense():
    P=Parca(90,20);A=('Dm Dm Bb Gm Dm Dm Bb A Dm Dm Eb Gm Dm Dm Bb Gm Ebm Ebm Gm A').split();P.koy(0,alt(26,80*P.b,.5,.5,.5),1,0);ost(P,0,A,4,'0040',.5,.55);ost(P,32,A[8:],4,'0.20.040',.5,.45,3,.8);bas(P,0,A,4,.35);pad(P,0,A,4,.34,o=3,a=.8,r=1,koyu=.3,tit=1)
    dav(P,0,20,4,'X.....x.',.5,.55);dav(P,32,12,4,'..t.t.tt',.5,.4)
    for b,m in((12,50),(28,45),(44,51),(60,50),(76,45)): P.koy(b,bakir(m,4*P.b,.75,5,.4,.5,1),1,.5);P.koy(b,bakir(m+7,4*P.b,.6,4,.4,.5,1),.7,.5);gir(P,b+4,4,.45)
    return P.bitir('tense',-18.5)
def savas(ad,bpm,A,bol,mot,motb,db,o2=0,org_=0,kor=.6,cift=0):
    """bol: her 8 ölçü için (yoğunluk 0-1, ezgi 0/1/2)"""
    n=len(A);P=Parca(bpm,n);bas(P,0,A,4,.6,1,.95)
    for i,(y,e) in enumerate(bol):
        b=i*32;B=A[i*8:i*8+8];ol=len(B);ost(P,b,B,4,'0010302000104020' if not cift else '0012003000150040',.25,.62+.25*y,2+o2,1.05);ost(P,b,B,4,'0.3.2.3.',.5,.45+.2*y,3,.55)
        dav(P,b,ol,4,'X..x..x.X..x.oxx' if not cift else 'X.xxX.x.X.xxXoxo',.25,.72+.25*y);dav(P,b,ol,4,'t.tt.tt.t.tt.ttt',.25,.35+.25*y,.8)
        if y>.55: dav(P,b,ol,4,'....a.......a...',.25,.6+.3*y);pad(P,b,B,4,kor*(.6+.5*y),koro,3,.95,.6,a=.12);pad(P,b,B,4,kor*.7*y,koro,4,.6,.6,a=.12)
        if y>.75: pad(P,b,B,4,.62,yayli,4,.6,.4,a=.05,tit=1);[P.koy(b+j*4,bakir(ak(c,2)[0],1.2*P.b,.9,5,.02),1,.3) for j,c in enumerate(B)]
        if org_: pad(P,b,B,4,.45+.4*y,org,3,org_,.6);[P.koy(b+j*4,org(ak(c,2)[0],4*P.b,.6),org_,.4) for j,c in enumerate(B)]
        for h in range(0,ol,4):
            s=(mot,motb)[(h//4)%2] if e<2 else (motb,mot)[(h//4)%2]
            if e==0: ezgi(P,b+h*4,s,lambda m,d:solo(m,d,.85,m-2),0,1.0,.35,.9)
            else: ezgi(P,b+h*4,s,lambda m,d:bakir(m,d,.92,5,.03),0 if e==1 else 0,1.15,.45,.95);ezgi(P,b+h*4,s,lambda m,d:yayli(m,d,.9,6,.04,.3),12,.75,.4);ezgi(P,b+h*4,s,lambda m,d:bakir(m,d,.75,4,.03),-12,.7,.35,.95) if y>.8 else None
        vur(P,b,.55+.4*y);gir(P,b+ol*4,4,.4+.4*y);dav(P,b+ol*4-4,1,4,'xoxoxxooxxxxXXXX',.25,.55+.35*y)
    return P.bitir(ad,db)
def fight(): A=('Dm Dm Bb C Dm Dm Gm A '*2+'Bb C Dm Dm Bb C A A '+'Dm F C Gm Dm Bb C A').split();return savas('fight',112,A,[(.35,0),(.7,1),(.55,0),(.85,1)],THOR,THORB,-15.8)
def fight2(): A=('Dm F C Gm Dm Bb C A '*2+'Gm Bb F C Gm Bb A A '+'Dm F C Gm Bb C A A').split();return savas('fight2',128,A,[(.6,1),(.85,2),(.7,0),(1,1)],THOR,THORB,-15.2,0,0,.65,1)
def clash():
    P=Parca(132,24);A=('Dm Dm Eb Eb Dm Dm F Gb '*3).split();bas(P,0,A,4,.7);ost(P,0,A,4,'0040003000400050',.25,.8,2,1.1);ost(P,32,A[8:],4,'3.2.3.2.',.25,.6,3,.8);dav(P,0,24,4,'X.x.X.x.X.x.X.xx',.25,.85);dav(P,32,16,4,'....a.......a.a.',.25,.8);pad(P,0,A,4,.6,koro,3,1,.6,a=.05);pad(P,64,A[16:],4,.7,koro,4,.9,.6,a=.05);pad(P,32,A[8:],4,.6,yayli,4,.6,.4,tit=1,a=.05)
    for i in range(24): [P.koy(i*4+q,koro(ak(A[i],3)[0]+(12 if i>15 else 0),.18,.95,'ah',7,.015,.25),1.1,.45) for q in(0,1.5,3)]
    for i in(0,8,16): P.koy(i*4+16,braam(38+(i//8),8*P.b,.9),.9,.35);vur(P,i*4,.9);gir(P,i*4+32,8,.7)
    return P.bitir('clash',-14.8)
MORB='C4:1 Eb4:1 Db4:1 C4:1 Ab3:3 G3:1 F4:1.5 Eb4:.5 Db4:1 B3:1 C4:4'
def boss(): A=('Cm Cm Db Cm Ab Fm Dd G '*2+'Fm Cm Db Ab Fm Db G G '+'Cm Ab Fm Db Cm Ab G G').split();return savas('boss',124,A,[(.55,1),(.8,2),(.7,1),(.95,1)],MOR,MORB,-15.2,0,.75,.75)
def boss3(): A=('Cm Db Cm Gb Ab Fm Db G '*2+'Fm Gb Cm Db Fm Ab G G '+'Cm Db Eb Gb Ab Fm Db G '+'Cm Db Cm Gb Ab Bb G G').split();return savas('boss3',146,A,[(.85,1),(1,2),(.8,0),(1,1),(1,2)],MOR,MORB,-14.4,0,.8,.9,1)
def boss4(): A=('Dm Bb F C Dm Bb Gm A '*2+'Bb F C Dm Bb F A A '+'D Bb F C D G Bb C '+'Dm Bb F C Gm Bb A A').split();return savas('boss4',140,A,[(.7,1),(.95,2),(.75,0),(1,1),(1,1)],THOR,THORB,-14.6,0,.35,.9,1)
def win():
    P=Parca(72,20);A='D D G D Bm G Em A D F#m G A Bm G D A G Em D D'.split();pad(P,0,A,4,.45,a=.6,r=1.4,koyu=.2);bas(P,0,A,4,.36);pad(P,32,A[8:],4,.45,koro,4,.7,.8);pad(P,16,A[4:],4,.4,koro,3,.7,.8,unlu='oh')
    ezgi(P,0,THORM,lambda m,d:solo(m,d,.8),12,.8,.65);ezgi(P,16,'B4:2 A4:1 G4:1 B4:2 D5:2 E5:1.5 D5:.5 B4:2 A4:4',lambda m,d:solo(m,d,.85),0,.9,.65);ezgi(P,32,THORM,lambda m,d:yayli(m,d,.85,8,.1,.5),12,1,.5);ezgi(P,32,THORM,lambda m,d:bakir(m,d,.6,4,.08),0,1,.55);ezgi(P,48,'D5:2 C#5:1 B4:1 D5:2 G5:2 F#5:1.5 E5:.5 D5:2 E5:4',lambda m,d:yayli(m,d,.9,8,.1,.5),0,1,.5);ezgi(P,64,'B4:2 D5:2 G4:2 B4:2 A4:7 -:1',lambda m,d:solo(m,d,.7),0,.9,.7)
    for i,c in enumerate(A): N=ak(c,4);[P.koy(i*4+q*.5,tel((N[:3]+[N[0]+12,N[1]+12])[k],.5),.75,.55) for q,k in enumerate((0,2,1,3,2,4,3,1))]
    for b,v in((0,.4),(16,.5),(32,1),(40,.7),(48,.95),(56,.7),(64,.5)): P.koy(b,taiko(v,46,1.5),.8,.5)
    gir(P,32,4,.8);gir(P,48,4,.6);P.koy(32,zil(3,.8),.8,.4);return P.bitir('win',-16.5)
def son():
    P=Parca(58,22);A='Cm Cm Ab Fm Db G Cm Cm Fm Db Ab G Cm Db Fm Gb Ab Fm Db G Cm Cm'.split();pad(P,0,A,4,.7,org,3,1,.8);bas(P,0,A,4,.6);[P.koy(i*4,org(ak(c,1)[0]+12,4*P.b,.8),1,.6) for i,c in enumerate(A)];pad(P,16,A[4:],4,.55,koro,3,1,.8);pad(P,48,A[12:],4,.65,koro,4,.9,.8);pad(P,32,A[8:],4,.5,a=.3,k=.8,tit=1)
    ezgi(P,0,MOR,lambda m,d:koro(m,d,.75,'oh',8,.2),0,1,.7);ezgi(P,32,MOR,lambda m,d:bakir(m,d,.8,5,.06),0,1,.55);ezgi(P,48,MORB,lambda m,d:bakir(m,d,.85,5,.05),0,1,.5);ezgi(P,64,MOR,lambda m,d:bakir(m,d,1,6,.04),0,1.1,.5);ezgi(P,64,MOR,lambda m,d:koro(m,d,.9,'ah',8,.1),12,1,.7)
    for i in range(22): P.koy(i*4,taiko(.75+.2*(i>11),42,1.7),1,.5);P.koy(i*4+3,taiko(.4,42,1.4),1,.5);P.koy(i*4+3.5,taiko(.45,42,1.4),1,.5)
    for b in(16,32,48,64): gir(P,b,4,.6);vur(P,b,.8);P.koy(b,ors(.9),.8,.7)
    return P.bitir('son',-16)
# ---- Odin sahnesi: 31 saniyelik tek parça; vuruş yerleri js/odin.js içindeki sahne saatiyle aynıdır
# 8.5 sessizlik · 10-15.5 fısıltı · 15.7 yıldırım · 17.86 en büyük çarpma · 21.1 kalkış · 23.5 halkalar kapanır · 25.5 yürüyüş · 28.0 · 29.8 final
def odin():
    P=Parca(60,31,dongu=False,kuy=6);S=lambda t,x,k=1.,y=.4:P.koy(t,x,k,y,True);ah=lambda t,c,d,v,o=(3,4),k=1.,a=.06:[S(t,koro(m,d,v,'ah',8,a,.8),k,.65) for q in o for m in ak(c,q)]
    # 0-8.5 ağıt: tek yay, altında koyu yaylılar; söner
    for m,v in((38,.55),(50,.42),(57,.38),(62,.30),(65,.30)): S(0,yayli(m,5.6,v,7,.25,3.0,koyu=.25),1,.6)
    for m in(46,53,58): S(2.2,koro(m,3.6,.5,'oh',8,1.0,2.6),1,.85)
    S(0,alt(26,6.5,.8,.1,2.2),1,0)
    for t,m,d,q in((.1,65,1.5,None),(1.6,64,.7,65),(2.3,62,1.6,64),(3.9,69,1.1,62),(5.0,67,.6,69),(5.6,65,.6,67),(6.2,62,2.0,65)): S(t,solo(m,d,.95 if t<5 else .7,q),1.2,.75)
    for t,m in((.1,74),(2.3,77),(3.9,81),(6.2,74)): S(t,tel(m,.6,4.5),1,.8)
    # 8.5-15.7 nefesini tutan gök
    S(8.7,alt(26,7.2,.45,3.0,.4),1,0);S(9.4,yayli(86,5.6,.16,4,2.2,1.2,koyu=.4),1,1.)
    for t,m,v in((9.0,81,.5),(10.0,74,.7),(10.35,77,.5),(11.9,82,.7),(12.3,77,.5),(13.5,86,.7),(13.9,81,.5)): S(t,tel(m,v,4.5),1,.9)
    for t,v in((10.0,.45),(11.9,.6),(13.5,.8)): S(t,nabiz(v),1,.35);S(t,taiko(v*.7,40,1.8),1,.7)
    for m in(38,45,50): S(11.9,koro(m,3.7,.42,'oh',9,1.8,.25),1,.9)
    for m in(53,58,62): S(13.5,koro(m,2.15,.55,'oh',9,1.4,.2),1,.8)
    S(13.3,tirman(2.36,1.1,45,1500),1.1,.35);S(14.1,zil(1.56,.8,True),1,.3);[S(14.5+i*.1,taiko(.12+.06*i,58,.8),1,.3) for i in range(12)];S(13.5,yayli(74,2.1,.6,8,1.7,.1,tit=1),.8,.4);S(13.5,yayli(75,2.1,.6,8,1.7,.1,tit=1),.8,.4)
    # 15.7 yıldırım iner, 17.86 beden taşır
    S(15.7,patla(1,5),1.15,.4);S(15.7,braam(38,2.0,1),1,.45);S(15.7,zil(2.6,1),1,.4);S(15.7,ors(1),1,.6);ah(15.72,'D5',2.0,.85);[S(16.4+i*.182,taiko(.5+.06*(i%8),60,.8),1,.3) for i in range(8)]
    S(17.86,patla(1,6),1.35,.45);S(17.86,taiko(1,38,2),1.3,.5);S(17.86,zil(3.4,1),1,.4);S(17.86,ors(1),1,.6)
    def akor(t,c,d,v=.92,mel=None):
        ah(t,c,d,v);r=ak(c,2)[0];[S(t,yayli(m+12,d,.75,6,.04,.4,tit=1),.55,.4) for q in(3,4) for m in ak(c,q)];S(t,bakir(r,d,.95,6,.03),1.1,.4);S(t,bakir(r+7,d,.85,5,.03),.8,.4);S(t,alt(r-12 if r>43 else r,d,.9,.02,.2),1,0);S(t,taiko(.95,46,1.5),1,.4)
        if mel: x=t;[(S(x+a,bakir(m,b,1,6,.03),1.3,.5),S(x+a,bakir(m-12,b,.9,5,.03),.9,.5),S(x+a,yayli(m+12,b,.9,8,.04,.3),.6,.4)) for a,m,b in mel]
    akor(17.88,'Bb',1.62,1,((0,62,1.05),(1.05,65,.55)));akor(19.5,'F',1.6,.92,((0,69,1.05),(1.05,67,.55)))
    # 21.1 kalkış: davul koşar, halkalar daralır
    akor(21.1,'Gm',.8,.95,((0,70,.8),));akor(21.9,'Dm',.8,.95,((0,69,.8),));akor(22.7,'Eb',.8,1,((0,75,.8),));t=21.1;i=0
    while t<23.45: S(t,taiko(.45+.2*(t-21.1),64-6*(i%2),.7),1,.25);S(t,spik(50+(0,0,3,2,0,7,5,3)[i%8],.8),1.2,.25);S(t,spik(62+(0,0,3,2,0,7,5,3)[i%8],.75),.8,.25);t+=.15-.03*(t-21.1);i+=1
    S(21.3,tirman(2.2,1.1,60,2600),1,.35);S(23.5,patla(1,3.6),1.35,.45);S(23.5,braam(38,1.0,1),1.1,.45);S(23.5,zil(2.4,1),1,.4);ah(23.5,'D',1.0,1,a=.03)
    S(24.42,nabiz(1),1,.3);S(24.95,nabiz(1),1.1,.3);[S(24.3,yayli(m,1.1,.4,6,.05,.4),.8,.8) for m in(81,86,93)];S(24.35,tel(86,.8,4),1,.9);S(24.6,tirman(.9,1,200,3000),1,.35)
    # 25.5 yürüyüş: Thor'un ezgisi, bütün orkestra (vuruş .5357 sn)
    b=.5357
    for t,c,n in((25.5,'Dm',4.67),(28.0,'Bb',3.36),(29.8,'D',3.2)): akor(t,c,n*b*(1 if t<29 else 1),1);S(t,patla(1,4),1.1,.4);S(t,zil(2.8,1),1,.4);S(t,ors(1),1,.5)
    for t,m,d in((25.5,62,1.4),(26.25,69,.5),(26.52,67,.5),(26.79,65,.5),(27.06,64,.9),(27.54,65,.8),(28.0,65,1.3),(28.7,72,.5),(28.97,70,.5),(29.24,69,1.0),(29.8,74,2.6)): S(t,bakir(m,d*b,1,6,.03),1.4,.45);S(t,bakir(m-12,d*b,.95,5,.03),1,.45);S(t,yayli(m+12,d*b,.95,8,.03,.4),.8,.4)
    for i,c in enumerate('X..x..x.X..x.oxxX.xxX.x.xxxxXXXX'): 
        if c!='.': S(25.5+i*b/4,taiko({'X':1,'x':.65,'o':.5}[c],{'X':48,'x':66,'o':84}[c],{'X':1.3,'x':.8,'o':.6}[c]),1,.3)
    return P.bitir('odin',-14)
HEP=dict(menu=menu,calm=calm,tense=tense,fight=fight,fight2=fight2,clash=clash,boss=boss,boss3=boss3,boss4=boss4,win=win,son=son,odin=odin)
if __name__=='__main__':
    for a in sys.argv[1:] or HEP: u=HEP[a]();json.dump({a:round(u,5)},open(f'{CIK}/.{a}.json','w'))
    L={}
    for a in HEP:
        if os.path.exists(f'{CIK}/.{a}.json') and os.path.exists(f'{CIK}/{a}.mp3'): L.update(json.load(open(f'{CIK}/.{a}.json')))
    json.dump(L,open(CIK+'/liste.json','w'))
