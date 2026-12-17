"""Run this file in Blender after editing a supplied .blend in the fleet folders."""
import bpy
from pathlib import Path
model = Path(bpy.data.filepath)
base = model.parent
if base.name not in ('02-blender', '03-meshy', '04-final') or not (base/'cars.json').is_file():
    raise RuntimeError('models 配下の編集用 .blend を開いてください。')
if base.name == '02-blender' and model.stem == 'Kagura-Race':
    raise RuntimeError('この車は Phase 1 のスタジオシーンです。専用の書き出しが必要です。')
if bpy.context.mode != "OBJECT":
    bpy.ops.object.mode_set(mode="OBJECT")
root = bpy.data.objects['KaguraGT' if model.stem=='Kagura-Race' else 'RaceCar']
parts = [root, *root.children_recursive]
required = {'Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR','Chassis','BrakeLights','RunningLights','Shell','BrakeCalipers','Headlamps','Panel_Reveals'}
missing = required.difference(o.name for o in parts)
if missing:
    raise ValueError("Missing nodes " + str(sorted(missing)))
selection = list(bpy.context.selected_objects)
active = bpy.context.view_layer.objects.active
dest = model.with_suffix('.glb')
temp = model.with_suffix('.build.glb')
try:
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:
        o.select_set(True)
        if not o.select_get():
            raise ValueError('Cannot select '+o.name)
    bpy.context.view_layer.objects.active = root
    result = bpy.ops.export_scene.gltf(
        filepath=str(temp),export_format='GLB',use_selection=True,
        export_cameras=False,export_lights=False,export_yup=True,
        export_extras=True,export_animations=False,export_vertex_color='MATERIAL',
        export_image_format='JPEG',export_jpeg_quality=90 if model.stem=="Kagura-Race" else 92,export_image_quality=90 if model.stem=="Kagura-Race" else 86)
    if 'FINISHED' not in result:
        raise RuntimeError('GLB export failed')
    temp.replace(dest)
finally:
    bpy.ops.object.select_all(action='DESELECT')
    for o in selection:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active
print("Updated",dest.name)
