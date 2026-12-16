from capturas import *
from base64 import b64encode
import hashlib
import csv
import argparse

RISK={
 '013':'Hay archivos con el sufijo «_nda». Verificá el acuerdo antes de aprobar.',
 '031':'Un nombre de archivo hace referencia a confidencialidad. Revisá las condiciones del trabajo.',
 '038':'Hay un documento con «Signed - NDA» en el nombre. Verificá su alcance antes de aprobar.',
 '062':'Hay un archivo titulado «Confidential». Revisá los permisos. La captura es de una versión anterior.'
}
REFERENCE={'013','015','029','077','082','091','126','C001','C002','C003','C005','C007','C008','C032'}
NOTES={
 '082':'Vista incluida en una cotización. Confirmá si se realizó el trabajo.',
 '126':'Solo se encontró la cotización. No hay una imagen técnica en el PDF.',
 'C010':'Solo hay un documento de mensajes sin imágenes. Falta una captura del proyecto.',
 '034':'La vista guardada en el modelo tiene muy baja resolución.',
 'C032':'Práctica supervisada. Confirmá participación y autoría.',
 '029':'Imagen del documento de alcance. Confirmá si corresponde al diseño final.',
 '124':'Vista del modelo del silo y la escalera.',
 '054':'Malla de la celda, sin las placas del ensayo.',
}
TITLES={'001':'Braseador planetario','004':'Punzonadora neumática','011':'Chasis de semirremolque',
 '021':'Elevador de tijera','025':'Disco de freno flotante','030':'Cuadro de bicicleta de montaña',
 '035':'Cruce de agua en caminos','041':'Estanterías en voladizo','043':'Rampas de aluminio',
 '052':'Bastidor de elevación','053':'Enganche de remolque','054':'Celda cilíndrica de seis capas',
 '057':'Bastidor de vagón ferroviario','065':'Accesorio para autoelevador','072':'Remolque todoterreno',
 '085':'Fatiga de eslabón de cadena','086':'Pescante de izaje','100':'Soporte de chasis','103':'Tornillo sinfín industrial',
 '104':'Eslabón de cadena','108':'Tapa circular con brida','109':'Tornillo para madera','113':'Análisis de rueda',
 '119':'Placa lateral de silla de ruedas','122':'Chasis de remolque','123':'Verificación de chasis',
 '134':'Silla de perfil curvo','136':'Plataforma flotante','139':'Viga suspendida','145':'Estructura de mesa',
 '147':'Bastidor expuesto al viento','148':'Poste de pararrayos',
 'C020':'Remolque refrigerado','C022':'Poste para paneles solares'}
def encode(data):
    return b64encode(data).decode('ascii')

def assemble(root):
    fs=folders(root)
    entries=sources()
    assert set(fs)==set(entries), 'Se modificó el inventario. Verificar las claves de las carpetas.'
    views=load(PRIVATE/'vistas.json')
    models=load(PRIVATE/'stl.json') | load(PRIVATE/'step.json')
    sw=load(PRIVATE/'sw.json')
    models['054']=next(fs['054'].glob('*.inp')).name
    all_rows=[]
    images={}
    for key in sorted(entries):
        title,category,rel,_=entries[key][:4]
        group=fs[key]
        if key=='054': category='calculo'
        used=None
        number=None
        if key in models and key not in {'071','094'}:
            rel=models[key]
            used=PRIVATE/'modelos'/f'{key}.png'
            kind='Malla' if key=='054' else 'Modelo 3D'
        elif key in sw:
            rel=sw[key]
            used=PRIVATE/'sw'/f'{key}.png'
            kind='Modelo 3D'
        elif rel:
            info=views[key]
            assert 'error' not in info and info['input']==entries[key][2:],key
            used=OUT/f'{key}.webp'
            number=info.get('page')
            kind='PDF' if number else 'Documento' if info['mode']=='docx' else 'Imagen'
        else:
            kind='Sin captura'
        if used:
            if not used.exists():print('Falta',used); continue
            assert (group/rel).is_file(),rel
            if used.suffix=='.webp': img=used.read_bytes()
            else:
                buf=io.BytesIO()
                im=trim(flatten(Image.open(used)))
                im.thumbnail((1260,1060),Image.Resampling.LANCZOS)
                im.save(buf,'WEBP',quality=89,method=5)
                img=buf.getvalue()
            images[key]=encode(img)
        desc=NOTES.get(key,'Material de referencia. Confirmá autoría y permisos.' if key in REFERENCE else '')
        path=group.relative_to(root).as_posix()
        row=dict(id=key,title=TITLES.get(key,title),category=category,folder=path,source=rel,kind=kind,page=number,
                 warning=RISK.get(key,''),reference=key in REFERENCE,note=desc)
        row['version']=hashlib.sha256((path+'|'+rel+'|'+str(number)+'|'+images.get(key,'')).encode()).hexdigest()[:16]
        all_rows.append(row)
    return all_rows,images

def build(root):
    rows,images=assemble(root)
    print('Proyectos',len(rows),'con vista',len(images),collections.Counter(p['kind'] for p in rows))
    assert len(rows)==179 and len(images)==178
    (PRIVATE/'catalogo.json').write_text(json.dumps(rows,indent=1,ensure_ascii=False),encoding='utf8')
    template=Path('src/index.html').read_text(encoding='utf-8-sig')
    font=Path('src/font')
    style=Path('src/style.css').read_text(encoding='utf-8-sig').replace('__FONT__',encode(next(font.rglob('*.woff2')).read_bytes()))
    script=Path('src/revision.js').read_text(encoding='utf-8-sig')
    license=(font/'LICENSE').read_text(encoding='utf-8-sig').replace('--','—')
    template=template.replace('<!--LICENSE-->',f'<!-- Inter | {license} -->').replace('/*STYLE*/',style).replace('/*SCRIPT*/',script)
    for key,values in [('__PROJECTS__',rows),('__IMAGES__',images)]:
        template=template.replace(key,json.dumps(values,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'))
    output=Path('Revision privada.html')
    output.write_text(template,encoding='utf-8')
    print(output,round(output.stat().st_size/1e6,2),'MB')
if __name__=='__main__':build(Path(sys.argv[1]))
