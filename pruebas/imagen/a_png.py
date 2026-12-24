import sys, glob, os
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.rgba'):
    w, h = map(int, open(f[:-5] + '.txt').read().split())
    Image.frombytes('RGBA', (w, h), open(f, 'rb').read()).transpose(Image.FLIP_TOP_BOTTOM).convert('RGB').save(f[:-5] + '.png'); os.remove(f); os.remove(f[:-5] + '.txt')
