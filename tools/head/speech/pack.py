import json
hd=json.load(open('work/hd.json'))
open('out/move.js','w').write('// Written by tools/head/speech/pack.py.\n// The head turning, nodding and tilting, and the brows, 12.5 times a second.\nexport const HEAD = '+json.dumps(hd,separators=(',',':'),ensure_ascii=False)+';\n')
