"""Project the undeformed cell mesh in 054's Abaqus file. No solver is run."""
from pathlib import Path
import re
import sys

import numpy as np
from PIL import Image

from stl import project, shade, zbuffer, unit

# Use a static CAD palette per part, unrelated to simulation values.
PARTS = {
    'Aluminium': (1.12, 1.07, 1.03),
    'Anode': (.83, .87, .92),
    'Cathode': (1., 1., 1.),
    'Center Pin': (1.15, 1.1, 1.04),
    'Copper': (1.35, .83, .55),
    'Separator': (1.06, 1.04, 1.02),
}

# Corner indices in the Abaqus C3D8R connectivity.
FACES = np.array([[0,3,2,1], [4,5,6,7], [0,1,5,4], [1,2,6,5], [2,3,7,6], [3,0,4,7]])


def read_parts(path):
    nodes, cells = {}, {}
    part = mode = None
    with path.open(encoding='utf8') as src:
        for line in src:
            if line.startswith('*Assembly'):
                break
            if line.startswith('*Part,'):
                name = re.search(r'name=(.+)$', line).group(1).strip(' "')
                part = name if name in PARTS else None
                if part:
                    nodes[part], cells[part] = {}, []
            if line.startswith('*'):
                mode = line.strip().lower()
            elif part and mode == '*node':
                idx, *point = line.split(',')
                nodes[part][int(idx)] = [float(x) for x in point]
            elif part and mode == '*element, type=c3d8r':
                cells[part].append([int(x) for x in line.split(',')[1:]])
    # In 054 the six instances share a single translation and rotation, so
    # the original part coordinates already preserve their relative positions.
    for part in PARTS:
        coords = np.zeros((max(nodes[part])+1, 3), dtype='f')
        for i, p in nodes[part].items():
            coords[i] = p
        quads = np.array(cells[part], dtype='i')[:, FACES].reshape(-1, 4)
        _, indices, counts = np.unique(np.sort(quads, axis=1), axis=0, return_index=True, return_counts=True)
        exterior = quads[indices[counts == 1]]
        print(part, len(cells[part]), 'elements,', len(exterior), 'surface quads')
        yield coords[exterior], PARTS[part]


def render(path):
    quads, colors = [], []
    for q, rgb in read_parts(path):
        quads.append(q)
        colors.extend([rgb]*len(q))
    # Subdivide for depth testing only, with a shared ID for each quad.
    tri = np.concatenate(quads)[:, [[0,1,2],[0,2,3]]].reshape(-1,3,3)
    front = unit(np.array([-.62,.68,.89], dtype='f'))
    axis = unit(np.array([-.8,-.7,0], dtype='f'))
    sky = unit(np.cross(front, axis))*.56 + axis*.83
    width, height = 2800, 2240
    normal = unit(np.cross(tri[:,1]-tri[:,0], tri[:,2]-tri[:,0]))
    visible = normal @ front > 1e-6
    mapping = np.r_[0, np.flatnonzero(visible)//2+1]
    xyz, normals = project(tri, front, sky, width, height)
    assert len(mapping) == len(xyz)+1
    ids, depth = zbuffer(xyz, width, height)
    faces = mapping[ids]
    rgb = np.array(shade(ids, depth, normals), dtype='f')
    rgb *= np.array([(1.,1.,1.)]+colors, dtype='f')[faces]
    edges = (faces != np.roll(faces, 1, 0)) | (faces != np.roll(faces, 1, 1))
    rgb[edges] *= .34
    image = Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
    return image.resize((1400,1120), Image.Resampling.LANCZOS)


if __name__ == '__main__':
    source, = (Path(sys.argv[1])/'054 Ansys model').glob('*.inp')
    render(source).save('private/modelos/054.png')
