"""SVG を PNG にする（librsvg と cairo を直接呼ぶ。書体はこの機械に入れておく）。
   python3 tools/svg2png.py <SVG のフォルダ> <出力先>   色数を 256 に減らして軽くする"""
import ctypes as C, ctypes.util as U, pathlib, sys
from PIL import Image
rsvg, cairo, gobj = (C.CDLL(U.find_library(n)) for n in ('rsvg-2', 'cairo', 'gobject-2.0'))
class Rect(C.Structure): _fields_ = [(k, C.c_double) for k in ('x', 'y', 'w', 'h')]
rsvg.rsvg_handle_new_from_file.restype = cairo.cairo_image_surface_create.restype = cairo.cairo_create.restype = cairo.cairo_image_surface_get_data.restype = C.c_void_p
rsvg.rsvg_handle_new_from_file.argtypes = [C.c_char_p, C.c_void_p]
rsvg.rsvg_handle_render_document.argtypes = [C.c_void_p, C.c_void_p, C.POINTER(Rect), C.c_void_p]
cairo.cairo_create.argtypes = cairo.cairo_surface_flush.argtypes = cairo.cairo_destroy.argtypes = cairo.cairo_surface_destroy.argtypes = cairo.cairo_image_surface_get_data.argtypes = [C.c_void_p]
gobj.g_object_unref.argtypes = [C.c_void_p]
def render(svg, w, h):
    hd = rsvg.rsvg_handle_new_from_file(str(svg).encode(), None)
    if not hd: raise SystemExit(f'読めません: {svg}')
    s = cairo.cairo_image_surface_create(0, w, h); cr = cairo.cairo_create(s)
    ok = rsvg.rsvg_handle_render_document(hd, cr, C.byref(Rect(0, 0, w, h)), None); cairo.cairo_surface_flush(s)
    im = Image.frombuffer('RGBA', (w, h), C.string_at(cairo.cairo_image_surface_get_data(s), w * h * 4), 'raw', 'BGRA', 0, 1).convert('RGB')
    cairo.cairo_destroy(cr); cairo.cairo_surface_destroy(s); gobj.g_object_unref(hd)
    if not ok: raise SystemExit(f'描けません: {svg}')
    return im
src, dst = map(pathlib.Path, sys.argv[1:3])
for f in sorted(src.rglob('*.svg')):
    import re
    w, h = map(int, re.search(r'width="(\d+)" height="(\d+)"', f.read_text()).groups())
    out = dst / f.relative_to(src).with_suffix('.png'); out.parent.mkdir(parents=True, exist_ok=True)
    render(f, w * 2, h * 2).resize((w, h), Image.LANCZOS).quantize(256, dither=Image.Dither.NONE).save(out, optimize=True)
    print(out, out.stat().st_size)
