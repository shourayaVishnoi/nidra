import json,subprocess,numpy as np,soundfile as sf,os
from kokoro_onnx import Kokoro
from guides import G
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin');os.makedirs('out',exist_ok=True);man={}
def trim(a,sr):
    e=np.convolve(np.abs(a),np.ones(480)/480,'same');w=np.where(e>.006)[0];i=max(0,w[0]-int(.04*sr));j=min(len(a),w[-1]+int(.18*sr));a=a[i:j].copy();n=int(.02*sr);a[:n]*=np.linspace(0,1,n);m=int(.12*sr);a[-m:]*=np.linspace(1,0,m);return a
for (id,l),(title,lines) in G.items():
    buf=[];cues=[];p=0;wps=[]
    for s,q in lines:
        a,sr=k.create(s,voice='af_heart' if l=='en' else 'hf_alpha',speed=.68 if l=='en' else .76,lang='en-us' if l=='en' else 'hi');a=trim(a,sr);wps.append(len(s.split())/(len(a)/sr))
        a=a*(10**(-21/20)/np.sqrt(np.mean(a**2)+1e-9));a=np.tanh(a*1.1)/1.1;g=np.zeros(int(.3*sr));cues.append([round(p/sr,3),round(len(a)/sr,3),q,s]);buf+=[a,g];p+=len(a)+len(g)
    x=np.concatenate(buf).astype('f4');f=f'out/{id}-{l}';sf.write(f+'.wav',x,sr)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f+'.wav','-af','highpass=f=70,equalizer=f=200:t=q:w=1:g=1.5,equalizer=f=6500:t=q:w=.8:g=-3','-ar','24000','-ac','1','-b:a','48k',f+'.mp3'],check=True)
    tot=sum(c[1]+c[2] for c in cues);man[f'{id}-{l}']={'t':title,'c':cues};print(id,l,'speech %.0fs'%(p/sr),'session %.1f min'%(tot/60),'%dKB'%(os.path.getsize(f+'.mp3')/1024),'words/s %.2f..%.2f'%(min(wps),max(wps)),'peak %.2f'%abs(x).max())
json.dump(man,open('out/man.json','w'),ensure_ascii=False)
