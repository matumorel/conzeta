from pathlib import Path
import json,sys,re,io,zipfile,collections,os,traceback
from PIL import Image,ImageOps, ImageChops
import pypdfium2 as pdf
from concurrent.futures import ProcessPoolExecutor
PRIVATE = Path('private')
OUT = PRIVATE/'vistas'
IMG = pdf.raw.FPDF_PAGEOBJ_IMAGE

def load(path):
    return json.loads(path.read_text(encoding='utf-8-sig')) if path.exists() else {}

def folders(root):
    fs={p.name[:3]:p for p in root.iterdir() if p.is_dir() and p.name[:3].isdigit()}
    shared=sorted((p for p in (root/'Proyectos compartidos').iterdir() if p.is_dir()),key=lambda x:x.name.casefold())
    fs.update({f'C{i:03}':p for i,p in enumerate(shared,1)})
    return fs

def sources():
    all_projects={k:v for part in 'abc' for k,v in load(PRIVATE/f'{part}.json').items()}
    for key,changes in load(PRIVATE/'ajustes.json').items():
        all_projects[key].extend([None]*max(0,len(changes)-4))
        for i,val in enumerate(changes):
            if val is not None: all_projects[key][i]=val
    return all_projects

def flatten(im):
    im=ImageOps.exif_transpose(im)
    if 'A' in im.getbands() or im.info.get('transparency') is not None:
        im=im.convert('RGBA')
        white=Image.new('RGB',im.size,'white')
        white.paste(im,(0,0),im.getchannel('A'))
        return white
    return im.convert('RGB')

def trim(im):
    mask=im.convert('L').point(lambda x: 255 if x<232 else 0)
    box=mask.getbbox()
    if not box:return im
    l,t,r,b=box
    if r-l<30 or b-t<20:return im
    return im.crop((max(0,l-5),max(0,t-5),min(im.width,r+5),min(im.height,b+5)))

def save(im,base):
    im.thumbnail((1270,1060),Image.Resampling.LANCZOS)
    im.save(OUT/f'{base}.webp',quality=87,method=4)
    im.thumbnail((230,155),Image.Resampling.LANCZOS)
    im.save(Path('tmp/minis')/f'{base}.png')

def process_pdf(path,base,forced,pick):
    with pdf.PdfDocument(path) as doc:
        n=len(doc)
        candidates=[]
        for index in range(min(n,35)):
            if forced and index+1!=forced: continue
            pg=doc[index]
            w,h=pg.get_size()
            for j,obj in enumerate(pg.get_objects(filter=[IMG])):
                x1,y1,x2,y2=obj.get_bounds()
                size=obj.get_px_size()
                bw,bh=(x2-x1),(y2-y1)
                if size in ((785,218),(1917,590),(788,183),(1200,53),(349,96)):continue
                if min(bw,bh)<61 or min(size)<100 or bw/bh>6: continue
                if bw*bh>w*h*0.94 or y1>h*0.79 or y2<h*.14:continue
                score=(bw*bh)**0.5*(1.85 if index==0 else 1.24 if index<6 else 1)*(1 if bw/bh>.88 else 0.86)
                candidates.append((round(score),index,j,size))
            pg.close()
        candidates.sort(reverse=True)
        if candidates and pick!=-1:
            score,index,j,size=candidates[pick]
            page=doc[index]
            obj=list(page.get_objects(filter=[IMG]))[j]
            im=flatten(obj.get_bitmap(render=True).to_pil())
            im=trim(im)
            mode='figura'
        else:
            index=(forced or 1)-1
            page=doc[index]
            im=trim(flatten(page.render(scale=1900/max(page.get_size())).to_pil()))
            mode='plano'
        return im, {'page':index+1,'mode':mode,'total':n,'options':candidates[:18]}

def job(arg):
    key,path,forced,pick,box=arg
    try:
        ext=path.suffix.lower()
        if ext=='.pdf':
            im,info=process_pdf(path,key,forced,pick)
        elif ext=='.docx':
            with zipfile.ZipFile(path) as doc:
                opts=[]
                for name in doc.namelist():
                    if name.startswith('word/media/') and name.lower().endswith(('.png','.jpeg','.jpg')):
                        im=Image.open(io.BytesIO(doc.read(name)))
                        if min(im.size)>100 and im.width/im.height<3.5:
                            opts.append((im.width*im.height,name))
                opts.sort(reverse=True)
                if not opts:return key,{'error':'Sin imágenes'}
                im=trim(flatten(Image.open(io.BytesIO(doc.read(opts[pick][1])))))
                info={'mode':'docx','options':opts}
        else:
            im=trim(flatten(Image.open(path)))
            info={'mode':'imagen'}
        if box: im=im.crop(tuple(round(size*k) for size,k in zip(im.size*2,box)))
        info['size']=im.size
        save(im,key)
        return key,info
    except Exception as e:
        return key,{'error':str(e)}
    
def run(root,keys):
    OUT.mkdir(exist_ok=True,parents=True)
    Path('tmp/minis').mkdir(exist_ok=True,parents=True)
    fs=folders(root)
    jobs=[]
    data=load(PRIVATE/'vistas.json')
    for key,entry in sources().items():
        title,category,rel,forced=entry[:4]
        if not rel or (keys and key not in keys): continue
        path=fs[key]/rel
        assert path.resolve().is_relative_to(root.resolve())
        if not keys and data.get(key,{}).get('input')==entry[2:] and (OUT/f'{key}.webp').exists(): continue
        jobs.append((key,path,forced,entry[4] if len(entry)>4 else 0,entry[5] if len(entry)>5 else None))
    inputs=sources()
    with ProcessPoolExecutor(max_workers=4) as pool:
        for key,info in pool.map(job,jobs):
            info['input']=inputs[key][2:]
            print(key,info.get('error') or (info['mode'],info.get('page'),info['size']),flush=True)
            data[key]=info
            (PRIVATE/'vistas.json').write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')

if __name__=='__main__':run(Path(sys.argv[1]),sys.argv[2:])


