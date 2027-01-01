"""Rebuild browser inference tables from two public simulated benchmarks."""
import io,json,zipfile,urllib.request,sys
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier,GradientBoostingClassifier,RandomForestRegressor
from sklearn.metrics import average_precision_score,precision_score,recall_score,mean_absolute_error

folder=Path(sys.argv[1] if len(sys.argv)>1 else '.cache')
folder.mkdir(exist_ok=True)
def source(name,url):
    p=folder/name
    if not p.exists():
        urllib.request.urlretrieve(url,p)
    return p

ai=source('ai.zip','https://archive.ics.uci.edu/static/public/601/ai4i+2020+predictive+maintenance+dataset.zip')
with zipfile.ZipFile(ai) as z:
    data=pd.read_csv(io.BytesIO(z.read('ai4i2020.csv')))
X=data.iloc[:,3:8].to_numpy()
y=data['Machine failure'].to_numpy()
assert X.shape==(10000,5)
out={'scores':[],'reference':X[:8000:500].tolist()}
for clf in (RandomForestClassifier(n_estimators=80,max_depth=9,min_samples_leaf=3,random_state=7),GradientBoostingClassifier(n_estimators=80,max_depth=3,random_state=7)):
    clf.fit(X[:8000],y[:8000])
    p=clf.predict_proba(X[8000:])[:,1]
    out['scores'].append([round(float(m),4) for m in [average_precision_score(y[8000:],p),precision_score(y[8000:],p>=.5),recall_score(y[8000:],p>=.5)]])
out['bias']=float(clf._raw_predict_init(X[:1])[0,0])
def serialize(t,i):
    if t.children_left[i]<0:
        return round(float(t.value[i,0,0])*.1,8)
    return [int(t.feature[i]),float(t.threshold[i]),serialize(t,t.children_left[i]),serialize(t,t.children_right[i])]
out['trees']=[serialize(t[0].tree_,0) for t in clf.estimators_]
out['example']=X[8000+np.argmax(p)].tolist()
def read(split):
    return np.loadtxt(source(split+'.txt','https://raw.githubusercontent.com/hankroark/Turbofan-Engine-Degradation/master/CMAPSSData/'+split+'_FD001.txt'))
def features(series,testing=False):
    x=[];y=[]
    for unit in np.unique(series[:,0]):
        rows=series[series[:,0]==unit,5:]
        for end in ([len(rows)] if testing else range(1,len(rows)+1,3)):
            x.append(np.r_[end,rows[max(0,end-15):end].mean(0)])
            y.append(len(rows)-end)
    return x,y
train=read('train')
assert train.shape==(20631,26)
x,target=features(train)
reg=RandomForestRegressor(n_estimators=80,min_samples_leaf=5,random_state=7,n_jobs=2).fit(x,target)
pred=reg.predict(features(read('test'),True)[0])
truth=read('RUL')
assert len(truth)==len(pred)==100
out['engines']=np.c_[pred,truth].round(2).tolist()
out['mae']=round(mean_absolute_error(truth,pred),2)
out['baseline']=round(mean_absolute_error(truth,np.full_like(truth,np.median(target))),2)
Path('bench.js').write_text('const benchmark='+json.dumps(out,separators=(',',':'))+';\n')
print(out['scores'],out['mae'],out['baseline'])
