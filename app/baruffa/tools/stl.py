"""Render selected binary STL files locally using an orthographic z-buffer."""
import json
from pathlib import Path
import argparse

import numpy as np
from PIL import Image

SOURCES = {
    "109": "REV4/STL REV4/P01 New bolt.STL",
    "115": "De Walt x4 Baterias.stl",
    "119": "02 STL REV1/SIDE GUARD.STL",
    "121": "STL FINAL REV1/P01 Panda.STL",
    "024": "STL/Large S.STL",
    "071": "03 3D V2/STL/CASE.STL",
    "078": "01 3D MODEL/STL/01 REDUCED ANGLE.STL",
    "079": "base2.STL",
    "094": "STEP + STL REV6/ALL FILES/STL/01 Mallet gear - gear.STL"
}

# Directions given in the coordinate system of each source STL.
VIEWS = {
    '024': ((0.8, -1, .7), (0, 0, 1)),
    '071': ((0.6, 1, .65), (0, 0, 1)),
    '078': ((1, -.7, .6), (0, 0, 1)),
    '079': ((-.5, 1, -.55), (0, 0, 1)),
    '094': ((-.75, 1, -.8), (0, 0, 1)),
    '109': ((.7, -1, .6), (0, 0, 1)),
    '115': ((-.7, -1, -.48), (0, 0, 1)),
    '119': ((.4, -.35, 1), (0, 1, 0)),
    '121': ((.45, -.4, 1), (0, 1, 0)),
}


def mesh(path):
    with path.open('rb') as f:
        size = int.from_bytes(f.read(84)[80:], 'little')
        if size * 50 + 84 != path.stat().st_size:
            raise ValueError('Not a binary STL file')
        tri = np.fromfile(f, dtype=[('norm', '<f4', (3,)), ('p', '<f4', (3,3)), ('attr','<u2')])['p'].copy()
    return tri


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-15)


def project(tri, view, up, width, height):
    front = unit(np.array(view, dtype='f'))
    right = unit(np.cross(np.array(up, dtype='f'), front))
    axes = np.stack((right, np.cross(front, right), front), axis=1)
    xyz = tri.reshape(-1, 3) @ axes
    lo, hi = xyz.min(0), xyz.max(0)
    scale = .91 * min(width / (hi[0]-lo[0]), height / (hi[1]-lo[1]))
    xyz = ((xyz - .5 * (lo+hi)) * scale).reshape(-1, 3, 3)
    normals = unit(np.cross(xyz[:,1,:]-xyz[:,0,:], xyz[:,2,:]-xyz[:,0,:]))
    keep = normals[:,2] > 1e-6
    xyz = xyz[keep]
    xyz[:,:,0] += width * .5
    xyz[:,:,1] = height * .5 - xyz[:,:,1]
    return xyz, normals[keep]


def zbuffer(tri, width, height):
    # Batch rasterization by footprint to bound the memory of large facets.
    xy = tri[:,:,:2]
    left, top = np.ceil(xy.min(1)).astype('i').T
    right, bottom = np.floor(xy.max(1)).astype('i').T
    w, h = right-left+1, bottom-top+1
    area = w*h
    z0 = tri[:,:,2].min()
    z = np.zeros(width * height, dtype=np.int64)
    a = tri[:,0]
    b = tri[:,1]-a
    c = tri[:,2]-a
    det = b[:,0] * c[:,1] - b[:,1] * c[:,0]
    area[det == 0] = 0
    inv = np.divide(1., det, where=det != 0, out=np.zeros_like(det))
    stride = len(tri)+1
    for power in range(int(area.max()).bit_length()):
        limit = 2**power
        group = np.flatnonzero((area >= limit) & (area < limit*2))
        batch = max(1, 120000//limit)
        for start in range(0, len(group), batch):
            g = group[start:start+batch]
            index = np.arange(area[g].max(), dtype='i')
            row, offset = np.nonzero(index[None,:] < area[g,None])
            row = g[row]
            y = top[row] + offset // w[row]
            x = left[row] + offset % w[row]
            dx = x - a[row,0]
            dy = y - a[row,1]
            u = (dx*c[row,1] - dy*c[row,0]) * inv[row]
            v = (dy*b[row,0] - dx*b[row,1]) * inv[row]
            valid = (u >= -1e-6) & (v >= -1e-6) & (u+v <= 1.000001)
            row = row[valid]
            depth = a[row,2] + b[row,2]*u[valid] + c[row,2]*v[valid]
            tag = ((depth-z0)*1000+1).astype(np.int64)*stride + row+1
            np.maximum.at(z, y[valid]*width+x[valid], tag)
    z = z.reshape(height, width)
    return z % stride, (z // stride).astype('f')*.001


def shade(ids, z, normals):
    n = np.vstack((np.zeros(3,dtype='f'),normals))[ids]
    surface = ids != 0
    h, w = z.shape
    # Screen-space occlusion and dark outlines on discontinuities.
    occ = np.zeros_like(z)
    edge = np.zeros_like(z)
    for step in [1, max(2,w//160), max(3,w//65), max(5,w//27)]:
        for dx, dy in [(step,0), (-step,0), (0,step), (0,-step)]:
            dz = np.roll(z, (dy,dx), (0,1)) - z
            if step == 1:
                other = np.roll(n, (dy,dx), (0,1))
                delta = np.sum(n*other, axis=2)
                edge += (delta < .8) | ((abs(dz)>5) & (n[:,:,2]>.25))
            else:
                tangent = -dx*n[:,:,0] + dy*n[:,:,1]
                diff = (dz*n[:,:,2] + tangent) / step
                occ += np.clip(diff, 0, 1)*np.clip(1-np.abs(dz)/(step*6), 0, 1)
    def lambert(v):
        return np.clip(n @ unit(np.array(v, dtype='f')), 0, 1)
    v = (.36 + .48*lambert((-.5,.9,.82)) + .19*lambert((.8,.15,.3))
         + .19*lambert((-.5,.9,2.2))**26 + .06*lambert((.6,.3,1))**12)
    v *= np.clip(1-.114*occ, .53, 1)
    v *= np.where(edge>0, .49, 1)
    rgb = np.clip(v[:,:,None]*np.array([188,207,221],dtype='f') + np.array([1,8,15],dtype='f'), 0, 248)
    rgb[~surface] = 255
    return Image.fromarray(rgb.astype('uint8'))


def render(tri, view, up, size):
    width, height = int(size*1.5), int(size*1.2)
    xyz, norms = project(tri, view, up, width, height)
    ids, depth = zbuffer(xyz, width, height)
    return shade(ids, depth, norms).resize((size, int(.8*size)), Image.Resampling.LANCZOS)


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('root', type=Path)
    cli.add_argument('--sheet', action='store_true')
    cli.add_argument('--size', type=int, default=1400)
    cli.add_argument('--ids', nargs='+', default=list(VIEWS))
    args = cli.parse_args()
    out = Path('private/modelos')
    out.mkdir(exist_ok=True,parents=True)
    if args.sheet:
        preview = Image.new('RGB', (4*320, len(args.ids)*256), 'white')
    for i, key in enumerate(args.ids):
        shape = mesh(next(args.root.glob(key+' *'))/SOURCES[key])
        view, up = VIEWS[key]
        if args.sheet:
            for j, sign in enumerate([(1,1,1), (-1,-1,1), (-1,1,-1), (1,-1,-1)]):
                img = render(shape, np.array(view)*sign, up, 320)
                preview.paste(img,(320*j,256*i))
        else:
            render(shape, view, up, args.size).save(out/(key+'.png'))
        if not args.sheet:
            print(key, flush=True)
    if args.sheet:
        import base64, io
        buf = io.BytesIO()
        preview.save(buf, format='JPEG', quality=90)
        print(base64.b64encode(buf.getvalue()).decode())
    else:
        Path('private/stl.json').write_text(json.dumps(SOURCES,ensure_ascii=False,indent=2), encoding='utf-8')
