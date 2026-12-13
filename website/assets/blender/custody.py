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
# Recessed circular safe and opening hardware. All dimensions in local coordinates.
assert key in ('tokens','proceeds')
S.render.resolution_y=round(int(width)*.745)
metal=mat("Machined silver",(.76,.84,1),.26,.74)
gold=mat("Champagne",(.99,.63,.24),.26,.69)
azure=mat("Enamel",(.012,.124,.62),.2,.26)
inner=mat("Interior",(.002,.008,.062),.41,.2)
body=group("Protocol custody",parent=root)
box("Cobalt case",(0,1.28,2.38),(4.59,2.67,4.36),blue,.33,body)
box("Back trim",(0,2.40,2.38),(4.52,.23,4.29),metal,.11,body)
box("Front trim",(0,.005,2.38),(4.55,.35,4.33),ice,.17,body)
box("Front",(0,-.115,2.38),(4.47,.31,4.25),azure,.15,body)
for x in [-1,1]:
    for y in [.3,2.2]:
        box('Foot',(1.66*x,y,.17),(.69,.61,.29),metal,.065,body)
        box('Foot pad',(1.66*x,y,.059),(.65,.56,.11),navy,.03,body)
    for z in [.63,4.13]:
        screw=group("Fastener",(x*1.83,-.27,z),body)
        screw.rotation_euler.x=pi/2
        ring("Seat",0,.106,.08,navy,screw)
        ring("Bolt",.035,.069,.065,metal,screw,n=6)
front=group("Aperture",(0,-.28,2.38),body)
front.rotation_euler.x=pi/2
for i,(r,z,h,m) in enumerate([(2,.02,.14,navy),(1.96,.122,.14,metal),(1.9,.202,.085,milk),(1.86,.24,.05,edge),(1.78,.256,.025,navy),(1.70,.266,.027,inner)]):
    ring('Rim',z,r,h,m,front,n=128)
for j in range(32):
    a=j*pi/16
    if j%2==0:
        ring("Recess",.27,.064,.04,blue,front,1.83*cos(a),1.83*sin(a),24)
        ring("Cam",.28,.045,.045,metal,front,1.83*cos(a),1.83*sin(a),6)
    pin=box('Wall',(1.635*cos(a),1.635*sin(a),.33),(.11,.305,.12),blue if j%4 else metal,.022,front)
    pin.rotation_euler.z=a
for r,z,h,m in [(1.58,.3,.04,navy),(1.48,.324,.02,sky),(1.46,.344,.03,inner)]:
    ring("Inside",z,r,h,m,front,n=112)
for z in [1.01,3.8]:
    box("Hinge block",(2,-.48,z),(.46,.51,.5),navy,.055,body)
    ring("Hinge",z,.19,.72,metal,body,2.09,-.78)
    ring("Hinge cap",z+.35,.166,.06,edge,body,2.09,-.78)
hinge=group("Open door",(2.09,-.78,2.38),body)
hinge.rotation_euler.z=radians(128)
cover=group("Lockwork",(-2,0,0),hinge)
cover.rotation_euler.x=-pi/2
for z,r,h,m in [(-.195,1.935,.25,blue),(-.082,1.91,.067,metal),(.01,1.83,.21,azure),(.142,1.725,.21,metal),(.254,1.62,.08,milk),(.287,1.54,.034,navy),(.312,1.45,.048,blue),(.356,1.21,.045,metal),(.39,1.14,.06,navy)]:
    ring("Door",z,r,h,m,cover,n=128)
for j in range(12):
    a=j*pi/6
    pin=box("Lock",(1.73*cos(a),1.73*sin(a),.19),(.42,.28,.194),metal,.044,cover)
    pin.rotation_euler.z=a
    rod=box("Spoke",(.936*cos(a),.936*sin(a),.45),(.85,.135,.112),ice,.029,cover)
    rod.rotation_euler.z=a
    ring("Lock nut",.514,.087,.054,edge,cover,1.32*cos(a),1.32*sin(a),8)
for z,r,h,m in [(.49,.81,.157,metal),(.58,.737,.095,edge),(.64,.673,.102,azure),(.71,.61,.07,blue)]:
    ring("Hub",z,r,h,m,cover,n=96)
for p in [[(256,96),(128,222),(128,336),(184,270)],[(252,162),(208,256),(252,350)],[(260,162),(304,256),(260,350)],[(256,416),(384,290),(384,176),(328,242)]]:
    prism('brokex protocol mark',[((256-x)*.0032,(y-256)*.0032) for x,y in p],.05,(0,0,.758),milk,.007,cover)
# The front face of each token is perpendicular to its local Z axis.
stock=key=='tokens'
coinMat=mat("Stock blue" if stock else "Dollar blue",(.004,.048,.29) if stock else (.004,.19,.72),.34,.08)
if stock:
    nodes=coinMat.node_tree.nodes
    im=nodes.new("ShaderNodeTexImage")
    im.image=b.data.images.load(str(src.parents[1]/'public/logos/nvda-mono.png'))
    im.image.pack()
    im.extension='CLIP'
    mix=nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value=(.004,.048,.29,1)
    mix.inputs[2].default_value=(1,1,1,1)
    links=coinMat.node_tree.links
    links.new(im.outputs['Alpha'],mix.inputs[0])
    links.new(mix.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
for j,(x,y,z,az,el) in enumerate([(-.65,-1.11,2.77,-26,79),(.47,-1.74,2.29,-10,79),(-.46,-2.39,1.64,-11,78)]):
    c=group('NVDAc' if stock else 'USDC',(x,y,z),root)
    c.rotation_euler=(radians(el),0,radians(az))
    for k,r,h,m in [(0,1.032,.22,metal),(.114,1.019,.05,edge),(.14,.965,.04,milk),(.155,.906,.036,blue if stock else azure),(.177,.81,.022,coinMat)]:
        o=ring('Coin',k,r,h,m,c,n=128)
        if m==coinMat and stock:
            uv=o.data.uv_layers.new()
            for loop in o.data.loops:
                v=o.data.vertices[loop.vertex_index].co
                uv.data[loop.index].uv=(v.x/1.26+.5,v.y/.84+.5)
    for i in range(84):
        t=i*2*pi/84
        o=box('Reed',(1.032*cos(t),1.032*sin(t),0),(.022,.035,.16),edge if stock else ice,.005,c)
        o.rotation_euler.z=t
    if not stock:
        d=b.data.curves.new("USDC",'FONT'); d.body="$"; d.size=1.38; d.extrude=.01
        d.align_x='CENTER'; d.align_y='CENTER'
        o=b.data.objects.new("USDC",d); S.collection.objects.link(o);o.parent=c;o.location=(0,0,.194); d.materials.append(milk)
        for side in [0,pi]:
            path=[(r*cos(t),r*sin(t)) for r,seq in [(.67,range(-16,17)),(.60,range(16,-17,-1))] for i in seq for t in [side+i*.072]]
            prism("Circle",path,.017,(0,0,.198),milk,.005,c)
z=2.1
def aim(o,pt):
    o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def soft(name,at,power,size,tint):
    d=b.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=size[0];d.size_y=size[1];d.color=tint
    o=b.data.objects.new(name,d);S.collection.objects.link(o);o.location=at;aim(o,(0,0,z))
soft("Softbox",(-5,-6,9),920,(4,4.5),(1,.95,.87))
soft("Sky",(3,2,7),1370,(4,2),(.46,.73,1))
soft("Cool edge",(-4,3,4),920,(3,5),(.34,.59,1))
soft("Sunset",(6,-4,4),530,(1,4),(1,.8,.55))
soft("Strip",(-2,-6,2),60,(.4,6),(.6,.81,1))
d=b.data.cameras.new("Portrait");d.type='ORTHO';d.ortho_scale=9.42
o=b.data.objects.new('Portrait',d);S.collection.objects.link(o);S.camera=o
center=Vector((1.36,0,2.24))
o.location=center+Vector((-4.2,-12,4.42));aim(o,center)
S.render.filepath='//'+key+'.png'
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
b.ops.wm.save_as_mainfile(filepath=str(src/(key+'.blend')),compress=True)
b.ops.render.render(write_still=True)
