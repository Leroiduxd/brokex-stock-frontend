"""Export named rigid assemblies from the nine Cycles scenes for the web."""
import bpy
from collections import defaultdict
from pathlib import Path


folder = Path(__file__).resolve().parent / "tower"

def part(level, obj):
    name = obj.name.split(".")[0]
    x, y, z = obj.matrix_world.translation
    # Three repeating facades. Export each once and instance it on the web.
    if z < 0 or name == 'Inlaid stripe' or (name == 'Moulding' and abs(z-.005)<.001) or (name == 'Conduit' and abs(z-.018)<.001):
        return 'Stand' if level <= 3 else None
    if level == 1:
        if name == 'Enamel panel' or name == 'Crystal sky':
            return 'Dome'
        if name == 'Conduit' and z > 2:
            return 'Orbit' + str(int(obj.rotation_euler.y > 0))
    if level == 2 and obj.parent.name.startswith('Bank card'):
        return 'Card' + str(int(obj.parent.location.y < 0))
    if level == 3 and (name == 'Spoke' or (name == 'Conduit' and z > 1.5)):
        return 'Wheel'
    if level == 4 and obj.parent.name.startswith('Security'):
        return 'File' + str(round((.79 - obj.parent.location.y)/.305) + (6 if x>0 else 0))
    if level == 5:
        if name == 'Spread':
            return 'Body' + str(2+round(x/.49))
        if name == 'Moulding' and z > .02 and abs(y)<.01:
            return 'Wick' + str(2+round(x/.49))
    if level == 6:
        if name == 'Link' and z > .12 or name == 'Lens' and abs(z-.67)>.01:
            return 'Core' if name == 'Lens' and abs(x)<.01 and abs(z-1.15)<.01 else 'Oracle'
    if level == 7 and name=='Moulding' and obj.data.materials[0].name=='Sapphire' and z>.3:
        # Transparent tank walls and variable water levels are built in Three.
        return None
    if level == 8:
        if name == 'Mark':
            return None  # The Cycles tile maps include the seven printed masks.
        if name in ('Block','Inset'):
            return 'Tile' + str(int(obj.name.split('.')[-1]) if '.' in obj.name else 0)
    if level == 9:
        if name == 'Ledger':
            return 'Ledger' + str(round((z-.22)/.332))
        if name in ('Block','Base'):
            return 'Ledger2'
    return 'Housing'

def export(i):
    bpy.ops.wm.open_mainfile(filepath=str(folder/f'{i}.blend'),load_ui=False)
    scene = bpy.context.scene
    bpy.context.view_layer.update()
    pieces = defaultdict(list)
    for o in scene.objects:
        o.select_set(False)
        if o.type == 'MESH':
            for modifier in o.modifiers:
                if modifier.type=='BEVEL' and modifier.width<.03:
                    modifier.segments=2
            label=part(i,o)
            if label:
                pieces[label].append(o)
                o.select_set(True)
    bpy.context.view_layer.objects.active=next(iter(pieces.values()))[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.select_all(action='DESELECT')
    exports=[]
    for name, meshes in pieces.items():
        for o in meshes:
            world=o.matrix_world.copy()
            o.parent=None
            o.matrix_world=world
            o.select_set(True)
        active=meshes[0]
        bpy.context.view_layer.objects.active=active
        if len(meshes)>1:
            bpy.ops.object.join()
        # Keep a separate pivot so mesh quantization can adjust the child.
        pivot=bpy.data.objects.new('Rig'+name,None)
        scene.collection.objects.link(pivot)
        active.parent=pivot
        exports.extend([pivot,active])
        active.select_set(False)
    for o in exports:
        o.select_set(True)
    print("RIG",i, {k:len(v) for k,v in pieces.items()},flush=True)
    bpy.ops.export_scene.gltf(filepath=str(folder/f'{i}.glb'),use_selection=True,
        export_apply=True,export_animations=False,export_texcoords=False,export_tangents=False)

if __name__ == '__main__':
    for i in range(1,10):
        export(i)
