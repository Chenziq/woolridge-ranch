"""Woolridge Ranch | Straw-hat shepherd
Build with Blender 4.1 in background mode. Each collection is a rigid body.
The game uses X for the character's left, Y for up and Z for forward.
The Blender scene faces -Y. Collection pivots use the game's coordinate system.
"""
from math import sin, cos, pi, tau, copysign
from pathlib import Path
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
scene.unit_settings.system = 'METRIC'

def pigment(label, code):
    def linear(x):
        v = int(x, 16) / 255
        return v / 12.92 if v < .04045 else ((v+.055)/1.055)**2.4
    m = bpy.data.materials.new(label)
    m.diffuse_color = tuple(linear(code[i:i+2]) for i in (0, 2, 4)) + (1,)
    m.roughness = .89
    return m

skin = pigment('Peach', 'ffbf87')
blush = pigment('Blush', 'fa8471')
freckle = pigment('Freckles', 'b56242')
hair = pigment('Chestnut', '502c24')
curl = pigment('Chestnut • sun', '733c24')
cocoa = pigment('Cocoa', '382025')
iris = pigment('Caramel', '874222')
black = pigment('Black glass', '23161d')
honey = pigment('Straw crown', 'efb65a')
wheat = pigment('Plaited wheat', 'ffdb84')
ochre = pigment('Under the brim', 'be783d')
white = pigment('Daisy', 'fff5df')
leaf = pigment('Spring leaf', '82a343')
gold = pigment('Buttercup', 'ffb52f')
cream = pigment('Linen', 'ffe8bc')
linen = pigment('Linen • shadow', 'dfaf7c')
poppy = pigment('Poppy', 'db4131')
stripe = pigment('Poppy • thread', 'ff9d64')
wine = pigment('Poppy • shade', 'a4312c')
sage = pigment('Sage denim', '6a915c')
seam = pigment('Denim • hem', '476846')
cuff = pigment('Denim • washed', '92ab6a')
belt = pigment('Leather', '78482a')
hide = pigment('Suede', 'ac6435')
wood = pigment('Hazel', '8b4d23')
boot = pigment('Tanned leather', '79472e')
sole = pigment('Sole', '4a3028')
brass = pigment('Brass', 'eaaa48')

def joint(label, pivot):
    global group, origin
    group = bpy.data.collections.new('shepherd_' + label)
    group['pivot'] = list(map(float, pivot))
    origin = Vector(pivot)
    scene.collection.children.link(group)

def mesh(label, verts, faces, material):
    data = bpy.data.meshes.new(label)
    data.from_pydata([(x,-z,y) for x,y,z in verts], [], faces)
    data.update()
    for p in data.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(label, data)
    data.materials.append(material)
    group.objects.link(obj)
    obj.location = origin.x, -origin.z, origin.y
    return obj

def rings(label, grid, material, close=False):
    n, length = len(grid[0]), len(grid)
    faces = []
    for i in range(length if close else length-1):
        a, b = i*n, ((i+1)%length)*n
        for j in range(n):
            j2 = (j+1)%n
            faces.append((a+j,b+j,b+j2,a+j2))
    if not close:
        faces.extend([tuple(range(n)), tuple(range(n*length-1,(length-1)*n-1,-1))])
    return mesh(label, [v for row in grid for v in row], faces, material)

def power(x, e):
    return copysign(abs(x)**e, x)

def profile(label, mat, rows, n=16, exponent=1., warp=None):
    grid = []
    for y, rx, rz, x, z in rows:
        row = []
        for i in range(n):
            a = tau*i/n
            v = (x+rx*power(cos(a),exponent), y, z+rz*power(sin(a),exponent))
            row.append(warp(*v) if warp else v)
        grid.append(row)
    return rings(label,grid,mat)

def oval(label, mat, center, size, n=10, k=6, angle=0, yaw=0, squareness=1.):
    def spin(x,y,z):
        x,y = x*cos(angle)-y*sin(angle), x*sin(angle)+y*cos(angle)
        x,z = x*cos(yaw)+z*sin(yaw), z*cos(yaw)-x*sin(yaw)
        return x+center[0], y+center[1], z+center[2]
    levels = [pi*((i+.2)/(k-.6)-.5) for i in range(k)]
    return profile(label,mat,[(size[1]*power(sin(a),squareness),size[0]*cos(a)**squareness,
                   size[2]*cos(a)**squareness,0,0) for a in levels],n,squareness,spin)

def thread(label, mat, points, radius, n=6, close=False):
    pts = list(map(Vector,points))
    rows, prev = [], None
    for j,p in enumerate(pts):
        t = (pts[(j+1)%len(pts) if close else min(j+1,len(pts)-1)] - pts[j-1 if j or close else 0]).normalized()
        if prev is None:
            prev = Vector((0,1,0)) if abs(t.y)<.85 else Vector((0,0,1))
        axis = prev.cross(t).normalized()
        prev = t.cross(axis).normalized()
        rad = radius[j] if isinstance(radius,list) else radius
        rows.append([p+rad*(prev*cos(tau*i/n)+axis*sin(tau*i/n)) for i in range(n)])
    return rings(label, rows, mat, close)

def arch(label, mat, points, radii, res=8, n=7):
    a,b,c,d = map(Vector,points)
    pts, size = [], []
    for i in range(res+1):
        t = i/res
        w = (1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3
        pts.append(a*w[0]+b*w[1]+c*w[2]+d*w[3])
        size.append(sum(x*y for x,y in zip(w,radii)))
    return thread(label,mat,pts,size,n)

def loop(label, mat, p, rx, rz, r, n=18, transform=None):
    pts = [(p[0]+rx*cos(tau*i/n),p[1],p[2]+rz*sin(tau*i/n)) for i in range(n)]
    return thread(label,mat,[transform(*v) if transform else v for v in pts],r,5,True)

# Face. A full lower cheek makes a rounded three-quarter silhouette.
joint('head', (0,1.703,.012))
profile('Porcelain face',skin,[
    (-.173,.064,.067,0,.076),(-.155,.141,.149,0,.073),
    (-.123,.211,.220,0,.060),(-.067,.267,.259,0,.054),(.003,.303,.277,0,.047),
    (.084,.314,.284,0,.043),(.170,.311,.274,0,.032),(.249,.282,.255,0,.026),
    (.326,.217,.212,0,.023),(.367,.128,.130,0,.024),(.387,.035,.036,0,.021)],28)
oval('Bob', hair,(0,.128,-.111),(.356,.341,.307),20,12)
oval('Button nose',skin,(0,.015,.318),(.044,.034,.037),12,7)
arch('Smile', cocoa,[(-.072,-.048,.315),(-.043,-.100,.317),(.043,-.105,.317),(.078,-.041,.315)],
     [.004,.018,.015,.004],10,6)
for side in [-1,1]:
    oval('Ear',skin,(side*.308,.028,.006),(.079,.084,.058),12,7)
    oval('Ear • inside',blush,(side*.327,.025,.052),(.036,.047,.012))
    oval('Rouge',blush,(side*.194,.003,.264),(.061,.032,.011),12,6,yaw=side*.65)
    for x,y,z in [(.171,.018,.288),(.200,.019,.266),(.196,-.001,.273)]:
        oval('Sun freckles',freckle,(side*x,y,z),(.006,.006,.006),6,4)
    arch('Brow',hair,[(side*.073,.172,.303),(side*.101,.209,.302),(side*.154,.21,.280),(side*.189,.169,.260)],
         [.003,.022,.016,.002],6)
    arch('Temple',curl,[(side*.172,.342,.187),(side*.269,.287,.232),(side*.342,.172,.190),(side*.289,.029,.154)],
         [.066,.126,.069,.009],8,9)
    arch('Windswept curl',hair,[(side*.275,.200,-.152),(side*.349,.091,-.116),(side*.283,-.131,-.156),(side*.449,-.122,-.225)],
         [.081,.121,.095,.008],9,9)
    arch('Windswept curl • light',curl,[(side*.303,.065,-.083),(side*.275,-.032,-.043),(side*.334,-.125,-.099),(side*.394,-.094,-.145)],
         [.032,.081,.058,.005],7,7)
for x in [-.24,-.12,0,.12,.24]:
    z = -.322+x*x*1.63
    arch('Nape', hair if x in (-.12,.12) else curl,
         [(x,.219,z),(x-.067,.123,z-.088),(x+.038,-.133,z-.064),(x-.095,-.214,z-.017)],
         [.065,.152,.111,.015],8,9)
for pts, shade in [
    ([(-.166,.335,.120),(-.188,.238,.256),(-.290,.165,.200),(-.281,.102,.210)],hair),
    ([(.079,.319,.156),(-.044,.301,.245),(-.106,.262,.320),(-.193,.157,.266)],hair),
    ([(-.02,.335,.179),(-.038,.296,.285),(.121,.242,.306),(.013,.185,.320)],curl),
    ([(.099,.374,.172),(.161,.309,.291),(.23,.273,.193),(.242,.133,.196)],hair)]:
    arch('Tousled fringe',shade,pts,[.064,.139,.082,.005],8,9)

# A lifted brim, hand-laid concentric braids and a contrasting bound edge.
def tilt(x,y,z):
    return x-.021,y+.108*x+.074*z,z-.048

def brim(x,y,z):
    wave = .07*x*x-.056*z*z+.024*sin(4*x+3*z)
    return tilt(x,y+wave,z)

profile('Straw boater',honey,[
    (.290,.287,.277,0,0),(.301,.372,.366,0,0),(.308,.544,.490,0,0),
    (.319,.602,.543,0,0),(.337,.610,.554,0,0),(.352,.581,.532,0,0),
    (.356,.454,.418,0,0),(.371,.355,.326,0,0),(.378,.318,.294,0,0)],42,warp=brim)
for radius,rise,shade,thickness in [(.59,.328,ochre,.016),(.603,.341,wheat,.01),(.545,.353,wheat,.006),(.490,.357,wheat,.005),(.435,.365,wheat,.006),(.38,.37,wheat,.005)]:
    loop('Woven brim',shade,(0,rise,0),radius,radius*.912,thickness,36,brim)
profile('Crown',honey,[(.31,.348,.324,0,0),(.407,.349,.328,0,0),(.510,.322,.303,0,0),
    (.580,.269,.251,0,0),(.626,.175,.159,0,0),(.638,.071,.061,0,0)],32,warp=tilt)
for y,rx,rz in [(.478,.331,.313),(.515,.316,.30),(.552,.290,.276),(.586,.262,.244),(.61,.214,.197),(.629,.158,.144),(.638,.096,.088)]:
    loop('Crown braid',wheat,(0,y,0),rx,rz,.0065,30,tilt)
profile('Poppy hat band',poppy,[(.364,.351,.332,0,0),(.375,.357,.336,0,0),(.452,.345,.322,0,0),
                                (.458,.337,.319,0,0)],34,warp=tilt)
loop('Hat band • piping',wine,(0,.383,0),.358,.335,.012,34,tilt)
loop('Hat band • thread',stripe,(0,.436,0),.348,.326,.006,34,tilt)
for i in range(7):
    a=tau*i/7
    oval('Daisy • petal',white,(-.239+.065*cos(a),.431+.065*sin(a),.236+.024*cos(a)),
         (.061,.033,.023),9,5,a)
oval('Daisy • heart',gold,(-.239,.431,.258),(.055,.055,.043),12,7)
oval('Daisy • leaf',leaf,(-.331,.444,.168),(.088,.039,.029),10,5,-.39,-.48)
# A ribbon at the nape stays visible from the follow camera.
for sign in [-1,1]:
    oval('Ribbon loop',poppy,(sign*.082,.38,-.403),(.107,.058,.031),10,6,sign*.24)
oval('Hat knot',wine,(0,.38,-.42),(.042,.047,.038))
for side,suffix in [(-1,'l'),(1,'r')]:
    joint('eye_'+suffix, (side*.137,1.781,.314))
    oval('Iris',cocoa,(0,0,0),(.048,.061,.029),14,8,yaw=side*.35)
    oval('Hazel',iris,(0,-.007,.011),(.042,.049,.026),12,7,yaw=side*.35)
    oval('Pupil',black,(0,.006,.02),(.035,.042,.024),12,7,yaw=side*.35)
    oval('Light',white,(-.009,.024,.043),(.013,.013,.009),8,5)
    oval('Light • pin',white,(.014,-.018,.041),(.006,.006,.005),7,4)

# Dungarees, a folded collar and a small leather pack.
joint('body',(0,1.21,0))
oval('Neck',skin,(0,.335,0),(.131,.177,.139),12,6)
profile('Shirt',cream,[(-.139,.258,.19,0,0),(.058,.306,.217,0,.016),
    (.232,.324,.205,0,0),(.288,.28,.159,0,0),(.331,.137,.132,0,0)],20)
profile('Dungarees',sage,[(-.494,.153,.157,0,-.025),(-.437,.258,.2,0,-.016),
    (-.344,.302,.221,0,-.016),(-.204,.313,.223,0,-.01),(-.121,.309,.216,0,.012),
    (.057,.292,.205,0,.025),(.091,.265,.188,0,.027)],20)
loop('Waist',seam,(0,-.188,0),.308,.215,.018)
loop('Waist • topstitch',cuff,(0,-.173,0),.308,.216,.006)
oval('Bib',sage,(0,.052,.180),(.217,.137,.071),14,7,squareness=.48)
oval('Bib pocket • shadow',seam,(0,.023,.253),(.132,.084,.016),12,6,squareness=.44)
oval('Bib pocket',sage,(0,.028,.263),(.124,.072,.014),12,6,squareness=.44)
thread('Pocket welt',cuff,[(-.12,.09,.268),(0,.088,.278),(.12,.09,.268)],.012)
for side in [-1,1]:
    thread('Suspenders',sage,[(side*.174,.101,.211),(side*.2,.235,.187),
           (side*.213,.314,.102),(side*.213,.317,-.06),(side*.187,.205,-.161)],.043,8)
    oval('Buckle',belt,(side*.17,.147,.239),(.041,.036,.014))
    oval('Buckle stud',brass,(side*.17,.147,.251),(.027,.026,.013))
    oval('Back panel',seam,(side*.246,-.233,.129),(.084,.083,.029),10,6,yaw=side*.99)
    oval('Collar',white,(side*.094,.254,.17),(.102,.063,.034),10,6,side*.59)
    thread('Pocket welt',cream,[(side*.21,-.195,.193),(side*.279,-.228,.139),(side*.309,-.239,.072)],.011)
oval('Satchel',belt,(.006,.007,-.245),(.244,.24,.124),14,8,squareness=.48)
oval('Satchel • pocket',hide,(.006,-.04,-.343),(.207,.161,.041),14,7,squareness=.48)
oval('Satchel • flap',wood,(.006,.082,-.375),(.211,.111,.034),14,7,squareness=.54)
oval('Satchel • fastening',belt,(.006,.008,-.401),(.042,.078,.018),10,6,squareness=.45)
oval('Satchel • clasp',brass,(.006,-.017,-.42),(.024,.024,.011))
thread('Satchel piping',brass,[(-.16,-.17,-.368),(-.095,-.184,-.378),(.068,-.184,-.378),(.162,-.17,-.368)],.007)
thread('Shoulder strap',belt,[(.237,.288,.105),(.229,.216,.223),(.109,.097,.267),
    (-.051,-.075,.262),(-.18,-.182,.204),(-.278,-.205,.103),(-.297,-.197,-.056),(-.221,-.116,-.224)],.031,7)
oval('Shoulder strap • brass',brass,(.084,.071,.286),(.041,.048,.017),10,6,-.72,squareness=.49)
oval('Shoulder strap • tab',belt,(.084,.071,.300),(.025,.029,.01),9,5,-.72,squareness=.49)
loop('Kerchief • underside',wine,(0,.306,.012),.160,.160,.047)
loop('Kerchief',poppy,(0,.339,.014),.172,.161,.054)
oval('Kerchief knot',poppy,(.167,.329,.191),(.074,.069,.057))
joint('scarf',(.167,1.535,.145))
for i in range(2):
    oval('Kerchief tail',poppy,(.051+i*.059,-.106+i*.04,.053-i*.037),(.051,.134,.028),10,6,.4+i*.44)
    thread('Kerchief stripe',stripe,[(.044+i*.09,-.167+.046*i,.078-.036*i),(.096+i*.089,-.148+.046*i,.078-.036*i)],.009)

# Sleeves and hands. The crook is bound to the left forearm.
for side,suffix in [(-1,'l'),(1,'r')]:
    joint('arm_'+suffix,(side*.295,1.463,.01))
    profile('Puffed linen',cream,[(-.253,.082,.082,side*.044,.009),(-.189,.117,.110,side*.051,.009),
        (-.073,.124,.129,side*.036,0),(.015,.092,.102,side*.015,0),(.056,.044,.053,0,0)],14)
    joint('elbow_'+suffix,(side*.339,1.259,.019))
    oval('Sleeve',cream,(0,-.055,.012),(.107,.137,.099),12,6)
    oval('Forearm',skin,(0,-.158,.028),(.074,.149,.072),12,6)
    loop('Rolled sleeve • shadow',linen,(0,-.098,.004),.094,.1,.022,14)
    loop('Rolled sleeve',white,(0,-.114,.014),.094,.096,.026,14)
    oval('Hand',skin,(-side*.005,-.262,.053),(.079,.087,.075),12,7)
    oval('Thumb',skin,(-side*.054,-.239,.107),(.043,.052,.042),10,5,side*.5)
    if side<0:
        thread('Crook',wood,[(-.042,-1.206,.119),(-.043,-.99,.12),(-.047,-.425,.121),
            (-.047,-.111,.12),(-.066,.113,.106),(-.071,.22,.114)],
            [.018,.025,.028,.03,.034,.035],9)
        arch('Crook hook',wood,[(-.071,.22,.114),(-.095,.501,.16),(-.45,.425,.185),(-.327,.216,.182)],
             [.035,.049,.041,.031],14,9)
        oval('Crook • tip',wood,(-.327,.216,.182),(.032,.032,.032))
        oval('Crook • ferrule',brass,(-.042,-1.20,.119),(.027,.046,.027),8,5)
        for j in range(4):
            loop('Cord',honey,(-.053,.041+j*.033,.116),.035,.036,.011,10)

    joint('thigh_'+suffix,(side*.155,.86,-.027))
    profile('Trouser',sage,[(-.365,.108,.109,0,0),(-.295,.131,.13,side*.006,0),
        (-.234,.135,.132,side*.003,0),(-.122,.151,.15,0,0),(.035,.14,.134,0,0),
        (.094,.087,.092,0,0)],14)
    joint('knee_'+suffix,(side*.155,.557,-.027))
    profile('Trouser cuff',sage,[(-.204,.104,.12,0,0),(-.172,.123,.134,0,0),
        (-.077,.125,.135,0,0),(-.024,.121,.132,0,.003),(.048,.112,.117,0,0)],14)
    oval('Knee patch',linen,(side*.029,-.006,.129),(.081,.078,.02),10,6,side*.11,side*.23,.58)
    thread('Knee patch • stitch',cream,[(-.04+side*.03,.028,.152),(side*.03,.032,.15),(.044+side*.03,.035,.146)],.006)
    loop('Turn-up • underside',seam,(0,-.18,0),.117,.117,.032,16)
    loop('Turn-up',cuff,(0,-.149,0),.125,.129,.029,16)
    profile('Boot shaft',boot,[(-.432,.122,.145,0,.059),(-.34,.121,.119,0,.006),(-.241,.113,.115,0,0),
        (-.178,.099,.096,0,0)],14)
    oval('Boot sole',sole,(0,-.48,.074),(.134,.053,.211),14,6,squareness=.63)
    oval('Boot toe',boot,(0,-.409,.089),(.133,.092,.193),14,7,squareness=.76)
    loop('Boot hem',hide,(0,-.252,0),.111,.112,.017,14)
    for j in range(2):
        thread('Laces',honey,[(-.065,-.31-j*.037,.103+j*.051),(0,-.295-j*.037,.129+j*.051),
                              (.065,-.31-j*.037,.103+j*.051)],.011)

# Open the editable file in a front three-quarter view with material colours.
from mathutils import Euler
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            s = area.spaces.active
            s.shading.color_type = 'MATERIAL'
            s.shading.show_cavity = True
            s.shading.cavity_type = 'BOTH'
            s.overlay.show_overlays = False
            s.region_3d.view_location = (0,0,1.2)
            s.region_3d.view_rotation = Euler((1.41,0,.38)).to_quaternion()
            s.region_3d.view_distance = 4.25
count = 0
for col in scene.collection.children:
    tris = sum(len(p.vertices)-2 for o in col.objects for p in o.data.polygons)
    count += tris
    print(col.name, tris)
print('Total triangles:', count)
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend').resolve()),compress=True)
