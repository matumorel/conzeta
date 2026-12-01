import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Conciliación Bancaria — caso de estudio

## El problema

Todos los meses, cada PyME argentina concilia sus cuentas corrientes: cruza el extracto del banco contra el libro banco del ERP y explica cada diferencia. Casi siempre se hace en una planilla, a mano, y los problemas se repiten:

- un depósito de varios echeqs entra en el banco como un solo movimiento y en libros como tres cobros;
- un VEP se registra una vez y el banco lo debita en dos partes;
- decenas de comisiones, IVA, impuesto a los débitos y créditos y retenciones de Ingresos Brutos que nadie registró;
- el impuesto de la Ley 25.413 cobrado sobre una transferencia entre cuentas propias, que está exenta, y que nadie reclama;
- cobros acreditados sin identificar, débitos duplicados del banco, recibos cargados dos veces y pagos cargados con dos dígitos invertidos;
- cheques y echeqs propios que siguen "en circulación" meses después de vencido su plazo de presentación.

El resultado es una conciliación que no cierra, o que cierra con una partida de "diferencias varias" que nadie sabe explicar.

## Qué decisión resuelve

Decide qué hacer con cada diferencia del mes: qué se registra (y con qué asiento), qué se reclama al banco, qué se le pide al cliente o al proveedor y qué queda en tránsito. Lo que queda en tránsito con fecha esperada (cheques en circulación, depósitos en tránsito) pasa a la Tesorería Integrada. Horizonte: días (el cierre del mes y los días hábiles siguientes).

## Cómo probarla en 45 segundos

1. Mirá el estado de conciliación: el banco ajustado y los libros ajustados dan lo mismo.
2. En Pendientes, abrí el cobro sin identificar de Cuatro Vientos: suma justo dos facturas abiertas.
3. Pasá al banco 2 y encontrá el pago cargado con dos dígitos invertidos.

## Decisiones de modelado

- **Clasificación por reglas.** Los movimientos que solo están en el banco y una expresión regular reconoce (comisiones, IVA sobre comisiones, impuesto 25.413, SIRCREB, intereses) son gastos o ingresos a registrar, cada uno con su cuenta contable. La primera regla que coincide gana; el IVA va antes que la comisión.
- **Control del impuesto a los débitos y créditos.** Se recalcula día por día al 0,6 % sobre los débitos y créditos del día, sin los propios gastos y sin las transferencias entre cuentas propias (exentas). Una diferencia con lo cobrado, con una transferencia exenta ese día, es un reclamo al banco.
- **Candidatos de cruce.** Exacto 1 a 1 (mismo monto, dentro de la ventana de fechas), agrupado (uno contra dos o tres del otro lado que suman exacto) y aproximado (mismo CUIT, diferencia hasta $ 2.000). Para cheques y echeqs, la ventana va de la fecha de pago hasta el fin del plazo de presentación. Cada candidato tiene un puntaje: el exacto pesa más que el agrupado, y el agrupado más que el aproximado; las fechas lejanas restan y una referencia que nombra el comprobante suma.
- **Cruce óptimo con programación entera.** Elegir qué candidatos aceptar es un problema de empaquetamiento de conjuntos: una binaria por candidato, cada movimiento en a lo sumo un cruce, maximizar el puntaje total. Se resuelve con HiGHS en un Web Worker. Un criterio voraz no alcanza: un depósito de tres echeqs puede competir con un cruce 1 a 1 de uno de ellos.
- **Partidas explicadas.** Lo que no cruzó se explica una por una, con la identidad de la conciliación (banco + Σ libros sin cruzar = libros + Σ banco sin cruzar + Σ diferencias). Los errores se pasan al lado que los tiene que corregir: un débito duplicado del banco ajusta el banco; un registro duplicado y una transposición ajustan libros. Una transposición se reconoce por una diferencia múltiplo de 9 con los mismos dígitos.
- **Estado de conciliación y asientos.** El estado es el clásico de dos columnas (banco ajustado contra libros ajustado). Los asientos sugeridos dejan los libros en el saldo conciliado: uno por cuenta de gasto con el total del mes, y uno por cada otra partida del lado de libros.
- **Integración.** La herramienta publica en el workspace \`conciliacion.partidas\` (\`PartidasConciliacion\` de \`@mesa/core\`), con los saldos y los \`CashFlowItem\` de los cheques en circulación (egreso firme) y los depósitos en tránsito (ingreso estimado). La Tesorería los puede incorporar si coincide el CUIT.

El detalle de lo que el pedido no especificaba está en \`docs/decisiones/conciliacion.md\`.

## Qué es determinístico y qué haría un LLM

| Tarea                                          | Código determinístico                                           | Dónde entraría un LLM                                                |
| ---------------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------- |
| Leer el extracto en PDF                        | Zod y el saldo corrido línea por línea; lo dudoso va a revisión | Extrae cada línea con cita textual y confianza                       |
| Clasificar gastos e impuestos                  | Reglas con expresiones regulares, versionadas                   | Propone una regla para una descripción nueva; una persona la aprueba |
| Elegir los cruces                              | Programación entera con HiGHS                                   | Nunca                                                                |
| Armar el estado de conciliación y los asientos | Motor puro con tests                                            | Nunca                                                                |
| Redactar el reclamo al banco                   | Cifras de la partida                                            | Redacta; un validador rechaza cifras que no estén en la partida      |

Los contratos están en \`src/domain/llmContracts.ts\`, con tests contra los ejemplos. El saldo corrido es un control que un modelo no puede fingir: si una línea no cierra con la anterior, la página entera vuelve a revisión. La demo no llama a ningún modelo, y la herramienta no se conecta a bancos ni registra asientos.

## Limitaciones conocidas

- Las reglas reconocen descripciones de dos bancos ficticios; cada banco real pide su juego de reglas.
- La retención SIRCREB se toma como la debita el banco: su alícuota depende del padrón de cada contribuyente y no se recalcula.
- Los agrupados se limitan a tres movimientos por lado y los aproximados a un mismo CUIT, para acotar las combinaciones.
- El plazo de presentación de 30 días es el general de la ley de cheques; está marcado para verificar en el caso de los echeqs.
- Una partida de "pago no debitado" o "cobro no acreditado" fuera del tránsito pide revisión: la herramienta no adivina si es un error de libros o del banco.

## Qué cambiaría con datos reales

- El extracto leído del PDF o del archivo del banco con el contrato de extracción, y el libro banco exportado del ERP.
- Un juego de reglas por banco, con las propuestas nuevas aprobadas por una persona y versionadas.
- Las facturas abiertas tomadas de la cuenta corriente de clientes, para aplicar los cobros sin identificar.
- Los asientos aprobados enviados al ERP por su interfaz, siempre con revisión previa.
`;export{t as n,n as t};