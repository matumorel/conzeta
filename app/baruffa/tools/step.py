"""Vistas ortográficas privadas de las cinco piezas sin lámina.

Dependencias adicionales en tmp/deps_step: cadquery-ocp-novtk 8 y embreex 4.
Uso: python tools/step.py ruta_de_Fiverr [030 050 108 111 113] [--prueba]
"""
from pathlib import Path
import argparse
import json
import sys

import numpy as np
from PIL import Image

BASE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE / "tmp/deps_step"))

from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene
from OCP.Bnd import Bnd_Box
from OCP.BRep import BRep_Tool
from OCP.BRepBndLib import BRepBndLib
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.IFSelect import IFSelect_RetDone
from OCP.STEPControl import STEPControl_Reader
from OCP.TopAbs import TopAbs_FACE
from OCP.TopExp import TopExp_Explorer
from OCP.TopLoc import TopLoc_Location
from OCP.TopoDS import TopoDS


# Archivo, posición de la cámara y referencia vertical en el sistema original.
VIEWS = {
    "030": ("Assy.STEP", (0.45, 0.33, 1), (0, 1, 0)),
    "050": ("Part Studio 1 - Pod_Frame (1).step", (1, -1.3, 0.77), (0, 0, 1)),
    "108": ("P01 Combined CPD.STEP", (1, 0.76, 0.5), (0, 0, 1)),
    "111": ("Spring Finger (MACHINED) v4.3 - Ext 6mm.step", (-0.87, -1, 0.37), (0, 0, 1)),
    "113": ("01 FEA/20x11_MC-5-p.STEP", (0.67, 0.38, 1), (0, 1, 0)),
}


def unit(v):
    v = np.asarray(v, np.float32)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def mesh(path):
    reader = STEPControl_Reader()
    if reader.ReadFile(str(path)) != IFSelect_RetDone or not reader.TransferRoots():
        raise ValueError(f"No se pudo leer {path.name}")
    shape = reader.OneShape()
    box = Bnd_Box()
    BRepBndLib.Add_s(shape, box)
    size = max(np.subtract(box.CornerMax().Coord(), box.CornerMin().Coord()))
    BRepMesh_IncrementalMesh(shape, size/8500, False, .15, True)
    xyz, normals, faces = [], [], []
    it = TopExp_Explorer(shape, TopAbs_FACE)
    while it.More():
        face = TopoDS.Face(it.Current())
        it.Next()
        loc = TopLoc_Location()
        tri = BRep_Tool.Triangulation_s(face, loc)
        if not tri or not tri.NbTriangles():
            continue
        tr = loc.Transformation()
        tri.ComputeNormals()
        offset = len(xyz)-1
        for i in range(1, tri.NbNodes()+1):
            xyz.append(tri.Node(i).Transformed(tr).Coord())
            normals.append(tri.Normal(i).Transformed(tr).Coord())
        for i in range(1, tri.NbTriangles()+1):
            a, b, c = tri.Triangle(i).Get()
            faces.append((offset+a, offset+b, offset+c))
    xyz = np.array(xyz)
    xyz -= (xyz.min(0)+xyz.max(0))*.5
    xyz /= np.ptp(xyz, axis=0).max()
    return xyz.astype('f'), np.array(normals, 'f'), np.array(faces, 'i')


def light(scene, hits, rays, origins, indices, normals, samples):
    ids = hits['primID']
    mask = ids >= 0
    pos = origins[mask] + rays[mask] * hits['tfar'][mask,None]
    u, v = hits['u'][mask,None], hits['v'][mask,None]
    a, b, c = indices[ids[mask]].T
    n = unit((1-u-v)*normals[a] + u*normals[b] + v*normals[c])
    n[n[:,2] < 0] *= -1
    # Oclusión suave usando direcciones uniformes sobre una esfera de Fibonacci.
    occlusion = np.zeros(len(n), 'f')
    for i in range(samples):
        y = (i+.5)*2/samples-1
        radius, phi = np.sqrt(1-y*y), i*2.39996323
        direction = np.array([radius*np.cos(phi), y, radius*np.sin(phi)], 'f')
        cosine = (direction*n).sum(1)
        outward = cosine > 0
        if not outward.any():
            continue
        start = pos[outward] + n[outward]*.00006
        dist = scene.run(start, np.tile(direction, (len(start),1)), output=1)['tfar']
        occlusion[outward] += np.maximum(0,1-dist/.32)*cosine[outward]
    # Acabado gris azulado y reflejo satinado de tres fuentes.
    diffuse = .37 + .58*np.maximum(0,(n*unit([-.5,.78,.68])).sum(1))
    diffuse += .09*np.maximum(0,n[:,2])
    diffuse += .25*np.maximum(0,(n*unit([1,.25,.1])).sum(1))
    gloss = np.zeros(len(n), 'f')
    for angle, strength, power in [([-.4,.44,1], .34, 26), ([.8,.18,1],.25,60), ([.1,-.7,1],.14,46)]:
        gloss += strength*np.maximum(0,(n*unit(angle)).sum(1))**power
    rgb = np.array([146,175,200], 'f') * diffuse[:,None] + 210*gloss[:,None]
    rgb *= np.maximum(.36,1-2.9*occlusion/samples)[:,None]
    return np.clip(rgb, 0, 250).astype('uint8')


def render(data, eye, up, size, samples):
    xyz, normals, faces = data
    z = unit(eye)
    x = unit(np.cross(up,z))
    view = np.column_stack([x, np.cross(z,x), z])
    xyz = xyz @ view
    normals = normals @ view
    xyz -= (xyz.max(0)+xyz.min(0))*.5
    extent = np.ptp(xyz[:,:2], axis=0)
    step = extent.max()*1.09/size
    w,h = np.ceil(extent/step + size*.08).astype(int)
    scene = EmbreeScene()
    geom = TriangleMesh(scene, xyz, faces)
    out = np.full((h,w,3),255,'uint8')
    depth = np.empty((h,w), 'f')
    for row in range(0,h,180):
        y,x = np.mgrid[row:min(h,row+180), :w]
        origins = np.column_stack([(x.ravel()-w*.5)*step, (h*.5-y.ravel())*step,
                                   np.full(x.size,2)]).astype('f')
        rays = np.tile(np.array([0,0,-1],'f'), (x.size,1))
        hits = scene.run(origins,rays,output=1)
        depth[row:row+len(x)] = hits['tfar'].reshape(x.shape)
        rgb = out[row:row+len(x)].reshape(-1,3)
        if (hits['primID'] >= 0).any():
            rgb[hits['primID'] >= 0] = light(scene,hits,rays,origins,faces,normals,samples)
    # Marcar discontinuidades de profundidad sin dibujar aristas de teselación.
    edge = np.zeros((h,w),bool)
    for axis in (0,1):
        for delta in (-1,1):
            edge |= np.roll(depth,delta,axis=axis) - depth > step*6
    out[edge] = out[edge]*.48
    result = Image.fromarray(out)
    result.thumbnail((1100,1100),Image.Resampling.LANCZOS)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("root", type=Path)
    parser.add_argument("keys", nargs="*")
    parser.add_argument("--prueba", action="store_true")
    p = parser.parse_args()
    folder = BASE / ("tmp/deps_step" if p.prueba else "private/modelos")
    folder.mkdir(parents=True, exist_ok=True)
    manifest = BASE / "private/step.json"
    sources = json.loads(manifest.read_text('utf8')) if manifest.exists() else {}
    for key in p.keys or VIEWS:
        filename, eye, up = VIEWS[key]
        path = next(p.root.glob(key+" *")) / filename
        data = mesh(path)
        print(key, len(data[2]), "triángulos", flush=True)
        image = render(data, eye, up, *( (500, 9) if p.prueba else (1750,24) ))
        image.save(folder/(key+".png"))
        if not p.prueba:
            sources[key] = filename
            manifest.write_text(json.dumps(sources,ensure_ascii=False,indent=2,sort_keys=True)+'\n','utf8')
        print(key, image.size, flush=True)


if __name__ == "__main__":
    main()
