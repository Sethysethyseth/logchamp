import sys,glob,pickle,json,time,sherpa_onnx as so
name,which=sys.argv[1:]; items,clips=pickle.load(open(f'two/{which}.pkl','rb')); R=so.OfflineRecognizer; g=lambda p:sorted(glob.glob(p))[0]
def wh(n): d=f'm/sherpa-onnx-whisper-{n}/'; return R.from_whisper(d+n+'-encoder.int8.onnx',d+n+'-decoder.int8.onnx',d+n+'-tokens.txt',num_threads=2)
def pk(): d=g('m/*parakeet*/'); return R.from_transducer(encoder=g(d+'encoder*'),decoder=g(d+'decoder*'),joiner=g(d+'joiner*'),tokens=d+'tokens.txt',model_type='nemo_transducer',num_threads=2)
def mb(): d='m/sherpa-onnx-moonshine-base-en-int8/'; return R.from_moonshine(d+'preprocess.onnx',d+'encode.int8.onnx',d+'uncached_decode.int8.onnx',d+'cached_decode.int8.onnx',d+'tokens.txt',num_threads=2)
r={'base':lambda:wh('base.en'),'small':lambda:wh('small.en'),'parakeet':pk,'moon':mb}[name](); out=[]; t=time.time()
for i,snr,y in clips:
    s=r.create_stream(); s.accept_waveform(16000,y); r.decode_stream(s); out.append(dict(i=i,snr=snr,text=s.result.text))
json.dump(dict(items=items,out=out,sec=(time.time()-t)/len(clips)),open(f'two/{name}-{which}.json','w')); print(name,which,round((time.time()-t)/len(clips),2))
