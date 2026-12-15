"""Blender 4.1 sculpt for Snowball. Measurements are in game units, +Z faces the player."""
import bpy
from math import sin, cos, pi, sqrt, atan2
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
TAU=2*pi
def linear(v):
    c=v/255
    return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def pigment(name,rgb,zone=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple(linear(int(rgb[i:i+2],16)) for i in range(0,6,2))+(1,)
    m.roughness=.87
    if zone:m['zone']=zone
    return m
cream=pigment('Fleece | ivory','fff4dc',1)
honey=pigment('Fleece | golden crimp','eacda4',1)
edge=pigment('Fleece | highlight','fffdf3',1)
face=pigment('Face | cocoa','98674e',2)
muzzle=pigment('Face | toffee','b88263',2)
pink=pigment('Rose inside','ffae99')
blush=pigment('Powder blush','ff9080')
nose=pigment('Soft nose','472821')
ink=pigment('Espresso','2d191c')
black=pigment('Glass bead','221823')
eyeBrown=pigment('Warm iris','854d26')
milk=pigment('Spark','ffffff')
toe=pigment('Hoof','513734')
scarf=pigment('Poppy scarf','e33625')
maroon=pigment('Shaded wool','ab211c')
stripe=pigment('Hand stitching','ff9060')
yellow=pigment('Bell','ffbc39')
brass=pigment('Bell | burnished rim','c37218')
def group(name,pivot):
    global layer,origin
    layer=bpy.data.collections.new('sheep_'+name)
    bpy.context.scene.collection.children.link(layer)
    origin=Vector(pivot)
    layer['pivot']=list(map(float,pivot))
def geo(name,verts,faces,mat):
    data=bpy.data.meshes.new(name)
    vs=[Vector(v)+origin for v in verts]
    data.from_pydata([(v.x,-v.z,v.y) for v in vs],[],faces)
    data.update()
    for f in data.polygons:f.use_smooth=True
    o=bpy.data.objects.new(name,data)
    o.data.materials.append(mat)
    layer.objects.link(o)
    return o
def ball(name,p,r,mat,n=12,k=8,warp=None):
    v=[];f=[]
    for j in range(k+1):
        lat=pi*(j/k-.5)
        for i in range(n if 0<j<k else 1):
            a=i*TAU/n
            x,y,z=cos(a)*cos(lat),sin(lat),sin(a)*cos(lat)
            if warp:x,y,z=warp(x,y,z)
            v.append((p[0]+x*r[0],p[1]+y*r[1],p[2]+z*r[2]))
    for i in range(n):
        h=(i+1)%n
        f.append((0,1+i,1+h))
        for j in range(k-2):
            o=1+j*n
            f.append((o+i,o+i+n,o+h+n,o+h))
        f.append((len(v)-1,len(v)-n-1+h,len(v)-n-1+i))
    return geo(name,v,f,mat)
def tube(name,points,rad,mat,n=7,closed=False):
    vs=[];fs=[];last=None
    points=list(map(Vector,points))
    for j,p in enumerate(points):
        tangent=(points[(j+1)%len(points) if closed else min(j+1,len(points)-1)]-points[j-1 if j or closed else 0]).normalized()
        side=tangent.cross(Vector((0,1,0)) if abs(tangent.y)<.85 else Vector((1,0,0))).normalized() if last is None else last
        n2=tangent.cross(side).normalized()
        last=n2.cross(tangent).normalized()
        for i in range(n):
            a=i*TAU/n
            vs.append(p+(last*cos(a)+n2*sin(a))*(rad if isinstance(rad,float) else rad[j]))
            if j or closed:
                old=((j-1)%len(points))*n; new=j*n;l=(i+1)%n
                fs.append((old+i,old+l,new+l,new+i))
    if not closed:fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    return geo(name,vs,fs,mat)
def crimp(x,y,z,phase):
    u=1+.045*sin(6*x+phase+2*y)*cos(5*z-y*3)+.024*cos(6*y+phase+z*3)
    return x*u+.051*y, y*u, z*u
def lock(name,p,r,phase,n=12,k=8):
    def fluff(x,y,z):
        return crimp(x,y,z,phase)
    ball(name,p,r,cream if phase%3>.4 else edge,n,k,fluff)
def coil(p,normal,size,rot,phase,stretch=(1,1,1),shade=honey):
    # Rolled roving follows the tangent plane of each tuft.
    n=Vector(normal).normalized();x=n.cross(Vector((0,1,0))).normalized();y=x.cross(n)
    points=[];radii=[]
    for j in range(17):
        t=j/16; a=rot+t*TAU*1.23; r=.035+.71*t
        v=n*sqrt(1-r*r)+x*cos(a)*r+y*sin(a)*r
        points.append(Vector(p)+Vector(tuple(a*b for a,b in zip(crimp(*v,phase),stretch)))*size)
        radii.append(size*(.028+.055*sin(t*pi)**.45))
    tube('Embroidered curl',points,radii,shade,5)
group('fleece',(0,1.14,-.174))
ball('Rounded barrel',(0,0,0),(.764,.607,1.017),cream,22,14,
     lambda x,y,z:(x*(1-.12*z),y+.075*z,z))
for row,(y,count,rx,rz,scale) in enumerate([(-.29,11,.53,.72,.296),(.037,13,.619,.845,.312),(.375,10,.49,.65,.327),(.541,5,.245,.336,.276)]):
    for i in range(count):
        a=TAU*(i+.45*(row%2))/count
        r=scale*(1+sin(17*i+row)*.074)
        p=(rx*cos(a),y+.042*sin(2.1*i+row),rz*sin(a))
        lock('Cloud tuft',p,(r*1.04,r,r*1.075),a+row)
        if row>0 and (i+row)%2==0 and sin(a)<.6:
            coil(p,(cos(a),y*2,sin(a)),r*.99,a,a+row,(1.04,1,1.075))
lock('Crown tuft',(0,.597,.024),(.29,.22,.33),2)
group('neck',(0,1.246,.62))
ball('Ruff',(0,-.069,.055),(.39,.426,.36),cream)
group('head',(0,1.396,.76))
ball('Wool hood',(0,.018,.07),(.525,.485,.42),cream,18,11)
ball('Cheeks',(0,-.02,.236),(.458,.402,.391),face,24,16,
     lambda x,y,z:(x*(1-.12*y),y,z*(1-.08*y)))
ball('Muzzle',(0,-.148,.473),(.253,.172,.176),muzzle,18,11)
ball('Heart nose',(0,-.066,.652),(.085,.046,.034),nose,14,8,lambda x,y,z:(x*(1+y*.64),y,z))
tube('Mouth line',[(0,-.084,.66),(0,-.135,.655),(0,-.177,.652)],.012,ink)
for sign in [-1,1]:
    tube('Smile',[(sign*x,y,z) for x,y,z in [(0,-.173,.652),(.04,-.201,.647),(.085,-.206,.634),(.122,-.18,.626),(.135,-.151,.619)]],
          [.012,.015,.015,.012,.004],ink)
    ball('Rosy cheek',(sign*.311,-.104,.518),(.081,.063,.027),blush,12,7,lambda x,y,z:(x*.79+sign*.60*z,y,z*.79-sign*.60*x))
    for j in range(2):
        ball('Freckle',(sign*(.302+j*.027),-.106+j*.022,.56-j*.02),(.009,.009,.009),pink,7,4)
for i,(x,y,z,r) in enumerate([(0,.392,.244,.228),(-.24,.317,.243,.189),(.244,.31,.25,.189),(-.411,.172,.175,.137),(.402,.163,.19,.15),(-.41,-.145,.132,.148),(.412,-.162,.145,.135),(-.195,-.328,.11,.158),(.15,-.32,.11,.152),(.11,.353,.443,.156),(-.147,.34,.406,.135),(-.14,.405,.014,.16),(.188,.387,.046,.165)]):
    lock('Forelock',(x,y,z),(r,r,r),i+.23,13,8)
    if i in [1,2,9,10]:coil((x,y,z),(x,.3,.9),r*.992,i*1.43,i+.23)
group('chin',(0,1.246,1.07))
ball('Jaw',(0,-.076,.129),(.18,.119,.125),muzzle)
for sign,side in [(-1,'l'),(1,'r')]:
    group('ear_'+side,(sign*.395,1.482,.884))
    def leaf(x,y,z):return x,y*(1+.28*sign*x)-.21*sign*x,z-.36*(1-x*x)*(1-y*y)
    ball('Folded ear',(sign*.19,0,.022),(.292,.157,.117),face,18,10,leaf)
    ball('Velvet',(sign*.232,-.009,.098),(.194,.105,.055),pink,14,8,leaf)
    group('eye_'+side,(sign*.221,1.424,1.319))
    def view(x,y,z):return x*.92+sign*z*.23,y,z*.97-sign*x*.38
    ball('Lash',(0,0,0),(.088,.104,.057),ink,14,9,view)
    ball('Iris',(sign*.007,-.002,.022),(.079,.093,.054),eyeBrown,14,9,view)
    ball('Pupil',(sign*.014,.007,.045),(.068,.078,.046),black,14,9,view)
    for x,y,z,r in [(-.012,.04,.093,.023),(.028,-.019,.09,.01)]:
        ball('Catch light',(sign*.012+x,y,z-sign*.4*x),(r,r,r*.6),milk,8,5)
group('tail',(0,1.14,-1.095))
lock('Bobtail',(0,-.083,-.147),(.201,.223,.281),.85)
lock('Tail tip',(0,-.14,-.301),(.134,.132,.13),1.24)
for front in [True,False]:
    for sign in [-1,1]:
        leg=('f' if front else 'b')+('l' if sign<0 else 'r')
        x=sign*(.36 if front else .404);z=.51 if front else -.56
        group('hip_'+leg,(x,.673,z))
        ball('Thigh',(0,-.08,0),(.124,.244,.127),face,10,7)
        lock('Wool cuff',(0,.023,0),(.178,.168,.18),sign*3,10,6)
        group('hoof_'+leg,(x,.439,z))
        ball('Pastern',(0,-.107,0),(.091,.179,.091),face,10,6)
        for t in [-1,1]:
            ball('Cloven hoof',(t*.054,-.327,.037),(.064,.109,.137),toe,10,6,
                 lambda x,y,z:(x+.08*t*z,max(y,-.82),z-.22*y))
group('scarf',(0,1.12,.76))
for j in range(3):
    tube('Cable scarf',[(.484*cos(a),.07*j-.08-.13*sin(a)+.025*cos(a*2),.431*sin(a)) for a in [i*TAU/40 for i in range(40)]],
         .082 if j!=1 else .098,maroon if j==0 else scarf,9,True)
ball('Knot',(-.487,.085,-.025),(.155,.146,.164),scarf,14,9)
group('tie',(-.49,1.19,.73))
for j in [0,1]:
    pts=[];faces=[]
    for i in range(13):
        t=i/12
        for k in range(8):
            a=k*TAU/8
            pts.append((-.72*t,.12*sin(5*t+j)+(.31*j-.055)*t+.123*cos(a),-.51*t+.053*sin(a)+.04*cos(5*t)))
            if i:
                old=(i-1)*8+k;h=(i-1)*8+(k+1)%8
                faces.append((old,h,h+8,old+8))
    faces.extend([tuple(range(7,-1,-1)),tuple(range(96,104))])
    mesh=geo('Trailing ribbon',pts,faces,scarf)
    import bmesh
    bm=bmesh.new();bm.from_mesh(mesh.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(mesh.data);bm.free()
    for k in [1,3]:tube('Knit stripe',[pts[i*8+k] for i in range(13)],.012,stripe,5)
    for k in range(5):
        x,y,z=pts[98];dy=(k-2)*.048
        tube('Fringe',[(x,y+dy,z-.04),(x-.055,y+dy-.012,z-.069),(x-.098,y+dy-.016,z-.121)],.019,scarf,6)
group('bell',(0,.94,1.187))
ball('Buckle',(0,.015,.047),(.045,.065,.043),yellow)
for j,(r,h) in enumerate([(.129,-.16),(.126,-.139),(.081,-.069)]):
    tube('Brass rim',[(r*cos(a),h,.06+r*sin(a)) for a in [TAU*i/18 for i in range(18)]],.016,yellow if j!=1 else brass,6,True)
ball('Brass bell',(0,-.095,.06),(.099,.089,.094),yellow,18,10,lambda x,y,z:(x*(1-.52*y),max(y,-.74),z*(1-.52*y)))
ball('Bell tongue',(0,-.196,.06),(.039,.043,.038),brass)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=4
            area.spaces.active.region_3d.view_rotation=Vector((-.48,1,-.27)).to_track_quat('-Z','Y')
            area.spaces.active.region_3d.view_location=(0,0,1)
            area.spaces.active.shading.color_type='MATERIAL'
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')),compress=True)
