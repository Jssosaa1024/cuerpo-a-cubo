"""Utilería del estudio, hecha en Blender por script.
   blender --background --python blender/utileria.py      (Blender instalado)
   python blender/utileria.py                             (módulo bpy de pip)
Escribe public/modelos/foco.glb y public/modelos/camara.glb"""
import bpy, math, os, sys
from mathutils import Vector
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', 'public', 'modelos'); os.makedirs(SALIDA, exist_ok=True)

def mat(nombre, hexa, rug=.6, metal=0., luz=0.):
    m = bpy.data.materials.get(nombre) or bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = [((int(hexa[i:i+2], 16)/255 + .055)/1.055)**2.4 for i in (1, 3, 5)] + [1]
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if luz: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = luz
    return m

def fin(o, m, bisel=.02, seg=2):
    o.data.materials.clear(); o.data.materials.append(m)
    if bisel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = seg; b.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = True
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True
    return o
def caja(t, pos, m, bisel=.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos, rotation=rot); o = bpy.context.object
    o.scale = t; bpy.ops.object.transform_apply(location=False, rotation=False); return fin(o, m, bisel)
def cil(r, h, pos, m, eje='Z', r2=None, lados=28, bisel=.012):
    rot = {'Z': (0, 0, 0), 'X': (0, math.pi/2, 0), 'Y': (math.pi/2, 0, 0)}[eje]
    bpy.ops.mesh.primitive_cone_add(vertices=lados, radius1=r, radius2=r if r2 is None else r2, depth=h, location=pos, rotation=rot)
    return fin(bpy.context.object, m, bisel)
def toro(R, r, pos, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=32, minor_segments=8, location=pos, rotation=rot)
    return fin(bpy.context.object, m, 0)
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def exporta(nombre):
    objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.object; o.name = nombre
    o.data.calc_loop_triangles()
    ruta = os.path.join(SALIDA, nombre + '.glb')
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', export_yup=True, export_texcoords=False)
    print(f'{nombre}: {len(o.data.loop_triangles)} triángulos, {os.path.getsize(ruta)/1024:.0f} KB')

def foco():
    limpia()
    negro, gris, luz = mat('hierro', '#2B2F3A', .5, .3), mat('gris', '#6D7484', .45, .5), mat('luz', '#FFF1C9', .3, 0, 3)
    # apunta hacia -Y; el origen es la abrazadera del techo
    cil(.34, .5, (0, .06, -.62), negro, 'Y'); cil(.24, .2, (0, .4, -.62), negro, 'Y', .3)
    cil(.37, .07, (0, -.2, -.62), gris, 'Y'); cil(.31, .03, (0, -.235, -.62), luz, 'Y', bisel=0)
    for i in range(5): cil(.355, .02, (0, .0 + i*.055, -.62), gris, 'Y', bisel=.004)
    for s in (-1, 1):
        caja((.04, .09, .66), (s*.42, .06, -.36), gris, .01); cil(.07, .06, (s*.46, .06, -.62), negro, 'X')
        caja((.03, .34, .5), (s*.43, -.38, -.62), negro, .008, (0, 0, s*.35))
    caja((.88, .09, .04), (0, .06, -.03), gris, .01); cil(.05, .16, (0, .06, .06), negro)
    for s in (-1, 1): caja((.56, .34, .03), (0, -.38, -.62 + s*.42), negro, .008, (-s*.35, 0, 0))
    exporta('foco')
def camara():
    limpia()
    cuerpo, osc, gris, rojo, vid = mat('crema', '#F2E6CC', .5), mat('hierro', '#2B2F3A', .5, .2), mat('gris', '#6D7484', .45, .5), mat('piloto', '#FF4B33', .4, 0, 2), mat('vidrio', '#27406B', .08, .2)
    # mira hacia -Y; el origen está en el piso
    cil(.62, .14, (0, 0, .16), osc, bisel=.03); cil(.5, .1, (0, 0, .28), gris, r2=.3)
    for i in range(3):
        a = i*2*math.pi/3 + .5; cil(.11, .1, (.5*math.cos(a), .5*math.sin(a), .11), osc, 'X')
    cil(.13, .8, (0, 0, .7), gris); cil(.09, .5, (0, 0, 1.25), cuerpo); toro(.3, .025, (0, 0, 1.12), osc)
    caja((.34, .4, .1), (0, 0, 1.52), osc); caja((.46, 1.0, .54), (0, .08, 1.86), cuerpo, .05, )
    caja((.47, .5, .12), (0, .1, 1.86), rojo if False else gris, .01)
    cil(.2, .36, (0, -.58, 1.88), osc, 'Y', .17); cil(.24, .12, (0, -.8, 1.88), osc, 'Y'); cil(.19, .02, (0, -.862, 1.88), vid, 'Y', bisel=0)
    caja((.4, .02, .3), (0, -.9, 2.0), osc, .005, (.5, 0, 0))
    caja((.26, .3, .22), (0, .3, 2.25), osc, .03); caja((.2, .02, .14), (0, .46, 2.25), vid, 0)
    cil(.045, .05, (0, -.2, 2.155), rojo)
    for s in (-1, 1): cil(.022, .7, (s*.26, .8, 1.62), osc, 'Y'); cil(.035, .16, (s*.26, 1.12, 1.62), gris, 'Y')
    exporta('camara')
foco(); camara()
