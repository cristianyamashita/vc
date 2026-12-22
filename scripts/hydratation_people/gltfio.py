import json,struct,os,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        d=open(f,'rb').read()
        if d[:4]==b'glTF':
            n=struct.unpack('<I',d[12:16])[0]; s.j=json.loads(d[20:20+n]); s.b=[d[28+n:]]
        else:
            s.j=json.loads(d); s.b=[open(os.path.join(os.path.dirname(f),os.path.basename(b['uri'])),'rb').read() for b in s.j['buffers']]
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; n=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); sz=np.dtype(t).itemsize*n
        buf=s.b[v['buffer']]
        if st and st!=sz: r=np.stack([np.frombuffer(buf,t,n,o+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(buf,t,n*a['count'],o).reshape(-1,n)
        if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max
        return r
def qmat(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def local(n):
    m=np.eye(4)
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    m[:3,:3]=qmat(n.get('rotation',[0,0,0,1]))@np.diag(n.get('scale',[1,1,1])); m[:3,3]=n.get('translation',[0,0,0]); return m
def worlds(j,over={}):
    par={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])}; W={}
    def w(i):
        if i not in W: W[i]=(w(par[i]) if i in par else np.eye(4))@over.get(i,local(j['nodes'][i])) 
        return W[i]
    return {i:w(i) for i in range(len(j['nodes']))},par
