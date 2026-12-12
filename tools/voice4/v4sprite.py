import json,os,subprocess,numpy as np,soundfile as sf,hashlib,sys
CL=sys.argv[1];OUT='/home/claude/site/audio/v4';os.makedirs(OUT,exist_ok=True)
pages=json.load(open('/home/claude/work/v4_pages.json'))
def trim(x,sr):
    a=np.abs(x);thr=max(a.max()*0.02,1e-4);idx=np.where(a>thr)[0]
    if not len(idx):return x
    s=max(idx[0]-int(.04*sr),0);e=min(idx[-1]+int(.08*sr),len(x));return x[s:e]
miss=[]
for page,keys in pages.items():
    parts=[];mp={};sr0=None;pos=0.0
    gap=None
    for k in keys:
        p=f"{CL}/{hashlib.sha1(k.encode()).hexdigest()[:14]}.flac"
        if not os.path.exists(p):miss.append((page,k));continue
        x,sr=sf.read(p,dtype='float32')
        if x.ndim>1:x=x.mean(1)
        if sr0 is None:
            sr0=sr;gap=np.zeros(int(.4*sr),'float32');parts.append(gap);pos=len(gap)/sr
        x=trim(x,sr);parts.append(x);d=len(x)/sr
        mp[k]=[round(pos-.02,3),round(d+.04,3)];pos+=d;parts.append(gap);pos+=len(gap)/sr
    y=np.concatenate(parts);peak=np.abs(y).max();y=y/peak*0.89 if peak>0 else y
    w=f'/tmp/{page}.wav';sf.write(w,y,sr0)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-ac','1','-ar','24000','-b:a','48k',f'{OUT}/{page}.mp3'],check=True)
    json.dump(mp,open(f'{OUT}/{page}.json','w'),ensure_ascii=False,separators=(',',':'))
    print(page,len(mp),'clips',round(pos,1),'s',os.path.getsize(f'{OUT}/{page}.mp3')//1024,'KB sr',sr0)
print('missing',len(miss),miss[:10])
