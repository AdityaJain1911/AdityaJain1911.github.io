"""The photo studio that the opening's glass cards reflect, seen all the way round.

Axes are the site's: y is up and the visitor stands at +z, so that is the picture's middle.
Lights are far brighter than white. RANGE and the cube root keep that in 8 bits, and
glassSlab.ts undoes it.
"""

import json
import math
import sys

import bpy
import numpy as np
from mathutils import Quaternion, Vector

RANGE = 12.0
job = json.loads(sys.argv[sys.argv.index("--") + 1])


def place(x, y, z):
    """From the site's axes to Blender's"""
    return Vector((x, -z, y))


def linear(color):
    values = [int(color[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values]


def card(at, width, height, strength, color="#ffffff", edge=0.12, fade=0.0, lean=0):
    """A soft light that faces the glass. `fade` dims it towards the floor, `lean` tips it
    sideways, in degrees."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=place(*at))
    light = bpy.context.object
    light.scale = (width, height, 1)
    turn = (-place(*at)).to_track_quat("Z", "Y") @ Quaternion((0, 0, 1), math.radians(lean))
    light.rotation_euler = turn.to_euler()
    material = bpy.data.materials.new("light")
    material.use_nodes = True
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()

    def math_node(operation, a, b=None, c=None):
        node = nodes.new("ShaderNodeMath")
        node.operation = operation
        for socket, value in zip(node.inputs, (a, b, c)):
            if hasattr(value, "is_output"):
                links.new(value, socket)
            elif value is not None:
                socket.default_value = value
        return node.outputs[0]

    def rise(value, start, end):
        node = nodes.new("ShaderNodeMapRange")
        node.interpolation_type = "SMOOTHSTEP"
        links.new(value, node.inputs["Value"])
        node.inputs["From Min"].default_value = start
        node.inputs["From Max"].default_value = end
        return node.outputs[0]

    split = nodes.new("ShaderNodeSeparateXYZ")
    links.new(nodes.new("ShaderNodeTexCoord").outputs["UV"], split.inputs[0])
    level = strength
    for axis, across in ((0, width), (1, height)):
        value = split.outputs[axis]
        near = math_node("SUBTRACT", 0.5, math_node("ABSOLUTE", math_node("SUBTRACT", value, 0.5)))
        level = math_node("MULTIPLY", level, rise(near, 0, edge / across))
    if fade:
        lift = math_node("ADD", 1 - fade, math_node("MULTIPLY", split.outputs[1], fade))
        level = math_node("MULTIPLY", level, lift)
    glow = nodes.new("ShaderNodeEmission")
    glow.inputs["Color"].default_value = (*linear(color), 1)
    links.new(level, glow.inputs["Strength"])
    # added to the room behind it, so the soft edges fade into the room and not to black
    over = nodes.new("ShaderNodeAddShader")
    links.new(glow.outputs[0], over.inputs[0])
    links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0], over.inputs[1])
    links.new(over.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    light.data.materials.append(material)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# a dark cove: a floor and walls that only show what the lights spill on them
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=9)
room = bpy.context.object
room.scale.z = 0.62
paint = bpy.data.materials.new("room")
paint.use_nodes = True
surface = paint.node_tree.nodes["Principled BSDF"]
surface.inputs["Base Color"].default_value = (0.11, 0.13, 0.19, 1)
surface.inputs["Roughness"].default_value = 0.7
room.data.materials.append(paint)

# in front, where the flat of a card looks: a big light above, and a wide and a thin
# strip side by side, leaning, for the slanted glare that says glass
card((0.6, 4.4, 3.4), 5.2, 2.2, 7, "#fff8ef", edge=0.5, fade=0.35)
card((-2.5, 1.1, 5.7), 1.5, 6.4, 6, "#eef4ff", edge=0.1, fade=0.75, lean=24)
card((-1.1, 1.2, 6.0), 0.35, 6.4, 6, "#eef4ff", edge=0.08, fade=0.75, lean=24)
card((5.2, 0.4, 3.0), 0.5, 5.0, 11, edge=0.12)
# at the sides and behind, for the rounded edges
card((-6.2, 0.2, -0.8), 0.6, 5.6, 10, edge=0.15)
card((6.0, 1.0, -2.6), 1.6, 3.6, 5, "#dfe9ff", edge=0.4, fade=0.5)
card((0, 3.2, -6.0), 6.5, 0.7, 7, edge=0.2)
card((0, -4.3, 1.0), 4.5, 1.6, 1.4, "#9db8ff", edge=0.8)
# small touches of Google's colours
card((3.0, -2.2, 5.6), 1.2, 0.7, 2.2, "#4285F4", edge=0.3)
card((-2.2, -2.7, 5.4), 1.2, 0.5, 2.0, "#EA4335", edge=0.3)
card((-5.4, -2.0, -3.6), 1.4, 0.9, 2.4, "#FBBC05", edge=0.3)
card((3.6, -2.2, -5.0), 1.4, 0.9, 2.4, "#34A853", edge=0.3)

camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
camera.data.type = "PANO"
lens = camera.data if hasattr(camera.data, "panorama_type") else camera.data.cycles
lens.panorama_type = "EQUIRECTANGULAR"
camera.rotation_euler = (math.pi / 2, 0, math.pi)
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.engine = "CYCLES"
cycles = bpy.context.preferences.addons["cycles"].preferences
cycles.compute_device_type = "METAL"
cycles.get_devices()
for device in cycles.devices:
    device.use = device.type == "METAL"
scene.cycles.device = "GPU"
scene.cycles.samples = job["samples"]
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = job["width"], job["width"] // 2
scene.render.image_settings.file_format = "OPEN_EXR"
scene.render.filepath = job["work"] + "/studio.exr"
bpy.ops.render.render(write_still=True)

image = bpy.data.images.load(scene.render.filepath)
width, height = image.size
pixels = np.empty(width * height * image.channels, dtype=np.float32)
image.pixels.foreach_get(pixels)
light = pixels.reshape(height, width, image.channels)[::-1, :, :3]
if light.max() < 0.5:
    sys.exit("The studio came out black")
packed = (np.clip(light / RANGE, 0, 1) ** (1 / 3) * 255 + 0.5).astype(np.uint8)
packed.tofile(job["work"] + "/studio.rgb")
