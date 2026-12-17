import { crc32, deflateRawSync } from 'node:zlib';

// El servidor genera el libro en memoria. Solo los nombres fijos del paquete se usan como rutas.
function zip(parts) {
  const payload = [], directory = [];
  let offset = 0, length = 0;
  for (const [key, xml] of Object.entries(parts)) {
    const name = Buffer.from(key), source = Buffer.from(xml), packed = deflateRawSync(source);
    const local = Buffer.alloc(30), entry = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4); // ZIP 2.0
    local.writeUInt16LE(8, 8);  // Deflate
    local.writeUInt16LE(33, 12); // 01/01/1980
    local.writeUInt32LE(crc32(source), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(source.length, 22);
    local.writeUInt16LE(name.length, 26);
    entry.writeUInt32LE(0x02014b50);
    entry.writeUInt16LE(20, 4);
    local.copy(entry, 6, 4, 30);
    entry.writeUInt32LE(offset, 42);
    payload.push(local, name, packed);
    directory.push(entry, name);
    offset += local.length + name.length + packed.length;
    length += entry.length + name.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(directory.length / 2, 8);
  end.writeUInt16LE(directory.length / 2, 10);
  end.writeUInt32LE(length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...payload, ...directory, end]);
}

const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
const column = i => String.fromCharCode(65 + i);
const xml = s => String(s).toWellFormed().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
  .replace(/_x(?=[0-9a-f]{4}_)/ig, m => '_x005F_' + m[1])
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const text = (ref, style, value) => value == null || value === ''
  ? `<c r="${ref}" s="${style}"/>`
  : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
const number = x => typeof x === 'number' ? (Number.isFinite(x) ? x : null)
  : typeof x === 'string' && /^-?\d+(?:\.\d+)?$/.test(x.trim()) && Number.isFinite(+x) ? +x : null;
function excelDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s) || s < '1900-03-01') return null;
  const ms = Date.parse(s + 'T00:00:00Z');
  return Number.isFinite(ms) && new Date(ms).toISOString().startsWith(s) ? 25569 + ms / 86400000 : null;
}

const fills = ['none', 'gray125', '16364F', 'FFFFFF', 'F0F5F9', 'E3F3EF', 'D8ECE9'];
const fonts = [['253D51', 10], ['16364F', 15, true], ['4B6478', 10], ['FFFFFF', 10, true], ['105D58', 10, true]];
const xf = (font, fill, align = 'left', format = 0) =>
  `<xf numFmtId="${format}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyAlignment="1" applyFont="1" applyFill="1" applyNumberFormat="1"><alignment horizontal="${align}" vertical="center" wrapText="1"/></xf>`;
const styles = [xf(0,0),xf(1,0),xf(2,0),xf(3,2,'center')];
for (const band of [0,1]) {
  styles.push(xf(0,3+band), xf(0,3+band,'right',164), xf(0,3+band,'right',4), xf(4,5+band,'right',4),
    xf(0,3+band,'right'), xf(4,5+band,'right'));
}
const styleXML = `<styleSheet xmlns="${main}">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>
  <fonts count="${fonts.length}">${fonts.map(([color, size, bold]) =>
    `<font>${bold ? '<b/>' : ''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Arial"/></font>`).join('')}</fonts>
  <fills count="${fills.length}">${fills.map((f,i) => `<fill><patternFill patternType="${i<2?f:'solid'}">${i<2?'':`<fgColor rgb="FF${f}"/><bgColor indexed="64"/>`}</patternFill></fill>`).join('')}</fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="${styles.length}">${styles.join('')}</cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

// Las únicas fórmulas son plantillas fijas cuyas referencias usan el índice de la fila.
function cell(ref, idx, field, value, row, band) {
  const style = 4 + 6 * band;
  const numeric = (v, fmt) => v == null ? text(ref,style+fmt,value) : `<c r="${ref}" s="${style+fmt}"><v>${v}</v></c>`;
  function computed(expr, result, fmt) {
    const kind = typeof result === 'number' ? 'n' : 'str';
    return `<c r="${ref}" s="${style+fmt}" t="${kind}"><f>${xml(expr)}</f><v>${xml(result)}</v></c>`;
  }
  switch (field) {
    case 'date': return numeric(excelDate(value),1);
    case 'base': case 'extra': case 'freight': return numeric(number(value),2);
    case 'qty': case 'received': return numeric(number(value),4);
    case 'total': {
      const amounts = [row.base,row.extra,row.freight].map(number);
      const total = amounts.includes(null) ? '' : Number((amounts[0]+amounts[1]+amounts[2]).toPrecision(15));
      const range = `E${idx}:G${idx}`;
      return computed(`IF(COUNT(${range})=3,SUM(${range}),"")`, Number.isFinite(total) ? total : '',3);
    }
    case 'balance': {
      const need = number(row.qty), got = number(row.received);
      const left = got == null ? 'Sin contar' : need == null || got < 0 || got > need ? 'Revisar' : Number((need-got).toPrecision(15));
      const d = 'D'+idx, f = 'F'+idx;
      return computed(`IF(ISNUMBER(${f}),IF(OR(NOT(ISNUMBER(${d})),${f}<0,${f}>${d}),"Revisar",${d}-${f}),"Sin contar")`,left,5);
    }
    // inlineStr mantiene los textos como datos, incluso si comienzan con =, +, - o @.
    default: return text(ref,style,value);
  }
}

function lineCount(value, width) {
  const room = Math.max(5, Math.floor(width*.88)-1);
  let lines = 0;
  for (const line of String(value ?? '').split(/\r?\n/)) {
    let used = 0;
    lines++;
    for (const word of line.split(/\s+/)) {
      if (used && used+word.length>room) { used=0; lines++; }
      lines += Math.max(0,Math.ceil(word.length/room)-1);
      used += (word.length > room ? word.length%room : word.length) + 1;
    }
  }
  return lines;
}

function sheetXML(sheet, day) {
  const {name, cols, data} = sheet;
  const last = column(cols.length-1), bottom = data.length+4;
  const rows = data.map((record,i)=>{
    const r=i+5;
    let lines=1;
    const cells = cols.map(([key,,w],j)=>{
      lines=Math.max(lines,lineCount(record[key],w));
      return cell(column(j)+r,r,key,record[key],record,i%2);
    });
    return `<row r="${r}" ht="${Math.min(409,Math.max(29,lines*14+9))}" customHeight="1">${cells.join('')}</row>`;
  });
  return `<worksheet xmlns="${main}">
    <dimension ref="A1:${last}${bottom}"/>
    <sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="2" ySplit="4" topLeftCell="C5" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="C5" sqref="C5"/></sheetView></sheetViews>
    <sheetFormatPr defaultRowHeight="15"/>
    <cols>${cols.map(([, ,w],j)=>`<col min="${j+1}" max="${j+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
    <sheetData><row r="1" ht="7" customHeight="1"/>
      <row r="2" ht="27" customHeight="1">${text('A2',1,name)}</row>
      <row r="3" ht="23" customHeight="1">${text('A3',2,'Elevador A00 rev. 2  ·  '+day)}${text('C3',2,sheet.hint)}</row>
      <row r="4" ht="33" customHeight="1">${cols.map(([,label],j)=>text(column(j)+'4',3,label)).join('')}</row>
      ${rows.join('')}
    </sheetData>
    <autoFilter ref="A4:${last}${bottom}"/>
    <mergeCells count="${sheet.hint?3:2}"><mergeCell ref="A2:B2"/><mergeCell ref="A3:B3"/>${sheet.hint?`<mergeCell ref="C3:${last}3"/>`:''}</mergeCells>
    <pageMargins left="0.28" right="0.28" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>
    <pageSetup orientation="landscape"/>
  </worksheet>`;
}

function relationships(entries) {
  return `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map(([kind,to],i) =>
    `<Relationship Id="rId${i+1}" Type="${rel}/${kind}" Target="${to}"/>`).join('')}</Relationships>`;
}

export function exportar(data) {
  const list = key => Array.isArray(data?.[key]) ? data[key] : [];
  const archivos = new Map(list('files').map(f=>[f.id,f.name]));
  const messages = list('messages').map(m=>({...m,attachments:(Array.isArray(m.files)?m.files:[]).map(id=>archivos.get(id) ?? id).join('\n')}));
  const id=['id','Código',13], status=['status','Estado',19], notes=['notes','Seguimiento',37], date=['date','Fecha prevista',18];
  const sheets=[
    {name:'Tareas',data:list('tasks'),cols:[
      ['id','Paso',12],['title','Tarea',35],['owner','Responsable',22],['contact','Con quién',28],status,date,['detail','Qué hay que resolver',55],notes]},
    {name:'Piezas',data:list('items'),hint:'Si falta contar una pieza, dejá la recepción en blanco. Ingresá cero cuando confirmes que no llegó ninguna unidad.',cols:[
      id,['name','Pieza o material',33],status,['qty','Cantidad',15],['unit','Unidad',13],['received','Recibido',15],['balance','Falta recibir',17],
      date,['spec','Trabajo o largo',21],['supplier','Proveedor',29],['detail','Control de recepción',53],notes]},
    {name:'Presupuestos',data:list('quotes'),hint:'Importes en pesos argentinos. Cargá cero para los conceptos incluidos o que no correspondan. El total requiere los tres importes.',cols:[
      id,['category','Rubro',25],['supplier','Proveedor',30],status,['base','Base con IVA',20],['extra','Adicional con IVA',20],
      ['freight','Traslados con IVA',20],['total','Total (ARS)',21],date,['scope','Alcance',42],notes]},
    {name:'Proveedores',data:list('suppliers'),cols:[
      id,['name','Proveedor',34],['contact','Contacto',32],['channel','Canal',24],['url','Enlace',55],notes]},
    {name:'Mensajes',data:messages,cols:[
      id,['title','Destinatario y asunto',34],status,['text','Mensaje',115],['instructions','Indicaciones',42],['attachments','Adjuntos',44],['url','Enlace',53],notes]},
    {name:'Consultas',data:list('alerts'),cols:[
      id,['title','Asunto',42],status,['detail','Consulta',78],['notes','Resolución y seguimiento',45]]}
  ];
  const day=new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());
  const targets=sheets.map((_,i)=>'worksheets/sheet'+(i+1)+'.xml');
  const mime=(file,kind)=>`<Override PartName="/xl/${file}" ContentType="${type}${kind}+xml"/>`;
  const parts={
    '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${mime('workbook.xml','sheet.main')}${mime('styles.xml','styles')}${targets.map(f=>mime(f,'worksheet')).join('')}</Types>`,
    '_rels/.rels':relationships([['officeDocument','xl/workbook.xml']]),
    'xl/workbook.xml':`<workbook xmlns="${main}" xmlns:r="${rel}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${s.name}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets><calcPr calcMode="auto" fullCalcOnLoad="1"/></workbook>`,
    'xl/_rels/workbook.xml.rels':relationships([...targets.map(f=>['worksheet',f]),['styles','styles.xml']]),
    'xl/styles.xml':styleXML
  };
  sheets.forEach((sheet,i)=>parts['xl/'+targets[i]]=sheetXML(sheet,day));
  return zip(parts);
}
