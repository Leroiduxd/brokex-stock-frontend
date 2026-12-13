"""brokex protocol • miniature exchange district. Run Blender in background with factory startup."""
import bpy as b, sys
from pathlib import Path
from math import sin, cos, pi, radians, atan2, hypot
from mathutils import Vector
src=Path(__file__).resolve().parent
key,width,samples=sys.argv[sys.argv.index('--')+1:][:3]
assert b.app.background and not b.data.filepath
b.ops.wm.read_factory_settings(use_empty=True)
b.context.preferences.filepaths.save_version=0
S=b.context.scene
S.name='brokex protocol | '+key
S.render.engine='CYCLES'
S.cycles.samples=int(samples)
S.cycles.use_denoising=True
S.cycles.max_bounces=8
S.cycles.sample_clamp_indirect=3
S.render.resolution_x=S.render.resolution_y=int(width)
S.render.resolution_percentage=100
S.render.film_transparent=True
S.view_settings.view_transform="AgX"
S.view_settings.look="AgX - Medium High Contrast"
S.world=b.data.worlds.new("Skylight")
S.world.use_nodes=True
bg=S.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.53,.67,1,1)
bg.inputs[1].default_value=.60
def mat(name,c,r=.29,m=.05,t=0):
    a=b.data.materials.new(name); a.use_nodes=True
    a.diffuse_color=(*c,1)
    p=a.node_tree.nodes.get('Principled BSDF').inputs
    for prop,val in [('Base Color',(*c,1)),('Roughness',r),('Metallic',m),('Transmission Weight',t),('Coat Weight',.23),('Coat Roughness',.2)]:
        p[prop].default_value=val
    return a
milk=mat("Pearl porcelain",(.94,.88,.74),.33)
ice=mat("Opaline",(.49,.72,1),.2,.15,.13)
edge=mat("Ivory trim",(1,.77,.45),.23,.38)
blue=mat("Cobalt enamel",(.006,.048,.37),.21,.22)
navy=mat("Midnight lacquer",(.006,.026,.148),.24,.18)
glass=mat("Sapphire",(.006,.098,.68),.137,.16,.36)
sky=mat("Cornflower",(.065,.345,.95),.19,.16)
def group(name,at=(0,0,0),parent=None):
    o=b.data.objects.new(name,None);S.collection.objects.link(o);o.parent=parent;o.location=at;return o
root=group(key.title())
def mesh(name,verts,faces,at,m,bevel=0,parent=None):
    d=b.data.meshes.new(name);d.from_pydata(verts,[],faces);d.update()
    o=b.data.objects.new(name,d);S.collection.objects.link(o);o.location=at;o.parent=parent or root
    d.materials.append(m)
    if bevel:
        md=o.modifiers.new('Rolled edge','BEVEL');md.width=bevel;md.segments=3;md.harden_normals=True
        o.modifiers.new('Studio normals','WEIGHTED_NORMAL').keep_sharp=True
    return o
def prism(name,xy,h,at,m,bevel=0,parent=None):
    n=len(xy)
    return mesh(name,[(x,y,z) for z in (-h/2,h/2) for x,y in xy],[list(range(n-1,-1,-1)),list(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],at,m,bevel,parent)
def box(name,at,size,m,bevel=.012,parent=None):
    x,y,z=size;x/=2;y/=2
    return prism(name,[(-x,-y),(x,-y),(x,y),(-x,y)],z,at,m,bevel,parent)
def lathe(name,at,profile,m,parent=None,n=48,flute=0):
    verts=[];faces=[list(range(n-1,-1,-1))]
    for j,(z,r) in enumerate(profile):
        for i in range(n):
            t=2*pi*i/n;rr=r*(1-flute*(i%2))
            verts.append((rr*cos(t),rr*sin(t),z))
            if j:
                a=(j-1)*n+i;c=(j-1)*n+(i+1)%n
                faces.append((a,c,c+n,a+n))
    faces.append(list(range(len(verts)-n,len(verts))))
    return mesh(name,verts,faces,at,m,0,parent)
def ring(name,z,r,h,m,parent=None,x=0,y=0,n=48):
    u=min(h*.21,r*.08)
    return lathe(name,(x,y,z),[(-h/2,r-u),(-h/2+u,r),(h/2-u,r),(h/2,r-u)],m,parent,n)
def face(name,xy,h,at,m,bevel=.008,parent=None):
    o=prism(name,xy,h,at,m,bevel,parent);o.rotation_euler.x=pi/2;return o
def bank():
    base=group("Foundation",parent=root)
    body=group("Arcade",parent=root)
    roof=group("Pediment",parent=root)
    dome=group("Rotunda",parent=root)
    for z,w,h,m in [(.09,4.2,.18,navy),(.21,4.14,.08,edge),(.30,4.06,.12,milk),(.4,3.91,.1,milk),(.505,3.74,.11,milk),(.59,3.60,.07,edge)]:
        box('Stylobate',(0,0,z),(w,w-.86,h),m,.022,base)
    box('Hall',(0,.17,1.52),(3.1,1.91,1.80),navy,.04,body)
    for side in (-1,1):
        for i in range(5):
            y=-.55+i*.365
            box('Window',(1.551*side,y,1.53),(.035,.26,1.40),glass,.016,body)
            box('Mullion',(1.58*side,y,1.53),(.055,.023,1.5),ice,.007,body)
        for z in [.81,1.77,2.24]:
            box('Band',(1.57*side,.17,z),(.076,1.94,.054),edge,.01,body)
        for y in [-.76,1.06]:
            box('Pier',(1.56*side,y,1.53),(.20,.20,1.81),milk,.02,body)
    # The rear gallery is visible when rotating the model.
    for i in range(-3,4):
        x=i*.413
        box('Gallery glazing',(x,1.14,1.53),(.34,.058,1.39),glass,.012,body)
        box('Mullion',(x,1.182,1.53),(.024,.041,1.4),ice,.004,body)
    for i in range(-4,4):
        x=(i+.5)*.413
        box('Pilaster',(x,1.16,1.52),(.087,.132,1.72),milk,.009,body)
    for z in [.81,1.77,2.24]:
        box('Lintel',(0,1.19,z),(3.10,.08,.048),edge,.008,body)
    for x in [-1.25,-.78,0,.78,1.25]:
        w=.39 if x==0 else .19
        for d,r,m in [(-.80,w,edge),(-.83,w-.035,glass),(-.85,w-.067,navy if x==0 else blue)]:
            face('Arched opening',[(-r,0),(r,0)]+[(r*cos(i*pi/20),1.2+r*sin(i*pi/20)) for i in range(21)],.048,(x,d,.63),m,.006,body)
        box('Rail',(x,-.889,1.83),(2*w,.05,.033),edge,.006,body)
        box('Divider',(x,-.889,1.23),(.025,.05,1.2),edge,.006,body)
    for x in (-1.49,-.99,-.49,.49,.99,1.49):
        col=group("Fluted column",(x,-1.15,.62),body)
        for z in [.053,1.727]: box('Abacus',(0,0,z),(.385,.39,.105),milk,.012,col)
        lathe('Capital and base',(0,0,0),[(.10,.184),(.159,.184),(.19,.142),(.21,.158),(.24,.118),(1.54,.108),(1.57,.156),(1.60,.156),(1.65,.188),(1.682,.188)],milk,col,32)
        lathe('Fluting',(0,0,0),[(.235,.159),(1.55,.14)],milk,col,32,.083)
        for z in [.18,1.59]: ring('Fillet',z,.167,.031,edge,col,n=32)
    for z,w,h,m in [(2.421,3.65,.12,milk),(2.57,3.56,.185,blue),(2.7,3.73,.09,edge),(2.78,3.9,.105,milk),(2.86,3.72,.068,navy)]:
        box('Entablature',(0,0,z),(w,w-.84,h),m,.018,roof)
    for i in range(-10,11):
        box('Dentil',(i*.167,-1.385,2.624),(.074,.10,.08),milk,.007,roof)
    for w,h,y,z,m in [(1.89,.63,-1.22,2.81,milk),(1.64,.505,-1.56,2.86,edge),(1.49,.44,-1.59,2.885,blue)]:
        face('Gable',[(-w,0),(w,0),(0,h)],.63 if m==milk else .055,(0,y,z),m,.014,roof)
    for i in range(-6,7):
        a=i*.195
        rib=box('Sunburst',(sin(a)*.265,-1.629,2.89+cos(a)*.203),(.024,.024,.20),milk,.006,roof);rib.rotation_euler.y=a
    for z,r,h,m in [(2.93,1.32,.09,milk),(3.04,1.22,.14,edge),(3.28,1.14,.39,blue),(3.50,1.21,.09,milk),(3.59,1.18,.09,edge)]:
        ring('Drum',z,r,h,m,dome)
    for i in range(28):
        t=i*pi/14
        o=box('Clerestory',(1.13*cos(t),1.13*sin(t),3.29),(.106,.092,.39),milk,.01,dome);o.rotation_euler.z=t
    profile=[(3.62+1.12*sin(i*pi/28),1.13*cos(i*pi/28)) for i in range(14)]
    lathe('Glazed dome',(0,0,0),profile,glass,dome,64)
    for i in range(16):
        t=i*pi/8
        vv=[((r+.013)*cos(t)-a*sin(t),(r+.013)*sin(t)+a*cos(t),z+.009) for z,r in profile for a in [-.021,.021]]
        mesh('Rib',vv,[(j,j+1,j+3,j+2) for j in range(0,len(vv)-2,2)],(0,0,0),ice,0,dome)
    lathe('Lantern',(0,0,0),[(4.69,.2),(4.76,.2),(4.8,.128),(4.99,.128),(5.01,.167),(5.08,.14),(5.18,.04),(5.34,.009)],edge,dome)
    ring('Lantern glass',4.894,.132,.125,blue,dome)
    return (5,-11,4.2),2.34,6.6
def rally():
    g=group("Trading floor",parent=root)
    for z,w,h,m in [(.09,4.46,.18,navy),(.195,4.4,.05,edge),(.30,4.32,.16,milk),(.4,4.15,.06,ice)]:
        box('Plinth',(0,0,z),(w,2.52+(w-4.46),h),m,.024,g)
    for i,(bottom,top,wick,material) in enumerate([(1,2.19,.47,sky),(1.75,3.01,.5,glass),(1.59,2.62,.49,milk),(2.3,3.86,.52,blue),(3.36,4.67,.59,glass)]):
        x=(i-2)*.79
        o=group('Session %d'%(i+1),(x,0,0),root)
        floor=.48+.155*i
        box('Step',(0,0,(.42+floor)/2),(.79,2,floor-.42),milk,.02,o)
        box('Inlay',(0,0,floor),(.7,1.9,.024),ice,.009,o)
        for j in [-1,1]:
            box('Register',(0,.79*j,floor+.015),(.12,.027,.02),blue,.006,o)
        ring('Socket',floor+.045,.18,.09,edge,o,n=24)
        box('Wick',(0,0,(top+wick+floor)/2),(.098,.098,top+wick-floor),navy,.016,o)
        box('Candle',(0,0,(top+bottom)/2),(.59,.62,top-bottom),material,.042,o)
        for z in [top-.055,bottom+.055]:
            box('Glaze',(0,0,z),(.596,.63,.033),edge if material==milk else ice,.012,o)
    # Continuous ribbon following higher highs and higher lows
    ribbon=[(-2.11,.83),(-.74,1.94),(-.07,1.63),(1.38,2.88),(1.51,2.71),(1.71,3.27),(1.105,3.22),(1.27,3.01),(-.10,1.84),(-.77,2.16),(-2.20,.99)]
    face('Trend',ribbon,.16,(0,-.81,0),milk,.022,g)
    return (5,-11,5),2.26,6.46
def returns():
    tray=group("Inventory",parent=root)
    for z,w,h,m in [(.12,4,.24,navy),(.27,3.98,.067,edge),(.34,3.94,.085,blue)]:
        box('Tray',(0,0,z),(w,2.64,h),m,.032,tray)
    for side in (-1,1):
        box('Side panel',(side*1.86,0,1.08),(.20,2.49,1.46),glass,.035,tray)
        box('Binding',(side*1.86,0,1.81),(.21,2.49,.045),ice,.013,tray)
        box('Corner',(side*1.87,-1.23,1.09),(.15,.16,1.46),navy,.03,tray)
    box('Back',(0,1.21,1.10),(3.82,.17,1.5),blue,.026,tray)
    outline=[(-1.85,.34),(1.85,.34),(1.85,1.82),(.78,1.82),(.54,1.55),(-.54,1.55),(-.78,1.82),(-1.85,1.82)]
    face('Pocket',outline,.15,(0,-1.21,0),glass,.034,tray)
    face('Return',[(-.12,.36),(-.12,-.02),(-.33,-.02),(0,-.37),(.33,-.02),(.12,-.02),(.12,.36)],.081,(0,-1.32,.966),milk,.017,tray)
    for i in range(3):
        card=group("Stock certificate %d"%(i+1),(0,.70-.66*i,1.80+.775*i),root)
        card.rotation_euler=(radians(-6),radians([9,-4,8][i]),radians([3,5,-2][i]))
        box('Bond',(0,0,0),(3.18,.15,2.18),[ice,blue,milk][i],.057,card)
        for side in [-1,1]:
            box('Rule',(0,-.087,.93*side),(2.91,.03,.039),edge,.01,card)
            box('Rule',(1.44*side,-.087,0),(.04,.03,1.88),edge,.009,card)
        if i!=2:continue
        for j,l in enumerate([1.13,.91,1.24,.98,.69]):
            box('Script',(-1.2+l/2,-.104,.61-j*.21),(l,.055,.064),navy if not j else sky,.014,card)
        for j in range(4):
            h=[.47,.65,.31,.48][j];z=[.36,.16,.12,-.07][j]
            box('Candle',(.37+j*.245,-.124,z),(.147,.113,h),blue,.011,card)
            box('Wick',(.37+j*.245,-.107,z),(.029,.05,h+.26),navy,.006,card)
        for x in range(18):
            box('Counterfoil',(-1.16+.135*x,-.098,-.685),(.078,.04,.038),edge,.005,card)
    return (-5.85,-11,5.1),1.99,5.88
eye,z,scale={'vault':bank,'long':rally,'short':returns}[key]()
def aim(o,pt):
    o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def soft(name,at,power,size,tint):
    d=b.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=size[0];d.size_y=size[1];d.color=tint
    o=b.data.objects.new(name,d);S.collection.objects.link(o);o.location=at;aim(o,(0,0,z))
soft('Window',(-4.3,-4.8,8.3),840,(4,4.7),(1,.905,.80))
soft('Horizon',(4.5,-1,4.8),460,(1.6,6),(.48,.68,1))
soft('Sun',(-1,4,6),920,(3.2,3.8),(1,.93,.8))
soft('Strip',(-4,-2,2),105,(.5,4),(.7,.82,1))
d=b.data.cameras.new('Elevation');d.type='ORTHO';d.ortho_scale=scale
o=b.data.objects.new('Elevation',d);S.collection.objects.link(o);S.camera=o
o.location=Vector(eye)+Vector((0,0,z));aim(o,(0,0,z))
S.render.filepath='//'+key+'.png'
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
b.ops.wm.save_as_mainfile(filepath=str(src/(key+'.blend')),compress=True)
for o in S.objects:o.select_set(o.type in ['EMPTY','MESH'])
b.ops.export_scene.gltf(filepath=str(src/(key+'.glb')),use_selection=True,export_apply=True,export_animations=False,export_texcoords=False,export_tangents=False,export_extras=False)
b.ops.render.render(write_still=True)
