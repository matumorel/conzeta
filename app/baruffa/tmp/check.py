import pypdfium2 as pdf,sys,time
from pathlib import Path
root=Path(sys.argv[1])
for pat in ['Project Portfolio.pdf','011*/Final Report.pdf','123*/*.pdf','130*/*.pdf','001*/Informe*.pdf','136*/*REV2*.pdf']:
 for p in root.glob(pat):
    print(p.name,flush=True)
    t=time.time()
    try:
     with pdf.PdfDocument(p) as doc:
      print(len(doc),round(time.time()-t,1),flush=True)
      for i,page in enumerate(doc):
        if i>22: break
        print(i+1, ' '.join(page.get_textpage().get_text_bounded().split())[:50],len(list(page.get_objects(filter=[pdf.raw.FPDF_PAGEOBJ_IMAGE]))),flush=True)
        if i<4: page.render(scale=0.85).to_pil().save('tmp/'+p.parent.name[:3]+str(i)+'.png')
        page.close()
    except Exception as e: print(str(e),flush=True)
