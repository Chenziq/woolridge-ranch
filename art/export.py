"""Compile Blender collections into a standards-based GLB. Run after editing .blend files.
blender -b --factory-startup -P art/export.py -- sheep dog shepherd props
"""
import bpy,sys,json,struct,math,array
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parent
OUT=ROOT.parent/'src'/'models'
OUT.mkdir(exist_ok=True)
def pad(data,char=b'\0'):return data+char*((-len(data))%4)
def export(stem):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/(stem+'.blend')),load_ui=False)
    dg=bpy.context.evaluated_depsgraph_get()
    binary=bytearray()
    gltf=dict(asset=dict(version="2.0",generator="Woolridge Blender collection baker"),
        buffers=[],bufferViews=[],accessors=[],meshes=[],nodes=[],scene=0,scenes=[dict(nodes=[])],
        materials=[dict(name='Felt',pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.88))])
    def attribute(data,fmt,components,typ,target=34962,**args):
        raw=array.array(fmt,data).tobytes()
        view=len(gltf['bufferViews'])
        gltf['bufferViews'].append(dict(buffer=0,byteLength=len(raw),byteOffset=len(binary),target=target))
        binary.extend(pad(raw))
        gltf['accessors'].append(dict(bufferView=view,componentType=typ,count=len(data)//components,
                                     type='VEC'+str(components) if components>1 else 'SCALAR',**args))
        return len(gltf['accessors'])-1
    total=0
    for layer in sorted(bpy.data.collections,key=lambda l:l.name):
        if not layer.name.startswith(('prop_' if stem=='props' else stem+'_')):continue
        pivot=list(layer.get('pivot',(0,0,0)))
        pos=[];norm=[];cols=[];idx=[];zones=[];lookup={}
        for obj in sorted(layer.all_objects,key=lambda o:o.name):
            if obj.type not in ['CURVE','MESH','SURFACE','FONT'] or obj.hide_render:continue
            evalobj=obj.evaluated_get(dg)
            mesh=evalobj.to_mesh()
            mesh.calc_loop_triangles()
            mw=evalobj.matrix_world
            normals=mw.to_3x3().inverted_safe().transposed()
            for tri in mesh.loop_triangles:
                mat=mesh.materials[tri.material_index] if mesh.materials else None
                tone=tuple(mat.diffuse_color[:3]) if mat else (1,1,1)
                zone=int(mat.get('zone',0)) if mat else 0
                for loop in (reversed(tri.loops) if mw.to_3x3().determinant()<0 else tri.loops):
                    v=mesh.loops[loop]
                    x,y,z=mw@mesh.vertices[v.vertex_index].co
                    a,b,c=(normals@mesh.corner_normals[loop].vector).normalized()
                    xyz=tuple(round(u-p,6) for u,p in zip((x,z,-y),pivot))
                    normal=tuple(round(u,5) for u in (a,c,-b))
                    key=(xyz,normal,tone,zone)
                    if key not in lookup:
                        lookup[key]=len(pos)
                        pos.append(xyz);norm.append(normal);cols.append(tone);zones.append(zone)
                    idx.append(lookup[key])
            evalobj.to_mesh_clear()
        if not idx:continue
        assert len(pos)<65535,layer.name
        # Local contact shading baked per rigid part. No shadows frozen across joints.
        tree=BVHTree.FromPolygons(pos,[idx[i:i+3] for i in range(0,len(idx),3)],all_triangles=True)
        samples=20
        rays=[Vector((math.cos(i*2.39996)*math.sqrt(1-h*h),h,math.sin(i*2.39996)*math.sqrt(1-h*h))) for i in range(samples) for h in [(i+.5)/samples*2-1]]
        colors=[]
        reach=.29 if stem=='props' else .16
        for p,n,col in zip(pos,norm,cols):
            n=Vector(n);o=Vector(p)+n*.002
            depth=0
            for ray in rays:
                cosine=n.dot(ray)
                if cosine<=0:continue
                d=tree.ray_cast(o,ray,reach)[3]
                if d is not None:depth+=cosine*(1-d/reach)
            factor=max(.48,1-depth*2.2/samples)
            colors.extend([int(65535*max(0,min(1,c*factor))) for c in col]+[65535])
        attrs=dict(POSITION=attribute([a for p in pos for a in p],'f',3,5126,min=list(map(min,zip(*pos))),max=list(map(max,zip(*pos)))),
                   NORMAL=attribute([a for n in norm for a in n],'f',3,5126),
                   COLOR_0=attribute(colors,'H',4,5123,normalized=True))
        if any(zones):attrs['_COAT']=attribute([v for z in zones for v in [z,0,0,0]],'B',4,5121)
        primitive=dict(attributes=attrs,indices=attribute(idx,'H',1,5123,target=34963),material=0)
        gltf['scenes'][0]['nodes'].append(len(gltf['nodes']))
        gltf['nodes'].append(dict(name=layer.name,mesh=len(gltf['meshes']),translation=pivot))
        gltf['meshes'].append(dict(name=layer.name,primitives=[primitive]))
        total+=len(idx)//3
    assert total>0,stem
    gltf['buffers'].append(dict(byteLength=len(binary)))
    text=pad(json.dumps(gltf,separators=(',',':')).encode(),b' ')
    data=struct.pack('<4sII',b'glTF',2,28+len(text)+len(binary))+struct.pack('<I4s',len(text),b'JSON')+text+struct.pack('<I4s',len(binary),b'BIN\0')+binary
    (OUT/(stem+'.glb')).write_bytes(data)
    print(stem,len(gltf['nodes']),'parts',total,'triangles',len(data),'bytes')
for name in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['sheep','dog','shepherd','props','valley']):
    export(name)
