from capturas import *
from PIL import ImageDraw,ImageFont
root=Path(sys.argv[1])
fs=folders(root)
data=load(PRIVATE/'vistas.json')
keys=sys.argv[2:]
for ii in range(0,len(keys),12):
    batch=keys[ii:ii+12]
    sheet=Image.new('RGB',(1440,112*len(batch)),'white')
    draw=ImageDraw.Draw(sheet)
    for row,key in enumerate(batch):
        path=fs[key]/sources()[key][2]
        try:
            for n,opt in enumerate(data[key]['options'][:10]):
                if path.suffix.lower()=='.pdf':
                    with pdf.PdfDocument(path) as doc:
                        _,i,j,size=opt
                        pg=doc[i]
                        obj=list(pg.get_objects(filter=[IMG]))[j]
                        im=trim(flatten(obj.get_bitmap(render=True).to_pil()))
                else:
                    with zipfile.ZipFile(path) as doc:
                        im=trim(flatten(Image.open(io.BytesIO(doc.read(opt[1])))))
                im.thumbnail((135,90))
                sheet.paste(im,(n*144+(144-im.width)//2,row*112+18+(90-im.height)//2))
                draw.text((n*144+5,row*112),key+' / '+str(n),fill='#2457bf',font=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',12))
        except Exception as e: print(key,e)
    sheet.save('tmp/opts'+str(ii//12)+'.jpg',quality=93)
