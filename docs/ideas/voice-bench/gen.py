# Two sets of made-up but realistic sets: dev (to tune on) and test (opened once).
import os,sys,glob,pickle,random,numpy as np,sherpa_onnx as so
os.makedirs('two',exist_ok=True); which=sys.argv[1]; seed={'dev':11,'test':97}[which]; R=random.Random(seed); rng=np.random.default_rng(seed)
VOICES={'dev':[3,40,111,300,555,700],'test':[17,88,222,450,640,801,870]}[which]
LIFTS={'deadlift':(225,500),'bench press':(95,315),'squat':(135,455),'incline dumbbell press':(30,110),'lat pulldown':(80,220),'romanian deadlift':(135,365),'overhead press':(65,185),'leg extension':(70,250),'hammer curl':(20,65),'barbell row':(95,275),'leg press':(180,700),'cable fly':(15,70),'face pull':(20,90),'pull up':(10,90),'calf raise':(90,300)}
O='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); T='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def two(n): return O[n] if n<20 else T[n//10]+(' '+O[n%10] if n%10 else '')
def say(w):
    i=int(w); half=w!=i
    if i<100: s=two(i)
    else:
        h,r=divmod(i,100)
        if r==0: s=O[h]+' hundred'
        elif r<10: s=O[h]+' oh '+O[r]
        else: s=R.choices([O[h]+' '+two(r),O[h]+' hundred '+two(r),O[h]+' hundred and '+two(r)],[8,1,1])[0]
    return s+(' point five' if half else '')
items=[]
for _ in range(100):
    day=R.sample(list(LIFTS),6); lift=R.choice(day); lo,hi=LIFTS[lift]; small=hi<=110
    last=round(R.uniform(lo,hi)/5)*5; w=max(5,last+R.choice([0,0,0,0,5,5,10,-5,-10,-20,2.5,15])); lr=R.randint(3,15); r=max(1,lr+R.choice([0,0,1,-1,2,-2,-3,3])); e=R.choice([None,None,6,7,7.5,8,8.5,9,9.5,10])
    named=R.random()<.45; f=R.random()
    s=(lift+R.choice([' ',', ']) if named else '')+say(w)+R.choice(['','','',' pounds'])
    if f<.3 : s+=', '+two(r)+(', '+say(e) if e else '')
    else: s+=R.choice([' for ',' for ',' times ',' by '])+two(r)+R.choice(['','',' reps'])+((R.choice([' R P E ',', R P E ',' at '])+say(e)) if e else '')
    items.append(dict(say=s,lift=lift if named else None,on=lift,today=day,w=w,r=r,e=e,last=last,lastReps=lr,sid=R.choice(VOICES),speed=R.uniform(.95,1.3)))
d=glob.glob('m/vits*/')[0]
tts=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(vits=so.OfflineTtsVitsModelConfig(model=glob.glob(d+'*.onnx')[0],tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data'),num_threads=4)))
def gym(n):
    w=np.fft.rfft(rng.standard_normal(n)); f=np.fft.rfftfreq(n,1/16000); w/=np.sqrt(np.maximum(f,60)); x=np.fft.irfft(w,n); x/=x.std(); t=np.arange(n)/16000
    x+=0.8*np.sin(2*np.pi*70*t)*(np.sin(2*np.pi*2.1*t)>0.6)
    for _ in range(2):
        p=rng.integers(0,n-2000); k=np.arange(min(4000,n-p))/16000; x[p:p+len(k)]+=6*np.exp(-k*25)*np.sin(2*np.pi*rng.integers(900,2600)*k)
    return x/x.std()
clips=[]
for i,p in enumerate(items):
    a=tts.generate(p['say'],sid=p['sid'],speed=p['speed']); s=np.array(a.samples); n=int(len(s)*16000/a.sample_rate); x=np.interp(np.linspace(0,len(s)-1,n),np.arange(len(s)),s)
    x=np.concatenate([np.zeros(12000),x,np.zeros(16000)]); x*=.1/np.sqrt((x**2).mean())
    for snr in (32,10,3):
        y=x+gym(len(x))*.1*10**(-snr/20); clips.append((i,snr,(y/max(1,abs(y).max())).astype(np.float32)))
pickle.dump((items,clips),open(f'two/{which}.pkl','wb')); print(which,len(clips)); 
if which=='dev': print('\n'.join(p['say'] for p in items[:8]))
