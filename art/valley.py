"""Blender 4.1. Run -b --factory-startup -P art/valley.py then -P art/export.py -- valley.
Metres, front -Y. Display offsets are removed by each collection's game pivot.
"""
import sys, bpy
from pathlib import Path
from math import sin, cos, pi, hypot
from mathutils import Vector
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
import props as p
from props import (box,ball,pole,ring,lathe,paint,white,cream,red,peach,honey,
                   timber,dark,oak,brass,sun,iron,blonde,terra,clay,grain,leaf,leaf_dark)
teal=paint('Pine enamel','357976')
jade=paint('Sea glass','529990')
brick=paint('Cider','B74632')
coral=paint('Poppy','E65D45')
ink=paint('Espresso','342329')
glass=paint('Lamplight','FFCA68')
slate=paint('Slate','837971')
down=paint('Ivory fluff','FFF4DC')
down['zone']=1
orange=paint('Marigold','FA8A29')
sides=(-1,1)
def part(name,offset,pivot=(0,0,0)):
    layer=bpy.data.collections.new('valley_'+name)
    p.scene.collection.children.link(layer)
    p.kit=layer
    x,y,z=pivot
    layer['pivot']=[float(offset+x),float(z),float(-y)]
    layer['display']=offset

def bird(kind,off,r,h,d,w,b):
    hen=kind=='chicken'
    goose=kind=='goose'
    def joint(n,*a):part(kind+'_'+n,off,*a)
    joint('body')
    ball('Pear body',(0,0,b),(w,w*1.39,w*.99),down,14,10)
    ball('Apron',(0,-.12,b-.025),(w*.88,w*1.08,w*.89),cream,12,8)
    for s in (-1,0,1):
        ball('Tail fan',(s*.065,w*1.17,b+(.18 if hen else .09)),(.073,.086,.205-abs(s)*.04),
             (teal if hen else slate if goose else dark) if not s else down,9,6,(s*.28,.45 if hen else 1,1 if hen else .38))
    for s in sides:
        joint('left' if s<0 else 'right',(s*w*.81,0,b+.071))
        ball('Wing',(s*w*.84,.026,b),(.089,w*.52,w*1.01),down,12,8,(0,1,.19))
        for j in range(3):
            ball('Flight feather',(s*w*.99,w*(.41+j*.136),b+w*(j-1)*.27),
                 (.029,.051,w*.44),[honey,grain,cream][j] if hen else [teal,jade,cream][j] if not goose else [p.steel,p.metal,white][j],8,5,(0,1,.18))
        x=s*w*.41
        joint('footL' if s<0 else 'footR',(x,0,b-.113))
        pole('Shank',(x,0,.038),(x,0,b-.095),.024,orange)
        if not hen:ball('Web',(x,-.054,.037),(.084,.13,.037),orange)
        for j in (-1,0,1):
            ball('Toe',(x+j*.034,-.065,.029),(.021,.024,.098-abs(j)*.018),orange,7,4,(j*.48,-1,-.06))
    joint('head',(0,-.18,b+.076))
    if goose:
        p.tube('Swan curve',[(0,-.16,b+.03),(0,-.26,b+.18),(0,-.28,b+.35),(0,-.25,h-.12),(0,-d,h)],.109,down,12)
    else:ball('Ruff',(0,-.168,b+.119),(.174,.167,.186),down)
    ball('Cheeks',(0,-d,h),(r,r*.98,r),down if hen or goose else teal,16,10)
    if hen:
        for j in (-1,0,1):
            ball('Comb',(0,-d+j*.078,h+r-.017),(.046,.058,.088-abs(j)*.024),red)
        ball('Wattle',(0,-d-r*.82,h-.093),(.048,.063,.072),red)
        lathe('Beak',(0,-d-.13,h-.023),[(.067,0),(.053,.064),(.009,.143)],brass,9,(0,-1,-.22))
    else:
        if not goose:
            ring('Collar',(0,-.182,h-.135),.135,.024,white)
            for j in sides:ball('Crown',(j*.033,-d+.081,h+.14),(.04,.05,.074),teal,8,5,(j*.3,.65,1))
        ball('Bill',(0,-d-r-.038,h-.024),(.093 if goose else .124,.143,.052),orange if goose else sun,12,7)
        for s in sides:ball('Nostril',(s*.045,-d-r-.05,h+.02),(.01,.018,.008),timber,7,4)
    for s in sides:
        x=s*r*.724
        ball('Eye',(x,-d-r*.653,h+.028),(.034,.032,.044),ink,10,7)
        ball('Catchlight',(x-.006,-d-r*.653-.026,h+.045),(.011,)*3,white,7,4)
        ball('Blush',(s*r*.824,-d-r*.49,h-.036),(.024,.043,.022),peach,8,5)
    if goose:
        joint('jaw',(0,-d-r+.02,h-.056))
        ball('Lower bill',(0,-d-r-.04,h-.065),(.08,.121,.028),clay)
bird('chicken',-2,.185,.616,.215,.244,.36)
bird('duck',0,.189,.515,.258,.264,.29)
bird('goose',2,.181,.979,.305,.306,.393)

def beam(a,b,size,mat):
    v=Vector(b)-Vector(a)
    box('Joinery',(Vector(a)+Vector(b))*.5,(size,size,v.length),mat,.016,axis=v)
def window(x,y,h,r=.51):
    for i,(mat,size) in enumerate([(dark,1.21),(cream,1.06),(glass,.86)]):
        box('Window',(x,y-i*.055,h),(2*r*size,.11,2*r*size),mat,.049)
    for s in sides:box('Muntin',(x,y-.183,h),(r*1.83 if s<0 else .076,.066,.076 if s<0 else r*1.83),timber)
    box('Sill',(x,y-.18,h-r*1.14),(r*2.76,.33,.12),oak,.042)
def roof(width,depth,eave,rise,mats,wall):
    # Front and rear gable, staggered overlapping clay courses and ridge.
    v=[(x,y,z) for y in (-depth,depth) for x,z in [(-width,eave),(width,eave),(0,eave+rise)]]
    p.mesh('Gable',v,[(0,1,2),(5,4,3),(1,4,5,2),(0,2,5,3),(0,3,4,1)],wall)
    length=hypot(width,rise)
    for s in sides:
        axis=(s*width,0,-rise)
        for i in range(4):
            t=(i+.5)*.278
            box('Tile course',(s*(width*t-.016*i),0,eave+rise*(1-t)+.15-.018*i),
                (.215,depth*2+.76,length*.318),mats[i%2],.061,2,axis=axis)
        for y in (-depth-.405,depth+.405):
            beam((0,y,eave+rise+.161),(s*width*1.11,y,eave-.11*rise+.11),.19,cream)
        box('Eaves',(s*width*1.094,0,eave-.11*rise),( .179,depth*2+.89,.23),timber,.05)
    pole('Ridge',(0,-depth-.54,eave+rise+.205),(0,depth+.54,eave+rise+.205),.17,mats[0],12)
def port(x,y,h,r):
    pole('Porthole',(x,y,h),(x,y-.1,h),r,dark,16)
    ring('Frame',(x,y-.105,h),r,.077,cream,axis=p.Y)
    for i in sides:box('Cross',(x,y-.141,h),(2*r if i<0 else .066,.05,.066 if i<0 else 2*r),blonde)
def lamp(x,y,h):
    box('Light',(x,y,h),(.22,.22,.334),glass,.041)
    for s in sides:box('Lantern',(x,y,h+s*.184),(.266,.266,.067),iron)
    ring('Handle',(x,y,h+.29),.082,.021,brass,p.Y,10)

part('post',4)
box('Cedar post',(0,0,.71),(.227,.23,1.52),oak,.03)
box('Band',(0,0,1.36),(.255,.251,.081),dark)
box('Cap',(0,0,1.5),(.318,.318,.172),grain,.043)
for h in (.55,1.04):pole('Pin',(0,-.116,h),(0,-.137,h),.039,brass)
part('shed',9)
box('Floor',(0,0,.057),(6.39,4.1,.29),timber,.085)
box('Hay',(0,0,.209),(5.97,3.85,.12),p.hay,.047)
box('Backing',(0,1.78,1.39),(5.9,.19,2.41),honey)
for s in sides:
    for y in (-1.81,1.81):
        x=s*2.77
        box('Post',(x,y,1.36),(.29,.31,2.53),oak,.036)
        beam((x,y,1.63),(x-s*.81,y,2.46),.18,timber)
        box('Stone',(x,y,.33),(.45,.47,.44),slate,.07)
    for i in range(3):box('Rail',(s*2.78,0,.52+i*.33),(.146,3.64,.251),blonde)
    lamp(s*2.77,-2.068,1.98)
box('Lintel',(0,-1.87,2.43),(5.94,.29,.32),timber)
roof(3,1.97,2.54,1.36,[terra,clay],honey)
for i in range(9):
    a=2*pi*i/9
    ball('Fleece',(.392*cos(a),-2.12,3.04+.259*sin(a)),(.18,.18,.18),cream)
ball('Sheep',(0,-2.27,3.023),(.314,.164,.316),dark)
for s in sides:
    ball('Ear',(s*.307,-2.29,3.09),(.165,.069,.083),timber)
    ball('Eye',(s*.131,-2.421,3.045),(.041,)*3,white)
part('warm',9)
box('Plaster',(0,0,1.34),(5.51,3.63,2.21),cream)
for s in sides:window(s*1.59,-1.84,1.35)
box('Door',(0,-1.879,1.19),(1.42,.126,1.99),teal,.059)
for s in sides:box('Panel',(s*.306,-1.97,1.22),(.52,.075,1.72),jade)
ball('Door knob',(.234,-2.038,1.12),(.077,)*3,brass)

part('barn',18)
box('Foundation',(0,0,.15),(7.74,5.68,.55),slate,.137,2)
box('Barn',(0,0,2.21),(7.13,5.21,3.91),brick,.071)
for i in range(17):
    box('Board',((i-8)*.413,-2.609,2.21),(.393,.077,3.74),terra if i%4==0 else coral,.021)
for s in sides:
    for i in range(12):box('Board',(s*3.565,(i-5.5)*.421,2.21),(.077,.40,3.73),coral if i%3 else terra)
    for y in (-2.602,2.602):box('Corner',(3.51*s,y,2.247),(.245,.24,3.93),cream)
    window(2.55*s,-2.7,2.26,.446)
    x=.723*s
    box('Slider',(x,-2.701,1.678),(1.397,.181,2.97),dark)
    for i in range(4):box('Oak door',(x+(i-1.5)*.314,-2.809,1.68),(.296,.092,2.71),oak)
    for a in sides:
        beam((x-.588,-2.89,1.68+a*1.27),(x+.588,-2.89,1.68-a*1.27),.115,cream)
        box('Frame',(x+a*.644,-2.913,1.68),(.125,.121,2.92),cream)
        box('Frame',(x,-2.913,1.68+a*1.377),(1.32,.12,.142),cream)
    ring('Pull',(.259*s,-3,1.61),.093,.023,iron,p.Y,10)
    lamp(s*1.702,-2.85,2.694)
box('Runner',(0,-2.799,3.308),(4.26,.22,.146),iron)
box('Cornice',(0,-2.697,4.021),(7.362,.234,.24),cream)
roof(3.62,2.629,4.13,2.058,[iron,teal],coral)
port(0,-2.674,4.917,.528)
box('Cupola',(0,0,6.569),(1.27,1.31,1.42),cream,.06)
for i in range(3):box('Louvre',(0,-.672,6.64+i*.19),(.93,.119,.104),dark)
lathe('Hat',(0,0,7.21),[(1.27,0),(1.27,.105),(.082,.86)],teal,4,smooth=False).rotation_quaternion=p.Quaternion(p.Z,pi/4)
pole('Vane',(0,0,8),(0,0,8.64),.047,brass)
ball('Finial',(0,0,8.6),(.125,)*3,sun)
pole('Arrow',(-.76,0,8.36),(.64,0,8.36),.042,brass)
lathe('Tip',(.49,0,8.36),[(.164,0),(.01,.314)],sun,6,p.X)
box('Pennant',(-.62,0,8.36),(.33,.061,.284),brass)
part('mill',26)
lathe('Lime wash',(0,0,0),[(1.93,0),(1.86,.68),(1.59,2.5),(1.39,4.5),(1.36,5.39)],cream,24)
for z,r,mat in [(0,1.98,slate),(2.18,1.94,timber),(5.24,1.646,oak)]:
    lathe('Belt',(0,0,z),[(r-.049,0),(r,.052),(r,.166),(r-.06,.207)],mat,24)
lathe('Cap',(0,0,5.39),[(1.85,0),(1.92,.116),(1.82,.294),(1.39,.626),(.68,1.022),(.16,1.634)],terra,24)
for i in range(12):
    a=i*pi/6
    x,y=cos(a),sin(a)
    p.tube('Copper seam',[(r*x,r*y,z) for r,z in [(1.9,5.53),(1.82,5.684),(1.39,6.016),(.68,6.412),(.13,7.05)]],.035,clay)
    pole('Spindle',(1.86*x,1.86*y,2.37),(1.86*x,1.86*y,2.99),.051,oak)
ring('Balcony',(0,0,2.97),1.86,.073,honey,segments=24)
ball('Finial',(0,0,7.117),(.18,.18,.246),brass)
box('Door',(0,-1.826,1.019),(1.08,.179,1.91),timber,.083)
for i in range(5):box('Plank',((i-2)*.178,-1.931,1.025),(.167,.086,1.665),teal)
ring('Pull',(.272,-1.994,1.083),.089,.021,brass,p.Y,10)
for s in sides:port(s*.766,-1.276,3.72,.258)
pole('Drive',(0,-1.1,4.779),(0,-2.36,4.779),.216,timber,12)
part('sails',26,(0,-2.333,4.779))
for i in range(4):
    a=i*pi/2
    def pt(u,v,y=0):return (u*cos(a)+v*sin(a),-2.333+y,4.779+v*cos(a)-u*sin(a))
    beam(pt(0,0),pt(0,3.687),.145,oak)
    beam(pt(.766,1.15),pt(.766,3.586),.076,honey)
    for j in range(6):
        box('Canvas',pt(.391,1.326+j*.394,.017),(.716,.071,.38),cream if j!=4 else coral,.021,axis=(sin(a),0,cos(a)))
        beam(pt(-.06,1.135+j*.394,-.058),pt(.85,1.135+j*.394,-.058),.051,blonde)
pole('Hub',pt(0,0,.14),pt(0,0,-.19),.372,teal,16)
ball('Boss',pt(0,0,-.194),(.235,.14,.235),brass)
part('shop',34)
box('Stone step',(0,0,.135),(6.497,4.51,.356),slate,.115)
box('Buttermilk walls',(0,0,1.871),(6.079,3.992,3.218),cream,.053)
box('Skirting',(0,0,.538),(6.173,4.062,.534),jade)
for s in sides:
    for y in (-1.965,1.965):box('Beam',(3*s,y,1.866),(.195,.189,3.31),oak)
    window(1.876*s,-2.04,1.689,.699)
    box('Porch post',(2.919*s,-3.018,1.339),(.149,.149,2.706),timber)
    lamp(2.918*s,-3.181,2.107)
    for j in sides:box('Shutter',(s*1.878+j*.944,-2.167,1.68),(.245,.17,1.73),teal)
box('Threshold',(0,-2.399,.164),(1.95,.681,.293),blonde,.069)
box('Door frame',(0,-2.087,1.394),(1.58,.222,2.346),timber,.054)
box('Door',(0,-2.197,1.363),(1.321,.091,2.201),teal)
window(0,-2.231,1.809,.412)
ball('Knob',(.48,-2.325,1.05),(.078,)*3,brass)
roof(3.145,2.026,3.472,1.765,[teal,jade],grain)
port(0,-2.069,4.368,.368)
box('Sign frame',(0,-2.286,3.474),(2.977,.252,.972),dark,.096,2)
for i in range(15):
    x=(i-7)*.416
    mat=coral if i%2==0 else cream
    box('Awning',(x,-2.688,2.755),(.414,1.448,.103),mat,.032,axis=(0,-.291,1))
    box('Valance',(x,-3.353,2.478),(.413,.106,.223),mat)
    ball('Scallop',(x,-3.352,2.373),(.208,.064,.149),mat,10,6)
box('Chimney',(1.997,.731,4.712),(.59,.646,1.767),terra,.061)
box('Crown',(1.997,.731,5.567),(.793,.779,.225),brick,.047)
for layer in bpy.data.collections:
    if layer.name.startswith('valley_'):
        for obj in layer.objects:obj.location.x+=layer['display']
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='MATERIAL'
            space.region_3d.view_location=(16,0,2)
            space.region_3d.view_distance=32
bpy.ops.wm.save_as_mainfile(filepath=str(root/'valley.blend'),compress=True)
