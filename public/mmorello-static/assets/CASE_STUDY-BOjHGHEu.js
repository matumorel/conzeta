import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Carpeta de Crédito PyME — caso de estudio

## El problema

Un analista de riesgo recibe tres balances de una PyME, la consulta a la Central de Deudores y las ventas declaradas mes a mes, y tiene que proponer una decisión. En Argentina el trabajo se rompe en dos lugares. Primero, la inflación: comparar ventas o márgenes entre ejercicios en pesos corrientes hace parecer que la empresa crece cuando cae en términos reales, y mezclar ejercicios ajustados con otros sin ajustar hace los indicadores incomparables. Segundo, la consistencia: un balance armado para el banco puede mostrar ventas muy por encima de lo que la empresa declara al fisco. Hoy eso se resuelve en planillas sueltas, sin trazabilidad de por qué el rating dio lo que dio.

## Qué decisión resuelve

Decide si aprobar, condicionar o rechazar el crédito a una PyME, con un rating explicable y el límite recomendado. Horizonte: meses.

## Cómo probarla en 45 segundos

1. Alterná nominal / homogéneo en la Metalúrgica.
2. Pasá a Distribuidora Cuatro Vientos y mirá la alerta de consistencia.
3. En Sensibilidad, sumá un cheque rechazado y mirá cómo cambia la decisión.

## Decisiones de modelado

- **Moneda homogénea.** Simplificación de la RT 6: rubros patrimoniales por IPC(cierre último)/IPC(cierre del ejercicio); resultados por IPC(cierre último)/IPC promedio de los 12 meses del ejercicio. Un ejercicio ya ajustado solo se trae a moneda del último cierre con el cociente de cierres: nunca se reexpresa dos veces.
- **Consistencia.** Ventas del balance (nominales, como se presentaron) contra la suma de las ventas declaradas de los 12 meses del ejercicio, extrapolada si falta un mes. Más de 15 % es advertencia y más de 30 % es alerta roja (umbrales estrictos y editables). Con alerta, los indicadores que dependen de las ventas del balance se puntúan en su peor tramo y la carpeta va a comité.
- **Indicadores.** EBITDA = ventas + costo + gastos + amortizaciones, sumando de vuelta las amortizaciones; DFN = deudas financieras − caja − inversiones temporarias; días sobre 365. Un denominador cero devuelve null con el motivo, nunca Infinity.
- **Altman Z'' para mercados emergentes**, informativo: no entra al puntaje. Umbrales 5,85 y 4,35 marcados para verificar.
- **Comportamiento.** Ventanas de 6, 12 y 24 meses contadas desde el último período informado. Un cheque sin fondos impago excluye; uno rescatado resta puntos que se recuperan con el tiempo; los rechazos por defectos formales son informativos.
- **Reglas excluyentes.** Situación 3 o peor en 6 meses, cheques sin fondos impagos, PN negativo, opinión adversa o abstención.
- **Puntaje.** 12 variables, 1000 puntos, tramos editables; la cascada y los tres motivos salen del motor. Calibración A–E → PD ilustrativa.
- **Precio y límite.** Tasa mínima = fondeo (BADLAR promedio de 12 meses del escenario macro + spread) + PD × LGD + costo de capital × capital económico + operativo. Límite = mín(capacidad de pago, N meses de ventas, solicitado); la capacidad convierte la cuota máxima en capital con el cronograma de \`@mesa/core\` a la tasa mínima.
- **Escenarios.** Se combinan con operaciones conmutativas (producto de factores de ventas, suma de puntos, máximo de situación) y se aplican una sola vez, así el orden no importa.

Las decisiones que el pedido no especificaba están en \`docs/decisiones/credito.md\`.

## Qué es determinístico y qué haría un LLM

| Tarea                                  | Código determinístico                                | Dónde entraría un LLM                                                                                     |
| -------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Cargar balances                        | Validación de totales, signos y ecuación patrimonial | Extraer cada rubro de un PDF con página y confianza (\`BalanceExtraction\`); lo dudoso va a revisión humana |
| Notas a los estados contables          | No entran al puntaje                                 | Señalar contingencias con cita textual (\`NotesFlag\`), solo informativo                                    |
| Indicadores, puntaje, límite, decisión | Motor puro con tests                                 | Nunca                                                                                                     |
| Dictamen narrativo                     | Cifras y decisión del motor                          | Redactar un borrador; un validador rechaza cifras que no estén en el JSON                                 |

En esta demo no se llama a ningún modelo; los contratos son los reales y se validan con tests.

## Limitaciones conocidas

- La reexpresión es una aproximación a la RT 6, no un ajuste por inflación completo (no reexpresa partida por partida ni calcula RECPAM).
- Puntaje, tramos, PD, LGD y costos son ilustrativos.
- La capacidad de pago usa el EBITDA del último ejercicio; no proyecta flujos ni estacionalidad intra-anual.
- Parte de la serie de IPC está marcada para verificar (ver Calidad de datos).
- La consulta a la API del BCRA no corre en el navegador: pasa por la función \`/api/bcra/[cuit]\` del sitio, que viene deshabilitada y no se pudo probar contra la API real desde el entorno de desarrollo. Los datos de las carpetas son ficticios y no dependen de ella.

## Qué cambiaría con datos reales de defaults

- Calibrar PD por rating con historia propia de incumplimientos (y validar la discriminación con AUC / KS por cosecha).
- Reemplazar tramos fijos por pesos estimados (regresión logística) manteniendo la explicación por variable.
- Estimar LGD por tipo de garantía con recuperos reales.
- Conectar la Central de Deudores y la serie de IPC oficial por API, con fecha de consulta en cada carpeta.
`;export{t as n,n as t};