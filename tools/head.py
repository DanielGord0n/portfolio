# Depth map of the head scan, for tools/shapes.py. Needs Blender's bpy and dl/head.glb: LeePerrySmith.glb from the three.js examples.
import bpy,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='dl/head.glb')
V=[];F=[]
for o in bpy.data.objects:
    if o.type=='MESH':
        n=len(V);V+=[o.matrix_world@v.co for v in o.data.vertices];F+=[[n+i for i in p.vertices] for p in o.data.polygons]
a=np.array(V);print(a.min(0),a.max(0),len(V))
R=Matrix.Rotation(np.radians(-24),4,'Z')
V=[R@v for v in V];a=np.array(V);mn,mx=a.min(0),a.max(0)
t=BVHTree.FromPolygons(V,F)
H=720;S=(mx[2]-mn[2])/H;W=int((mx[0]-mn[0])/S)+1
d=np.full((H,W),np.nan)
for j in range(H):
    for i in range(W):
        h=t.ray_cast(Vector((mn[0]+(i+.5)*S,-1e3 if mn[1]>-1e3 else mn[1]-1,mx[2]-(j+.5)*S)),Vector((0,1,0)))
        if h[0]: d[j,i]=-h[0].y
np.save('head.npy',d);print(d.shape,np.nanmin(d),np.nanmax(d))
