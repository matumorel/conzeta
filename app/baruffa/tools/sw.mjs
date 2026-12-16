// Extrae únicamente la miniatura guardada por SolidWorks. Uso: node tools/sw.mjs "ruta de Fiverr"
// Dependencia local: npm install --prefix tmp/deps_sw --ignore-scripts cad-preview@0.2.0
import { extractPreview } from '../tmp/deps_sw/node_modules/cad-preview/dist/index.js'
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, basename } from 'node:path'
import { crc32 } from 'node:zlib'

// Un modelo puede incluir más de una vista. Descartar los bloques corruptos.
function validPng(data) {
  const b = Buffer.from(data)
  for (let at = 8; at + 12 <= b.length;) {
    const next = at + 8 + b.readUInt32BE(at)
    if (next + 4 > b.length || crc32(b.subarray(at+4, next)) !== b.readUInt32BE(next)) return false
    if (b.toString('ascii', at+4, at+8) === 'IEND') return true
    at = next + 4
  }
  return false
}

function readPreview(bytes, filename) {
  const marker = Buffer.from([39, 86, 103, 150, 86, 119])
  let at = 0
  do {
    const item = extractPreview(new Uint8Array(bytes.subarray(at)), { filename })
    if (!item) break
    if (item.format === 'png' && validPng(item.data)) return item
    at = bytes.indexOf(marker, at + 1)
  } while (at >= 0)
  throw new Error('Sin miniatura PNG válida')
}

const base = process.argv[2]
if (!base) throw new Error('Falta la carpeta raíz de proyectos')
const target = {
  "104": "Chain-Link-v4.SLDPRT",
  "109": "REV4/Assm2.SLDASM",
  "113": "01 FEA/A00 Wheel assembly.SLDASM",
  "121": "A00 Assm.SLDASM",
  "010": "V2/Assm v2.SLDASM",
  "024": "Model.SLDPRT",
  "028": "Assy.SLDASM",
  "031": "chapter 1 frame strength calulation/3D files/InputFrame_1718621877733.sldasm",
  "034": "Test.SLDASM",
  "040": "Assm.SLDASM",
  "044": "SW Native/Assembly V2.SLDASM",
  "048": "3D/A00 Main assm.SLDASM",
  "055": "3D/A00 Power Rack Assm.SLDASM",
  "058": "3D/00 ASSM.SLDASM",
  "071": "03 3D V2/FULL ASSM.SLDASM",
  "077": "01 Recd/STAIR_ASSEM.SLDASM",
  "079": "NetAssembly.SLDASM",
  "094": "BIGGER VERSION/A00 Test assembly.SLDASM",
  "C026": "A01 Ensamblaje.SLDASM"
}
const folders = readdirSync(base, {withFileTypes: true}).filter(f => f.isDirectory())
const shared = join(base, 'Proyectos compartidos')
const mapped = {}
mkdirSync('private/sw', {recursive:true})
for (const [id, relative] of Object.entries(target)) {
  try {
    const parent = id==='C026'
      ? join(shared,readdirSync(shared).find(v=>v.startsWith('026 ')))
      : join(base,folders.find(f=>f.name.startsWith(id+' ')).name)
    const bytes = readFileSync(join(parent, relative))
    const preview = readPreview(bytes, basename(relative))
    writeFileSync('private/sw/' + id + '.png', preview.data)
    console.log(id,preview.data.length,preview.source)
    mapped[id] = relative
  } catch (e) { console.error(id, e.message) }
}
writeFileSync('private/sw.json', JSON.stringify(mapped, null, 2)+'\n')
console.log(Object.keys(mapped).length,'de',Object.keys(target).length)

