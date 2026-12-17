"""Export the Kagura Phase 1 studio scene in a temporary Blender session."""
from collections import defaultdict
from pathlib import Path

import bpy

source = Path(bpy.data.filepath)
if not bpy.app.background or source.parts[-2:] != ("02-blender", "Kagura-Race.blend"):
    raise RuntimeError("Run this script with blender -b models/02-blender/Kagura-Race.blend")

scene = bpy.context.scene
root = next(o for o in bpy.data.objects if o.name.startswith("KAGURA GT-R"))
root.name = "KaguraGT"
groups = defaultdict(list)
wheels = {}

# Leave the studio rig, lights, cameras and backdrop outside the selection.
bpy.ops.object.select_all(action="DESELECT")
for obj in root.children_recursive:
    if obj.type == "EMPTY":
        wheels[obj.name.replace(".", "_")] = obj
        continue
    for mod in obj.modifiers:
        if mod.type == "SUBSURF":
            mod.levels = min(mod.levels, 1)
        if mod.type == "BEVEL":
            mod.segments = min(mod.segments, 2)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
bpy.ops.object.convert(target="MESH")

for obj in root.children_recursive:
    if obj.type != "MESH":
        continue
    material = obj.active_material.name if obj.active_material else ""
    if obj.parent.name.startswith("Wheel."):
        key = obj.parent.name.replace(".", "_")
    elif obj.name.startswith(("Emitter", "High mount LED")):
        key = "BrakeLights"
    elif material == "Stop light":
        key = "RunningLights"
    elif material == "Xenon":
        key = "Headlamps"
    elif obj.name.startswith(("Six piston caliper", "Caliper piston", "Brake marque")):
        key = "BrakeCalipers"
    else:
        key = "Shell"
    groups[key].append(obj)

required = {"BrakeLights", "RunningLights", "BrakeCalipers", "Headlamps", "Shell",
            "Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"}
if required - groups.keys():
    raise ValueError(f"Missing parts {required - groups.keys()}")

# Join small studio details without shifting the wheel pivots.
bpy.ops.object.select_all(action="DESELECT")
body = bpy.data.objects.new("Chassis", None)
scene.collection.objects.link(body)
body.parent = root
for key, parts in groups.items():
    target = bpy.data.objects.new(key, bpy.data.meshes.new(key))
    scene.collection.objects.link(target)
    target.parent = root if key in wheels or key == "BrakeCalipers" else body
    if key in wheels:
        target.location = wheels[key].location
    bpy.context.view_layer.update()
    for obj in parts + [target]:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.join()
    target.select_set(False)
for wheel in wheels.values():
    bpy.data.objects.remove(wheel, do_unlink=True)

# glTF cannot store the original Cycles paint ramp and mixed glass shaders.
opacity = {"Safety glass": .63, "Optical cover": .18, "Ruby lens": .45, "Ruby polycarbonate": .45}
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    tree = mat.node_tree
    bs = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bs:
        continue
    if mat.name.startswith("W01"):
        color = bs.inputs["Base Color"]
        for link in list(color.links):
            tree.links.remove(link)
        color.default_value = (.64, .685, .74, 1)
    if mat.name in opacity:
        out = next(n for n in tree.nodes if n.type == "OUTPUT_MATERIAL")
        tree.links.new(bs.outputs[0], out.inputs[0])
        bs.inputs["Transmission Weight"].default_value = 0
        bs.inputs["Alpha"].default_value = opacity[mat.name]
        mat.surface_render_method = "BLENDED"

for obj in [root, *root.children_recursive]:
    obj.select_set(True)
temp = source.with_suffix(".build.glb")
result = bpy.ops.export_scene.gltf(
    filepath=str(temp), use_selection=True, export_format="GLB", export_yup=True,
    export_cameras=False, export_lights=False, export_animations=False)
if "FINISHED" not in result:
    raise RuntimeError("GLB export failed")
temp.replace(source.with_suffix(".glb"))
