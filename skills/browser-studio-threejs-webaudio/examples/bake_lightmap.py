# Bake a whole static scene into ONE lightmap, then export a GLB with a single unlit-looking material.
# Run inside your Blender build script after the scene is modelled and lit.
import bpy, os, numpy as np
R = bpy.context
scene = R.scene
STATIC = [o for o in scene.objects if o.type == 'MESH' and not o.name.startswith(('P_', 'SPECIAL_'))]
for o in R.selected_objects: o.select_set(False)
for o in STATIC: o.select_set(True)
R.view_layer.objects.active = STATIC[0]
bpy.ops.object.join()
shop = R.view_layer.objects.active; shop.name = 'SHOP'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = shop.data
lm = me.uv_layers.new(name='LM'); me.uv_layers.active = lm
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.002)
bpy.ops.uv.pack_islands(margin=0.002, rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')

SIZE = 4096
img = bpy.data.images.new('lm', SIZE, SIZE, float_buffer=True)
for m in me.materials:
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img
    m.node_tree.nodes.active = n          # the bake target is the active image node

scene.render.engine = 'CYCLES'
scene.cycles.samples = 384; scene.cycles.use_denoising = False
scene.render.bake.margin = 12
bpy.ops.object.bake(type='COMBINED')

# tone-map the radiance yourself: exposure, soft shoulder, sRGB
px = np.array(img.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)
rgb = px[..., :3] * 1.25
rgb = np.clip(rgb / (1 + rgb * 0.55), 0, 1)
rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
out = bpy.data.images.new('lm_srgb', SIZE, SIZE)
out.pixels = np.concatenate([np.clip(rgb, 0, 1), np.ones((SIZE, SIZE, 1), np.float32)], axis=2).ravel()
out.filepath_raw = 'assets/lm.png'; out.file_format = 'PNG'; out.save()

# one material, lightmap UV only, lights removed: the page just shows the texture
while len(me.uv_layers) > 1: me.uv_layers.remove([u for u in me.uv_layers if u.name != 'LM'][0])
m = bpy.data.materials.new('BAKED'); m.use_nodes = True
t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath('assets/lm.png'))
m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
me.materials.clear(); me.materials.append(m)
for o in list(scene.collection.objects):
    if o.type == 'LIGHT': bpy.data.objects.remove(o, do_unlink=True)
