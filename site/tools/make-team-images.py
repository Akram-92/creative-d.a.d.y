"""Shrinks the Rocketbox skin and clothing images for the web. Run: python tools/make-team-images.py <rocketbox folder>"""
import glob, os, shutil, sys
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', '3d', 'team')
os.makedirs(OUT, exist_ok=True)
TEAM = {'designer': ('Business_Male_06', 1), 'developer': ('Male_Adult_02', 1), 'social': ('Female_Adult_03', 1), 'bench1': ('Female_Adult_05', 0), 'bench2': ('Female_Adult_07', 0), 'planner1': ('Business_Male_07', 0), 'planner2': ('Business_Female_02', 0)}
total = 0
for name, (folder, near) in TEAM.items():
    for path in sorted(glob.glob(os.path.join(SRC, folder, '*.tga'))):
        kind = os.path.basename(path)[:-4].split('_', 1)[1]  # body_color, head_normal, opacity_color ...
        if ' ' in kind:
            continue
        im = Image.open(path)
        normal = kind.endswith('normal')
        size = (1024 if near else 768) if not normal else (1024 if near and 'body' in kind else 512)
        if 'opacity' in kind:
            size = 512
        im = im.convert('RGBA' if 'opacity' in kind else 'RGB').resize((size, size), Image.LANCZOS)
        out = os.path.join(OUT, f'{name}-{kind}.webp')
        im.save(out, quality=74 if normal else 80, method=6, alpha_quality=45)
        total += os.path.getsize(out)
        print(os.path.basename(out), size, os.path.getsize(out) // 1024, 'KB')
shutil.copy(os.path.join(SRC, 'LICENSE.txt'), os.path.join(OUT, 'LICENSE.txt'))  # the MIT licence must travel with the files
print('total', total // 1024, 'KB')
