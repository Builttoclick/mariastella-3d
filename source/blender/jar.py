"""jar.py   The honey jar in Blender Cycles, all in code. Run:
Blender -b --factory-startup -P blender/jar.py -- <work dir from prep.py> <out.png> '{"w":1080,"h":1350,"spp":256,"jar":"j500","turn":0.16,"el":5,"dist":470,"y":0,"gpu":1}'
Film: "film":"turn" (one turn, loops) or "film":"fill" (the honey falls in, the lid closes) with "secs" and "fps"; then <out> is a folder, one PNG per frame, and frames that are already there are skipped, so it can stop and go on another day. "part":[a,b] renders only those frames. "cut":1 = no table, transparent background.
1 Blender unit = 1 cm. Live model x,y,z -> Blender x,-z,y. Three clean surfaces: air/plastic, plastic/honey, honey/air, each with its own index."""
import bpy, sys, json, math, os, time
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; W, OUT = A[:2]; o = dict(w=1080, h=1350, spp=256, jar='j500', turn=.16, el=5, dist=470, y=0, gpu=1, exp=.92, ap=5, dn=1, fov=21, key=6.4, fill=.30, back=26, world=1.0, look='AgX - Medium High Contrast', set='day', both=0, shift=0., narrow=0, film='', secs=8, fps=30, part=None, cut=0, open=0, border=None, level=None, stream=0., sig=[.034, .070, .170], sca=.010, g=.88); o.update(json.loads(A[2]) if len(A) > 2 else {})
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); JARS = json.load(open(HERE + '/jars.json')); U = .1; N_PET, N_HON = 1.575, 1.490; LIDS = {'j500': (.285, .138, .047), 'j250': (.830, .500, .003)}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; T0 = time.time()

# ---------- meshes ----------
def even(P, h=.5):
    P = np.array(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; t = np.unique(np.r_[np.linspace(0, s[-1], max(2, int(s[-1] / h) + 1)), s]); keep = np.r_[True, np.diff(t) > .04]; t = t[keep]; return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]
def lazy(a, y, k=1.):  # a blown wall is never a perfect cylinder: long waves of a few hundredths of a millimetre
    return k * (.030 * np.sin(2 * a + y * .055 + .6) + .022 * np.sin(3 * a - y * .083 + 2.) + .016 * np.sin(5 * a + y * .061 + 4.) + .014 * np.sin(y * .11 + a))
OX = 0.  # where the jar being built stands, mm
def lathe(name, P, mat, n=512, wall=0., f=None, smooth=True, flip=False):
    P = np.array(P, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False); r = np.repeat(P[:, :1], n, 1); y = np.repeat(P[:, 1:2], n, 1); aa = np.repeat(a[None], len(P), 0)
    if wall: r = r + lazy(aa, y, wall) * np.clip((r - 8) / 20, 0, 1)
    if f: r, y = f(r, y, aa)
    V = np.stack([r * np.sin(aa), -r * np.cos(aa), y], 2).reshape(-1, 3) * U; m = len(P); i = np.arange(m - 1)[:, None] * n; j = np.arange(n)[None]; k = (j + 1) % n
    F = np.stack([i + j, i + k, i + n + k, i + n + j], 2).reshape(-1, 4); F = F[:, ::-1] if flip else F; F = [[v for v in dict.fromkeys(q)] for q in F.tolist()]
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F); me.update()
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=[v for v in b.verts if math.hypot(v.co.x, v.co.y) < 1e-4], dist=1e-3); b.to_mesh(me); b.free()
    if smooth: me.shade_smooth()
    ob = bpy.data.objects.new(name, me); ob.location.x = OX * U; sc.collection.objects.link(ob); me.materials.append(mat); return ob
def quad(name, P, mat):
    me = bpy.data.meshes.new(name); me.from_pydata([[c * U for c in p] for p in P], [], [[0, 1, 2, 3]]); uv = me.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); me.materials.append(mat); return ob

# ---------- materials ----------
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out = t.nodes.new('ShaderNodeOutputMaterial'); return m, t, out
def node(t, kind, inputs=None, **props):
    n = t.nodes.new(kind); [setattr(n, k, v) for k, v in props.items()]
    for k, v in (inputs or {}).items():
        s = n.inputs[k]
        if hasattr(v, 'node'): t.links.new(v, s)
        else: s.default_value = v
    return n
def img(path, cs='sRGB'): i = bpy.data.images.load(path); i.colorspace_settings.name = cs; return i

pet, t, out = material('plastic'); g = node(t, 'ShaderNodeBsdfGlass', {'Color': (.985, .99, .985, 1), 'Roughness': .035, 'IOR': N_PET}); t.links.new(g.outputs[0], out.inputs['Surface'])

honey, t, out = material('honey'); geo = node(t, 'ShaderNodeNewGeometry'); sep = node(t, 'ShaderNodeSeparateXYZ', {0: geo.outputs['Position']})
top = node(t, 'ShaderNodeAttribute', attribute_name='top'); ior = node(t, 'ShaderNodeMix', {'Factor': top.outputs['Fac'], 2: N_HON / N_PET, 3: N_HON}); g = node(t, 'ShaderNodeBsdfGlass', {'Color': (1, 1, 1, 1), 'Roughness': 0., 'IOR': ior.outputs[0]}); t.links.new(g.outputs[0], out.inputs['Surface'])
s = [v / U for v in o['sig']]; d = max(s) * 1.0001; ab = node(t, 'ShaderNodeVolumeAbsorption', {'Color': (*[1 - v / d for v in s], 1), 'Density': d}); scn = node(t, 'ShaderNodeVolumeScatter', {'Color': (1, .97, .90, 1), 'Density': o['sca'] / U, 'Anisotropy': o['g']}); ad = node(t, 'ShaderNodeAddShader', {0: ab.outputs[0], 1: scn.outputs[0]}); t.links.new(ad.outputs[0], out.inputs['Volume'])

MATS = {}
def once(f, name): return MATS.setdefault((f.__name__, name), f(name) if (f.__name__, name) not in MATS else None)
def paper_(name):
    paper, t, out = material('label'); geo = node(t, 'ShaderNodeNewGeometry'); im = node(t, 'ShaderNodeTexImage', image=img(f"{W}/label-{name[1:]}.png"), interpolation='Cubic'); mul = node(t, 'ShaderNodeMix', {'Factor': 1., 6: im.outputs['Color'], 7: (.90, .885, .86, 1)}, data_type='RGBA', blend_type='MULTIPLY')
    back_ = node(t, 'ShaderNodeMix', {'Factor': node(t, 'ShaderNodeAttribute', attribute_name='inner').outputs['Fac'], 6: mul.outputs[2], 7: (.80, .79, .76, 1)}, data_type='RGBA')
    fib = node(t, 'ShaderNodeTexNoise', {'Scale': 38., 'Detail': 3.}); bmp = node(t, 'ShaderNodeBump', {'Strength': .035, 'Distance': .002, 'Height': fib.outputs[0]})
    pr = node(t, 'ShaderNodeBsdfPrincipled', {'Base Color': back_.outputs[2], 'Roughness': .42, 'IOR': 1.45, 'Specular IOR Level': .45, 'Normal': bmp.outputs[0]}); tr = node(t, 'ShaderNodeBsdfTranslucent', {'Color': back_.outputs[2]}); mx = node(t, 'ShaderNodeMixShader', {0: .10, 1: pr.outputs[0], 2: tr.outputs[0]}); t.links.new(mx.outputs[0], out.inputs['Surface'])
    return paper

def cap_(name):
    cap, t, out = material('lid'); fine = node(t, 'ShaderNodeTexNoise', {'Scale': 90., 'Detail': 2.}); bmp = node(t, 'ShaderNodeBump', {'Strength': .05, 'Distance': .003, 'Height': fine.outputs[0]}); pr = node(t, 'ShaderNodeBsdfPrincipled', {'Base Color': (*LIDS[name], 1), 'Roughness': .27, 'IOR': 1.49, 'Metallic': .30 if name == 'j500' else 0., 'Subsurface Weight': .22, 'Subsurface Radius': (1., .6, .3), 'Subsurface Scale': .05, 'Normal': bmp.outputs[0]}); t.links.new(pr.outputs[0], out.inputs['Surface'])
    return cap

wood, t, out = material('wood'); tc = node(t, 'ShaderNodeNewGeometry'); mp = node(t, 'ShaderNodeMapping', {'Vector': tc.outputs['Position']})  # u = (.978 x - .208 z + 560) / 1000, v = 1 - (.208 x + .978 z + 415) / 700, in mm of the live model
sx = node(t, 'ShaderNodeSeparateXYZ', {0: tc.outputs['Position']}); mt = lambda op, a, b: node(t, 'ShaderNodeMath', {0: a, 1: b}, operation=op).outputs[0]; X, Z = mt('MULTIPLY', sx.outputs[0], 1 / U), mt('MULTIPLY', sx.outputs[1], -1 / U)
uu = mt('DIVIDE', mt('ADD', mt('SUBTRACT', mt('MULTIPLY', X, .978), mt('MULTIPLY', Z, .208)), 560.), 1000.); vv = mt('SUBTRACT', 1., mt('DIVIDE', mt('ADD', mt('ADD', mt('MULTIPLY', X, .208), mt('MULTIPLY', Z, .978)), 415.), 700.)); cv = node(t, 'ShaderNodeCombineXYZ', {0: uu, 1: vv}); im = node(t, 'ShaderNodeTexImage', {'Vector': cv.outputs[0]}, image=img(W + '/wood.png'), interpolation='Cubic', extension='MIRROR')
bw = node(t, 'ShaderNodeRGBToBW', {0: im.outputs[0]}); rg = node(t, 'ShaderNodeMapRange', {0: bw.outputs[0], 1: .1, 2: .5, 3: .46, 4: .32}); bmp = node(t, 'ShaderNodeBump', {'Strength': .25, 'Distance': .01, 'Height': bw.outputs[0]}); pr = node(t, 'ShaderNodeBsdfPrincipled', {'Base Color': im.outputs[0], 'Roughness': rg.outputs[0], 'IOR': 1.45, 'Specular IOR Level': .4, 'Normal': bmp.outputs[0]}); t.links.new(pr.outputs[0], out.inputs['Surface'])

def lamp(name, L, soft=.16, grad=0.):  # a fabric softbox: brighter to one side, edges that fade
    m, t, out = material(name); uv = node(t, 'ShaderNodeTexCoord'); sp = node(t, 'ShaderNodeSeparateXYZ', {0: uv.outputs['UV']}); mt = lambda op, *a: node(t, 'ShaderNodeMath', dict(enumerate(a)), operation=op).outputs[0]
    def edge(c, q): return node(t, 'ShaderNodeMapRange', {0: mt('MINIMUM', c, mt('SUBTRACT', 1., c)), 1: 0., 2: q, 3: 0., 4: 1.}, interpolation_type='SMOOTHSTEP').outputs[0]
    top_ = node(t, 'ShaderNodeMapRange', {0: sp.outputs[1], 1: 1., 2: .72, 3: 0., 4: 1.}, interpolation_type='SMOOTHSTEP').outputs[0]; k = mt('MULTIPLY', mt('MULTIPLY', edge(sp.outputs[0], soft), top_), mt('ADD', 1 - grad / 2, mt('MULTIPLY', sp.outputs[0], grad)))
    m.cycles.emission_sampling = 'FRONT_BACK'; em = node(t, 'ShaderNodeEmission', {'Color': (*L, 1), 'Strength': k}); t.links.new(em.outputs[0], out.inputs['Surface']); return m

# ---------- the jar ----------
def body(name, x, H=None, stream=0., ends=300.):
    """plastic and honey up to the level H (mm). stream = radius of the falling honey, one surface with the honey below; ends = where its tail is"""
    global OX; OX = x; J = JARS[name]; H = H or J['honey']; outer, cav = np.array(J['outer']), np.array(J['cavity']); men = 1.7
    c = even(cav); w = np.argmax(c[:, 0] > 5); ih = np.interp(H + men, c[w:, 1], c[w:, 0]); low = c[c[:, 1] < H + men]; high = np.r_[[[ih, H + men]], c[c[:, 1] > H + men + .05]]
    eo = even(outer); rows = len(eo); ss = lambda v: np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1))
    def thread(r, y, a):  # the screw of the neck: 1.6 turns, .95 mm high
        out = 0.; end = 1.6 * 2 * np.pi
        for q in range(2): th = a + 2 * np.pi * q; out = np.maximum(out, ss(1.15 - np.abs(y - (J['lip'] - 3.2 - 3.7 * th / (2 * np.pi))) / 1.05) * ss(th / .4) * ss((end - th) / .4))
        out = np.where(np.arange(len(r))[:, None] < rows, out, 0.); return r + .95 * out * (r > J['neck'] - 1.2), y
    pl = lathe('plastic', np.r_[eo, high[::-1]], pet, wall=1., f=thread if o['open'] or o['film'] == 'fill' else None)
    s_ = np.linspace(0, 1, 28)[1:]; curve = np.c_[ih - 5.5 * s_, H + men * np.exp(-s_ * 5.5 / 1.25)]
    if stream: dy = np.r_[0, np.geomspace(.05, 14, 40), np.linspace(18, max(20, ends - H), 60)]; dy = dy[dy <= max(.3, ends - H)]; q = min(1, (ends - H) / 12); col = np.c_[stream * (1 + .0012 * dy) + 5.5 * np.exp(-dy / (1.15 * q + .02)), H + dy]; topc = np.r_[curve, np.c_[np.linspace(ih - 6.2, col[0, 0] + .3, 18), np.full(18, H)], col, [[stream * .6, col[-1, 1] + stream * .6], [0, col[-1, 1] + stream * .9]]]
    else: topc = np.r_[curve, np.c_[np.linspace(ih - 6.2, 0, 24), np.full(24, H)]]
    hon = lathe('honey', np.r_[low, [[ih, H + men]], topc], honey, wall=1.); at = hon.data.attributes.new('top', 'FLOAT', 'FACE'); r_ = lambda p: math.hypot(p.center.x, p.center.y) / U; at.data.foreach_set('value', [1. if p.center.z > (H - .5) * U and r_(p) < ih - .02 and (p.normal.z > .12 or r_(p) < 11) else 0. for p in hon.data.polygons]); return [pl, hon]
def dress(name, x, turn, lid=1):
    global OX; OX = x; J = JARS[name]; paper, cap = once(paper_, name), once(cap_, name); RL, L0, L1 = J['label']; obs = []
    # label: a sheet .1 mm thick with its own edge
    n = 720; rin, rout = RL + .03, RL + .13; V, F, UV = [], [], []
    prof = [(rin, L0), (rout - .03, L0), (rout, L0 + .03), (rout, L1 - .03), (rout - .03, L1), (rin, L1)]
    for i in range(n + 1):
        a = -math.pi + 2 * math.pi * i / n; b = a + turn; dr = lazy(np.array(b), np.array((L0 + L1) / 2), 1.) + (.12 * max(0, (a - 2.9) / .24) if a > 2.9 else 0)
        for r, y in prof: V.append(((r + dr) * math.sin(b) * U, -(r + dr) * math.cos(b) * U, y * U)); UV.append((i / n, (y - L0) / (L1 - L0)))
    m = len(prof)
    for i in range(n):
        for j in range(m): F.append((i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m))
    me = bpy.data.meshes.new('label'); me.from_pydata(V, [], F); uv = me.uv_layers.new(); [setattr(uv.data[l.index], 'uv', UV[l.vertex_index]) for l in me.loops]; ia = me.attributes.new('inner', 'FLOAT', 'FACE'); ia.data.foreach_set('value', [1. if q % m == m - 1 else 0. for q in range(len(F))]); me.materials.append(paper); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(30)); lb = bpy.data.objects.new('label', me); lb.location.x = OX * U; sc.collection.objects.link(lb); obs.append(lb)
    if not lid: return obs
    # lid with its ribs, and the band with its teeth
    R = J['ribs']; ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    def ribs(r, y, a):
        on = np.abs(r - R['r']) < .3; m = ss((y - R['y0'] + .6) / 1.1) * (1 - ss((y - R['y1'] + .6) / 1.)); return r - np.where(on, R['a'] * m * ss((.5 + .5 * np.cos((a - turn) * R['n']) - .10) / .8), 0), y
    top = lathe('lid', even(J['lid'] + [J['lid'][0]] if False else J['lid'], .35), cap, n=R['n'] * 12, f=ribs); top.data.set_sharp_from_angle(angle=math.radians(50)); obs.append(top)
    if J['band']:
        y0, y1, nt = J['band']; teeth = lambda r, y, a: (r, np.where((y > y1 - 1.15) & (np.sin((a - turn) * nt + .7) < 0), y1 - 1.15, y)); B = [[31.9, y0], [32.85, y0], [33.1, y0 + .25], [33.1, y1 - 1.2], [33.1, y1 - .2], [32.95, y1], [31.9, y1], [31.9, y1 - 1.2], [31.9, y0]]; b = lathe('band', B, cap, n=960, f=teeth); b.data.set_sharp_from_angle(angle=math.radians(40)); obs.append(b)
    return obs
def jar(name, x, turn): return body(name, x, o['level'], o['stream']) + dress(name, x, turn, not o['open'])
if o['film']: o['turn'] = 0
OBS = jar('j500', -43., o['turn']) + jar('j250', 43., o['turn']) if o['both'] else jar(o['jar'], 0., o['turn'])

# ---------- table, room, light ----------
TABLE = quad('table', [(-1100, -520, 0), (1100, -520, 0), (1100, 460, 0), (-1100, 460, 0)], wood)
def stand(name, az, w, h, dist, L, y0=2, **k):  # a panel that stands on the table and faces the jar
    c = np.array([math.sin(az), -math.cos(az)]) * dist; s = np.array([-math.cos(az), -math.sin(az)]) * w / 2; ob = quad(name, [(*(c + s), y0), (*(c - s), y0), (*(c - s), y0 + h), (*(c + s), y0 + h)], lamp(name, L, **k)); return ob
EV = o['set'] == 'evening'; K = np.array((1.55, 1.18, .82) if EV else (1., .97, .91)) * (1.25 if EV else o['key']); stand('key', -1.309, 205, 440, 245, tuple(K), grad=.30); stand('fill', 1.396, 120, 400, 250, tuple(K * o['fill']))
if EV:  # a lamp with a shade, 1.25 m away, behind on the right
    d = np.array([math.sin(2.42) * math.cos(.64), -math.cos(2.42) * math.cos(.64), math.sin(.64)]) * 1250; l = bpy.data.lights.new('lamp', 'AREA'); l.shape = 'DISK'; l.size = 240 * U; l.energy = 6.4 * (1250 * U) ** 2 * math.pi * .95; l.color = (1., .62, .30); lo = bpy.data.objects.new('lamp', l); lo.location = d * U; sc.collection.objects.link(lo)
    from mathutils import Vector as V3; lo.rotation_euler = (V3((0, 0, 4)) - lo.location).to_track_quat('-Z', 'Y').to_euler()
else: B = o['back']; stand('back', -2.33, 230, 300, 620, (B, B * .87, B * .68), y0=140)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background'] if 'Background' in t.nodes else node(t, 'ShaderNodeBackground'); e = node(t, 'ShaderNodeTexEnvironment', image=img(W + ('/kitchen-evening.hdr' if EV else '/kitchen.hdr'), 'Linear Rec.709')); t.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = o['world']
if not any(l.to_node.type == 'OUTPUT_WORLD' for l in t.links): t.links.new(bg.outputs[0], node(t, 'ShaderNodeOutputWorld').inputs[0])

# ---------- camera and render ----------
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; el = math.radians(o['el']); asp = o['w'] / o['h']; narrow = o['narrow'] or max(1, .8 / asp); both = o['both']; tall = 1 if both or o['jar'] == 'j500' else .76; D = o['dist'] * tall * (max(1, .62 / asp) if o['dist'] < 300 else narrow) * (max(1.14, 1.16 / asp / narrow) if both else 1); ty = 61 * tall + o['y'] * tall
from mathutils import Vector
pos = Vector((0, -math.cos(el) * D * U, (ty + math.sin(el) * D) * U)); co.location = pos; co.rotation_euler = (Vector((0, 0, ty * U)) - pos).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24; cam.lens = 12 / math.tan(math.radians(o['fov']) / 2); cam.shift_y = -o['shift']; cam.clip_start = .1; cam.clip_end = 1000
cam.dof.use_dof = o['ap'] > 0; cam.dof.focus_distance = (D - 34) * U; cam.dof.aperture_fstop = 1e-3 * cam.lens / (2 * max(o['ap'], .01) * U)
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = o['w'], o['h']; r.resolution_percentage = 100; r.film_transparent = False; cy = sc.cycles; cy.samples = o['spp']; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .012; cy.use_denoising = bool(o['dn']); cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
cy.max_bounces = 20; cy.transmission_bounces = 18; cy.glossy_bounces = 8; cy.diffuse_bounces = 5; cy.volume_bounces = 5; cy.transparent_max_bounces = 8; cy.caustics_reflective = True; cy.caustics_refractive = True; cy.blur_glossy = .3; cy.sample_clamp_indirect = 12; cy.sample_clamp_direct = 0; cy.filter_width = 1.4
if o['gpu']:
    pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'METAL'; pf.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in pf.devices]; cy.device = 'GPU'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = o['look']; sc.view_settings.exposure = o['exp']; r.image_settings.file_format = 'PNG'; r.image_settings.color_depth = '16'
if o['cut']: TABLE.visible_camera = False; r.film_transparent = True; cy.film_transparent_glass = True; cy.film_transparent_roughness = .2; r.image_settings.color_mode = 'RGBA'
def shoot(path): r.filepath = os.path.abspath(path); t1 = time.time(); bpy.ops.render.render(write_still=True); return time.time() - t1
if not o['film']:
    s_ = time.time() - T0; print('RENDER', OUT, f'scene {s_:.1f} s, render {shoot(OUT):.1f} s')
    if o.get('exr'): r.image_settings.file_format = 'OPEN_EXR'; bpy.data.images['Render Result'].save_render(OUT.replace('.png', '.exr'))
    if o.get('blend'): bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.png', '.blend'))
    sys.exit()

# ---------- film ----------
os.makedirs(OUT, exist_ok=True); N = round(o['secs'] * o['fps']); r.image_settings.color_depth = '8'; r.dither_intensity = 1.; r.use_persistent_data = True; cy.use_animated_seed = False  # the same noise in every frame: the still parts do not flicker
io = lambda x: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, x))); J = JARS[o['jar']]; walls = OBS[:2]; last = None
def fill(s):  # seconds -> level, stream, end of the stream, height and turn of the lid
    pour, k = 5.6, o['secs'] / 10; s /= k; f = min(1, s / pour); f = f - .06 * math.sin(math.pi * f) * f; H = 9 + (J['honey'] - 9) * f; thin = io((s - pour + .5) / .7); st = 3.6 - 3.2 * thin; end = 300 if s < pour + .15 else H + max(0, 1 - ((s - pour - .15) / .32) ** 2) * 200
    if s > pour + .44: st = 0
    d = min(1, max(0, (s - 6.3) / 1.5)); up = 7.5 + 150 * (1 - d) ** 3; w = io((s - 7.75) / 1.25); return H, st, end, (up if d < 1 else 7.5 * (1 - w)), w * 1.25 * 2 * math.pi
if o['border']: r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = o['border']; r.image_settings.color_mode = 'RGBA'
for i in range(*(o['part'] or (0, N))):
    path = f'{OUT}/f{i:04d}.png'
    if os.path.exists(path) and os.path.getsize(path) > 1000: continue
    if o['film'] == 'turn':
        for ob in OBS: ob.rotation_euler.z = 2 * math.pi * i / N
    else:
        H, st, end, lift, tw = fill(i / o['fps'])
        if (H, st, end if st else 0) != last:
            for ob in walls: me = ob.data; bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
            walls = body(o['jar'], 0., H, st, end); last = (H, st, end if st else 0)
        for ob in OBS[3:]:  # the lid, with the blur of a real shutter (half a frame)
            ob.animation_data_clear(); ob.hide_render = lift > 155
            for d in (-1, 0, 1): _, _, _, z, a = fill((i + d) / o['fps']); ob.location.z = z * U; ob.rotation_euler.z = a; ob.keyframe_insert('location', index=2, frame=i + d); ob.keyframe_insert('rotation_euler', index=2, frame=i + d)
        r.use_motion_blur = 0 < lift < 155; r.motion_blur_shutter = .5; sc.frame_set(i)
    tmp = f'{OUT}/_doing.png'; s = shoot(tmp); os.replace(tmp, path); print('FRAME', i, N, f'{s:.1f} s', flush=True)
print('FILM READY', OUT)
