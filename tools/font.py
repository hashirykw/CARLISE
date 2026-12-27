"""Builds fonts/carlise-display.woff2: Mona Sans (SIL OFL 1.1) at full width, heavy, slanted to match the Carlise logo, overlaps removed so outline text is clean."""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.subset import Subsetter,Options
import math
f=TTFont('fonts/mona-sans.woff2');f=instantiateVariableFont(f,{'wdth':118,'wght':800})
o=Options();o.layout_features=['kern','lnum','tnum','case'];s=Subsetter(o);s.populate(unicodes=list(range(32,127))+[0xa0,0xb2,0xd7,0xe9,0x2013,0x2019,0x201c,0x201d,0x2212,0x2192]);s.subset(f)
removeOverlaps(f)
gs=f.getGlyphSet();t=(1,0,math.tan(math.radians(11)),1,0,0);new={}
for n in f.getGlyphOrder():
    p=TTGlyphPen(None);gs[n].draw(TransformPen(__import__('fontTools.pens.recordingPen',fromlist=['x']).DecomposingRecordingPen(gs) if 0 else p,t)) if not f['glyf'][n].isComposite() else None
    if f['glyf'][n].isComposite():
        from fontTools.pens.recordingPen import DecomposingRecordingPen
        r=DecomposingRecordingPen(gs);gs[n].draw(r);r.replay(TransformPen(p,t))
    new[n]=p.glyph()
for n,g in new.items(): f['glyf'][n]=g;f['hmtx'][n]=(f['hmtx'][n][0],getattr(g,'xMin',0) or 0) if not g.numberOfContours==0 else f['hmtx'][n]
for r in f['name'].names:
    if r.nameID in(1,3,4,6,16): r.string='CarliseDisplay'
f.flavor='woff2';f.save('fonts/carlise-display.woff2')
