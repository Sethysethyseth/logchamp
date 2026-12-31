import sherpa_onnx as so, numpy as np, json, time, glob, sys
M='m/'
# (spoken, exercise or None, weight, reps, rpe, last weight on that lift)
P=[("deadlift three fifteen for two R P E eight","deadlift",315,2,8,305),
("deadlift, three fifteen for two, rpe eight","deadlift",315,2,8,315),
("three fifteen, two, eight",None,315,2,8,315),
("three fifteen for two at eight",None,315,2,8,315),
("bench press one eighty five for eight","bench press",185,8,None,185),
("one eighty five for eight",None,185,8,None,185),
("one eighty five, eight, nine",None,185,8,9,185),
("squat two twenty five for five","squat",225,5,None,225),
("two twenty five for five R P E seven point five",None,225,5,7.5,225),
("two hundred and twenty five pounds for five reps",None,225,5,None,215),
("incline dumbbell press seventy for ten","incline dumbbell press",70,10,None,70),
("seventy for ten",None,70,10,None,70),
("lat pulldown one forty for twelve","lat pulldown",140,12,None,140),
("one thirty five for fifteen",None,135,15,None,135),
("romanian deadlift two seventy five for six","romanian deadlift",275,6,None,265),
("overhead press one fifteen for four","overhead press",115,4,None,115),
("one fifteen for four",None,115,4,None,115),
("leg extension one fifty for ten R P E nine","leg extension",150,10,9,150),
("hammer curl thirty five for eleven","hammer curl",35,11,None,35),
("four oh five for one R P E ten",None,405,1,10,405),
("ninety five for twenty",None,95,20,None,95),
("sixty two point five for nine",None,62.5,9,None,60)]
if sys.argv[1]!='make':
    import pickle; clips=pickle.load(open('clips.pkl','rb'))
else:
    tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=glob.glob(M+'vits*/*.onnx')[0],tokens=glob.glob(M+'vits*/tokens.txt')[0],data_dir=glob.glob(M+'vits*/espeak-ng-data')[0]),num_threads=4)))
    def rs(x,a,b=16000):
        n=int(len(x)*b/a); return np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x).astype(np.float32)
    rng=np.random.default_rng(1)
    def gym(n):
        w=np.fft.rfft(rng.standard_normal(n)); f=np.fft.rfftfreq(n,1/16000); w/=np.sqrt(np.maximum(f,60)); x=np.fft.irfft(w,n); x/=x.std()
        t=np.arange(n)/16000; x+=0.8*np.sin(2*np.pi*70*t)*(np.sin(2*np.pi*2.1*t)>0.6)
        for _ in range(2):
            p=rng.integers(0,n-2000); k=np.arange(min(4000,n-p))/16000; x[p:p+len(k)]+=6*np.exp(-k*25)*np.sin(2*np.pi*rng.integers(900,2600)*k)
        return (x/x.std()).astype(np.float32)
    clips=[]
    for sid in (3,40,111,300):
        for i,p in enumerate(P):
            a=tts.generate(p[0],sid=sid,speed=1.1); x=rs(np.array(a.samples),a.sample_rate); x=np.concatenate([np.zeros(12000,np.float32),x,np.zeros(16000,np.float32)]); x*=0.1/max(1e-6,np.sqrt((x**2).mean()))
            for snr in (None,10,3):
                y=x+gym(len(x))*0.1*10**(-32/20) if snr is None else x+gym(len(x))*0.1*10**(-snr/20)
                clips.append((i,sid,snr,(y/max(1,abs(y).max())).astype(np.float32)))
if sys.argv[1]=='make':
    import pickle; pickle.dump(clips,open('clips.pkl','wb')); print('clips',len(clips)); sys.exit()
R=so.OfflineRecognizer; m=M+'sherpa-onnx-moonshine-tiny-en-int8/'; z=M+'sherpa-onnx-streaming-zipformer-en-20M-2023-02-17/'
def wh(n): d=f'{M}sherpa-onnx-whisper-{n}/'; return R.from_whisper(d+n+'-encoder.int8.onnx',d+n+'-decoder.int8.onnx',d+n+'-tokens.txt',num_threads=2)
def zz():
    g=lambda k:[f for f in glob.glob(z+k+'*int8*')][0]
    return so.OnlineRecognizer.from_transducer(tokens=z+'tokens.txt',encoder=g('encoder'),decoder=g('decoder'),joiner=g('joiner'),num_threads=2)
mb=M+'sherpa-onnx-moonshine-base-en-int8/'
E={'moonshine-base':lambda:R.from_moonshine(mb+'preprocess.onnx',mb+'encode.int8.onnx',mb+'uncached_decode.int8.onnx',mb+'cached_decode.int8.onnx',mb+'tokens.txt',num_threads=2),'moonshine-tiny':lambda:R.from_moonshine(m+'preprocess.onnx',m+'encode.int8.onnx',m+'uncached_decode.int8.onnx',m+'cached_decode.int8.onnx',m+'tokens.txt',num_threads=2),'whisper-tiny.en':lambda:wh('tiny.en'),'whisper-base.en':lambda:wh('base.en'),'zipformer-20M':zz}
name=sys.argv[1]; r=E[name](); out=[]; t0=time.time()
for i,sid,snr,y in clips:
    s=r.create_stream(); s.accept_waveform(16000,y)
    if name=='zipformer-20M':
        s.accept_waveform(16000,np.zeros(8000,np.float32)); s.input_finished()
        while r.is_ready(s): r.decode_stream(s)
        t=r.get_result(s)
    else: r.decode_stream(s); t=s.result.text
    out.append(dict(i=i,sid=sid,snr=snr,text=t))
json.dump(dict(name=name,sec=(time.time()-t0)/len(clips),P=P,out=out),open(name+'.json','w'))
print(name,'avg sec per clip',round((time.time()-t0)/len(clips),3))
