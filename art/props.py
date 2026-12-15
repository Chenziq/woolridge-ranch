"""Blender 4.x • the five Woolridge farm prop kits, in metres.

Run blender --background --factory-startup --python art/props.py.
The five sets have separate display positions. The exporter removes the display offsets.
The visible/front face points toward -Y. All detail is real mesh geometry.
"""
from pathlib import Path
from math import sin, cos, pi, tau
from random import Random

import bpy
from mathutils import Vector, Quaternion

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.view_settings.view_transform = 'Standard'
rng = Random(142867)
materials = {}
axes = tuple(Vector(v) for v in [(1, 0, 0), (0, 1, 0), (0, 0, 1)])
X, Y, Z = axes


def paint(name, code):
    srgb = (int(code[i:i + 2], 16) / 255.0 for i in (0, 2, 4))
    linear = tuple(c / 12.92 if c < 0.04045 else ((c + .055) / 1.055)**2.4 for c in srgb)
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*linear, 1.0)
    mat.roughness = .84
    materials[name] = mat
    return mat


timber = paint('Toasted pecan', '975533')
dark = paint('Walnut', '623928')
oak = paint('Chestnut', 'BD7140')
honey = paint('Honey cedar', 'D99350')
blonde = paint('Maple', 'EDB26C')
grain = paint('Silk grain', 'F3CA82')
iron = paint('Blue iron', '40566A')
steel = paint('Scrubbed pewter', '749198')
metal = paint('Brushed enamel', 'ABCFD3')
cream = paint('Cream', 'FFF3D1')
white = paint('Snowdrop', 'FFFEF5')
brass = paint('Warm brass', 'E7A644')
sun = paint('Buttercup', 'FFD64F')
red = paint('Cherry', 'D94537')
peach = paint('Rose', 'FA8177')
leaf = paint('Orchard', '55A449')
leaf_light = paint('Lime', '95CD4B')
leaf_dark = paint('Jade', '297254')
water = paint('Spring water', '32B4C7')
flow = paint('Running water', '68D7E3')
foam = paint('Foam', 'D4F4EE')
terra = paint('Terracotta', 'C96846')
clay = paint('Apricot clay', 'E58B5B')
gold = paint('Honey straw', 'EBA63E')
hay = paint('Amber hay', 'F2BD47')
wheat = paint('Ripe wheat', 'FFDA66')
cord = paint('Baler twine', 'B27735')
carrot = paint('Persimmon', 'FA8233')


def collection(name):
    global kit
    kit = bpy.data.collections.new('prop_' + name)
    scene.collection.children.link(kit)


def mesh(name, vertices, faces, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.materials.append(mat)
    data.update()
    if smooth:
        for poly in data.polygons:
            poly.use_smooth = True
    obj = bpy.data.objects.new(name, data)
    kit.objects.link(obj)
    return obj


def place(obj, pos, axis=Z, twist=0.0):
    obj.location = pos
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = Z.rotation_difference(Vector(axis).normalized()) @ Quaternion(Z, twist)
    return obj


def box(name, pos, dims, mat, radius=.017, edges=1, twist=0.0, axis=Z):
    a, b, c = (length * .5 for length in dims)
    vertices = [(x, y, z) for z in (-c, c) for x, y in [(-a,-b),(a,-b),(a,b),(-a,b)]]
    faces = [(3,2,1,0),(4,5,6,7)] + [(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)]
    obj = place(mesh(name, vertices, faces, mat), pos, axis, twist)
    if radius:
        bevel = obj.modifiers.new('Soft clay edge', 'BEVEL')
        bevel.width = min(radius, min(a,b,c)*.94)
        bevel.segments = edges
        bevel.harden_normals = True
    return obj


def strips(count, size, loop=False, caps=True):
    faces = []
    for row in range(count if loop else count-1):
        lower, upper = row*size, (row+1)%count*size
        for i in range(size):
            j = (i+1)%size
            faces.append((lower+i,lower+j,upper+j,upper+i))
    if caps and not loop:
        top = (count-1)*size
        faces.extend([tuple(reversed(range(size))),tuple(range(top, top+size))])
    return faces


def lathe(name, pos, profile, mat, sides=14, axis=Z, loop=False, smooth=True):
    vertices = [(r*cos(tau*j/sides),r*sin(tau*j/sides),h)
                for r,h in profile for j in range(sides)]
    obj = mesh(name, vertices, strips(len(profile), sides, loop), mat, smooth)
    if not loop:
        for poly in list(obj.data.polygons)[-2:]:
            poly.use_smooth = False
    return place(obj, pos, axis)


def pole(name, a, b, radius, mat, sides=8):
    a,b = Vector(a),Vector(b)
    return lathe(name,a,[(radius,0),(radius,(b-a).length)],mat,sides,b-a)


def ball(name, center, scale, mat, sides=9, rows=6, axis=Z):
    a,b,c = scale
    vertices = [(0,0,-c)]
    for k in range(1,rows):
        t = pi*k/rows
        vertices += [(a*sin(t)*cos(tau*i/sides),b*sin(t)*sin(tau*i/sides),-c*cos(t))
                     for i in range(sides)]
    vertices.append((0,0,c))
    top = len(vertices)-1
    faces = [(0,1+(i+1)%sides,1+i) for i in range(sides)]
    faces += [tuple(1+v for v in f) for f in strips(rows-1,sides,caps=False)]
    faces += [(top,top-sides+i,top-sides+(i+1)%sides) for i in range(sides)]
    return place(mesh(name, vertices, faces, mat, True),center,axis)


def tube(name, points, radius, mat, sides=6):
    points = list(map(Vector, points))
    if isinstance(radius,(int,float)):
        radius = [radius]*len(points)
    vertices = []
    # Parallel transport keeps the sections of a curving pipe aligned.
    u = None
    for i,p in enumerate(points):
        tangent = (points[min(len(points)-1,i+1)] - points[max(0,i-1)]).normalized()
        if u is None:
            u = min(axes,key=lambda axis: abs(tangent.dot(axis)))
        u = (u - tangent.dot(u)*tangent).normalized()
        v = tangent.cross(u)
        for j in range(sides):
            a=tau*j/sides
            vertices.append(p+radius[i]*(u*cos(a)+v*sin(a)))
    return mesh(name,vertices,strips(len(points),sides),mat,True)


def ring(name, pos, radius, wire, mat, axis=Z, segments=18):
    profile=[(radius+wire*cos(tau*k/6),wire*sin(tau*k/6)) for k in range(6)]
    return lathe(name,pos,profile,mat,segments,axis,True)


def grain_line(name, start, length, mat, width=.012):
    x,y,z = start
    tube(name,[(x+length*t,y,z+sin(7*t)*.012) for t in [0,.23,.43,.7,1]],
         [.001,width,width*.8,width*.72,.001],mat,4)


def trough():
    collection('trough')
    # Elliptical stave cross sections. Low wooden cradles support the tub.
    for x in [-1.05,1.05]:
        box('Trestle foot',(x,0,.105),(.27,1.08,.21),dark,.037,2)
        for s in [-1,1]:
            box('Trestle cheek',(x,s*.345,.206),(.22,.193,.254),timber,.031,2)
            pole('Foot pin',(x,s*.432,.184),(x,s*.45,.184),.038,brass)
    def shell(name,x1,x2,lo,hi,r1,r2,steps,mat):
        def section(x,r,t):
            return (x,.59*r*sin(t),.78-.646*r*cos(t))
        verts = []
        for i in range(steps+1):
            a=lo+(hi-lo)*i/steps
            verts.extend(section(x,r,a) for x,r in [(x1,r1),(x2,r1),(x2,r2),(x1,r2)])
        return mesh(name,verts,strips(steps+1,4),mat)
    shell('Watertight lining',-1.52,1.52,-pi/2,pi/2,.83,.973,16,dark)
    for i in range(11):
        lo,hi = pi*(i/11-.5)+.008,pi*((i+1)/11-.5)-.008
        shell('Curved oak stave',-1.53,1.53,lo,hi,.89,1,2,[oak,honey,timber,honey][i%4])
    for x in [-1.505,1.505]:
        lathe('Half round head',(x,0,.78),[(.1,-.035),(.1,.035)],oak,8,X)
        # Solid oak end fitted into the shell.
        verts=[(x+dx,.594*sin(a),.78-.646*cos(a)) for dx in [-.05,.05]
               for a in [pi*(i/14-.5) for i in range(15)]]
        mesh('Oak end grain', verts,strips(2,15),honey)
        box('Head cap',(x,0,.801),(.16,1.206,.084),blonde,.029,2)
    for s in [-1,1]:
        box('Long rim',(0,s*.557,.808),(3.05,.124,.09),blonde,.024,2)
        for x,l,z in [(-1.30,.86,.70),(-.83,.49,.63),(-.14,1.0,.71),(.77,.48,.65)]:
            grain_line('Carved grain',(x,s*(.595 if z>.67 else .585),z),l,grain)
        for x in [-1.265,0,1.265]:
            pole('Round rivet',(x,s*.608,.684),(x,s*.633,.684),.032,brass)
    for x in [-1.265,0,1.265]:
        shell('Forged strap',x-.061,x+.061,-pi/2,pi/2,.98,1.057,18,iron)
    box('Water level',(0,0,.712),(2.934,1.021,.052),water,.021,2)
    for x,y,w in [(-.91,-.13,.28),(-.56,.11,.142),(.06,.228,.26),(.36,-.23,.15)]:
        ball('Water glint',(x,y,.74),(w,.023,.008),foam,8,4)
    # A brass-collared enamel pump with a curved spout and suspended stream.
    x=1.03
    box('Pump block',(x,.515,.86),(.34,.26,.20),timber,.035,2)
    tube('Gooseneck pump',[(x,.51,.93),(x,.51,1.27),(x,.49,1.345),(x,.41,1.399),
                           (x,.14,1.399),(x,.072,1.366),(x,.03,1.259)],.082,iron,10)
    for z in [.972,1.21]:
        pole('Brass collar',(x,.51,z),(x,.51,z+.063),.11,brass,12)
    pole('Spout lip',(x,.03,1.233),(x,.03,1.292),.098,brass,12)
    tube('Flowing water',[(x,.03,1.24),(x,.012,1.10),(x,-.021,.96),(x,-.035,.791),(x,-.035,.75)],
         [.068,.052,.043,.051,.082],flow,8)
    tube('Silver streak',[(x-.024,-.032,1.22),(x-.02,-.059,.99),(x-.019,-.083,.771)],.009,foam,5)
    for r in [.135,.236]:
        ring('Purling water',(x,-.035,.74),r,.012,foam if r<.2 else flow,segments=16)
    for i in range(6):
        a=i*tau/6
        ball('Water bead',(x+.105*cos(a),-.035+.105*sin(a),.768+.079*(i%3==0)),(.031,.031,.044),foam,6,4)


def haycart():
    collection('haycart')
    # The wagon floor is centered on its axle, with a pair of short shafts on the left.
    pole('Axle',(.16,-.94,.574),(.16,.94,.574),.076,iron)
    for side in [-1,1]:
        center = Vector((.16,.821*side,.574))
        lathe('Wheel felloe',center,[(.461,-.069),(.525,-.069),(.551,-.042),
            (.551,.042),(.525,.069),(.461,.069)],oak,22,Y,True)
        lathe('Wheel tyre',center,[(.54,-.056),(.574,-.056),(.574,.056),(.54,.056)],iron,22,Y,True)
        for i in range(9):
            a=tau*i/9
            direction=Vector((cos(a),0,sin(a)))
            box('Carved spoke',center+direction*.284,(.06,.07,.411),blonde,.011,axis=direction)
        lathe('Axle boss',center,[(.111,-.125),(.157,-.07),(.157,.07),(.111,.125)],timber,12,Y)
        pole('Hub bolt',center+Y*side*.112,center+Y*side*.143,.083,brass,10)
        for i in range(2):
            y=side*(.626+i*.01)
            box('Cart side',(0,y,.87+i*.214),(2.34,.088,.203),oak if i else honey,.022)
            for a,b in [(-.93,.65),(.26,.63)]:
                grain_line('Grain',(a,y+side*.044,.87+i*.214),b,blonde)
        for x in [-1.04,1.04]:
            box('Corner post',(x,side*.678,.96),(.133,.105,.702),timber,.024)
            for z in [.827,1.117]:
                pole('Carriage stud',(x,side*.728,z),(x,side*.751,z),.034,brass)
        pole('Shaft',(-1.04,.435*side,.681),(-2.016,.342*side,.201),.077,oak)
        pole('Leather grip',(-1.84,.36*side,.284),(-2.13,.331*side,.145),.085,dark)
        pole('Foot',(-1.97,.35*side,.23),(-1.97,.35*side,.036),.058,timber)
    box('Floor',(0,0,.706),(2.36,1.35,.153),dark,.04)
    for x in [-1.113,1.113]:
        for i in range(2):
            box('Tailboard',(x,0,.87+i*.214),(.098,1.25,.195),honey if i else oak,.016)
    # Bound straw bundles with individual cut ends.
    def bundle(x,y,z,material):
        center=Vector((x,y,z))
        lathe('Bale',center,[(.348,-.579),(.382,-.537),(.389,.511),(.341,.573)],material,14,Y)
        for s in [-1,1]:
            lathe('Hemp tie',center+Y*(s*.274),[(.374,-.03),(.399,-.027),(.399,.027),(.374,.03)],cord,14,Y,True)
            face=center+Y*s*.576
            ball('Cut straw',face,(.333,.031,.333),wheat,12,6)
            for k in range(2):
                ring('Straw whorl',face+Y*s*(.029-.008*k),.104+.111*k,.017,hay if k else gold,Y,14)
        for i in range(11):
            a=i*tau/11
            direction=Vector((cos(a),0,sin(a)))
            anchor=center+direction*.384
            tube('Stray stalk',[anchor-Y*.47,anchor+Y*.02,anchor+Y*.452],[.004,.015,.007],wheat,4)
    bundle(-.49,0,1.155,gold)
    bundle(.465,0,1.155,hay)
    bundle(-.042,0,1.776,hay)


def market():
    collection('market')
    def crate(x,y,z,length,width):
        box('Crate floor',(x,y,z+.061),(length,width,.104),timber,.019)
        for s in [-1,1]:
            for t in [-1,1]:
                box('Batten',(x+s*(length/2-.071),y+t*(width/2-.086),z+.302),
                    (.116,.115,.611),dark,.015)
                for level in [.171,.511]:
                    pole('Nail',(x+s*(length/2-.071),y+t*(width/2+.01),z+level),
                          (x+s*(length/2-.071),y+t*(width/2+.029),z+level),.023,iron)
            for i in range(3):
                h=z+.176+.17*i
                box('Side plank',(x,y+s*(width/2-.019),h),(length,.076,.154),
                    [oak,honey,blonde][i],.015)
                box('End plank',(x+s*(length/2-.031),y,h),(.068,width-.095,.153),
                    [honey,oak,honey][i],.015)
                if i!=1:
                    grain_line('Ink grain',(x-.27,y+s*(width/2+.02),h),.46,grain,.009)
        box('Orchard label',(x,y-width/2-.029,z+.353),(.385,.043,.212),cream,.025,2)
        for i in [-1,1]:
            ball('Apple mark',(x+i*.032,y-width/2-.053,z+.344),(.055,.01,.064),red,8,5)
        ball('Leaf mark',(x+.04,y-width/2-.058,z+.421),(.02,.011,.046),leaf_dark,7,4,(1,0,.38))
    crate(-.565,.24,0,1.069,.873)
    crate(-.533,.224,.607,1.013,.787)
    crate(.57,-.153,0,1.042,.828)
    for group,x,y,z in [(0,-.533,.224,1.21),(1,.57,-.153,.61)]:
        box('Packed fruit',(x,y,z-.133),(.91,.689,.163),dark,.041)
        for i in range(8):
            col=i%3
            row=i//3
            cx=x+(col-1)*.28+rng.uniform(-.016,.016)+(0 if row<2 else .145)
            cy=y+(row-.5)*.31 if row<2 else y
            cz=z+.026+(0 if row<2 else .206)
            fruit=(red if i%3 else peach) if group==0 else (carrot if i%3 else brass)
            ball('Harvest',(cx,cy,cz),(.154,.149,.146),fruit,9,6)
            pole('Stem',(cx,cy,cz+.124),(cx+.022,cy,cz+.183),.013,dark,6)
            sign=1 if i%2==0 else -1
            ball('Fruit leaf',(cx+sign*.065,cy,cz+.158),(.036,.044,.079),
                 leaf_light if i%2 else leaf,6,4,(sign,.13,.42))
    for i in range(2):
        pos=(-.32-i*.298,-.369,.12)
        ball('Windfall',pos,(.14,.141,.13),red if i else carrot,9,6)
        pole('Stem',Vector(pos)+Z*.11,Vector(pos)+Vector((.034,0,.171)),.016,dark,6)


def dairy():
    collection('dairy')
    center=Vector((-.283,.097,0))
    lathe('Enamel churn',center,[(.313,.027),(.361,.078),(.361,.773),
        (.346,.844),(.234,.988),(.231,1.116)],metal,18)
    for z,r,w in [(.054,.346,.039),(.805,.347,.029),(1.08,.233,.034)]:
        ring('Steel reinforcement',center+Z*z,r,w,steel)
    lathe('Cap',center,[(.271,1.091),(.281,1.131),(.208,1.184),(.076,1.194)],iron,16)
    ball('Lid knob',center+Z*1.224,(.073,.073,.067),brass,9,6)
    for s in [-1,1]:
        a=center+Vector((s*.331,0,.723))
        tube('Churn handle',[a,a+X*(s*.123),a+Vector((s*.15,0,.045)),
             a+Vector((s*.11,0,.136)),a+Vector((-s*.025,0,.153))],.034,iron)
    ball('Dairy badge',center+Vector((0,-.354,.47)),(.18,.032,.173),cream,12,7)
    ball('Milk drop',center+Vector((0,-.383,.453)),(.081,.017,.089),water,9,6)
    lathe('Drop tip',center+Vector((0,-.383,.478)),[(.07,0),(.007,.123)],water,9)
    # Bucket with a turned mouth, a swing handle and brass hardware.
    base=Vector((.448,-.18,0))
    lathe('Pail',base,[(.205,.008),(.229,.053),(.292,.534),(.266,.535),
                      (.239,.442),(.182,.056)],honey,14,loop=True,smooth=False)
    lathe('Fresh milk',base,[(.257,.441),(.257,.475)],cream)
    for r,z in [(.233,.083),(.285,.472)]:
        lathe('Pail band',base,[(r-.016,z-.029),(r+.011,z-.029),(r+.016,z+.029),(r-.01,z+.029)],
              iron,14,loop=True)
    for i in range(12):
        side = Vector((cos(tau*i/12),sin(tau*i/12),0))
        pole('Pail stave seam',base+side*.229+Z*.076,base+side*.289+Z*.519,.008,oak,4)
    tube('Bail',[base+Vector((.312*cos(a),0,.457+.354*sin(a))) for a in [pi*i/12 for i in range(13)]],.018,steel)
    pole('Bail grip',base+Vector((-.105,0,.808)),base+Vector((.105,0,.808)),.036,timber)
    for s in [-1,1]:
        ball('Pail hinge',base+Vector((s*.291,0,.461)),(.046,.045,.043),brass,7,5)


def planter():
    collection('planter')
    lathe('Glazed pot',(0,0,0),[(.193,.006),(.231,.049),(.311,.433),(.313,.515),(.284,.515),(.261,.414)],terra,16)
    lathe('Rolled lip',(0,0,0),[(.304,.4),(.343,.426),(.34,.517),(.322,.538),(.278,.538),(.272,.406)],
          clay,16,loop=True)
    ring('Pot stripe',(0,0,.329),.293,.018,cream)
    ball('Potting soil',(0,0,.497),(.292,.291,.047),dark,14,6)
    for i in range(9):
        a=tau*i/9
        d=Vector((cos(a),sin(a),.59+.31*(i%2)))
        ball('Pot leaf',Vector((0,0,.523))+d*.215,(.079,.083,.245),[leaf,leaf_light,leaf_dark][i%3],8,5,d)
    blooms=[(-.27,-.054,.94,cream),(.25,-.053,.871,red),(-.017,.068,1.134,sun),
            (.188,.22,.956,peach),(-.042,-.209,.811,white)]
    for i,(x,y,z,mat) in enumerate(blooms):
        center=Vector((x,y,z))
        tube('Stem',[(x*.19,y*.3,.508),(x*.67,y*.6,(z+.5)*.52),center],.019,leaf_dark)
        n=Vector((x*1.8,y*1.5-.63,.624)).normalized()
        u=n.cross(Z).normalized()
        v=n.cross(u)
        for j in range(7):
            a=tau*j/7+.27*i
            d=(u*cos(a)+v*sin(a)).normalized()
            ball('Petal',center+d*.101,(.054,.055,.083),mat,7,4,d)
        ball('Pollen',center+n*.037,(.081,.081,.062),brass if i==2 else sun,8,5,n)


def bake():
    # Freeze the bevels so the original meshes can be exported without modifier support.
    bpy.context.view_layer.update()
    depsgraph=bpy.context.evaluated_depsgraph_get()
    for obj in list(scene.objects):
        if obj.modifiers:
            old=obj.data
            data=bpy.data.meshes.new_from_object(obj.evaluated_get(depsgraph))
            obj.modifiers.clear()
            obj.data=data
            bpy.data.meshes.remove(old)
    bpy.context.view_layer.update()
    for group in scene.collection.children:
        lo=Vector((1e6,)*3)
        hi=-lo
        tris=0
        for obj in group.objects:
            assert obj.type=='MESH' and obj.data.materials, obj.name
            for vert in obj.data.vertices:
                p=obj.matrix_world@vert.co
                for axis in range(3):
                    lo[axis]=min(lo[axis],p[axis])
                    hi[axis]=max(hi[axis],p[axis])
            tris+=sum(len(poly.vertices)-2 for poly in obj.data.polygons)
        print(group.name,tris,'tris',lo,hi,'extent',hi-lo)
        assert tris<=15000
    for group,x in zip(scene.collection.children,[-5.6,-1.5,1.46,3.81,5.56]):
        group['pivot']=[x,0.,0.]
        for obj in group.objects:
            obj.location.x+=x
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.shading.color_type='MATERIAL'
                area.spaces.active.region_3d.view_distance=11
                area.spaces.active.region_3d.view_rotation=Vector((-.15,1,-.4)).to_track_quat('-Z','Y')


if __name__ == '__main__':
    for make in (trough,haycart,market,dairy,planter):
        make()
    bake()
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')),compress=True)
