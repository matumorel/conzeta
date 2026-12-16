import json,sys,zipfile
from pathlib import Path
sys.path.insert(0,'tools')
from capturas import *
p=Path('private/ajustes.json')
a=load(p)
for k,v in [('006',-1),('016',1),('025',5),('053',2),('057',5),('060',4),('065',1),('069',1),('072',4),('080',-1),('085',3),('086',1),('097',7),('103',4),('124',-1),('130',5),('132',8),('134',5),('137',2),('139',4),('145',3),('146',7),('148',1),('C014',6),('C031',1)]:
    a[k]=[None,None,None,0,v]
a.update({'002':[None,None,'Gravity Electric Cell (GEC) Component research/GEC Machine Dec30/Renders_Images/GEC machine.3088.jpg'],'047':[None,None,'S-01.pdf',0,-1],'142':['Barrera modular contra inundaciones',None,'02 CAD/Drawings/DAM IT DEFENSE - REV2.pdf'],'147':[None,None,'147-GSWLA-FEA - REV3.pdf'],'C015':[None,None,'Delivery/RENDERS/Untitled Project (3)_Camera_SOLIDWORKS Viewport.jpg'],'C032':['Remolque para motos · Práctica supervisada','calculo',None,0,0]})
p.write_text(json.dumps(a,indent=2,ensure_ascii=False))
