import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Tesorería Integrada — caso de estudio

## El problema

La tesorería de una PyME argentina decide por separado y a ojo cuatro cosas que dependen entre sí: dónde colocar los excedentes, cómo cubrir los faltantes, si cubrir los pagos y cobros en dólares, y cuánta liquidez pide esa cobertura si el mercado se mueve en contra. Los errores típicos son siempre los mismos:

- un plazo fijo que vence días después de un pago crítico;
- echeqs de libradores que ya están en mala situación, contados como si fueran efectivo;
- comprar dólares hoy sin compararlo con la alternativa sintética (pesos colocados más un futuro);
- cubrirse con futuros sin prever que, si el dólar se mueve en contra de la posición, los márgenes diarios piden pesos antes de que llegue la cobranza.

## Qué decisión resuelve

Decide qué hacer con la caja de las próximas 13 semanas: dónde colocar, cómo cubrir faltantes, si cubrir los dólares y cuánta liquidez pide esa cobertura. Horizonte: semanas (13, con motor diario en días hábiles).

## Cómo probarla en 45 segundos

1. Mirá el conflicto del plazo fijo con el pago de importación y cómo lo resuelve el plan.
2. En Dólar y cobertura, compará MEP hoy contra pesos + futuro.
3. Pasá al Acopio: con dólar +15 % en la semana 3 (viene activo) y sin colchón de garantías, el plan no cierra.

## Decisiones de modelado

- **Posición base sin decisiones.** Saldos iniciales, flujos (con el recorte de los estimados o en modo conservador), vencimientos de la cartera, echeqs (con su riesgo de cobro) y servicio de deuda, día hábil por día hábil con el calendario de \`@mesa/core\`. Un egreso crítico en día inhábil se adelanta; un ingreso se corre. La ventana de excedente del día d hasta T es min(saldo_k − mínimo) para k en [d, T].
- **Plan óptimo por programación lineal**, una adaptación del modelo de gestión de caja de Orgler (Y. E. Orgler, "An Unequal-Period Model for Cash Management Decisions", _Management Science_ 16(2), 1969, y _Cash Management: Methods and Models_, 1970). Variables diarias: colocaciones por instrumento y día de inicio (caución a 1, 7, 14 y 30 días, plazo fijo, LECAP), stock de FCI money market y FCI T+1, descubierto, caución tomadora con su aforo, compras y ventas de MEP, y binarias para descontar cada echeq elegible y para precancelar un plazo fijo si la política lo permite. Restricciones: balance diario en pesos y en dólares, saldo mínimo (más el colchón, si está activo), egresos críticos fijos, límites y márgenes de futuros. Objetivo: riqueza neta al final del horizonte, con los dólares valuados al MEP comprador de la trayectoria base de \`macroPath\`. Se resuelve con HiGHS en un Web Worker.
- **Infactible no es un error mudo.** Cada día tiene una variable de faltante con penalidad alta: si el plan no cierra, informa cuánto falta cada día y la fuente adicional que haría falta.
- **Dólar y cobertura.** Para cada exposición semanal en dólares (neta de cobros y pagos en dólares de esa semana) se comparan en pesos de hoy: MEP hoy (con comisiones y el costo de oportunidad de los pesos), sin cobertura (valor esperado con la trayectoria base y percentil adverso con 2.000 trayectorias de \`sampleDailyFx\`) y pesos colocados más futuro (valor presente más el costo del margen inicial inmovilizado). Para cada futuro se muestra la tasa implícita (\`impliedRate\`), la devaluación de equilibrio y la comparación con la mejor colocación en pesos. Los cobros en dólares siguen la lógica inversa: se vende futuro.
- **Márgenes.** Margen de variación diario = Δprecio × contratos × 1.000. El precio del futuro converge al spot al vencimiento; un salto del dólar desplaza la curva en paralelo (en porcentaje). El colchón es el percentil 95 del pico de márgenes acumulados en 2.000 trayectorias con semilla visible; activado, se suma al saldo mínimo.
- **Test de estrés.** Las decisiones anteriores al salto quedan fijas (ya se tomaron); desde ese día el plan se re-optimiza con los márgenes que pide el salto y el mínimo sin colchón. Así se ve si el plan de partida aguanta.
- **Echeqs.** Descontables si la situación BCRA del librador es aceptable, no tiene rechazados impagos, el rating no es E, paga a 360 días o menos y no está duplicado. Tasa por tramo (A–B, C, D). Un librador en situación ≥ 3 pasa a cobro estimado con el recorte de la política.
- **Integración.** El riesgo de los libradores sale del workspace de la Carpeta de Crédito, si no de un JSON importado, si no de los datos manuales del dataset. El servicio de deuda del Estructurador se incorpora si coincide el CUIT; si no, el cronograma por defecto del dataset, rotulado como tal. Los cheques en circulación y los depósitos en tránsito de la Conciliación Bancaria se suman a la posición si coincide el CUIT, la conciliación cerró y el usuario los incorpora.

El detalle de lo que el pedido no especificaba está en \`docs/decisiones/tesoreria.md\`.

## Qué es determinístico y qué haría un LLM

| Tarea                                                   | Código determinístico                              | Dónde entraría un LLM                                        |
| ------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------ |
| Leer avisos bancarios, boletos y mails de cobranza      | Validación con Zod; lo dudoso va a revisión        | Extrae cada movimiento con cita textual y confianza          |
| Armar la posición diaria y las exposiciones en dólares  | Motor puro con tests                               | Nunca                                                        |
| Dimensionar el colchón de garantías                     | Simulación con semilla visible                     | Nunca                                                        |
| Decidir dónde colocar, cómo financiarse y cómo cubrirse | Programación lineal con HiGHS y reglas de política | Nunca                                                        |
| Comentar el reporte del día                             | Cifras del JSON del plan                           | Redacta; un validador rechaza cifras que no estén en el plan |

Los contratos están en \`src/domain/llmContracts.ts\`, con tests contra los ejemplos. La demo no llama a ningún modelo, y la herramienta no ejecuta órdenes ni se conecta a bancos o brokers.

## Limitaciones conocidas

- Una sola trayectoria base para el plan: la incertidumbre del dólar entra por el colchón y por el test de estrés, no por un plan estocástico.
- Las tasas son fijas durante el horizonte (salvo el escenario de tasas).
- El descubierto se modela con TNA simple diaria, sin cargos fijos ni acuerdos escalonados.
- El precio del futuro sigue una regla de convergencia geométrica al spot: no modela cambios en la tasa implícita.
- El plazo fijo y la LECAP no tienen mercado secundario en el modelo (la LECAP en cartera se mantiene hasta el vencimiento).
- Las especificaciones del contrato de futuro que no se pudieron confirmar en la documentación de A3 Mercados están marcadas para verificar.

## Qué cambiaría con datos reales

- Tasas y precios del día desde una fuente de mercado, con fecha y hora.
- Extractos bancarios y resúmenes de broker leídos con el contrato de extracción y conciliados contra la posición.
- Margen inicial y reglamento del futuro tomados de A3 Mercados y Argentina Clearing en cada corrida.
- Calibrar la volatilidad diaria del dólar con la serie histórica del MEP y de los futuros.
- Feriados y días no laborables confirmados contra el calendario oficial de cada año.
`;export{t as n,n as t};