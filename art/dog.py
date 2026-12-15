"""Woolridge • 麦芽 / Malt, a little border collie with a knotted saffron kerchief.
The mesh is split at the game's articulation pivots. Authored in game units
(x right, y up, z forward), converted to Blender's x right, -y forward, z up.
Run in Blender 4.1 or newer with --background --factory-startup --python art/dog.py
"""
from pathlib import Path
from math import sin, cos, pi, sqrt
from mathutils import Vector
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene

def paint(name,hexcolor):
    def decode(v):
        v=int(v,16)/255
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=tuple(decode(hexcolor[i:i+2]) for i in (0,2,4))+(1.0,)
    mat.roughness=.83
    return mat

coat=paint('Malt • Sable coat','383136')
shadow=paint('Malt • Ink','211d23')
tipped=paint('Malt • Soft highlights','514448')
cream=paint('Malt • Buttermilk','fff5df')
white=paint('Malt • Forehead blaze','fffbef')
vanilla=paint('Malt • Cream shadows','f1d9b6')
rosewood=paint('Malt • Ear velvet','b87262')
pink=paint('Malt • Tongue','ff777b')
sienna=paint('Malt • Dimple','ae4149')
coffee=paint('Malt • Iris','915128')
black=paint('Malt • Pupil','160f18')
paws=paint('Malt • Toe beans','794439')
light=paint('Malt • Reflection','ffffff')
gold=paint('Malt • Marigold linen','f49f22')
ochre=paint('Malt • Folded linen','c96311')
thread=paint('Malt • Stitching','ffdf89')
pawprint=paint('Malt • Embroidery','fff6c4')

def joint(name,pivot):
    global collection,base
    collection=bpy.data.collections.new('dog_'+name)
    scene.collection.children.link(collection)
    base=Vector(pivot)
    collection['pivot']=list(map(float,pivot))

def piece(name,color,points,faces):
    vertices=[]
    for p in points:
        v=base+Vector(p)
        vertices.append((v.x,-v.z,v.y))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:poly.use_smooth=True
    ob=bpy.data.objects.new(name,mesh)
    collection.objects.link(ob)
    ob.data.materials.append(color)

def rings(name,color,layers,wrap=False):
    """Join a series of freeform cross sections. Single vertex ends make rounded tips."""
    verts=[];faces=[]
    for j,row in enumerate(layers):
        b=len(verts);verts.extend(row)
        if j==0 and not wrap:a=b;continue
        if j==0:a=sum(map(len,layers[:-1]))
        n=max(len(layers[j-1]),len(row))
        for i in range(n):
            k=(i+1)%n
            if len(layers[j-1])==1:faces.append((a,b+i,b+k))
            elif len(row)==1:faces.append((a+i,b,a+k))
            else:faces.append((a+i,b+i,b+k,a+k))
        a=b
    if not wrap:
        if len(layers[0])>1:faces.append(tuple(range(len(layers[0]))))
        if len(row)>1:faces.append(tuple(reversed(range(b,len(verts)))))
    piece(name,color,verts,faces)

def circle(n):
    return [(cos(2*pi*i/n),sin(2*pi*i/n)) for i in range(n)]

def pebble(name,color,c,r,n=11,m=7,shape=None):
    layers=[]
    for i in range(m+1):
        a=pi*(i/m-.5)
        row=[]
        for u,v in circle(n if i not in (0,m) else 1):
            x,y,z=u*cos(a),sin(a),v*cos(a)
            if shape:x,y,z=shape(x,y,z)
            row.append((c[0]+r[0]*x,c[1]+r[1]*y,c[2]+r[2]*z))
        layers.append(row)
    rings(name,color,layers)

def plume(name,color,sections,n=12):
    """A tapered lock of fur built along a spine, with optional flattened cross section."""
    path=[Vector(row[:3]) for row in sections]
    rows=[]
    major=None
    for i,(p,params) in enumerate(zip(path,sections)):
        axis=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        if major is None:major=Vector((1,0,0)) if abs(axis.x)<.88 else Vector((0,0,1))
        minor=axis.cross(major).normalized()
        major=minor.cross(axis).normalized()
        rx,ry=params[3],params[-1]
        rows.append([p+major*(u*rx)+minor*(v*ry) for u,v in circle(n if rx>0 else 1)])
    rings(name,color,rows)

def line(name,color,points,r,n=6):
    plume(name,color,[tuple(p)+(r,) for p in points],n)

def tuft(name,color,start,middle,tip,width,depth=None,n=9):
    p,q,r=map(Vector,(start,middle,tip))
    if depth is None:depth=width*.72
    sections=[]
    for t,w in [(0,0),(.12,.77),(.32,1),(.51,.86),(.75,.55),(.91,.26),(1,0)]:
        loc=(1-t)**2*p+2*t*(1-t)*q+t**2*r
        sections.append(tuple(loc)+(width*w,depth*w))
    plume(name,color,sections,n)

# Broad, puppy-like shoulders narrowing at the waist; feathered white chest.
joint('body',(0,.799,0))
plume('Curved back',coat,[
    (0,.0,-.995,0),(0,-.03,-.943,.154,.145),(0,-.04,-.80,.278,.264),
    (0,-.02,-.636,.328,.291),(0,.0,-.408,.317,.255),(0,.014,-.237,.321,.269),
    (0,.034,.003,.358,.302),(0,.052,.206,.354,.336),(0,.056,.381,.314,.292),
    (0,.060,.522,.223,.216),(0,.055,.607,0)],20)
pebble('White bib',cream,(0,.015,.49),(.286,.304,.28),16,10,
       lambda x,y,z:(x*(1+.12*y),y,z-.07*y))
pebble('Tummy',vanilla,(0,-.186,.1),(.228,.106,.422))
for s in [-1,1]:
    for j in range(3):
        z=-.475+.249*j
        tuft('Feathering',coat,(s*.236,.00,z),(s*(.34+.02*j),-.06,z-.044),
             (s*.286,-.164,z-.219),.071,.064)
    for j in range(3):
        x=.11+.076*j
        tuft('Collie ruff',white if j==1 else cream,(s*x,.16,.53-.067*j),
             (s*(x+.082),-.07,.749-.085*j),(s*(x+.047),-.314+.065*j,.476-.05*j),.094,.089)
    tuft('Saddle seam',tipped,(s*.117,.28,.108),(s*.156,.353,.055),(s*.201,.212,-.254),.03,.025)
tuft('Breast feather',white,(0,.06,.59),(0,-.174,.789),(0,-.344,.491),.133,.097)

joint('neck',(0,.946,.50))
pebble('Nape',cream,(0,.073,.059),(.26,.287,.304),14,9)
for s in [-1,1]:
    tuft('Raised collar',white,(s*.105,.192,-.034),(s*.265,.211,-.067),(s*.315,.117,-.146),.074,.087)
for j in (0,1):
    rows=[]
    for x,z in circle(34):
        row=[]
        for u,v in circle(8):
            row.append((x*(.298+u*.064),-.024-.084*z+.018*x+.038*j+.056*v,
                        .032+z*(.289+u*.058)))
        rows.append(row)
    rings('Rolled linen',ochre if j==0 else gold,rows,True)

joint('bib',(0,.874,.735))
# The triangular bib wraps around the chest. Each section is a shallow bowed ellipse.
rows=[]
for y,w,t in [(-.252,0,0),(-.236,.034,.021),(-.172,.112,.03),(-.08,.194,.036),(-.015,.26,.042),(.05,.274,.033),(.079,.254,.019)]:
    row=[]
    for u,v in circle(22 if w else 1):
        x=u*w
        row.append((x,y+.12*x*x,.108+.042*y+t*v-1.24*x*x))
    rows.append(row)
rings('Triangular kerchief',gold,rows)
for s in [-1,1]:
    for i in range(6):
        pts=[]
        for j in [0,.67]:
            x=s*(.008+(i+j)*.036)
            pts.append((x,-.209+abs(x)*.98,.131+.056*abs(x)-1.22*x*x))
        line('Running stitch',thread,pts,.006,5)
    tuft('Fold ridge',ochre,(s*.206,.019,.085),(s*.152,-.013,.130),(s*.043,-.09,.141),.01,.01,6)
pebble('Little paw',pawprint,(0,-.108,.14),(.034,.023,.008),10,5)
for x,y in [(-.034,-.079),(0,-.062),(.034,-.079)]:
    pebble('Paw toe',pawprint,(x,y,.142),(.012,.016,.008),8,5)
joint('knot',(-.309,.882,.583))
pebble('Gathered corner',ochre,(0,0,0),(.081,.081,.066))
pebble('Knot',gold,(-.012,.016,.01),(.066,.068,.07),12,7,lambda x,y,z:(x+.35*y,y,z))
for j in range(2):
    tuft('Bow tip',gold,(-.023,-.014,.005),(-.117,-.014-j*.047,-.042+j*.092),
         (-.236+j*.085,-.014-j*.154,-.138+j*.195),.068,.039,10)
line('Knot fold',thread,[(-.035,.054,.061),(-.065,.01,.058),(-.067,-.027,.049)],.006)

joint('head',(0,1.168,.66))
pebble('Cheekbones',coat,(0,.02,.032),(.306,.269,.292),22,14,
       lambda x,y,z:(x*(1-.125*y),y,z-.096*y))
for s in [-1,1]:
    for j in range(3):
        x=.165+.025*j
        tuft('Silky cheek',cream if j==0 else coat,(s*x,.012,.182-j*.055),
             (s*(.306+j*.03),-.06+j*.032,.198-j*.075),(s*(.244+j*.056),-.20+j*.044,.046-j*.048),.077,.07)
    tuft('Chin ruff',cream,(s*.094,-.098,.212),(s*.187,-.223,.175),(s*.229,-.209,.136),.071)
    tuft('Brows',tipped,(s*.094,.139,.218),(s*.142,.172,.251),(s*.212,.114,.217),.027,.032,9)
    tuft('Fringe',coat,(s*.054,.183,.079),(s*.139,.345,.104),(s*.23,.262,.002),.057,.045)
# The continuous white stripe starts behind the ears and arcs forward over the crown.
plume('Milk blaze',white,[(0,.218,-.128,0),(-.014,.252,-.056,.038,.022),(-.019,.279,.029,.057,.024),
      (-.014,.271,.105,.065,.027),(-.004,.239,.19,.075,.029),(.004,.184,.262,.074,.029),
      (.005,.114,.295,.074,.038),(0,.054,.317,.085,.043),(0,-.039,.342,.115,.043),(0,-.11,.34,0)],14)
for s in [-1,1]:
    tuft('Cream temples',white,(s*.043,.212,.186),(s*.1,.27,.178),(s*.133,.251,.14),.027,.024)
pebble('Muzzle',cream,(0,-.096,.28),(.207,.113,.157),18,10)
pebble('Smile hollow',shadow,(0,-.151,.305),(.168,.049,.107),16,8)
for s in [-1,1]:
    pebble('Muzzle cushions',white,(s*.084,-.098,.353),(.121,.089,.105),15,9,
           lambda x,y,z:(x,y+.112*s*x,z-.184*x*s))
    for i,(x,y,z) in enumerate([(.125,-.089,.436),(.14,-.114,.424),(.112,-.121,.446)]):
        pebble('Whisker pore',vanilla,(s*x,y,z),(.007,.007,.006),6,4)
    line('Dimples',shadow,[(s*.133,-.157,.385),(s*.172,-.134,.371),(s*.183,-.112,.348)],.007)
pebble('Button nose',shadow,(0,-.038,.434),(.092,.066,.069),16,10,
       lambda x,y,z:(x*(1+.27*y),y,z))
for s in [-1,1]:
    pebble('Nostril',black,(s*.046,-.042,.491),(.019,.011,.009),9,6)
pebble('Nose sheen',tipped,(-.017,-.011,.493),(.032,.012,.009),9,6)
pebble('Nose glint',light,(-.028,-.007,.50),(.01,.005,.004),8,5)
line('Lip',shadow,[(0,-.067,.461),(0,-.114,.448),(0,-.155,.424)],.007)
for i,s in enumerate((-1,1)):
    joint('eye'+str(i),(s*.162,1.224,.917))
    # The eye joints already turn outward .43 radians at runtime.
    pebble('Chocolate liner',shadow,(0,0,0),(.071,.082,.048),14,9)
    pebble('Amber iris',coffee,(0,-.002,.023),(.062,.071,.042),12,8)
    pebble('Velvet pupil',black,(-s*.006,.004,.037),(.055,.062,.043),14,9)
    pebble('Window glint',light,(-.018,.028,.078),(.017,.019,.008),9,6)
    pebble('Bounce light',thread,(.021,-.021,.075),(.007,.007,.004),7,4)
    joint('ear'+str(i),(s*.19,1.312,.632))
    def folded(x,y,z):return (x*(1-.24*y)+s*.35*y,y,z-.23*(1-x*x)*(1-y*y))
    pebble('Pricked ear',coat,(s*.033,.096,-.017),(.132,.162,.079),16,11,folded)
    pebble('Ear velvet',rosewood,(s*.031,.102,.041),(.086,.107,.033),13,8,folded)
    for j in range(2):
        tuft('Ear fringe',coat,(s*.076,.061,-.011),(s*.147,.084-.05*j,-.038),
             (s*.16,.013-.057*j,-.095),.042,.042,8)
    joint('tip'+str(i),(s*.237,1.514,.619))
    tuft('Folded ear tip',coat,(-s*.01,-.082,-.008),(s*.031,.071,.01),
         (s*.113,.174,.126),.109,.085,13)
    tuft('Silken ridge',tipped,(-s*.023,-.023,-.065),(s*.068,.065,-.093),
         (s*.083,.128,.037),.022,.021,8)

joint('jaw',(0,1.036,.878))
pebble('Chin',cream,(0,-.064,.075),(.154,.059,.152),14,9)
pebble('Open smile',shadow,(0,-.023,.082),(.15,.036,.161),14,8)
for s in [-1,1]:
    pebble('Ivory tooth',white,(s*.11,.001,.17),(.023,.031,.024),8,6,
           lambda x,y,z:(x*(1-.37*y),y,z))
joint('pant',(0,1.025,1.09))
plume('Happy tongue',pink,[(0,-.005,-.157,0),(0,-.006,-.124,.064,.02),(0,.004,-.056,.075,.023),
      (0,.014,.031,.082,.026),(-.004,.008,.087,.073,.022),(-.009,-.009,.129,.037,.015),(-.011,-.018,.141,0)],14)
line('Tongue groove',sienna,[(0,.027,-.027),(0,.039,.013),(-.003,.038,.055),(-.006,.032,.078)],.004)

joint('tail',(0,.862,-.771))
plume('Plume',coat,[(0,.016,.04,0),(0,.007,-.043,.086,.088),(0,-.021,-.196,.123,.128),
      (0,-.043,-.32,.126,.139),(0,-.059,-.435,.102,.108),(0,-.071,-.54,0)],14)
for s in [-1,1]:
    tuft('Brush feather',coat,(s*.042,-.024,-.17),(s*.145,-.089,-.24),(s*.117,-.131,-.445),.059,.071)
joint('tailTip',(0,.805,-1.170))
tuft('White brush',white,(0,.008,.088),(0,-.042,-.167),(0,.031,-.409),.133,.129,13)
for i in range(3):
    a=i*2*pi/3
    tuft('Silky strands',cream,(.056*cos(a),.056*sin(a),.031),(.132*cos(a),-.032+.135*sin(a),-.084),
         (.097*cos(a),.085*sin(a),-.285),.055,.056)

for i in range(4):
    front=i<2
    s=(-1,1)[i%2]
    x=s*(.222 if front else .247)
    z=.384 if front else -.573
    joint('hip'+str(i),(x,.612,z))
    if front:
        pebble('Shoulder',coat,(0,-.077,.012),(.094,.215,.101),11,7,
               lambda x,y,z:(x*(1+.29*y),y,z+.28*y))
    else:
        pebble('Haunch',coat,(0,-.045,.023),(.123,.226,.15),13,9,
               lambda x,y,z:(x*(1+.20*y),y,z-.28*y))
        tuft('Breeches',coat,(s*.04,.071,-.041),(s*.112,-.032,-.139),(s*.062,-.157,-.132),.075,.071)
    joint('hock'+str(i),(x,.403,z+(-.014 if front else .035)))
    plume('Silk stocking',white if front else coat,[(0,.046,0,0),(0,.009,0,.068,.075),
         (0,-.051,0,.075,.076),(0,-.16,.001,.063,.069),(0,-.263,.015,.061,.072),(0,-.336,.031,0)],11)
    if not front:
        pebble('Sock',white,(0,-.226,.014),(.069,.097,.069),10,6)
    pebble('Paw',cream,(0,-.297,.056),(.087,.079,.128),11,7,
           lambda x,y,z:(x,max(y,-.87),z))
    for toe in [-1,0,1]:
        pebble('Padded toe',white,(toe*.051,-.317,.13-abs(toe)*.021),(.04,.054,.062),8,5)
        if front:pebble('Toe bean',paws,(toe*.044,-.357,.13-abs(toe)*.015),(.026,.014,.032),7,4)
    pebble('Paw pad',paws,(0,-.36,.039),(.056,.015,.052),8,5)

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_distance=3.4
            view.region_3d.view_location=(0,0,.85)
            view.region_3d.view_rotation=Vector((-.48,1,-.31)).to_track_quat('-Z','Y')
            view.shading.color_type='MATERIAL'
count=0
for obj in scene.objects:
    obj.data.calc_loop_triangles()
    count+=len(obj.data.loop_triangles)
print('Malt:',len(scene.collection.children),'joints,',count,'triangles.')
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')),compress=True)
