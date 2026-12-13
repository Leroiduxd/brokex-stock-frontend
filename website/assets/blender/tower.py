"""brokex protocol • miniature exchange district. Run Blender in background with factory startup."""
import bpy as b, sys
from pathlib import Path
from math import sin, cos, pi, radians, atan2, hypot
from mathutils import Vector
src=Path(__file__).resolve().parent/"tower"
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
bg.inputs[0].default_value=(.18,.32,1,1)
bg.inputs[1].default_value=.43
def mat(name,c,r=.29,m=.05,t=0):
    a=b.data.materials.new(name); a.use_nodes=True
    a.diffuse_color=(*c,1)
    p=a.node_tree.nodes.get('Principled BSDF').inputs
    for prop,val in [('Base Color',(*c,1)),('Roughness',r),('Metallic',m),('Transmission Weight',t),('Coat Weight',.23),('Coat Roughness',.2)]:
        p[prop].default_value=val
    return a
milk=mat("Pearl porcelain",(.91,.86,.78),.26,.24)
ice=mat("Opaline",(.49,.72,1),.2,.15,.13)
edge=mat("Ivory trim",(1,.76,.44),.24,.62)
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
# Architectural drum shared by all nine elevations, with alternating facade bays.
layer=int(key)
def band(z,r,h,m,x=0,y=0,n=96):
    return ring('Moulding',z,r,h,m,root,x,y,n)
def radial(name,t,r,z,dims,m,bev=.009):
    o=box(name,(r*cos(t),r*sin(t),z),dims,m,bev)
    o.rotation_euler.z=t
    return o
def loop(z,r,a,m,x=0,y=0,n=80):
    pts=[];faces=[]
    for i in range(n):
        t=i*2*pi/n
        for j in range(10):
            u=j*2*pi/10
            pts.append(((r+a*cos(u))*cos(t),(r+a*cos(u))*sin(t),a*sin(u)))
            v=i*10+j;w=i*10+(j+1)%10
            faces.append((v,(v+10)%(10*n),(w+10)%(10*n),w))
    return mesh('Conduit',pts,faces,(x,y,z),m)
def orb(x,y,z,r,m):
    lathe('Lens',(x,y,z),[(r*sin(i*pi/24),max(.001,r*cos(i*pi/24))) for i in range(-12,13)],m)
def bridge(x,y,z,X,Y,Z,r,m):
    d=Vector((X-x,Y-y,Z-z))
    o=ring('Link',0,r,d.length,m,root,n=20)
    o.location=((X+x)*.5,(Y+y)*.5,(Z+z)*.5)
    o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def seal(x,y,z,r=.46,m=blue):
    band(z,r,.10,m,x,y,48)
    loop(z+.045,r*.85,.017,edge,x,y,48)
def deck():
    band(-1.85,2.29,1.8,blue)
    # Lower gallery and cornice are only revealed as this level rises.
    band(-3.04,2.18,.71,navy)
    for i in range(40):
        radial("Gallery pier",i*pi/20,2.22,-3.04,(.17,.102,.62),ice,.015)
    for z,r,h,m in [(-3.36,2.32,.08,edge),(-3.47,2.41,.15,milk),
                    (-3.61,2.32,.15,blue),(-3.7,2.25,.06,edge)]:
        band(z,r,h,m)
    for z,r,h,m in [(-2.09,2.41,.18,edge),(-1.95,2.5,.14,milk),(-1.80,2.46,.21,glass),(-1.69,2.42,.09,edge),(-1,2.28,1.34,navy),(-.38,2.43,.14,edge),(-.28,2.52,.1,blue),(-.155,2.54,.18,milk),(-.035,2.46,.07,edge),(.005,2.23,.026,ice)]:
        band(z,r,h,m)
    for j in range(24):
        t=j*pi/12
        if layer%3==1:
            radial("Window",t,2.284,-1.03,(.045,.52,1.14),glass)
            radial("Crossbar",t,2.32,-.86,(.04,.51,.034),edge)
            x=2.33*cos(t+pi/24);y=2.33*sin(t+pi/24)
            lathe('Flute',(x,y,-1.05),[(-.61,.12),(-.52,.12),(-.48,.083),(.48,.072),(.51,.12),(.6,.12)],milk,n=24)
        elif layer%3==2:
            for k in range(2):
                radial("Blade",t+k*pi/24,2.34,-1.03,(.17,.145,1.2),milk)
        else:
            radial("Glazed wall",t,2.295,-1.03,(.054,.565,1.2),blue if j%2 else glass)
            radial('Mullion',t+pi/24,2.34,-1.03,(.06,.042,1.21),edge)
    for i in range(3):band(-2.26-i*.21,2.35,.105,milk if i!=1 else edge)
    for i in range(4):radial('Inlaid stripe',i*pi/2,2.34,.005,(.23,.047,.03),blue)
    loop(.018,2.16,.018,milk)
deck()
if layer==1:
    # A faceted glass observatory, with a brass meridian over the spire.
    for z,r,h,m in [(.09,2.12,.15,milk),(.22,2.03,.12,blue),(.31,2.12,.09,edge)]:band(z,r,h,m)
    profile=[(.35+2.01*sin(i*pi/40),2.02*cos(i*pi/40)) for i in range(19)]
    lathe('Crystal sky',(0,0,0),profile,glass,n=64)
    for j in range(32):
        t=j*pi/16
        vv=[((r+.025)*cos(t+a),(r+.025)*sin(t+a),z+.025) for z,r in profile for a in (-.039,.039)]
        mesh('Enamel panel',vv,[(i,i+1,i+3,i+2) for i in range(0,len(vv)-2,2)],(0,0,0),ice if j%2 else milk)
    band(2.35,.51,.105,edge);band(2.46,.445,.13,blue);band(2.56,.5,.085,milk)
    orb(0,0,2.89,.16,glass)
    for a in (-.45,.45):
        loop(2.89,.325,.025,edge).rotation_euler=(1.03,a,.65)
    band(2.86,.022,.76,edge)
elif layer==2:
    # On-ramp. Two payment cards above a hub that connects several networks.
    seal(0,0,.1,1.22)
    for j in range(8):
        t=pi*j/4;x=1.73*cos(t);y=1.73*sin(t)
        bridge(0,0,.09,x,y,.09,.052,edge)
        band(.135,.27,.25,milk,x,y,6);band(.277,.18,.045,blue,x,y,6)
    for i in [0,1]:
        g=group("Bank card",(0,.4-.82*i,1.14-i*.13),root)
        g.rotation_euler=(-.26,-.23+.36*i,.18+.14*i)
        box("Card",(0,0,0),(2.63,.148,1.61),glass if i==0 else milk,.073,g)
        box("Stripe",(0,-.077,-.37),(2.6,.01,.265),edge if i==0 else blue,.004,g)
        box("Chip",(-.79,-.08,.24),(.48,.04,.34),edge,.019,g)
        for k in range(-1,2):box("Pin",(-.79+k*.09,-.105,.24),(.012,.009,.31),navy,.003,g)
        for k in range(3):box('Bank',(.82+k*.11,-.081,.38),(.067,.016,.25),sky if k==1 else navy,.005,g)
elif layer==3:
    band(.51,1.6,.98,glass)
    for i in range(40):radial("Reed",i*pi/20,1.61,.52,(.082,.054,.81),milk)
    for z,r,h,m in [(.1,1.72,.16,edge),(.98,1.69,.105,edge),(1.095,1.56,.13,milk),(1.18,1.37,.05,blue),(1.22,1.18,.06,ice),(1.38,.29,.27,edge),(1.56,.225,.16,navy)]:band(z,r,h,m)
    for i in range(12):
        t=i*pi/6
        band(1.184,.079,.095,edge,1.46*cos(t),1.46*sin(t),6)
        if i%2==0:radial('Spoke',t,.51,1.565,(.75,.084,.085),milk)
    loop(1.56,.877,.082,blue);loop(1.62,.873,.018,edge)
elif layer==4:
    # Token inventory with two rows of indexed certificates.
    for col in [-1,1]:
        g=group("Inventory",(col*.86,0,0),root)
        for j in range(6):
            row=group('Security',(0,.79-.305*j,1.15-.105*j),g)
            row.rotation_euler.x=-.14
            box('Bond',(0,0,0),(1.38,.105,1.35),[glass,milk,blue][j%3],.049,row)
            box('Index',(-.32,-.062,.484),(.56,.03,.075),edge,.014,row)
        for j in [-1,1]:
            box('Rail',(.73*j,0,.49),(.103,2.13,.91),ice,.028,g)
        box('Tray',(0,-1.05,.48),(1.56,.115,.9),milk,.045,g)
        box('Handle',(0,-1.145,.53),(.76,.11,.21),blue,.035,g)
        box('Label',(0,-1.206,.53),(.5,.015,.057),edge,.006,g)
elif layer==5:
    # Two opposed exchange lanes and a candlestick series.
    for i in range(2):
        pts=[(-1.57,-.2),(.88,-.2),(.88,-.53),(1.65,0),(.88,.53),(.88,.2),(-1.57,.2)]
        a=prism('Swap lane',pts,.23,(0,(i-.5)*1.48,.38),[blue,edge][i],.055);a.rotation_euler.z=i*pi
        for j in [-1,1]:band(.146,.17,.257,milk,j*.89,(i-.5)*1.48)
    for j,z in enumerate([.76,1.33,1.08,1.59,1.94]):
        x=(j-2)*.49
        band(z/2,.045,z+.46,edge,x,0)
        box('Spread',(x,0,z-.27),(.325,.31,.76),[glass,blue,milk,sky,blue][j],.026)
elif layer==6:
    # Hexagonal oracle and six independent data inputs.
    band(.14,1.07,.23,milk,n=6);band(.33,.86,.16,blue,n=6)
    orb(0,0,1.15,.42,glass)
    for j in range(6):
        t=j*pi/3
        x=1.74*cos(t);y=1.74*sin(t)
        bridge(x,y,.10,0,0,.10,.045,edge)
        band(.27,.254,.49,blue,x,y,6)
        band(.55,.225,.09,edge,x,y,6)
        orb(x,y,.67,.141,ice)
        a=t+pi/6;c=t+pi/2
        bridge(cos(a),0,1.37+sin(a),cos(c),0,1.37+sin(c),.136,blue)
        orb(cos(a),0,1.37+sin(a),.141,milk)
elif layer==7:
    for i,h in enumerate([.79,1.45,1.98]):
        x=(i-1)*1.09
        for z,r,depth,m in [(.13,.53,.215,edge),(.21+h/2,.464,h,glass),(.24+h,.512,.083,edge),(.31+h,.46,.085,milk)]:
            band(z,r,depth,m,x,0)
        for j in range(int(h/.2)):loop(.27+j*.2,.467,.017,ice,x)
        loop(.365+h,.289,.039,blue,x)
        for j in [-1,1]:bridge(x,.34*j,.28,x,.88*j,.24,.062,edge)
    for sign in [-1,1]:
        bridge(-1.16,sign*.91,.24,1.16,sign*.91,.24,.091,milk)
        for x in [-1.17,0,1.17]:band(.16,.178,.26,blue,x,sign*.91)
elif layer==8:
    # Screen-print the existing flat company marks on the tiles.
    for i,ticker in enumerate(['nvda','aapl','msft','googl','amzn','meta','tsla']):
        t=(i-1)*pi/3
        x,y=(0,0) if not i else (1.43*cos(t),1.43*sin(t))
        h=1.01 if not i else .45
        box('Block',(x,y,h/2),(1.03,1.03,h),milk,.077)
        box('Inset',(x,y,h+.01),(.922,.922,.077),blue,.038)
        a=mat(ticker,(1,1,1))
        nodes=a.node_tree.nodes
        p=nodes.get("Principled BSDF").inputs;p["Roughness"].default_value=.68;p["Coat Weight"].default_value=0;p["Specular IOR Level"].default_value=.06
        im=nodes.new("ShaderNodeTexImage");im.image=b.data.images.load(str(src.parents[2]/'public/logos'/(ticker+'-mono.png')));im.image.pack()
        mix=nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.006,.048,.37,1);mix.inputs[2].default_value=(1,1,1,1)
        links=a.node_tree.links;links.new(im.outputs['Alpha'],mix.inputs[0]);links.new(mix.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
        tile=mesh('Mark',[(-.386,-.386,0),(.386,-.386,0),(.386,.386,0),(-.386,.386,0)],[(0,1,2,3)],(x,y,h+.055),a)
        uv=tile.data.uv_layers.new()
        for idx,p in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[idx].uv=p
elif layer==9:
    for i in range(3):
        box("Ledger",(0,0,.22+i*.332),(1.9,1.9,.295),[blue,ice,blue][i],.062)
    box("Base",(0,0,1.118),(1.44,1.44,.169),milk,.048)
    box("Block",(0,0,1.246),(1.05,1.05,.103),blue,.012)
    for j in range(4):
        t=j*pi/2
        for i in range(4):
            radial("Bus",t,1.281+i*.115,.105,(.062,1.08,.151),edge,.01)
        for i in range(-1,2):radial('Node',t,1.85,.237+i*.172,(.359,.883,.148),[blue,ice,milk][i+1],.017)
eye,z,scale=(4.8,-10,5.87),.32,5.46
def aim(o,pt):
    o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def soft(name,at,power,size,tint):
    d=b.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=size[0];d.size_y=size[1];d.color=tint
    o=b.data.objects.new(name,d);S.collection.objects.link(o);o.location=at;aim(o,(0,0,z))
soft('Window',(-4.3,-4.8,8.3),1070,(3,4.7),(1,.615,.245))
soft('Horizon',(4.5,-1,4.8),920,(1.6,6),(.18,.32,1))
soft('Sun',(-1,4,6),900,(3.2,3.8),(1,.80,.52))
soft('Strip',(-4,-2,2),295,(1.5,4),(1,.52,.16))
d=b.data.cameras.new('Elevation');d.type='ORTHO';d.ortho_scale=scale
# Keep the original square framing at the top, extending only the bottom.
d.sensor_fit='HORIZONTAL'
S.render.resolution_y=round(S.render.resolution_x * 10 / 7)
d.shift_y=(S.render.resolution_x - S.render.resolution_y)/(2*S.render.resolution_x)
o=b.data.objects.new('Elevation',d);S.collection.objects.link(o);S.camera=o
o.location=Vector(eye)+Vector((0,0,z));aim(o,(0,0,z))
S.render.filepath='//'+key+'.png'
for area in b.context.screen.areas:
    if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
b.ops.wm.save_as_mainfile(filepath=str(src/(key+'.blend')),compress=True)
b.ops.render.render(write_still=True)
