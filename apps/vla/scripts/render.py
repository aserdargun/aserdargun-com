"""Run with Blender 5.1 in background mode. Reads PDT's model without saving it."""
import json
import math
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

lab = Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(lab.parent / "pdt/source/p101_master.blend"))
scene = bpy.context.scene
for obj in bpy.data.objects:
    if obj.type == 'LIGHT':
        obj.hide_render = True


def material(name, color, metallic=0, roughness=.36):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes['Principled BSDF']
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metallic
    shader.inputs['Roughness'].default_value = roughness
    return mat


steel = material("Chrome", (.65, .69, .73), .95, .18)
trim = material("Stainless", (.42, .48, .56), .84, .31)
brass = material("Brass", (.62, .315, .075), .83, .27)
black = material("Seal", (.015, .017, .02), .17)
slate = material("Stand", (.073, .082, .092), .65)
wall = material("Wall", (.245, .27, .31), 0, .73)
enamel = material("Enamel", (.70, .73, .74))
teal = bpy.data.materials['MAT_CAST_TEAL']
teal.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.012, .195, .20, 1)


def finish(mat, bevel):
    o = bpy.context.object
    o.data.materials.append(mat)
    mod = o.modifiers.new("Edge", 'BEVEL')
    mod.width = bevel
    mod.segments = 3
    o.modifiers.new("Normals", 'WEIGHTED_NORMAL')
    return o


def box(loc, size, mat, bevel=.005):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    bpy.context.object.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(mat, bevel)


def cylinder(loc, r, depth, mat, axis='Z', n=96, bevel=.002):
    rot = {'X': (0, math.pi / 2, 0), 'Y': (math.pi / 2, 0, 0), 'Z': (0, 0, 0)}
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=depth, location=loc, rotation=rot[axis])
    return finish(mat, bevel)


# A panelled workshop, services and risers behind the healthy P-101 assembly.
box((0, 1.6, 1.2), (10, .18, 3), slate)
for i in range(-8, 9):
    box((i * .56, 1.48, 1.25), (.555, .1, 2.5), wall)
    for h in [.08, 1.08]:
        cylinder((i * .56 + .25, 1.424, h), .009, .016, trim, 'Y', 6)
for x, r in [(-2.03, .092), (-1.83, .047), (-1.41, .022), (-1, .056), (-.82, .021),
             (-.06, .028), (.04, .028), (.92, .072), (1.15, .043), (1.84, .12)]:
    cylinder((x, 1.19, 1.15), r, 2.3, trim)
    for z in [.36, .398, .86, .884]:
        cylinder((x, 1.19, z), r * 1.25, .022, steel)
cylinder((0, 1.1, .38), .03, 8, trim, 'X')
box((-.52, 1.31, .78), (.38, .18, .53), wall)
box((-.52, 1.21, .78), (.36, .03, .51), trim)
box((-.60, 1.19, .86), (.11, .01, .1), black)
cylinder((.58, .263, 1.58), .067, .6, trim)
box((-.17, 0, .015), (2.22, .84, .05), slate)

# The dials live on a remote instrument rack. No port can be inferred from plumbing.
xs = [-.42, .22]
for x in xs:
    box((x, -.75, .12), (.082, .081, .24), slate)
    box((x, -.75, .19), (.456, .116, .128), slate)
    box((x, -.814, .19), (.404, .018, .09), trim)
    box((x, -.824, .19), (.398, .008, .086), black)
    for dx in [-.18, .18]:
        cylinder((x + dx, -.83, .19), .009, .006, steel, 'Y', 8)
    cylinder((x, -.75, .393), .035, .29, brass)
    for h, r, d, n in [(.275,.063,.046,96), (.301,.054,.016,96), (.331,.046,.04,6),
                        (.461,.044,.016,96), (.49,.062,.05,6), (.523,.056,.024,96)]:
        cylinder((x, -.75, h), r, d, brass, n=n)
    cylinder((x, -.75, .733), .245, .116, trim, 'Y', bevel=.01)
    cylinder((x, -.804, .733), .25, .04, steel, 'Y', bevel=.007)
    cylinder((x, -.824, .733), .237, .004, black, 'Y')
    cylinder((x, -.827, .733), .229, .004, enamel, 'Y')
    bpy.ops.mesh.primitive_torus_add(major_radius=.244, minor_radius=.0075, major_segments=128,
                                   minor_segments=16, location=(x, -.825, .733), rotation=(math.pi/2, 0, 0))
    bpy.context.object.data.materials.append(steel)
    bpy.ops.object.shade_smooth()
box((-.1, -.74, .19), (1.02, .06, .067), slate)
box((-.1, -.75, .073), (.434, .034, .096), trim)
box((-.1, -.769, .073), (.426, .01, .09), black)
for x in [-.29,.09]:
    cylinder((x, -.776, .073), .009, .01, steel, 'Y', 8)
bpy.ops.object.text_add(location=(-.1, -.775, .072), rotation=(math.pi/2, 0, 0))
text = bpy.context.object.data
text.body = 'P-101'
text.align_x = text.align_y = 'CENTER'
text.size = .082
text.extrude = .001
text.materials.append(enamel)

center = Vector((-.1, -.75, .55))
for pos, power, w, h, color in [
    ((-1.6, -2.5, 3.8), 235, 3.2, 2, (1, .93, .84)),
    ((1.8, -1.5, 2.0), 122, 1, 2.6, (.78, .89, 1)),
    ((-2, .68, 1.55), 90, 1.2, 1.9, (.8, .86, 1)),
    ((.1, .93, 2.55), 265, 3.6, .46, (1, 1, 1)),
]:
    bpy.ops.object.light_add(type='AREA', location=pos)
    light = bpy.context.object
    light.rotation_euler = (center - light.location).to_track_quat('-Z', 'Y').to_euler()
    light.data.shape = 'RECTANGLE'
    light.data.size = w
    light.data.size_y = h
    light.data.energy = power
    light.data.color = color

scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 2000, 1040
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 92
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -.62
scene.world.node_tree.nodes["Background"].inputs[1].default_value = .16
cam = scene.camera
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2.14


def project(x, y, z):
    p = world_to_camera_view(scene, cam, Vector((x, y, z)))
    return [round(p.x * 1000, 3), round((1 - p.y) * 520, 3)]


# Store the two projected basis vectors as well as centres so ticks and lettering
# stay on the dial plane when the robot moves to the oblique camera.
frames = {}
for name, yaw, pitch in [('front', 0, .055), ('side', .5, .18)]:
    cam.location = center + Vector((math.sin(yaw), -math.cos(yaw), math.tan(pitch))) * 4
    cam.rotation_euler = (center - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.view_layer.update()
    ox, oy = project(0, 0, 0)
    xx, xy = project(.00229, 0, 0)
    _, yy = project(0, 0, -.00229)
    frames[name] = {
        'matrix': [round(v, 3) for v in [xx - ox, xy - oy, 0, yy - oy]],
        'faces': [project(x, -.829, .733) for x in xs],
        'plates': [project(x, -.829, .19) for x in xs],
    }
    scene.render.filepath = str(lab / 'public' / (name + '.webp'))
    bpy.ops.render.render(write_still=True)
(lab / 'src/projection.json').write_text(json.dumps(frames, indent=2) + '\n')
