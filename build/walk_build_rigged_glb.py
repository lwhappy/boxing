"""Rig the high-heeled Tripo character with a Mixamo skeleton and bake walk clips.

The Tripo FBX is a static T-pose mesh (no armature). We:
 1. import a standard Mixamo female rig (Claire), strip its mesh/action,
 2. scale it so the REAL head top (Head tail, not the HeadTop_End dummy) maps
    to the model height, then vertically remap landmarks so bones sit inside
    the visible limbs,
 3. bind the Tripo mesh with Blender automatic weights (non-deform helper
    bones disabled so fingers/twist/hair do not steal weights),
 4. import selected Mixamo walk FBX clips, strip horizontal root motion,
 5. export one GLB whose animation clips can be switched in Three.js.

Usage:
  Blender -b --factory-startup -P build/walk_build_rigged_glb.py
"""
import bpy
import os
import bisect
from mathutils import Vector

ANIM = "/Users/justrun/project/boxing-3/build/walk_animations"
RIG = os.path.join(ANIM, "Claire_rig.fbx")
MODEL = "/Users/justrun/project/walk pose/穿高跟鞋的欧美美少女3d模型/tripo_convert_8e5143d6-ee42-40d3-92ca-1cf20807d39d.fbx"
OUT = "/Users/justrun/project/boxing-3/web/sport/walking-personalities/assets/walking-lady.glb"
TEST = "/tmp/walking-lady-test.glb"
os.makedirs(os.path.dirname(OUT), exist_ok=True)

FPS = 30.0
CLIPS = [
    ("Swagger_Walk.fbx", "swagger"),
    ("Sad_Walk.fbx", "sad"),
    ("Drunk_Walk.fbx", "drunk"),
    ("Catwalk_Walking.fbx", "catwalk"),
    ("Sneak_Walk_2.fbx", "sneak"),
    ("Texting_And_Walking.fbx", "texting"),
    ("Old_Man_Walk.fbx", "shuffle"),
    ("Injured_Walk.fbx", "injured"),
    ("Happy_Walk.fbx", "happy"),
]

# Vertical landmark remap, expressed in the skeleton coordinates AFTER the
# head-top scale is applied. Mixamo's proportions put the shoulders at z=0.71
# while this stylized model's arms sit at z=0.79; knees need a smaller push.
# Piecewise linear so every joint lands inside the corresponding body part.
ZMAP_KEYS = [0.000, 0.056, 0.255, 0.438, 0.483, 0.575, 0.617, 0.710, 0.740, 0.791, 1.000]
ZMAP_VALS = [0.000, 0.050, 0.280, 0.480, 0.505, 0.615, 0.665, 0.790, 0.835, 0.870, 1.000]


def remap(x, keys, vals):
    if x <= keys[0]:
        return vals[0]
    if x >= keys[-1]:
        return vals[-1]
    i = bisect.bisect_right(keys, x) - 1
    t = (x - keys[i]) / (keys[i + 1] - keys[i])
    return vals[i] * (1 - t) + vals[i + 1] * t


def fcurves(act):
    return act.fcurves if not act.is_action_layered else act.layers[0].strips[0].channelbags[0].fcurves


# Bones that must not drive the mesh: helper/twist/hair/skirt/fingers. Leaving
# them deformable makes Blender's heat weights smear arm/hand verts onto twist
# and finger bones, which is what produced twisted hands before.
def is_deform_bone(name):
    n = name.replace("mixamorig:", "")
    if n.startswith("HeadTop_End"):
        return False
    if "Twist" in n or "Hair" in n or "Bow" in n or "Breast" in n or "Skirt" in n or "Toe_End" in n:
        return False
    if n.endswith("Hand") or n.endswith("Shoulder"):
        return True
    if "Hand" in n and any(k in n for k in ("Thumb", "Index", "Middle", "Ring", "Pinky")):
        return False
    return True


bpy.ops.wm.read_factory_settings(use_empty=True)

# ---- 1. import the standard rig, keep only the armature -------------------
bpy.ops.import_scene.fbx(filepath=RIG)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
for o in list(bpy.data.objects):
    if o is not arm:
        bpy.data.objects.remove(o, do_unlink=True)
arm.animation_data_clear()
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
arm.name = "WalkingLadyRig"
arm.data.name = "WalkingLadySkeleton"

# Apply FBX rotation/scale, then scale by the REAL head top. The Head bone
# tail is the top of the skull; HeadTop_End is a dummy that extends ~37 cm
# higher and must be ignored for scale, otherwise the whole body is squashed.
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
head_tail = arm.matrix_world @ arm.data.bones["mixamorig:Head"].tail_local
k = 1.0 / head_tail.z
arm.scale = (k, k, k)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
print(f"head-top scale k={k:.5f}  (old bbox scale was {1/2.1334:.5f})")

# ---- 2. calibrate bone positions to the visible body ---------------------
# Snapshot every original z BEFORE touching anything. Shoulder -> Arm are
# connected bones: moving the shoulder's tail auto-moves the arm's head, so
# reading eb.head inside the loop and remapping it again double-shifts the
# joint (0.71 -> 0.79 -> 0.869), which is what broke the arm chain and made
# the shoulders/upper arms collapse when animated.
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
snap = {eb.name: (eb.head.z, eb.tail.z, eb.use_connect) for eb in arm.data.edit_bones}
for eb in arm.data.edit_bones:
    hz, tz, connected = snap[eb.name]
    eb.tail.z = remap(tz, ZMAP_KEYS, ZMAP_VALS)
    if not connected:  # connected heads are driven by the parent tail
        eb.head.z = remap(hz, ZMAP_KEYS, ZMAP_VALS)
bpy.ops.object.mode_set(mode="OBJECT")
for b in arm.data.bones:
    b.use_deform = is_deform_bone(b.name)
print("calibrated skeleton:", len(arm.data.bones), "bones,",
      sum(1 for b in arm.data.bones if b.use_deform), "deform")

# ---- 3. import and skin the static model ---------------------------------
bpy.ops.import_scene.fbx(filepath=MODEL)
mesh = next(o for o in bpy.data.objects if o.type == "MESH")
mesh.name = "WalkingLadyMesh"
bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
bpy.context.view_layer.objects.active = mesh
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
mod = next(m for m in mesh.modifiers if m.type == "ARMATURE")
mod.use_deform_preserve_volume = True
print("skinned:", mesh.name, "verts", len(mesh.data.vertices), "groups", len(mesh.vertex_groups))

# ---- 3b. Web material: keep only 1K base color + normal ------------------
orig_mat = mesh.data.materials[0]
tex_images = [n.image for n in orig_mat.node_tree.nodes if n.type == "TEX_IMAGE" and n.image]
def find_tex(token):
    return next((i for i in tex_images if token in (i.filepath + " " + i.name).lower()), None)
base_img = find_tex("basecolor")
normal_img = find_tex("normal")
assert base_img and normal_img, f"missing textures: {[i.filepath for i in tex_images]}"
for img, size in ((base_img, 1024), (normal_img, 1024)):
    if max(img.size) > size:
        img.scale(size, size)
base_img.colorspace_settings.name = "sRGB"
base_img.filepath_raw = "/tmp/walking-lady-basecolor.jpg"
base_img.file_format = "JPEG"
base_img.save()
normal_img.colorspace_settings.name = "Non-Color"
normal_img.filepath_raw = "/tmp/walking-lady-normal.png"
normal_img.file_format = "PNG"
normal_img.save()

mat = bpy.data.materials.new("WalkingLadyWebMat")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
out.location = (520, 0)
principled = nt.nodes.new("ShaderNodeBsdfPrincipled")
principled.location = (260, 0)
principled.inputs["Roughness"].default_value = 0.72
principled.inputs["Metallic"].default_value = 0.0
base_tex = nt.nodes.new("ShaderNodeTexImage")
base_tex.location = (-20, 120)
base_tex.image = base_img
normal_tex = nt.nodes.new("ShaderNodeTexImage")
normal_tex.location = (-20, -180)
normal_tex.image = normal_img
normal_map = nt.nodes.new("ShaderNodeNormalMap")
normal_map.location = (220, -180)
normal_map.inputs["Strength"].default_value = 0.75
nt.links.new(base_tex.outputs["Color"], principled.inputs["Base Color"])
nt.links.new(normal_tex.outputs["Color"], normal_map.inputs["Color"])
nt.links.new(normal_map.outputs["Normal"], principled.inputs["Normal"])
nt.links.new(principled.outputs["BSDF"], out.inputs["Surface"])
mesh.data.materials.clear()
mesh.data.materials.append(mat)
print("web material: 1024px base color + normal")

# ---- 4. import Mixamo clips ----------------------------------------------
bpy.context.scene.render.fps = int(FPS)
bpy.context.scene.render.fps_base = 1.0
made = []
for filename, name in CLIPS:
    before = set(bpy.data.actions.keys())
    bpy.ops.import_scene.fbx(filepath=os.path.join(ANIM, filename))
    imported = [bpy.data.actions[n] for n in bpy.data.actions.keys() if n not in before]
    assert imported, f"no action in {filename}"
    act = imported[0]

    fps_after = bpy.context.scene.render.fps
    kf = FPS / fps_after
    if abs(kf - 1.0) > 1e-6:
        for f in fcurves(act):
            for kp in f.keyframe_points:
                kp.co.x *= kf
                kp.handle_left.x *= kf
                kp.handle_right.x *= kf
            f.update()
        bpy.context.scene.render.fps = int(FPS)

    # Walk in place: drop all hips root translation.
    dropped = 0
    for f in list(fcurves(act)):
        if f.data_path == 'pose.bones["mixamorig:Hips"].location':
            if act.is_action_layered:
                act.layers[0].strips[0].channelbags[0].fcurves.remove(f)
            else:
                act.fcurves.remove(f)
            dropped += 1

    act.name = name
    act.use_fake_user = True
    fr = act.frame_range
    print(f"clip {name:10s} frames={fr[0]:.0f}..{fr[1]:.0f} dur={(fr[1]-fr[0])/FPS:.2f}s root_dropped={dropped}")

    for o in list(bpy.data.objects):
        if o.type == "ARMATURE" and o is not arm:
            bpy.data.objects.remove(o, do_unlink=True)
        elif o.type == "MESH" and o is not mesh:
            bpy.data.objects.remove(o, do_unlink=True)

    ad = arm.animation_data or arm.animation_data_create()
    track = ad.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, int(fr[0]), act)
    strip.name = name
    track.mute = False
    ad.action = None
    made.append(name)

# ---- 5. export animated GLB -----------------------------------------------
# IMPORTANT: every NLA track is active during the build, so the scene is in a
# blended walk pose at frame 1.  export_apply=True would bake that pose into
# the GLB bind pose, then Three.js would apply walk rotations on top of it ->
# collapsed shoulders / twisted arms.  Reset to the TRUE fitted T-pose first.
ad = arm.animation_data
if ad:
    ad.action = None
    for t in ad.nla_tracks:
        t.mute = True
for pb in arm.pose.bones:
    pb.matrix_basis.identity()
bpy.context.scene.frame_set(1)
bpy.context.view_layer.update()
print("export bind pose reset: all NLA muted, pose cleared")

import sys
target = TEST if "--test" in sys.argv else OUT
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
mesh.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(
    filepath=target,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_animations=True,
    export_animation_mode="NLA_TRACKS",
    export_optimize_animation_size=False,
    export_skins=True,
    export_morph=False,
    export_yup=True,
    export_image_format="AUTO",
)
print("wrote", target, "size", os.path.getsize(target) / 1024 / 1024, "MB")
print("clips", made)
