import math
import os
import bpy

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, metallic=0.45, roughness=0.35, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_bevel(obj, width=0.025, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
    )
    print(f"Exported {path} ({os.path.getsize(path)} bytes)")


def build_agent_figurine():
    """Stylized architectural observatory scholar/automaton figurine (~1.25m tall)."""
    reset_scene()
    body_mat = make_mat("ScholarSlate", (0.14, 0.20, 0.32), metallic=0.52, roughness=0.38)
    accent_mat = make_mat("VisorAccent", (0.95, 0.72, 0.22), metallic=0.3, roughness=0.2, emission=(0.95, 0.72, 0.22), emission_strength=1.5)

    # Sculpted tapered octagonal cloak body
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.31, radius2=0.14, depth=0.82, location=(0, 0, 0.41))
    cloak = bpy.context.active_object
    cloak.name = "scholar_cloak"
    cloak.data.materials.append(body_mat)
    add_bevel(cloak, width=0.03, segments=2)

    # Sculpted shoulder mantle
    bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.25, depth=0.16, location=(0, 0, 0.74))
    mantle = bpy.context.active_object
    mantle.name = "scholar_mantle"
    mantle.scale = (1.12, 0.88, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    mantle.data.materials.append(body_mat)
    add_bevel(mantle, width=0.035, segments=2)

    # Glowing collar core ring (accent)
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.19, minor_radius=0.032, major_segments=24, minor_segments=10, location=(0, 0, 0.84)
    )
    collar = bpy.context.active_object
    collar.name = "core_accent"
    collar.data.materials.append(accent_mat)

    # Sculpted faceted hood / head
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.20, location=(0, 0, 1.05))
    head = bpy.context.active_object
    head.name = "scholar_head"
    head.scale = (0.95, 1.08, 1.02)
    bpy.ops.object.transform_apply(scale=True)
    head.data.materials.append(body_mat)

    # Sleek glowing visor faceplate facing +Y (which maps to -Z or +Z in glTF; align along +Y in Blender -> -Z in Three, so place at -Y for +Z forward!)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.15, 1.05))
    visor = bpy.context.active_object
    visor.name = "visor_accent"
    visor.scale = (0.25, 0.10, 0.085)
    bpy.ops.object.transform_apply(scale=True)
    visor.data.materials.append(accent_mat)
    add_bevel(visor, width=0.015, segments=2)

    # Subtle base ring plinth
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.34, depth=0.06, location=(0, 0, 0.03))
    plinth = bpy.context.active_object
    plinth.name = "scholar_plinth"
    plinth.data.materials.append(body_mat)
    add_bevel(plinth, width=0.015, segments=2)

    export_glb("agent_figurine.glb")


def build_lean_monument():
    """Sculpted architectural astrolabe cradle arches for the Central Lean Checker Courthouse."""
    reset_scene()
    slate_mat = make_mat("MarbleObsidian", (0.12, 0.18, 0.30), metallic=0.55, roughness=0.35)
    brass_mat = make_mat("ObservatoryBrass", (0.78, 0.62, 0.34), metallic=0.85, roughness=0.25)
    emerald_mat = make_mat("LeanEmerald", (0.20, 0.84, 0.60), metallic=0.3, roughness=0.2, emission=(0.12, 0.78, 0.50), emission_strength=1.2)

    # Four graceful vaulted architectural ribs cradling the verification prism
    for i in range(4):
        angle = (i / 4.0) * math.pi * 2.0 + math.pi / 4.0
        curve_data = bpy.data.curves.new(f"ArchRibCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = 0.085
        curve_data.bevel_resolution = 3
        spline = curve_data.splines.new("BEZIER")
        spline.bezier_points.add(2)

        pts = [
            (math.cos(angle) * 2.25, math.sin(angle) * 2.25, 0.0),
            (math.cos(angle) * 1.95, math.sin(angle) * 1.95, 2.35),
            (math.cos(angle) * 0.72, math.sin(angle) * 0.72, 3.65),
        ]
        for idx, co in enumerate(pts):
            bp = spline.bezier_points[idx]
            bp.co = co
            bp.handle_left_type = "AUTO"
            bp.handle_right_type = "AUTO"

        rib_obj = bpy.data.objects.new(f"ArchRib_{i}", curve_data)
        bpy.context.collection.objects.link(rib_obj)
        rib_obj.data.materials.append(slate_mat)

    # Brass keystone ring at apex
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.76, minor_radius=0.075, major_segments=36, minor_segments=12, location=(0, 0, 3.68)
    )
    keystone = bpy.context.active_object
    keystone.name = "KeystoneRing"
    keystone.data.materials.append(brass_mat)

    # Illuminated emerald judgment scale rim at base
    bpy.ops.mesh.primitive_torus_add(
        major_radius=2.28, minor_radius=0.05, major_segments=48, minor_segments=10, location=(0, 0, 0.05)
    )
    rim = bpy.context.active_object
    rim.name = "JudgmentRim"
    rim.data.materials.append(emerald_mat)

    export_glb("lean_monument.glb")


def build_gct_sculpture():
    """Smooth parametric trefoil orbit-closure ribbon for the GCT Crystal Observatory."""
    reset_scene()
    crystal_mat = make_mat(
        "GCTVioletRibbon",
        (0.68, 0.54, 0.98),
        metallic=0.45,
        roughness=0.18,
        emission=(0.48, 0.28, 0.95),
        emission_strength=1.1,
    )

    curve_data = bpy.data.curves.new("TrefoilCurve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 0.065
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("POLY")
    steps = 72
    spline.points.add(steps - 1)
    spline.use_cyclic_u = True

    for i in range(steps):
        t = (i / steps) * math.pi * 2.0
        x = (math.sin(t) + 2.0 * math.sin(2.0 * t)) * 0.42
        y = (math.cos(t) - 2.0 * math.cos(2.0 * t)) * 0.42
        z = (-math.sin(3.0 * t)) * 0.42
        spline.points[i].co = (x, y, z, 1.0)

    obj = bpy.data.objects.new("GCT_Orbit_Knot", curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(crystal_mat)

    export_glb("gct_sculpture.glb")


if __name__ == "__main__":
    build_agent_figurine()
    build_lean_monument()
    build_gct_sculpture()
    print("All Blender observatory hero assets generated successfully.")
