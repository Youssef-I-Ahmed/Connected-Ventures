"""Builds the hero's two layers from the finished photo:
  cladding: the building's panels with the trees, lamps and planting in front of them removed
  front:    those trees and lamps on their own, drawn over the panels while they move
Run from the project root (needs Node 22+, numpy, opencv-python):  python tools/hero-layers.py
"""
import json, re, subprocess, sys
import cv2
import numpy as np

cv2.setNumThreads(4)

SCENES = {
    'landscape': dict(key='landscapeScene', unit=1.0, size=(1600, 860),
        rings=[(1320, 690), (2060, 663)],
        lamps=[(1144, 932, 1152, 1042), (2100, 922, 2110, 1058), (2210, 896, 2222, 1086)],
        trees=[(960, 862, 1126, 1035), (2140, 780, 2560, 1062)], ground=1003),
    'portrait': dict(key='portraitScene', unit=.5, size=(830, 440),
        rings=[(270, 860), (634, 855)],
        lamps=[(202, 996, 207, 1060), (688, 985, 693, 1060), (742, 980, 748, 1074)],
        trees=[(70, 930, 206, 1050), (690, 925, 900, 1060)], ground=1027),
}
ASSETS = 'public/assets/'


def load_scenes():
    code = "import(process.argv[1]).then(m=>console.log(JSON.stringify(m)))"
    from pathlib import Path
    out = subprocess.run(['node', '--no-warnings', '-e', code, Path('app/hero-assembly-art.ts').resolve().as_uri()],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def polygon(path):
    points, at = [], None
    for command, body in re.findall(r'([MLC])([^MLCZ]*)', path):
        n = np.array(re.findall(r'-?\d+(?:\.\d+)?(?:e[+-]?\d+)?', body), float).reshape(-1, 2)
        if command != 'C':
            points += list(n); at = n[-1]; continue
        for a, b, c in n.reshape(-1, 3, 2):
            t = np.linspace(0, 1, 40)[1:, None]
            points += list((1-t)**3*at + 3*(1-t)**2*t*a + 3*(1-t)*t*t*b + t**3*c); at = c
    return np.array(points)


def fill(shape, path):
    mask = np.zeros(shape, np.uint8)
    cv2.fillPoly(mask, [np.round(polygon(path) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return mask


def box(shape, boxes):
    mask = np.zeros(shape, bool)
    for x0, y0, x1, y1 in boxes: mask[y0:y1, x0:x1] = True
    return mask


def ellipse(px):
    px = max(1, int(round(px)))
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (px*2+1, px*2+1))


def turned(image, mask, centre, degrees):
    m = cv2.getRotationMatrix2D(centre, degrees, 1)
    size = mask.shape[::-1]
    return cv2.warpAffine(image, m, size, flags=cv2.INTER_CUBIC), cv2.warpAffine(mask.astype(np.uint8)*255, m, size) > 250


def bronze(photo, hole, clean, centre, u):
    """The right ring's face behind the trees: the colour of the panel around it, its grain and its joints."""
    shape = hole.shape
    yy, xx = np.mgrid[:shape[0], :shape[1]].astype(np.float32)
    dx, dy = (xx - centre[0]) / u, (yy - centre[1]) / u
    radius, angle = np.hypot(dx, dy), np.degrees(np.arctan2(dy, dx))
    # Only the flat face lends its colour, never the lighter reveal along the inner edge.
    lends = clean & (radius > 246) & (radius < 342) & (angle > -25) & (angle < 125)
    weight = lends.astype(np.float32)
    colour, total = np.zeros(shape + (3,), np.float32), np.zeros(shape, np.float32)
    for spread, share in ((22*u, 1), (60*u, .02), (140*u, .0004)):  # near pixels first, far ones only where none are near
        total += share * cv2.GaussianBlur(weight, (0, 0), spread)
        colour += share * cv2.GaussianBlur(photo.astype(np.float32) * weight[..., None], (0, 0), spread)
    colour /= total[..., None] + 1e-9
    noise = np.random.default_rng(4).normal(0, 1, shape).astype(np.float32)
    colour += (cv2.GaussianBlur(noise, (0, 0), 1.1)*4 + cv2.GaussianBlur(noise, (0, 0), 9*u)*9*u)[..., None]
    # Joints: rings and spokes picked up where the photo still shows them.
    turn = np.clip((angle - 5) / 90, 0, 1)
    inner = np.interp(angle, [0, 45, 95], [208, 220, 234])
    joints = np.zeros(shape, np.float32)
    for right, bottom in ((.39, .26), (.57, .52), (.76, .81)):
        at = inner + (352 - inner) * (right + (bottom - right) * turn)
        joints = np.maximum(joints, np.exp(-((radius - at) * u / .9)**2))
    for start, heading in ((32.4, 26), (48, 42), (63, 57)):
        r0 = np.interp(start, [0, 45, 95], [208, 220, 234])
        ox, oy = r0*np.cos(np.radians(start)), r0*np.sin(np.radians(start))
        away = (dx - ox)*np.sin(np.radians(heading)) - (dy - oy)*np.cos(np.radians(heading))
        along = (dx - ox)*np.cos(np.radians(heading)) + (dy - oy)*np.sin(np.radians(heading))
        joints = np.maximum(joints, np.exp(-(away * u / .9)**2) * (along > 0))
    return colour * (1 - .42*u*joints[..., None])


def build(name, spec, scene):
    photo = cv2.imread('public' + scene['photo'])
    shape, u = photo.shape[:2], spec['unit']
    b, g, r = [c.astype(int) for c in cv2.split(photo)]
    yy = np.mgrid[:shape[0], :shape[1]][0]
    pieces = [fill(shape, p['path']) for p in scene['pieces']]

    # Leaves are greener than the warm panels, or a strong yellow green in the sun.
    leaf = ((g >= r - 2) & (g > b + 4)) | (g - b > 2*np.maximum(r - g, 0) + 12)
    # Shadow gaps, glass and the inside of the ring must not be copied onto a panel's face.
    face = (r + g + b > 130) & (r > b + 2)
    other = cv2.morphologyEx((~face).astype(np.uint8), cv2.MORPH_OPEN, ellipse(2.5*u))
    other = cv2.dilate(other, ellipse(5*u)) > 0
    trees = leaf & box(shape, spec['trees'])
    trees = cv2.morphologyEx(trees.astype(np.uint8), cv2.MORPH_CLOSE, ellipse(3*u))
    trees = cv2.morphologyEx(trees, cv2.MORPH_OPEN, ellipse(1))
    # A tree is one large shape; loose specks are glints on the panels.
    n, labels, stats, _ = cv2.connectedComponentsWithStats(trees)
    trees = np.isin(labels, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] > 900*u*u])
    crown = cv2.morphologyEx(trees.astype(np.uint8), cv2.MORPH_CLOSE, ellipse(16*u)) > 0
    lamps = box(shape, spec['lamps'])
    planting = leaf & (yy > spec['ground'] - 22*u) | (yy >= spec['ground'] + 4*u)
    covered = cv2.dilate((crown | lamps | planting).astype(np.uint8), ellipse(9*u)) > 0

    whole = np.zeros(shape, np.uint8)
    for m in pieces: whole = np.maximum(whole, m)
    clad = photo.copy()
    for index, mask in enumerate(pieces):
        inside = cv2.dilate(mask, ellipse(3*u)) > 0
        hole = inside & covered
        if not hole.any(): continue
        if index in (7, 8):
            made = bronze(photo, hole, (whole > 250) & ~covered & face, spec['rings'][1], u)
            soft = cv2.GaussianBlur(cv2.dilate(hole.astype(np.uint8), ellipse(2*u)).astype(np.float32), (0, 0), 2*u)[..., None]
            soft = np.maximum(soft, hole[..., None])
            clad = np.where(inside[..., None], np.clip(made*soft + clad*(1-soft), 0, 255), clad).astype(np.uint8)
            continue
        group = range(5) if index < 5 else range(6, 11)
        source = np.zeros(shape, bool)
        for i in ([index] if index < 5 else group): source |= pieces[i] > 250
        source = cv2.erode((source & ~covered & ~other).astype(np.uint8), ellipse(2*u)) > 0
        centre = spec['rings'][0 if index < 5 else 1]
        rim = (cv2.dilate(hole.astype(np.uint8), ellipse(14*u)) > 0) & source & (mask > 250)
        todo, filled = hole.copy(), clad.astype(np.float32)
        # Find the best turns on a small copy, then make only those at full size.
        k = .25
        small = lambda m: cv2.resize(m.astype(np.uint8)*255, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) > 200
        s_photo = cv2.resize(photo, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        s_source, s_hole, s_rim = small(source), small(hole), small(rim)
        s_centre = (centre[0]*k, centre[1]*k)
        options = []
        for degrees in np.arange(-90, 90.1, 1):
            if abs(degrees) < 4: continue
            image, valid = turned(s_photo, s_source, s_centre, degrees)
            gain = (valid & s_hole).sum() / max(1, s_hole.sum())
            both = s_rim & valid
            if gain < .04 or both.sum() < 6: continue
            error = np.abs(image[both].astype(float) - s_photo[both]).mean()
            options.append((error - 14*gain, degrees))
        for _, degrees in sorted(options)[:24]:
            image, valid = turned(photo, source, centre, degrees)
            use = todo & valid
            if use.sum() < 20: continue
            # Keep the copy's grain and seams, and take the light from the visible panel around it.
            def blur(a):
                low = cv2.GaussianBlur(cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), (0, 0), 40*u*k)
                return cv2.resize(low, a.shape[1::-1])
            def light(a, where):
                weight = where.astype(np.float32)
                return blur(a.astype(np.float32) * weight[..., None]) / (blur(weight)[..., None] + 1e-4)
            shift = light(photo, source) - light(image, valid)
            reach = blur(source.astype(np.float32))[..., None]
            filled[use] = (image + shift * np.clip(reach * 25, 0, 1))[use]
            todo &= ~use
            if not todo.any(): break
        filled = np.clip(filled, 0, 255).astype(np.uint8)
        if todo.any():
            unknown = todo | ((cv2.dilate(mask, ellipse(24*u)) > 0) & (mask < 250))
            filled[todo] = cv2.inpaint(filled, unknown.astype(np.uint8), 5, cv2.INPAINT_TELEA)[todo]
        soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 1.2*u)[..., None]
        soft = np.maximum(soft, hole[..., None])
        clad = np.where(inside[..., None], filled*soft + clad*(1-soft), clad).astype(np.uint8)
        print(name, index, 'hidden', int(hole.sum()), 'inpainted', int(todo.sum()))

    # Slivers of sky or balustrade along a panel's inner edge are not part of the panel.
    b, g, r = [c.astype(int) for c in cv2.split(clad)]
    alpha = np.full(shape, 255, np.uint8)
    for index, mask in enumerate(pieces):
        inside = mask > 0
        stray = inside & (((b > r + 8) & (b + g + r > 330)) | ((g > r + 3) & (g > b - 6) & (yy > spec['ground'] - 160*u)))
        core = cv2.erode(mask, ellipse(16*u)) > 0
        stray &= ~core
        stray = cv2.morphologyEx(stray.astype(np.uint8), cv2.MORPH_OPEN, ellipse(1))
        # keep only strays that touch the outline
        edge = inside & ~(cv2.erode(mask, ellipse(3*u)) > 0)
        n, labels = cv2.connectedComponents(stray)
        touching = np.unique(labels[edge & (stray > 0)])
        stray = np.isin(labels, touching[touching > 0])
        alpha[cv2.dilate(stray.astype(np.uint8), ellipse(1.5*u)) > 0] = 0
    # A clean, continuous edge instead of a pixel by pixel one.
    alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 3*u)
    alpha = np.clip((alpha - 128) * 1.6 + 128, 0, 255).astype(np.uint8)

    x, y = scene['layerOrigin']; w, h = spec['size']
    crop = (slice(y, y+h), slice(x, x+w))
    near = cv2.dilate(whole, ellipse(60*u)) > 0
    clad[~near] = 0; alpha[~near] = 0
    cv2.imwrite(f'{ASSETS}hero-cladding-{name}.webp', np.dstack([clad, alpha])[crop], [cv2.IMWRITE_WEBP_QUALITY, 84])

    b, g, r = [c.astype(int) for c in cv2.split(photo)]
    sky = (b >= r) & (r + g + b > 400)  # sky seen through the leaves
    front = cv2.GaussianBlur(((trees & ~sky) | lamps).astype(np.float32), (0, 0), .7*max(u, .7))
    front = (front * 255).astype(np.uint8)
    cv2.imwrite(f'{ASSETS}hero-front-{name}.webp', np.dstack([photo, front])[crop], [cv2.IMWRITE_WEBP_QUALITY, 84])
    if len(sys.argv) > 1:
        grey = np.full_like(photo, (200, 90, 200))
        a = (alpha/255.*(whole/255.))[..., None]
        show = (clad*a + grey*(1-a)).astype(np.uint8)
        f = front[..., None]/255.
        cv2.imwrite(f'{sys.argv[1]}/{name}-clad.png', show[crop])
        cv2.imwrite(f'{sys.argv[1]}/{name}-front.png', (photo*f + grey*(1-f)).astype(np.uint8)[crop])


scenes = load_scenes()
for name, spec in SCENES.items():
    build(name, spec, scenes[spec['key']])
