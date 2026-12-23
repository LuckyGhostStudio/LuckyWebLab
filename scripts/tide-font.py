"""Rebuild the checked-in subset from Xiaolai Regular v3.126 with fonttools and brotli."""
import hashlib
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path('src/arcade/low-tide')
source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != 'e2f68daf0e72777a8cf58bc83de1b98634b251e537ddbfca24b0ae50d1802da2':
    raise ValueError('Use https://github.com/lxgw/kose-font/releases/download/v3.126/Xiaolai-Regular.ttf')
text = ''.join(p.read_text(encoding='utf-8') for p in root.glob('*.ts*'))
chars = set(re.findall(r'[\u3400-\u9fff]', text) + list(' ，。、·！？：↑↓…%×+-0123456789PEscR'))
font = TTFont(source, recalcTimestamp=False)
missing = chars.difference(map(chr, font.getBestCmap()))
if missing:
    raise ValueError(missing)
opt = subset.Options()
opt.name_IDs += [13, 14]
sub = subset.Subsetter(options=opt)
sub.populate(text=''.join(sorted(chars)))
sub.subset(font)
font.flavor = 'woff2'
font.save(root / 'art/xiaolai.woff2')
print(len(chars), 'characters')
