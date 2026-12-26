#!/usr/bin/env python3
"""Ses paketi: İngilizce replikler, haykırışlar, savaş sesleri ve müzik ElevenLabs'ten üretilir, işlenir, data/ses.json ve data/muzik/*.mp3 olur.
  python3 tools/ses.py kontrol            çevirisi eksik replikleri listeler (ağ gerekmez)
  python3 tools/ses.py uret [v|b|f|m] [n] eksik kayıtları üretir; kaldığı yerden sürer (önbellek: /tmp/gok-ses)
  python3 tools/ses.py dinle              konuşmaları yazıya çevirip metinle karşılaştırır, tutmayanı siler
  python3 tools/ses.py paketle            baştaki boşluğu keser, düzeyleri eşitler, Odin'e uzaklık verir, paketi yazar
Anahtar bu dosyada tutulmaz; ortamın ağ katmanı api.elevenlabs.io isteklerine kendisi ekler."""
import sys,os,re,json,hashlib,subprocess,base64,concurrent.futures as cf
import numpy as np
KOK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));ON='/tmp/gok-ses';API='https://api.elevenlabs.io/v1';SR=44100
SES={'Thor':('ljo9gAlSqKOvF6D8sOsX',.5),'Umay':('ksryVoNAGZT8GxWCTiVm',.5),'Viktor':('JBFqnCBsd6RMkjVDRZzb',.5),'Odin':('8JCUMl9Ev0c6NwL19LvI',.5),'Heimdall':('onwK4e9ZLuTAKqWW03F9',.5),'Tyr':('10NkTYmU7tSz3Kkl3Lex',.5),'Freya':('pFZP5JQG7iQjIQuC4Bku',.5),'Asena':('jpUA5miJyO2ygonZPVsO',.5),'Loki':('N2lVS1w4EtoT3dr4eOWO',.5)}
# kitaplık sesine erişim yokken üretilen birkaç replik: en yakın hazır ses, perde katsayısı; paketlerken tınısı kişinin öbür kayıtlarına eşitlenir
YEDEK={'Thor':('pqHfZKP75CvOlQylNhV4',.80),'Tyr':('pNInz6obpgDQGcFmaJgB',.76),'Odin':('pqHfZKP75CvOlQylNhV4',.73)}
YEDEKLI=set(json.load(open(KOK+'/tools/yedek.json',encoding='utf8')))
YON={'Thor':'','Umay':'','Viktor':'','Odin':'[elderly king, deep warm baritone, solemn and proud, measured] '}
OZEL={ # repliğe özel yönetmen notu
"Viktor|Odin'in gücü bile beni durdurmana yetmeyecek!":"[furious shout] ","Thor|O yetmezse ben yeterim.":"[defiant] ",
"Odin|Sana babalarımızın ve Odin'in gücünü bahşediyorum!":"[king shouting triumphantly over thunder] ",
"Loki|Şey... Bu Sentineller senin peşinden mi geldi, benim mi?":"[nervous, sheepish] ","Loki|Ağım düştü! Kıpırdayamıyor, vur!":"[excited, shouting] ","Loki|Arkana bak! Hayır, öbür arkana!":"[panicked, shouting] ","Loki|Bir tane daha ağda. Balık gibi!":"[delighted, shouting] ","Loki|Daha yeni oturmuştum!":"[indignant] ","Loki|Saçıma dikkat et! Yıldırım seninki, saç benimki.":"[indignant, shouting] ","Loki|Köy ayakta! Sana heykel dikecekler. Ben daha yakışıklısını istedim.":"[cheerful, teasing] ","Loki|Ama baktın.":"[smug, amused] ","Loki|Anlatmadım ki. Şarkısını yazdım.":"[mischievous] ","Loki|Aramıyorum abi. Yedi tane buldum, hangisi olsun diye düşünüyorum.":"[mischievous, teasing] ","Loki|Saçını saymıyoruz abi.":"[teasing] ","Loki|Kandıracak başka abim yok.":"[quiet, sincere] ","Loki|Çok geç.":"[slurps, then smug] ","Loki|Tavan da.":"[proud, amused] ","Loki|Hep arkandayım abi. Önün tehlikeli.":"[teasing] ","Loki|Sana gelinlik giydirdiğim günü de anlattım. Çekicin için yapmıştık hani.":"[gleeful] ","Loki|Çaydanlık da ayakta! Asıl zafer bu.":"[triumphant, cheerful] ","Heimdall|Viktor bizi de buldu. Sentineller kapıda!":"[urgent, shouting] ","Heimdall|Bifröst'ü Viktor'a çevirmem zaman alır. Meydanı tut, Thor!":"[urgent, commanding] ","Heimdall|Günaydın Thor. Tyr çayı demliyor. Ama sofrada üç şey eksik.":"[warm] ","Heimdall|Gördün mü? İkiniz de inatçısınız.":"[amused] ","Heimdall|Loki kapıda bilet kesmeye çalıştı. Freya onu kovaladı.":"[deadpan] ","Freya|Biri ninni söylüyor. Viktor'un kızına söylenen ninniymiş.":"[softly, moved] ","Freya|Son çocuk da geçti. Kapı artık onların.":"[moved, relieved] ",
"Heimdall|Neyse ki çay taze.":"[warm, amused] ","Heimdall|O bardağı kıracağını dün gördüm. O yüzden seninki tahta.":"[deadpan] ","Heimdall|Kurabiyeleri de Loki aldı. Onu bilmek için kâhin olmaya gerek yok.":"[deadpan, amused] ","Heimdall|Kuzular doğdu, elmalar oldu, kuşlar döndü. Asgard uzun zamandır böyle sakin olmamıştı.":"[warm, content] ","Heimdall|Oldu bile. Göğe bakın.":"[suddenly grave] ","Heimdall|Sentineller. Dünyaları yok eden devler. Geçtikleri evrende tek bir ışık kalmıyor.":"[grave, urgent] ","Heimdall|Şimdi başka bir evrenin Dünya'sına indiler. Acele et Thor! Onlarla savaşmalısın.":"[urgent, raising his voice] ","Heimdall|Orada onları durduracak kimse yok. Seni hemen gönderiyorum!":"[urgent, shouting] ","Heimdall|Kıpırdama. Bifröst biraz gıdıklar.":"[quick, dry humor] ","Heimdall|Kuzeyde bir köy hâlâ ayakta. Bir de misafirin var. Önceden özür dilerim.":"[dry, resigned] ","Heimdall|Thor, dur! Ona gitmeden önce Asgard'a dön. Tyr yanımda. Bilmen gereken bir şey var.":"[urgent, grave] ","Heimdall|Hayır. Bunu bilmeden onunla savaşamazsın. Dinle.":"[grave] ","Heimdall|Viktor kendi evreninde bir bilgindi. Sönen yıldızını kurtarmak için bir deney yapıyordu. Karısı ve kızı yanındaydı.":"[somber, storytelling] ","Heimdall|O gece çoklu evrenlerde gezinen kahramanlar bir kapı açtı. Tam o deneyin üstüne.":"[somber] ","Heimdall|Deney patladı. Karısı ve kızı öldü. Kahramanlar arkalarına bile bakmadı.":"[quiet, sorrowful] ","Heimdall|Viktor artık çoklu evrenlere başıboş bir hastalık diyor. Hepsi yok edilmeli, diyor.":"[grave] ","Heimdall|Sen hiçbir şeye dokunma.":"[flat, stern] ","Loki|Sürpriz! Bifröst açıktı, arkandan süzüldüm. Kapı kapatmayı hiç öğrenemediniz.":"[mischievous, delighted] ","Loki|Kahramanca düştüler. Acı çekmediler.":"[mock solemn] ","Loki|Köylülere senin Thor olduğunu söyledim. İnanmadılar. Daha uzun birini bekliyorlarmış.":"[amused, teasing] ","Loki|Çorbaya geldim. Ama sen şu kurt kızı dinle. Sentinellerde bir koku almış. Bana yalnız hırlıyor.":"[casual, wry] ","Loki|Bir şey daha. Kimse bütün evrenleri sebepsiz yere söndürmez. Bu Viktor'un canı yanmış.":"[serious, quiet] ","Loki|Çayını ben içtim. Fark edemeyecek kadar ölüsündür sandım.":"[wry] ","Loki|O kapılardan kaç kez geçtim Thor. Bir kez bile arkama bakmadım.":"[quiet, ashamed] ","Loki|Sonunda bir işe yarayacağım. Kolu sağa mı çeviriyoruz, sola mı?":"[bright, playful] ","Loki|Geri dönmezsen odan benim.":"[smirking] ","Loki|Şaka yapıyorum. Geri dön.":"[quiet, sincere] ","Loki|Odanı çoktan boyamıştım. Neyse. Turuncu sana da yakışır.":"[amused, relieved] ","Thor|Kahramanlar... Bizim gibi.":"[shocked, quiet] ","Thor|Çayım?":"[baffled] ","Thor|Heimdall, Tyr, Loki. Beni Viktor'un yanına gönderin.":"[resolute] ","Tyr|Ben ısıtırım. Git!":"[shouting] ",
"Viktor|Kızımın adı Lale'ydi. Sekiz yaşındaydı.":"[grieving] ","Viktor|Kızımın son resmi o zırhın içindeydi.":"[grieving] ","Viktor|Çoklu evren bir hastalık. Yok edilmesi gerekiyor!":"[furious] ","Viktor|Yeni evrenin tanrısı ben olacağım!":"[shouting] ","Viktor|Dokuz dünyanın tahtını da söndürürüm. Babanın gözünün önünde!":"[furious] ","Viktor|Neden düşmüyorsun! Hepsi düştü!":"[enraged] ","Viktor|Lale... kapıyı kapatma. Geliyorum.":"[dying whisper] ","Viktor|Karım dur derdi bana. Artık onu da duymuyorum.":"[bitter] ","Viktor|Benimki artık bakamıyor.":"[bitter] ","Umay|Yüzüme bakmanı istemedim.":"[quiet, ashamed] ","Umay|Her gece sayıyorum.":"[whispers] ","Umay|Tuzda tuttuğun ışık hâlâ elinde. Geri ver!":"[shouting] ","Umay|Şafaktan önce geri dön. Söz ver.":"[tender, pleading] ","Thor|Ben insanlara vurdum.":"[shocked, quiet] ","Freya|Otuz bin.":"[quiet, sorrowful] ","Freya|Duydun mu? Teşekkür ediyorlar.":"[softly, moved] ","Asena|Sentineller metal kokmalıydı. Ekmek kokuyorlar. Çocuk saçı kokuyorlar.":"[low, uneasy] ","Tyr|Geç kaldın. Çorba soğudu.":"[dry, warm] ",
"Umay|Viktor bir zamanlar bana seslendi. Cevap vermedim.":"[quiet, ashamed] ","Umay|Korktum. Onun yıldızı sönüyordu, bizimki gençti.":"[quiet, confessing] ","Umay|Seni duydum, Viktor. Geç kaldım ama duydum.":"[softly, tearful] ","Thor|Neden?":"[quietly] ",
"Thor|Bu... dağ gibi ağır.":"[straining under huge weight] ","Umay|Dayan. Göğü sana indiriyorum.":"[urgent] ","Umay|Rasathanenin taşları seninle!":"[shouting] ","Thor|Daha... bitmedi!":"[straining, defiant] ","Thor|Babamın selamı var!":"[roaring with power] ","Thor|Hiçbir şey... işlemiyor.":"[exhausted, breathless] ","Thor|O zaman göğü senden geri alırım.":"[growling, defiant] ","Umay|Thor... kuyudan... uzak...":"[distant, weak, struggling] ","Umay|Çatlıyor Thor! Sakın durma!":"[shouting, excited] ","Viktor|Bu ışık... Odin mi?":"[stunned] ","Viktor|Gökyüzü artık benim kalkanım!":"[shouting] ","Viktor|Hangisi benim, Thor?":"[mocking] ","Viktor|İki tanrı da yetmez Viktor'a!":"[furious] ","Umay|Üç laleden tuttuğun ateş hâlâ elinde. Geri ver!":"[shouting] ","Viktor|Senin gibi binlercesini söndürdüm!":"[wrathful] ",
"Odin|Gücüm artık senin.":"[elderly king, deep warm baritone, solemn, rising in strength] ","Odin|Gök seni seçti. Kalk!":"[elderly king, deep booming baritone, thundering from the sky, commanding] ",
"Thor|Baba... gücüm yetmiyor.":"[exhausted, broken, almost whispering] ","Thor|Bitti.":"[exhales] ","Umay|Thor!":"[desperate shout, calling his name] ","Umay|Yerine geç Thor!":"[urgent, shouting] ","Umay|Güneş kararıyor, Thor!":"[alarmed] ","Umay|Thor... arkanda! Göğün Gözü'nü içine çekiyor!":"[horrified, shouting] ",
"Viktor|Kendi yıldızımın külüyle gömerim sizi!":"[furious] ","Viktor|Hayır... senin elinle... değil...":"[dying] ","Viktor|Zırhım... çatladı mı?":"[stunned] ","Viktor|Sıcaklığı... hatırlamak istemiştim.":"[dying] ","Viktor|Diz çökün.":"[cold] ",
"Umay|Alçalıyor. Yağmurun içinden vur!":"[urgent] ","Umay|Son lale. Kökünü kopar!":"[shouting] ","Umay|Işığını geri yedi, yanıyor. Alçalıyor!":"[excited] ","Thor|Umay. Bütün göğü indir.":"[resolute] ","Thor|Viktor! Şimdi sıra bende.":"[roaring with power] ","Thor|Tuttum.":"[softly, relieved] ","Umay|Işığını tanıyorum...":"[whispers, moved] ","Umay|Geç kaldın.":"[tearful, smiling] ","Umay|Söz vermiştin.":"[tearful] "}
BAG={'Thor':{'vur':['[short sharp effort grunt] Hah!','[short exertion] Hyah!','[quick effort grunt] Rrgh!','[sharp exhale, striking] Huh!','[grunts] Ngh!'],'agir':['[roaring with effort] Raaagh!','[war cry] Haaaah!','[straining, then shouting] Hnn-RAAH!'],'gok':['[shouting to the sky] Lightning, to me!','[roaring] Hear me, storm!','[war cry] Sky, answer me!'],'firlat':['[effort grunt while throwing] Hngh-HAH!','[shouting] Fly!'],'aci':['[pained grunt] Ugh!','[winded] Hngh!','[hurt] Agh!'],'aciB':['[cries out in pain] Aaargh!','[knocked down, groaning] Urgh...'],'olum':['[long dying groan] Aaah... no...'],'inis':['[roaring war cry] RAAAAAGH!']},
'Viktor':{'saldir':['[snarling] Break!','[shouting] Fall!','[sneering] Pathetic.'],'buyu':['[dark] Burn!','[commanding] Kneel!','[cruel laugh] Ha ha ha...'],'aci':['[pained growl] Grrah!','[gasp] Agh!'],'ofke':['[furious roar] ENOUGH!','[enraged] You dare?!'],'olum':['[long scream] Aaaaaah...']}}
EFEKT={ # ad: tarif, süre, çeşit, hedef düzey (dB, tepe rms), döngü
'thunder':('Massive close lightning strike, razor sharp crack followed by deep rolling thunder, cinematic',4,3,-13),'crack':('Short electric spark crackle, high voltage arc snap, dry',.7,4,-18),'hitBig':('Huge war hammer smashing heavy metal armor, deep crunchy impact with metallic ring, cinematic, close',1.3,3,-13),'hit':('War hammer striking a thick metal plate, punchy dry impact',.7,4,-16),
'sapla':('Heavy hammer embedding into a metal robot body, crunch and short metal groan',1,2,-14),'sok':('Hammer ripped out of metal, scraping screech and electric snap',.8,2,-16),'catch':('Heavy metal hammer slapping firmly into a leather gloved hand, solid catch, dry',.6,3,-15),'throw':('Heavy hammer thrown, powerful deep whoosh cutting the air',.8,2,-17),'recall':('Magical hammer called back, rising electric whoosh',.9,2,-19),'parry':('Magical energy shield perfect deflect, bright metallic ring with deep bass thump',1.5,2,-13),'block':('Heavy blow blocked by a crackling lightning energy shield, thud and electric fizz',.8,3,-16),'darbe':('Energy shield bash impact, deep boom with electric burst',1.2,2,-13),'break':('Heavy metal armor plate shattering into pieces, crunchy',1.4,2,-15),'clang':('Weapon clanging off thick metal armor, dry',.7,3,-18),
'whoosh':('Fast heavy hammer swing whoosh, dry',.5,4,-21),'whooshBig':('Huge slow hammer swing, deep powerful whoosh',.8,3,-18),'slam':('Superhero hammer ground slam, earth shattering impact, rocks cracking',2,3,-12),'impact':('Heavy body impact on stone ground, deep boom with debris',1.5,3,-14),'stomp':('Giant robot footstep, heavy metal stomp on stone, deep',.8,4,-17),'servo':('Large hydraulic robot servo movement',.8,3,-22),'roar':('Giant robot mechanical roar, servo growl, menacing',2.2,2,-15),'down':('Giant robot powering down, staggering, metal groaning',1.6,2,-17),'death':('Giant robot dying, electronic screech and collapsing metal',2,2,-16),'fall':('Heavy metal chunk falling on stone, clunk',.8,3,-18),
'beamCharge':('Giant laser cannon charging up, rising menacing energy whine',1.6,1,-17),'beamHit':('Colossal laser beam slamming into an energy shield, massive sustained blast',2.6,2,-12),'beamBack':('Reflected energy beam surging back upward, rising roar then blast',2.2,1,-13),'shot':('Heavy plasma bolt fired, short',.6,3,-19),'mortar':('Heavy plasma mortar launch, deep thump',.9,2,-16),'boom':('Robot exploding, metal debris blast, punchy',1.9,3,-13),'boomBig':('Colossal cinematic explosion, long rumbling tail, falling debris',4,2,-11),
'hex':('Dark sorcery projectile cast, eerie green magic burst',1,3,-17),'vanish':('Dark magic teleport, smoky implosion whoosh',1,2,-18),'well':('Dark magic gravity well opening, deep warping hum',3,1,-16),'orb':('Small magic orb launched, airy pulse',.6,2,-22),'laugh':('Deep evil sorcerer laugh echoing inside a metal helmet, short',1.6,3,-18),'horn':('Ancient colossal war horn blowing across a battlefield, ominous, single note',3.2,1,-15),'gong':('Enormous ancient bronze gong strike, deep, long decay',4,1,-15),
'charge':('Lightning energy building up in a hammer, rising electric crackle',.9,2,-20),'ready':('Magical weapon fully charged, short resonant electric chime with bass',.9,1,-19),'shieldUp':('Lightning energy dome shield activating, electric whoosh and hum',.8,2,-18),'dash':('Quick lightning dash, electric swoosh',.5,3,-20),'fly':('Hero taking off into flight, powerful air burst',1.2,2,-17),'land':('Boots landing on stone, armored',.5,2,-21),'step':('Single leather boot footstep on salt and gravel',.5,5,-27),'hurt':('Heavy blow landing on an armored warrior, body thud',.7,3,-16),'gale':('Lightning tornado roaring, violent wind vortex',5.5,1,-14),'rumble':('Deep earth tremor rumble, ground shaking',4,1,-14),'rise':('Huge energy riser building tension, sub bass and wind',2,1,-16),'chirp':('Small robotic bird drone screech, metallic',.6,2,-21),
'karga':('Single large raven croaking once, close, deep, dry, no background',1.2,4,-17),'kanat':('Large raven wings flapping three slow beats, close, feathers, dry',1.4,3,-20),'kon':('Large raven landing on stone, claws ticking, wings folding',.9,2,-22),'run':('Ancient runes igniting one after another in a circle, deep magical hum with fire crackle',3.2,1,-17),'goz':('Gigantic divine eye opening in storm clouds, immense low groaning whoosh, awe inspiring, sub bass',4,1,-13),'kutsal':('Titanic golden lightning column striking and pouring down continuously, divine power, choir-like resonance, sub bass',5,1,-11),'emis':('Birds of light dissolving into lightning and rushing inward, reversed whoosh ending in a deep pulse',1.6,1,-15),'nabiz':('Single deep godly heartbeat pulse with golden energy resonance',1.4,1,-15)}
DONGU={'beam':('Sustained giant laser beam roar, constant, powerful, seamless',6,-16),'arc':('Continuous crackling electric arcs around a body, seamless',6,-22),'rain':('Steady rain on stone, seamless ambience',8,-26),'wind':('Cold desolate mountain wind, seamless ambience',10,-24),'lava':('Bubbling molten lava field, deep, seamless ambience',8,-24),'void':('Dark otherworldly void drone, low, seamless ambience',10,-22),'dönüş':('Heavy hammer spinning fast through the air, rhythmic whooshing with electric buzz, seamless',4,-20),'kubbe':('Powerful electric energy dome humming with crackling lightning, seamless',6,-21)}
YASAK='instrumental only, no vocals with words, no lyrics, original composition'
MUZIK={ # ad: (tarif, ms)
'menu':('Majestic melancholic nordic orchestral theme in D minor, solo nyckelharpa and low cello melody, distant male choir ahs, slow war drum, wide cinematic, seamless loop',60000),'calm':('Quiet desolate cinematic ambience in D minor, low strings drone, sparse kantele plucks, distant wind-like choir pads, seamless loop',60000),'tense':('Tense cinematic underscore in D minor, pulsing low strings ostinato, muted taiko, dissonant brass swells, seamless loop',60000),
'fight':('Driving epic battle music in D minor, 112 bpm, war drums, tagelharpa riffs, low brass, aggressive strings, seamless loop',75000),'fight2':('Intense epic battle music in D minor, 124 bpm, thunderous taiko, choir stabs, soaring brass, distorted low strings, seamless loop',75000),'clash':('Relentless climax build in D minor, 132 bpm, colossal drums, male choir chanting ah, rising brass, extreme tension, seamless loop',50000),
'boss':('Dark epic boss battle music in C minor, 124 bpm, pipe organ, menacing low male choir, heavy drums, sinister strings, seamless loop',90000),'boss3':('Ferocious final boss battle music in C minor, 142 bpm, full orchestra, demonic choir, pipe organ, crushing drums and distorted bass, seamless loop',90000),'boss4':('Triumphant yet desperate final battle in D minor turning heroic, 140 bpm, golden brass fanfares, huge male choir, thunder drums, blazing strings, seamless loop',90000),
'win':('Warm emotional orchestral finale in D major, gentle strings, solo violin, hopeful horns, soft choir, bittersweet reunion',75000),'son':('Dark majestic coronation of a tyrant god, slow processional in C minor, pipe organ, deep choir, funeral drums, cold and grand',90000)}
def h(s): return hashlib.sha1(s.encode()).hexdigest()[:16]
def isler(tur=None):
    L=[];R=json.load(open(KOK+'/tools/replik.json',encoding='utf8'))
    for k,en in R.items():
        w=k.split('|')[0]
        if w in SES: L.append(dict(t='v',k=k,y=f'/text-to-speech/{(YEDEK[w] if k in YEDEKLI else SES[w])[0]}?output_format=mp3_44100_128',g={'text':OZEL.get(k,YON.get(w,''))+en,'model_id':'eleven_v3','voice_settings':{'stability':SES[w][1]}},en=en))
    for w in BAG:
        for k in BAG[w]:
            for x in BAG[w][k]: L.append(dict(t='b',k=w+'|'+k,y=f'/text-to-speech/{SES[w][0]}?output_format=mp3_44100_128',g={'text':x,'model_id':'eleven_v3','voice_settings':{'stability':0.0}}))
    for k,e in EFEKT.items():
        for i in range(e[2]): L.append(dict(t='f',k=k,i=i,db=e[3],y='/sound-generation?output_format=mp3_44100_128',g={'text':e[0],'duration_seconds':e[1],'prompt_influence':.5}))
    for k,e in DONGU.items(): L.append(dict(t='f',k='~'+k,i=0,db=e[2],lp=1,y='/sound-generation?output_format=mp3_44100_128',g={'text':e[0],'duration_seconds':e[1],'prompt_influence':.5,'loop':True}))
    for k,e in MUZIK.items(): L.append(dict(t='m',k=k,y='/music?output_format=mp3_44100_128',g={'prompt':e[0]+'. '+YASAK,'music_length_ms':e[1]}))
    for j in L: j['o']=f"{ON}/{j['t']}_{h(j['y']+json.dumps(j['g'],sort_keys=True)+str(j.get('i',0)))}.mp3"
    return [j for j in L if not tur or j['t'] in tur]
def iste(j):
    r=subprocess.run(['curl','-s','-m','280' if j['t']=='m' else '90','-D',j['o']+'.h','-o',j['o']+'.p','-w','%{http_code} %{content_type}','-X','POST',API+j['y'],'-H','content-type: application/json','--data-binary','@-'],input=json.dumps(j['g']).encode(),capture_output=True).stdout.decode()
    if not r.startswith('200 audio'):
        m=open(j['o']+'.p','rb').read()[:240].decode('utf8','replace') if os.path.exists(j['o']+'.p') else '';return f"{j['k']}: {r} {m}"
    os.rename(j['o']+'.p',j['o']);return None
def uret(tur,n):
    os.makedirs(ON,exist_ok=True);L=[j for j in isler(tur) if not os.path.exists(j['o'])][:n];E=[]
    with cf.ThreadPoolExecutor(2) as ex:
        for e in ex.map(iste,L):
            if e: E.append(e)
    print('üretilen',len(L)-len(E),'/',len(L),'hata',len(E));[print('  ',e) for e in E[:5]]
def sade(s): return re.sub(r'[^a-z ]','',re.sub(r'\[[^\]]*\]','',s.lower())).split()
def dinle():
    import difflib;D=ON+'/dinlendi.json';d=json.load(open(D)) if os.path.exists(D) else {}
    def bir(j):
        if not os.path.exists(j['o']) or d.get(j['o']): return None
        r=subprocess.run(['curl','-s','-m','60','-X','POST',API+'/speech-to-text','--form-string','model_id=scribe_v1','--form-string','language_code=en','-F','file=@'+j['o']],capture_output=True).stdout
        try: t=json.loads(r)['text']
        except Exception: return (j,None,0)
        a,b=sade(j['en']),sade(t);return (j,t,difflib.SequenceMatcher(None,' '.join(a),' '.join(b)).ratio())
    K=0
    with cf.ThreadPoolExecutor(4) as ex:
        for x in ex.map(bir,isler('v')):
            if not x: continue
            j,t,s=x
            if t is None: print('  dinlenemedi',j['k']);continue
            if s<.80: K+=1;print(f"  {s:.2f} {j['k']} | istenen: {j['en']} | duyulan: {t}")
            if s>=.80: d[j['o']]=round(s,2)
    json.dump(d,open(D,'w'));print('tamam',len(d),'şüpheli',K)
def oku(f,ch=1): b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(ch),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;x=np.frombuffer(b,np.float32).copy();return x.reshape(-1,ch).T if ch>1 else x
def yaz(x,br,f=None):
    ch=1 if x.ndim==1 else x.shape[0];d=(x if ch==1 else x.T).astype(np.float32).tobytes();a=['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',br,'-f','mp3',f or '-'];return subprocess.run(a,input=d,capture_output=True).stdout
def zarf(x,w=256): n=len(x)//w;return np.sqrt(np.mean(x[:n*w].reshape(n,w)**2,1)+1e-12)
def kirp(x,once=.004,esik=.045,sus=.02):
    e=zarf(x);p=e.max();i=int(np.argmax(e>p*esik));a=max(0,int(i*256-once*SR));s=np.nonzero(e>p*sus)[0][-1];b=min(len(x),(s+3)*256);y=x[a:b].copy();n=int(.003*SR);y[:n]*=np.linspace(0,1,n);m=min(len(y)//4,int(.06*SR));y[-m:]*=np.linspace(1,0,m)**1.5;return y
VURUS={'thunder','crack','hitBig','hit','sapla','sok','catch','parry','block','darbe','break','clang','slam','impact','stomp','fall','beamHit','shot','mortar','boom','boomBig','hurt','land','step','chirp','gong','kon'}
def vurus(x): # patlama anı başa alınır: ses vuruşla aynı karede duyulsun
    e=zarf(x,64);a=max(0,int(np.argmax(e>e.max()*.35))*64-int(.005*SR));y=x[a:].copy();n=int(.002*SR);y[:n]*=np.linspace(0,1,n);return y
def kes(x,sn): n=int(sn*SR);y=x[:n].copy();m=min(len(y)//3,int(.12*SR));y[-m:]*=np.linspace(1,0,m)**1.5;return y
def sikis(x,en=.55): # cümle içindeki uzun susuşlar kısaltılır
    w=441;e=np.sqrt(np.convolve(zarf(x,w)**2,np.ones(5)/5,'same'));q=e<e.max()*.035;L=[];a=0;i=0;n=len(q)
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]: j+=1
            if (j-i)*w/SR>en and i>0 and j<n: h=int(en*SR/2);L.append(x[a:i*w+h]);a=j*w-h
            i=j
        else: i+=1
    L.append(x[a:]);y=L[0]
    for z in L[1:]: k=220;f=np.linspace(0,1,k);y=np.concatenate([y[:-k],y[-k:]*(1-f)+z[:k]*f,z[k:]])
    return y
def duzey(x,db,tepe=.97):
    e=zarf(x,1024);r=np.sqrt(np.mean(np.sort(e)[-max(1,len(e)//4):]**2));g=10**(db/20)/r;y=x*g;m=np.abs(y).max()
    if m>tepe: y=np.tanh(y/tepe*1.0)*tepe if m<tepe*2.2 else np.tanh(y*(2.2/m))*tepe
    return y
def gur(x):
    """Odin: göğün ötesinden. Alt oktav gövde, dağ yankıları ve uzun salon."""
    from scipy.signal import butter,sosfilt,fftconvolve
    def pes(y,k): r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*k)},aresample={SR},atempo={1/k:.5f}','-f','f32le','-ac','1','-ar',str(SR),'-'],input=y.astype(np.float32).tobytes(),capture_output=True).stdout;return np.frombuffer(r,np.float32)
    x=pes(x,.955);alt=pes(x,.5);n=len(x)+int(SR*4.6);g=np.zeros(n);g[:len(x)]=x;a=np.zeros(n);a[:min(n,len(alt))]=alt[:n];lp=lambda y,f:sosfilt(butter(2,f,fs=SR,output='sos'),y);hp=lambda y,f:sosfilt(butter(2,f,'high',fs=SR,output='sos'),y)
    kuru=lp(g,5600)*.86+lp(a,360)*.38;rs=np.random.default_rng(7);t=np.arange(int(SR*4.2))/SR;out=[]
    for c in (0,1):
        ir=rs.standard_normal(len(t))*np.exp(-t*1.55)*np.minimum(1,t/.09);ir=lp(ir,3000)*.6+lp(rs.standard_normal(len(t))*np.exp(-t*1.1),700)*.9;ir/=np.sqrt(np.sum(ir**2));w=fftconvolve(hp(kuru,90),ir)[:n]*.62
        for d,k,f in ((.29,.34,2600),(.55,.24,1900),(.93,.17,1300),(1.42,.11,900)):
            s=int((d+(.017 if c else 0))*SR);q=lp(kuru,f);w[s:]+=q[:n-s]*k
        out.append(kuru*.78+w)
    y=np.array(out);e=zarf(y.mean(0));s=np.nonzero(e>e.max()*.012)[0][-1];y=y[:,:(s+2)*256];m=int(.5*SR);y[:,-m:]*=np.linspace(1,0,m)**2;return y/np.abs(y).max()*.93
def maske(x):
    """Viktor: demir maskenin içinden, %7 daha kalın, kısa madeni yankıyla."""
    k=.93;r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*k)},aresample={SR},atempo={1/k:.5f}','-f','f32le','-ac','1','-ar',str(SR),'-'],input=x.astype(np.float32).tobytes(),capture_output=True).stdout;y=np.frombuffer(r,np.float32).copy()
    for ms,k in((3.1,.20),(5.3,.13),(8.9,.08)): d=int(ms*SR/1000);z=np.zeros_like(y);z[d:]=y[:-d];y=y+z*k
    F=np.fft.rfft(y);f=np.fft.rfftfreq(len(y),1/SR);F*=1+.55*np.exp(-((f-150)/70)**2)+.35*np.exp(-((f-1150)/260)**2)-.25*np.exp(-((f-420)/120)**2);return np.fft.irfft(F,len(y)).astype(np.float32)
TK=2048
def tini(x): # uzun dönem tayf zarfı (dB), yumuşatılmış
    S=[np.abs(np.fft.rfft(x[i:i+TK]*np.hanning(TK)))**2 for i in range(0,len(x)-TK,TK//2) if np.sqrt(np.mean(x[i:i+TK]**2))>.02]
    if not S: return None
    d=10*np.log10(np.mean(S,0)+1e-9);f=np.fft.rfftfreq(TK,1/SR);g=np.geomspace(80,12000,40);return np.array([d[(f>a/1.25)&(f<a*1.25)].mean() for a in g])
_tn={}
def benzet(x,w): # yedek ses: perdeyi çek, tınıyı kişinin ortalamasına yaklaştır
    k=YEDEK[w][1];r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*k)},aresample={SR},atempo={1/k:.5f}','-f','f32le','-ac','1','-ar',str(SR),'-'],input=x.astype(np.float32).tobytes(),capture_output=True).stdout;y=np.frombuffer(r,np.float32).copy();y=y/max(1e-6,np.abs(y).max())*.8
    if w not in _tn: _tn[w]=np.mean([t for t in (tini(v/np.abs(v).max()*.8) for v in (oku(j['o']) for j in [j for j in isler('v') if j['k'].startswith(w+'|') and j['k'] not in YEDEKLI and os.path.exists(j['o'])][:14])) if t is not None],0)
    t=tini(y)
    if t is None: return y
    d=_tn[w]-t;d=np.clip(np.convolve(np.pad(d-np.median(d),2,'edge'),np.ones(5)/5,'valid'),-9,9);F=np.fft.rfft(y);f=np.fft.rfftfreq(len(y),1/SR);return np.fft.irfft(F*10**(np.interp(np.log(np.maximum(f,20)),np.log(np.geomspace(80,12000,40)),d)/20),len(y)).astype(np.float32)
def paketle():
    P={'v':{},'b':{},'f':{}};n=0;os.makedirs(KOK+'/data/muzik',exist_ok=True)
    def bir(j):
        if not os.path.exists(j['o']): return None
        if j['t']=='m': yaz(oku(j['o'],2)*.9,'96k',f"{KOK}/data/muzik/{j['k']}.mp3");return (j,None)
        x=oku(j['o'])
        if j['k'] in YEDEKLI and j['t']=='v': x=benzet(x,j['k'].split('|')[0])
        if j['t']=='v': x=sikis(x)
        if j.get('lp'): y=duzey(x,j['db']);return (j,[base64.b64encode(yaz(y,'64k')).decode(),round(len(y)/SR,3)])
        if j['t']=='v' and j['k'].startswith('Odin'): y=gur(kirp(x));k=len(kirp(x))/SR;return (j,[base64.b64encode(yaz(y,'112k')).decode(),round(k,2)])
        if j['t'] in 'vb' and j['k'].startswith('Viktor'): x=maske(x)
        z=kirp(x,.012 if j['t']=='v' else .003)
        if j['t']=='f' and j['k'] in VURUS: z=vurus(z)
        if j['t']=='b': z=kes(vurus(z),{'vur':.75,'aci':1.0}.get(j['k'].split('|')[1],4))
        y=duzey(z,{'v':-15,'b':-14}.get(j['t'],j.get('db',-16)));return (j,[base64.b64encode(yaz(y,'64k' if j['t']!='f' else '80k')).decode(),round(len(y)/SR,2)])
    with cf.ThreadPoolExecutor(4) as ex:
        for r in ex.map(bir,isler()):
            if not r: continue
            j,e=r;n+=1
            if e is None: continue
            if j['t']=='v': P['v'][j['k']]=e
            else: P[j['t']].setdefault(j['k'],[]).append(e)
    s=json.dumps(P,ensure_ascii=False,separators=(',',':')) if n else '{}';open(KOK+'/data/ses.json','w',encoding='utf8').write(s);print('kayıt',n,'v',len(P['v']),'b',sum(map(len,P['b'].values())),'f',sum(map(len,P['f'].values())),f'{len(s)/1e6:.2f} MB')
def kontrol():
    s='\n'.join(open(f'{KOK}/js/{f}.js',encoding='utf8').read() for f in('story','odin','ending','allies','ara'));AD={'U':'Umay','B':'Thor','Z':'Viktor','O':'Odin','H':'Heimdall','Y':'Tyr','L_':'Loki','F_':'Freya'};R=json.load(open(KOK+'/tools/replik.json',encoding='utf8'));L=[]
    for m in re.finditer(r"(?:\[|say\(|talk\()\s*(?:[\d.]+\s*,\s*)?(U|B|Z|O|H|Y|L_|F_|N\.\w+|'[A-ZÇĞİÖŞÜ][^']*')\s*,\s*'((?:\\'|[^'])*)'",s):
        w=AD.get(m[1]) or(m[1][2].upper()+m[1][3:] if m[1][1]=='.' else m[1][1:-1]);t=m[2].replace("\\'","'")
        if w in SES and t[:1]!='!' and re.search(r'[.!?]$',t): L.append(w+'|'+t)
    for m in re.findall(r"agci\(G, s, [\w.]+, \[(.*?)\], \d+\)",s): L+=['Loki|'+q.replace("\\'","'") for q in re.findall(r"'((?:\\'|[^'])*)'",m)]
    T=re.search(r'const TEACH = \{.*',s)
    if T: L+=['Umay|'+q.replace("\\'","'") for q in re.findall(r"'((?:\\'|[^'])*)'",T[0]) if re.search(r'[.!?]$',q) and ' ' in q]
    y=[k for k in dict.fromkeys(L) if k not in R];f=[k for k in R if k not in L];print('replik',len(set(L)),'çevirisiz',len(y),'kullanılmayan',len(f));[print('  -',k) for k in y];[print('  +',k) for k in f]
if __name__!='__main__': raise SystemExit
a=sys.argv[1:] or ['kontrol']
{'kontrol':kontrol,'dinle':dinle,'paketle':paketle,'uret':lambda:uret(a[1] if len(a)>1 else None,int(a[2]) if len(a)>2 else 10**6)}[a[0]]()
