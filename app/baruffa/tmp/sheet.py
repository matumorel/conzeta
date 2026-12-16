from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import sys,math
items=sorted(Path(sys.argv[1] if len(sys.argv)>1 else 'tmp/minis').glob('*.*'))
for page in range(math.ceil(len(items)/60)):
    group=items[page*60:page*60+60]
    img=Image.new('RGB',(1200,141*math.ceil(len(group)/6)),'#dce3e8')
    draw=ImageDraw.Draw(img)
    for i,p in enumerate(group):
        x,y=i%6*200,i//6*141
        draw.rectangle((x,y,x+197,y+138),fill='white')
        try: im=Image.open(p).convert('RGBA')
        except:continue
        im.thumbnail((189,113))
        img.paste(im,(x+99-im.width//2,y+11+(122-im.height)//2),im)
        draw.text((x+4,y+1),p.stem,fill='#0d4799',font=ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf',14))
    img.save(f'tmp/grid{page}.jpg',quality=92)

