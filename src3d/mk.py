import trimesh, numpy as np, struct
m=trimesh.load('/mnt/project-files/posts/melhores-do-ano/trofeu/3d/trofeu-libero.stl')
print(m.bounds, len(m.faces))
c=m.triangles_center
star=c[:,2]>42.01
rel=(~star)&(c[:,1]<-21.01)&(c[:,2]<42)
base=~(star|rel)
mn=m.bounds[0]; ext=(m.bounds[1]-m.bounds[0]).max()
sc=ext/65000
parts=[]
for msk in (star,base,rel):
    t=m.triangles[msk].reshape(-1,3)
    q=np.round((t-mn)/sc-32500).astype(np.int16)
    parts.append(q)
with open('trofeu.bin','wb') as f:
    f.write(struct.pack('<3I4f',*[len(p) for p in parts],*mn,sc))
    for p in parts: f.write(p.tobytes())
print([len(p)//3 for p in parts])
