"""Glyphs for Sort (amber, 5), Change Case (violet, 5), and Prettify & Pipelines (indigo, 2)."""

from .template import FONT_MONO, FONT_SANS, sparkle_path


# ---------------------------------------------------------------------------
# Sort (amber, 5)
# ---------------------------------------------------------------------------

def sort_json(p: dict[str, str], theme: str) -> str:
    return f'''
    <path d="M 152 128 C 122 128, 118 148, 118 176 L 118 220 C 118 242, 106 256, 84 256 C 106 256, 118 270, 118 292 L 118 336 C 118 364, 122 384, 152 384"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 244 128 C 274 128, 278 148, 278 176 L 278 220 C 278 242, 290 256, 312 256 C 290 256, 278 270, 278 292 L 278 336 C 278 364, 274 384, 244 384"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="150" y="182" width="52" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="150" y="244" width="76" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="150" y="306" width="102" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <line x1="378" y1="382" x2="378" y2="146" stroke="url(#glyphVertTile)" stroke-width="26" stroke-linecap="round"/>
    <polyline points="326,196 378,140 430,196" fill="none" stroke="url(#glyphVertTile)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
'''


def _az_sort_bars(p: dict[str, str], upward: bool) -> str:
    if upward:
        arrow = '''
    <line x1="388" y1="388" x2="388" y2="132" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round"/>
    <polyline points="348,176 388,124 428,176" fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>'''
        bars = '''
    <rect x="172" y="128" width="144" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="172" y="204" width="100" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="172" y="280" width="150" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="172" y="356" width="118" height="24" rx="12" fill="url(#glyphVertTile)"/>'''
    else:
        arrow = '''
    <line x1="388" y1="124" x2="388" y2="380" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round"/>
    <polyline points="348,336 388,388 428,336" fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>'''
        bars = '''
    <rect x="172" y="128" width="144" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="172" y="204" width="114" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="172" y="280" width="150" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="172" y="356" width="96" height="24" rx="12" fill="url(#glyphVertTile)"/>'''
    return f'''
    <text x="114" y="172" text-anchor="middle" font-family="{FONT_SANS}" font-size="78" font-weight="800" fill="url(#glyphVertTile)">A</text>
    <line x1="114" y1="204" x2="114" y2="306" stroke="url(#glyphVertTile)" stroke-width="14" stroke-linecap="round"/>
    <polyline points="92,226 114,200 136,226" fill="none" stroke="url(#glyphVertTile)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="92,284 114,310 136,284" fill="none" stroke="url(#glyphVertTile)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="114" y="392" text-anchor="middle" font-family="{FONT_SANS}" font-size="78" font-weight="800" fill="url(#glyphVertTile)">Z</text>
    {bars}
    {arrow}
'''


def sort_lines(p: dict[str, str], theme: str) -> str:
    return _az_sort_bars(p, upward=True)


def reverse_lines(p: dict[str, str], theme: str) -> str:
    return _az_sort_bars(p, upward=False)


def sort_column(p: dict[str, str], theme: str) -> str:
    cells = []
    xs = [92, 174, 256]
    ys = [120, 186, 252, 318]
    for r, y in enumerate(ys):
        for c, x in enumerate(xs):
            if c == 1:
                fill = "url(#glyphVertTile)"
                op = "1.0" if r == 0 else "0.86"
            elif r == 0:
                fill = p["glyph_soft"]
                op = "0.78"
            else:
                fill = p["glyph_soft"]
                op = "0.34"
            cells.append(f'<rect x="{x}" y="{y}" width="68" height="48" rx="10" fill="{fill}" fill-opacity="{op}"/>')
    cells_svg = "\n    ".join(cells)
    return f'''
    {cells_svg}
    <line x1="388" y1="126" x2="388" y2="376" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round"/>
    <polyline points="350,334 388,382 426,334" fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
'''


def shuffle_lines(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Back path: top-left to bottom-right -->
    <path d="M 96 176 L 146 176 C 216 176, 240 336, 312 336 L 392 336"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="352,292 400,336 352,380"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Gap halo where foreground path crosses -->
    <path d="M 196 312 C 232 276, 252 224, 290 194"
          fill="none" stroke="{p['bg_mid']}" stroke-width="58" stroke-linecap="round"/>
    <!-- Front path: bottom-left to top-right -->
    <path d="M 96 336 L 146 336 C 216 336, 240 176, 312 176 L 392 176"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="352,132 400,176 352,220"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
'''


# ---------------------------------------------------------------------------
# Change Case (violet, 5)
# ---------------------------------------------------------------------------

def case_convert(p: dict[str, str], theme: str) -> str:
    return f'''
    <text x="190" y="206" text-anchor="middle" font-family="{FONT_MONO}" font-size="94" font-weight="800" fill="url(#glyphVertTile)">a_b</text>
    <path d="M 318 172 C 392 172, 412 228, 408 278 C 404 328, 372 356, 326 356"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round"/>
    <polyline points="358,318 318,356 358,394"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="86" y="276" width="208" height="128" rx="34" fill="url(#glyphVertTile)"/>
    <text x="190" y="372" text-anchor="middle" font-family="{FONT_SANS}" font-size="96" font-weight="800" fill="{p['glyph_cutout']}">aB</text>
'''


def case_pascal(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Left outlined tile: Aa -->
    <rect x="78" y="162" width="166" height="172" rx="30" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="18"/>
    <text x="161" y="281" text-anchor="middle" font-family="{FONT_SANS}" font-size="92" font-weight="800" fill="url(#glyphVertTile)">Aa</text>
    <!-- Right solid tile: Bb -->
    <rect x="268" y="162" width="166" height="172" rx="30" fill="url(#glyphVertTile)"/>
    <text x="351" y="281" text-anchor="middle" font-family="{FONT_SANS}" font-size="92" font-weight="800" fill="{p['glyph_cutout']}">Bb</text>
    <!-- Underline connector -->
    <rect x="116" y="370" width="280" height="22" rx="11" fill="url(#glyphVertTile)" fill-opacity="0.72"/>
'''


def slugify(p: dict[str, str], theme: str) -> str:
    return f'''
    <g transform="translate(256, 256) rotate(-45)">
      <!-- Left link -->
      <rect x="-152" y="-58" width="176" height="116" rx="58"
            fill="none" stroke="url(#glyphVertTile)" stroke-width="34"/>
      <!-- Right link with background cutout for interlock -->
      <rect x="-24" y="-58" width="176" height="116" rx="58"
            fill="none" stroke="{p['bg_mid']}" stroke-width="58" stroke-dasharray="140 360" stroke-dashoffset="-12"/>
      <rect x="-24" y="-58" width="176" height="116" rx="58"
            fill="none" stroke="url(#glyphVertTile)" stroke-width="34"/>
    </g>
'''


def separate_words(p: dict[str, str], theme: str) -> str:
    return f'''
    <text x="256" y="182" text-anchor="middle" font-family="{FONT_SANS}" font-size="78" font-weight="800" fill="url(#glyphVertTile)" letter-spacing="-1">separate</text>
    <!-- Left arrow -->
    <line x1="224" y1="256" x2="128" y2="256" stroke="url(#glyphVertTile)" stroke-width="22" stroke-linecap="round"/>
    <polyline points="164,224 122,256 164,288" fill="none" stroke="url(#glyphVertTile)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Right arrow -->
    <line x1="288" y1="256" x2="384" y2="256" stroke="url(#glyphVertTile)" stroke-width="22" stroke-linecap="round"/>
    <polyline points="348,224 390,256 348,288" fill="none" stroke="url(#glyphVertTile)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="256" y="380" text-anchor="middle" font-family="{FONT_SANS}" font-size="88" font-weight="800" fill="url(#glyphVertTile)">words</text>
'''


def reverse_text(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Loop arrow wrapping right around text -->
    <path d="M 118 158 L 320 158 C 384 158, 412 198, 412 256 C 412 314, 384 354, 320 354 L 122 354"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="160,114 110,158 160,202"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="160,310 110,354 160,398"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="250" y="286" text-anchor="middle" font-family="{FONT_SANS}" font-size="94" font-weight="800" fill="url(#glyphVertTile)">text</text>
'''


# ---------------------------------------------------------------------------
# Prettify & Pipelines (indigo, 2)
# ---------------------------------------------------------------------------

def prettify_minify(p: dict[str, str], theme: str) -> str:
    s1 = sparkle_path(254, 186, 46, 12)
    s2 = sparkle_path(306, 232, 22, 6)
    return f'''
    <path d="M 148 134 C 122 134, 118 154, 118 182 L 118 220 C 118 242, 106 256, 84 256 C 106 256, 118 270, 118 292 L 118 330 C 118 358, 122 378, 148 378"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 364 134 C 390 134, 394 154, 394 182 L 394 220 C 394 242, 406 256, 428 256 C 406 256, 394 270, 394 292 L 394 330 C 394 358, 390 378, 364 378"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="{s1}" fill="url(#glyphVertTile)"/>
    <path d="{s2}" fill="url(#glyphVertTile)"/>
    <!-- Compressed minify chevrons & bars -->
    <polyline points="178,286 206,312 178,338" fill="none" stroke="url(#glyphVertTile)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="334,286 306,312 334,338" fill="none" stroke="url(#glyphVertTile)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="230" y1="294" x2="282" y2="294" stroke="url(#glyphVertTile)" stroke-width="16" stroke-linecap="round"/>
    <line x1="222" y1="330" x2="290" y2="330" stroke="url(#glyphVertTile)" stroke-width="16" stroke-linecap="round"/>
'''


def pipelines(p: dict[str, str], theme: str) -> str:
    # Exact user snippet geometry, theme-tokenized with p["glyph_cutout"]
    return f'''
    <!-- Elbow Flow Arrow 1: Node 1 right -> Node 2 top -->
    <path d="M 278 138 L 304 138 Q 320 138 320 154 L 320 192"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="299,176 320,198 341,176"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Elbow Flow Arrow 2: Node 2 right -> Node 3 top -->
    <path d="M 362 256 L 388 256 Q 404 256 404 272 L 404 310"
          fill="none" stroke="url(#glyphVertTile)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="383,294 404,316 425,294"
              fill="none" stroke="url(#glyphVertTile)" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Node 1 (top-left) -->
    <rect x="84" y="101" width="176" height="74" rx="22" fill="url(#glyphVertTile)"/>
    <circle cx="122" cy="138" r="14" fill="{p['glyph_cutout']}"/>
    <rect x="150" y="128" width="84" height="20" rx="10" fill="{p['glyph_cutout']}" fill-opacity="0.88"/>

    <!-- Node 2 (center) -->
    <rect x="168" y="219" width="176" height="74" rx="22" fill="url(#glyphVertTile)"/>
    <circle cx="206" cy="256" r="14" fill="{p['glyph_cutout']}"/>
    <rect x="234" y="246" width="84" height="20" rx="10" fill="{p['glyph_cutout']}" fill-opacity="0.88"/>

    <!-- Node 3 (bottom-right) -->
    <rect x="252" y="337" width="176" height="74" rx="22" fill="url(#glyphVertTile)"/>
    <circle cx="290" cy="374" r="14" fill="{p['glyph_cutout']}"/>
    <path d="M 320 374 L 338 392 L 388 352" fill="none" stroke="{p['glyph_cutout']}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
'''


GLYPHS = {
    # Sort (amber)
    "sort-json": ("amber", sort_json),
    "sort-lines": ("amber", sort_lines),
    "sort-column": ("amber", sort_column),
    "reverse-lines": ("amber", reverse_lines),
    "shuffle-lines": ("amber", shuffle_lines),
    # Change Case (violet)
    "case-convert": ("violet", case_convert),
    "case-pascal": ("violet", case_pascal),
    "slugify": ("violet", slugify),
    "separate-words": ("violet", separate_words),
    "reverse-text": ("violet", reverse_text),
    # Prettify & Pipelines (indigo)
    "prettify-minify": ("indigo", prettify_minify),
    "pipelines": ("indigo", pipelines),
}
