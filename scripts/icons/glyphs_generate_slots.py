"""Glyphs for Generate, Fake Data & Text Slots (terracotta, 13)."""

from .template import FONT_MONO, FONT_SANS, sparkle_path


def fake_datetime(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Calendar body -->
    <rect x="92" y="136" width="248" height="222" rx="34" fill="none" stroke="url(#glyphVertTile)" stroke-width="22"/>
    <line x1="92" y1="204" x2="340" y2="204" stroke="url(#glyphVertTile)" stroke-width="22"/>
    <line x1="158" y1="100" x2="158" y2="156" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round"/>
    <line x1="274" y1="100" x2="274" y2="156" stroke="url(#glyphVertTile)" stroke-width="24" stroke-linecap="round"/>
    <!-- Day grid dots -->
    <circle cx="152" cy="252" r="15" fill="url(#glyphVertTile)"/>
    <circle cx="216" cy="252" r="15" fill="url(#glyphVertTile)"/>
    <circle cx="152" cy="308" r="15" fill="url(#glyphVertTile)"/>
    <circle cx="216" cy="308" r="15" fill="url(#glyphVertTile)"/>
    <!-- Overlapping clock badge -->
    <circle cx="344" cy="332" r="84" fill="{p['bg_mid']}"/>
    <circle cx="344" cy="332" r="68" fill="none" stroke="url(#glyphVertTile)" stroke-width="20"/>
    <polyline points="344,292 344,334 374,352" fill="none" stroke="url(#glyphVertTile)" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
'''


def fake_internet(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Wireframe globe -->
    <circle cx="236" cy="236" r="126" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="22"/>
    <ellipse cx="236" cy="236" rx="58" ry="126" fill="none" stroke="url(#glyphVertTile)" stroke-width="16"/>
    <line x1="112" y1="236" x2="360" y2="236" stroke="url(#glyphVertTile)" stroke-width="16"/>
    <path d="M 136 172 Q 236 204 336 172" fill="none" stroke="url(#glyphVertTile)" stroke-width="14"/>
    <path d="M 136 300 Q 236 268 336 300" fill="none" stroke="url(#glyphVertTile)" stroke-width="14"/>
    <!-- Overlapping @ badge -->
    <circle cx="346" cy="340" r="82" fill="{p['bg_mid']}"/>
    <circle cx="346" cy="340" r="68" fill="url(#glyphVertTile)"/>
    <text x="346" y="366" text-anchor="middle" font-family="{FONT_SANS}" font-size="88" font-weight="800" fill="{p['glyph_cutout']}">@</text>
'''


def fake_location(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Perspective base grid ellipse -->
    <ellipse cx="256" cy="348" rx="138" ry="54" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="18"/>
    <ellipse cx="256" cy="348" rx="64" ry="54" fill="none" stroke="url(#glyphVertTile)" stroke-width="12"/>
    <line x1="126" y1="348" x2="386" y2="348" stroke="url(#glyphVertTile)" stroke-width="12"/>
    <!-- Teardrop map pin -->
    <path d="M 256 322 C 256 322, 162 232, 162 178 A 94 94 0 0 1 350 178 C 350 232, 256 322, 256 322 Z"
          fill="url(#glyphVertTile)" stroke="{p['bg_mid']}" stroke-width="12" stroke-linejoin="round"/>
    <circle cx="256" cy="180" r="36" fill="{p['glyph_cutout']}"/>
'''


def fake_things(p: dict[str, str], theme: str) -> str:
    s1 = sparkle_path(132, 146, 36, 9)
    s2 = sparkle_path(384, 126, 26, 7)
    s3 = sparkle_path(404, 212, 16, 4)
    return f'''
    <!-- Sparkles -->
    <path d="{s1}" fill="url(#glyphVertTile)"/>
    <path d="{s2}" fill="url(#glyphVertTile)"/>
    <path d="{s3}" fill="{p['glyph_soft']}"/>
    <!-- Isometric 3-face cube with theme-aware luminance separation -->
    <polygon points="256,162 368,224 256,286 144,224" fill="{p['glyph_top']}"/>
    <polygon points="144,224 256,286 256,412 144,350" fill="{p['glyph_mid']}"/>
    <polygon points="256,286 368,224 368,350 256,412" fill="{p['glyph_bot']}"/>
    <polyline points="144,224 256,286 368,224" fill="none" stroke="{p['glyph_cutout']}" stroke-opacity="0.35" stroke-width="5"/>
    <line x1="256" y1="286" x2="256" y2="412" stroke="{p['glyph_cutout']}" stroke-opacity="0.35" stroke-width="5"/>
'''


def fake_names(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- ID card outline -->
    <rect x="86" y="138" width="320" height="224" rx="28" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="20"/>
    <!-- Person avatar -->
    <circle cx="170" cy="222" r="32" fill="url(#glyphVertTile)"/>
    <path d="M 118 318 C 118 278, 140 264, 170 264 C 200 264, 222 278, 222 318 Z" fill="url(#glyphVertTile)"/>
    <!-- Name lines -->
    <rect x="242" y="198" width="124" height="20" rx="10" fill="url(#glyphVertTile)"/>
    <rect x="242" y="240" width="96" height="20" rx="10" fill="url(#glyphVertTile)" fill-opacity="0.82"/>
    <rect x="242" y="282" width="114" height="20" rx="10" fill="url(#glyphVertTile)" fill-opacity="0.65"/>
    <!-- Diagonal pencil editing corner -->
    <g transform="translate(362, 336) rotate(-45)">
      <rect x="-18" y="-68" width="36" height="106" rx="8" fill="{p['bg_mid']}" stroke="{p['bg_mid']}" stroke-width="18"/>
      <rect x="-16" y="-64" width="32" height="96" rx="6" fill="url(#glyphVertTile)"/>
      <polygon points="-16,32 16,32 0,62" fill="url(#glyphVertTile)"/>
    </g>
'''


def dec_sequence(p: dict[str, str], theme: str) -> str:
    return f'''
    <circle cx="144" cy="144" r="56" fill="url(#glyphVertTile)"/>
    <text x="144" y="168" text-anchor="middle" font-family="{FONT_SANS}" font-size="72" font-weight="800" fill="{p['glyph_cutout']}">1</text>
    <circle cx="256" cy="256" r="56" fill="url(#glyphVertTile)"/>
    <text x="256" y="280" text-anchor="middle" font-family="{FONT_SANS}" font-size="72" font-weight="800" fill="{p['glyph_cutout']}">2</text>
    <circle cx="368" cy="368" r="56" fill="url(#glyphVertTile)"/>
    <text x="368" y="392" text-anchor="middle" font-family="{FONT_SANS}" font-size="72" font-weight="800" fill="{p['glyph_cutout']}">3</text>
'''


def _hexagon(cx: float, cy: float, r: float) -> str:
    import math
    pts = []
    for k in range(6):
        ang = math.radians(60 * k - 30)
        pts.append(f"{cx + r * math.cos(ang):.1f},{cy + r * math.sin(ang):.1f}")
    return " ".join(pts)


def hex_sequence(p: dict[str, str], theme: str) -> str:
    return f'''
    <polygon points="{_hexagon(144, 144, 62)}" fill="url(#glyphVertTile)"/>
    <text x="144" y="164" text-anchor="middle" font-family="{FONT_MONO}" font-size="54" font-weight="800" fill="{p['glyph_cutout']}">01</text>
    <polygon points="{_hexagon(256, 256, 62)}" fill="url(#glyphVertTile)"/>
    <text x="256" y="276" text-anchor="middle" font-family="{FONT_MONO}" font-size="54" font-weight="800" fill="{p['glyph_cutout']}">02</text>
    <polygon points="{_hexagon(368, 368, 62)}" fill="url(#glyphVertTile)"/>
    <text x="368" y="388" text-anchor="middle" font-family="{FONT_MONO}" font-size="54" font-weight="800" fill="{p['glyph_cutout']}">03</text>
'''


def roman_sequence(p: dict[str, str], theme: str) -> str:
    # Crisp 2x2 grid of Roman numerals I, II, III, IV (fixes AI garbled I H)
    return f'''
    <rect x="92" y="92" width="150" height="150" rx="28" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="14"/>
    <text x="167" y="198" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="92" font-weight="700" fill="url(#glyphVertTile)">I</text>
    <rect x="270" y="92" width="150" height="150" rx="28" fill="url(#glyphVertTile)"/>
    <text x="345" y="198" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="88" font-weight="700" fill="{p['glyph_cutout']}">II</text>
    <rect x="92" y="270" width="150" height="150" rx="28" fill="url(#glyphVertTile)"/>
    <text x="167" y="374" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="76" font-weight="700" fill="{p['glyph_cutout']}">III</text>
    <rect x="270" y="270" width="150" height="150" rx="28" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="14"/>
    <text x="345" y="374" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="78" font-weight="700" fill="url(#glyphVertTile)">IV</text>
'''


def uuid_guid(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Lanyard clip top -->
    <rect x="220" y="88" width="72" height="84" rx="22" fill="url(#glyphVertTile)"/>
    <circle cx="256" cy="118" r="12" fill="{p['glyph_cutout']}"/>
    <!-- Badge card -->
    <rect x="86" y="150" width="340" height="238" rx="34" fill="url(#glyphVertTile)"/>
    <!-- Cutout key silhouette -->
    <circle cx="176" cy="284" r="34" fill="none" stroke="{p['glyph_cutout']}" stroke-width="18"/>
    <line x1="200" y1="260" x2="256" y2="204" stroke="{p['glyph_cutout']}" stroke-width="18" stroke-linecap="round"/>
    <line x1="234" y1="226" x2="256" y2="248" stroke="{p['glyph_cutout']}" stroke-width="16" stroke-linecap="round"/>
    <!-- Cutout ID lines -->
    <rect x="282" y="232" width="104" height="24" rx="12" fill="{p['glyph_cutout']}"/>
    <rect x="282" y="286" width="84" height="24" rx="12" fill="{p['glyph_cutout']}" fill-opacity="0.85"/>
'''


def change_hex(p: dict[str, str], theme: str) -> str:
    # Used by generateRandomNumber — crisp staggered random numbers + # badge
    return f'''
    <text x="342" y="172" text-anchor="middle" font-family="{FONT_SANS}" font-size="80" font-weight="800" fill="url(#glyphVertTile)">42</text>
    <text x="168" y="256" text-anchor="middle" font-family="{FONT_SANS}" font-size="108" font-weight="800" fill="url(#glyphVertTile)">7</text>
    <text x="168" y="382" text-anchor="middle" font-family="{FONT_SANS}" font-size="84" font-weight="800" fill="url(#glyphVertTile)">95</text>
    <!-- Solid # badge bottom-right -->
    <circle cx="348" cy="342" r="70" fill="url(#glyphVertTile)"/>
    <text x="348" y="370" text-anchor="middle" font-family="{FONT_SANS}" font-size="86" font-weight="800" fill="{p['glyph_cutout']}">#</text>
'''


def random_string(p: dict[str, str], theme: str) -> str:
    # Pair of crisp isometric dice + clean "a9X" pill (fixes AI garbled 8X7)
    return f'''
    <!-- Left die -->
    <polygon points="168,108 242,148 168,188 94,148" fill="{p['glyph_top']}"/>
    <polygon points="94,148 168,188 168,268 94,228" fill="{p['glyph_mid']}"/>
    <polygon points="168,188 242,148 242,228 168,268" fill="{p['glyph_bot']}"/>
    <circle cx="168" cy="148" r="10" fill="{p['glyph_cutout']}"/>
    <circle cx="122" cy="192" r="8" fill="{p['glyph_cutout']}"/>
    <circle cx="144" cy="222" r="8" fill="{p['glyph_cutout']}"/>
    <circle cx="204" cy="208" r="9" fill="{p['glyph_cutout']}"/>
    <!-- Right die -->
    <polygon points="340,136 414,176 340,216 266,176" fill="{p['glyph_top']}"/>
    <polygon points="266,176 340,216 340,296 266,256" fill="{p['glyph_mid']}"/>
    <polygon points="340,216 414,176 414,256 340,296" fill="{p['glyph_bot']}"/>
    <circle cx="318" cy="176" r="8" fill="{p['glyph_cutout']}"/>
    <circle cx="362" cy="176" r="8" fill="{p['glyph_cutout']}"/>
    <circle cx="304" cy="234" r="9" fill="{p['glyph_cutout']}"/>
    <circle cx="362" cy="248" r="8" fill="{p['glyph_cutout']}"/>
    <circle cx="390" cy="218" r="8" fill="{p['glyph_cutout']}"/>
    <!-- Clean a9X label pill -->
    <rect x="134" y="316" width="244" height="92" rx="28" fill="url(#glyphVertTile)"/>
    <text x="256" y="388" text-anchor="middle" font-family="{FONT_MONO}" font-size="74" font-weight="800" fill="{p['glyph_cutout']}">a9X</text>
'''


def text_slots(p: dict[str, str], theme: str) -> str:
    # 4 crisp numbered slots 1..4 (fixes AI garbled 1:5 / 1:6 / 1:4 / 1:5)
    rows = []
    ys = [98, 182, 266, 350]
    widths = [220, 174, 240, 148]
    for idx, (y, w) in enumerate(zip(ys, widths), start=1):
        rows.append(
            f'<rect x="88" y="{y}" width="336" height="64" rx="22" fill="url(#glyphVertTile)"/>'
            f'<circle cx="128" cy="{y + 32}" r="22" fill="{p["glyph_cutout"]}"/>'
            f'<text x="128" y="{y + 44}" text-anchor="middle" font-family="{FONT_SANS}" font-size="34" font-weight="800" fill="{p["glyph_bot"]}">{idx}</text>'
            f'<rect x="166" y="{y + 22}" width="{w - 4}" height="20" rx="10" fill="{p["glyph_cutout"]}" fill-opacity="0.90"/>'
        )
    return "\n    ".join(rows)


def spread_paste(p: dict[str, str], theme: str) -> str:
    return f'''
    <!-- Clipboard frame left -->
    <rect x="92" y="130" width="176" height="222" rx="26" fill="{p['glyph_tint_fill']}" fill-opacity="{p['glyph_tint_opacity']}" stroke="url(#glyphVertTile)" stroke-width="20"/>
    <!-- Clip top -->
    <rect x="138" y="96" width="84" height="48" rx="14" fill="url(#glyphVertTile)"/>
    <circle cx="180" cy="118" r="8" fill="{p['glyph_cutout']}"/>
    <!-- Clipboard lines -->
    <rect x="126" y="180" width="108" height="20" rx="10" fill="url(#glyphVertTile)"/>
    <rect x="126" y="224" width="86" height="20" rx="10" fill="url(#glyphVertTile)"/>
    <rect x="126" y="268" width="108" height="20" rx="10" fill="url(#glyphVertTile)"/>
    <!-- Spread arrow down-right -->
    <path d="M 180 310 C 180 356, 206 376, 254 376" fill="none" stroke="{p['bg_mid']}" stroke-width="40" stroke-linecap="round"/>
    <path d="M 180 310 C 180 356, 206 376, 254 376" fill="none" stroke="url(#glyphVertTile)" stroke-width="22" stroke-linecap="round"/>
    <polyline points="232,348 260,376 232,404" fill="none" stroke="url(#glyphVertTile)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- 3 pasted target lines right -->
    <rect x="298" y="244" width="128" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="298" y="298" width="100" height="24" rx="12" fill="url(#glyphVertTile)"/>
    <rect x="298" y="352" width="128" height="24" rx="12" fill="url(#glyphVertTile)"/>
'''


GLYPHS = {
    "fake-datetime": ("terracotta", fake_datetime),
    "fake-internet": ("terracotta", fake_internet),
    "fake-location": ("terracotta", fake_location),
    "fake-things": ("terracotta", fake_things),
    "fake-names": ("terracotta", fake_names),
    "dec-sequence": ("terracotta", dec_sequence),
    "hex-sequence": ("terracotta", hex_sequence),
    "roman-sequence": ("terracotta", roman_sequence),
    "uuid-guid": ("terracotta", uuid_guid),
    "change-hex": ("terracotta", change_hex),
    "random-string": ("terracotta", random_string),
    "text-slots": ("terracotta", text_slots),
    "spread-paste": ("terracotta", spread_paste),
}
