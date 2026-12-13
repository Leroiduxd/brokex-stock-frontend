"""Bake the original AgX studio lighting for independently moving parts."""
import bpy
import runpy
import sys
from pathlib import Path

folder = Path(__file__).resolve().parent
part = runpy.run_path(str(folder / 'tower_rig.py'))['part']
out = folder.parents[1] / 'review' / 'light'
out.mkdir(parents=True, exist_ok=True)

def render(scene, key):
    scene.render.filepath = str(out / (key + '.png'))
    bpy.ops.render.render(write_still=True)

def group(i, o):
    name = o.name.split('.')[0]
    label = part(i, o)
    if i == 1 and name == 'Enamel panel':
        # The ribs turn continuously and must not cast stationary stripes.
        o.hide_render = True
    if i == 1 and name == 'Crystal sky':
        return 'fixed'
    if i == 6 and label == 'Oracle':
        # The hexagon intersects the base as it turns. Keep the shadow
        # of its floating core without stamping a fixed black footprint.
        o.hide_render = True
    if i == 7 and name == 'Moulding' and o.data.materials[0].name == 'Sapphire' and o.matrix_world.translation.z > .3:
        return 'water'
    if i == 8 and name == 'Mark':
        # Print the original logo into its matching inset texture.
        label = 'Tile' + (o.name.split('.')[1] if '.' in o.name else '0')
    if i == 3 and name == 'Spoke':
        o.visible_shadow = False
    if i == 5 and label == 'Housing':
        # The deck turns, exposing the porcelain beneath the two arrows.
        return 'Lanes'
    if label in (None, 'Stand', 'Housing'):
        return 'fixed'
    if i == 4:
        return 'Row' + str(int(label[4:]) % 6)
    if i == 5 and label.startswith('Body'):
        return 'Candles'
    if i == 8:
        j = int(label[4:])
        return 'Tiles' + str(0 if not j else 1 + j % 2)
    return label

def bake(i):
    bpy.ops.wm.open_mainfile(filepath=str(folder / 'tower' / f'{i}.blend'), load_ui=False)
    s = bpy.context.scene
    bpy.context.view_layer.update()
    print('Bake', i, s.render.resolution_x, s.render.resolution_y, flush=True)
    s.cycles.samples = 18
    groups = {o: group(i,o) for o in s.objects if o.type == 'MESH'}
    original_z = {o: o.location.z for o in groups}
    # Camera-only isolation keeps reflections, occlusion and indirect light.
    for key in ['fixed'] + sorted(set(groups.values()) - {'fixed','Dome','Orbit0','Orbit1','Oracle','Wheel'}):
        if key.startswith('Wick'):
            continue
        for o, label in groups.items():
            o.visible_camera = key == label
            if i == 8 and label.startswith("Tiles"):
                # Sample the shadow with a small gap beneath a lifted tile.
                o.location.z = original_z[o] + (.15 if key == 'fixed' else 0)
            if i == 9 and key.startswith('Ledger') and label.startswith('Ledger'):
                # Illuminate the exposed face with the upper tiers separated.
                gap = max(0, int(label[-1]) - int(key[-1]))
                o.location.z = original_z[o] + gap * .37
        s.render.use_border = key != 'fixed'
        s.render.border_min_y = .39
        render(s, str(i) if key == 'fixed' else f'{i}-{key}')
    if i == 1:
        # Project the two finishes onto the moving ribs in camera space.
        for o, label in groups.items():
            o.visible_camera = label == 'fixed'
        for key in ['Opaline', 'Pearl porcelain']:
            bpy.data.objects['Crystal sky'].data.materials[0] = bpy.data.materials[key]
            s.render.use_border = True
            s.render.border_min_y = .53
            render(s, '1-' + key.split()[0])
    if i == 3:
        # Normal-space lookups for the parts that rotate through a full turn.
        for o in groups:
            o.hide_render = o.matrix_world.translation.z > .03
            o.visible_camera = False
        s.render.use_border = False
        s.render.resolution_x = s.render.resolution_y = 384
        s.camera.data.shift_y = 0
        s.camera.data.ortho_scale = 1.2
        s.camera.location.z += 1.2 - .32
        bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=.6, location=(0,0,1.2))
        ball = bpy.context.object
        bpy.ops.object.shade_smooth()
        for key in ['Pearl porcelain', 'Cobalt enamel', 'Ivory trim', 'Sapphire']:
            ball.data.materials.clear()
            ball.data.materials.append(bpy.data.materials[key])
            render(s, 'cap-' + key.split()[0])

for i in (map(int, sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else range(1,10)):
    bake(i)
