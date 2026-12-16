from pathlib import Path
import os,sys,json,collections
root=Path(sys.argv[1])
files={}
errors=[]
for d,ds,fs in os.walk(root,onerror=lambda e:errors.append(str(e))):
    base=Path(d)
    for f in fs:
        if f.lower().endswith(('.png','.jpg','.jpeg','.pdf','.docx','.webp')):
            p=base/f
            try: files[p.relative_to(root).as_posix()]=p.stat().st_size
            except OSError as e: errors.append(str(e))
data={"folders":sorted(p.name for p in root.iterdir() if p.is_dir()),"files":files,"errors":errors}
Path('private/inventory.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
print('errors',len(errors),errors[:3])
print(collections.Counter(k.split('.')[-1].lower() for k in files))
print('pdfs (MB)',sum(size for k,size in files.items() if k.lower().endswith('.pdf'))//1000000)
