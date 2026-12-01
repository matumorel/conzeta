import{It as e}from"./index-CuNUgPqY.js";var t=e({default:()=>n}),n=`# Estructurador de Financiamiento de Proyectos — caso de estudio

## El problema

En Argentina los proyectos de inversión rara vez fracasan por un VAN bajo: fracasan por cómo se financian. Deuda en dólares con ventas en pesos que ajustan tarde, cuotas que arrancan antes de que la planta produzca, una "tasa del 38 %" que con comisiones, sellos e IVA cuesta 63 %, y el IVA de la inversión que nadie financió. El gerente compara ofertas en una planilla por instrumento, cada una con su propio supuesto macro, y mezcla flujos en moneda constante con tasas nominales.

## Qué decisión resuelve

Arma el mix de deuda y aporte más barato que se puede pagar aunque salte el dólar, con DSCR, caja y descalce de moneda como restricciones. Horizonte: años (hasta 120 meses).

No responde "¿el proyecto da VAN positivo?". Responde "¿cómo lo financio para que sea lo más barato posible sin quedarme sin poder pagar si el dólar salta?".

## Cómo probarla en 45 segundos

1. Compará la estructura más barata con la robusta: costo contra probabilidad de incumplimiento.
2. En Escenario macro, aplicá Estrés cambiario y mirá qué restricción se activa.
3. Pasá al Acopio: con ingresos en dólares, la deuda en dólares vuelve a ser la mejor.

## Decisiones de modelado

- **Una sola trayectoria macro para todo.** Proyecto e instrumentos se calculan con \`macroPath\` de \`@mesa/core\`: ingresos con traslado y rezago, costos por driver (inflación o dólar), BADLAR, UVA y tipo de cambio salen de la misma trayectoria. El VAN se mide en dólares reales (flujo al tipo de cambio de cada mes, deflactado por la inflación de EE.UU.).
- **Servicio lineal en el capital.** Interés, amortización, IVA, aval sobre saldo, indexación UVA o cambiaria y BADLAR variable son proporcionales al monto tomado. Por eso el servicio de x pesos es x veces el de una unidad y la estructura se plantea como programación lineal. Lo único que no escala (gastos fijos, ticket mínimo de la ON) va con una variable binaria.
- **Programación lineal entera con HiGHS en un Web Worker.** Variables: monto por instrumento, binaria de uso y aporte por mes de obra. Restricciones con nombre de negocio: caja mínima todos los meses, DSCR por trimestre (o 12 meses móviles) desde el fin de la rampa, descalce de moneda, cupos y tickets, tope de aporte y no sobrefinanciar. Objetivo: valor presente a BADLAR de (servicio − desembolso neto) más el costo de oportunidad del aporte.
- **Sin solución no hay silencio.** Se relaja una familia de restricciones por vez y, para el DSCR, se busca por bisección el máximo alcanzable: "No hay estructura posible con DSCR 1,25: el máximo alcanzable es 1,08".
- **Robusta(α).** Caja y DSCR tienen que cumplirse en la base y con un salto cambiario adicional α en el mes de estrés; el costo se mide en la base. La frontera recorre α ∈ {0, 20, 40, 60} %.
- **Monte Carlo.** 5.000 trayectorias de \`sampleMacroPaths\` (configurable entre 1.000 y 20.000), semilla visible, en un worker con progreso real por lotes de 250. Incumplimiento: DSCR < 1 en alguna ventana o caja negativa ya en operación.
- **Validador de coherencia antes del optimizador**, con el sesgo cuantificado de cada error.

El detalle de lo que el pedido no especificaba está en \`docs/decisiones/financiamiento.md\`.

### Resultados con los datasets (escenario base, 5.000 trayectorias, semilla 20261201)

| Dataset       | Estructura | Deuda en USD | Costo VP  | PD     |
| ------------- | ---------- | ------------ | --------- | ------ |
| A, Envasadora | Más barata | 42 %         | $ 876 M   | 63,1 % |
| A, Envasadora | Robusta 40 | 10 %         | $ 1.416 M | 16,7 % |
| A, Envasadora | Banco      | 0 %          | $ 2.263 M | 41,4 % |
| B, Campo Alto | Robusta 40 | 53 %         | $ 2.051 M | 33,5 % |

## Qué es determinístico y qué haría un LLM

| Tarea                                             | Código determinístico                | Dónde entraría un LLM                                           |
| ------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------- |
| Leer la oferta del banco o el prospecto de una ON | Validación con Zod y revisión humana | Extrae cada condición con cita textual, página y confianza      |
| Proyectar el proyecto y el servicio de la deuda   | Motor puro con tests                 | Nunca                                                           |
| Elegir cuánto tomar de cada instrumento           | Programación lineal entera (HiGHS)   | Nunca: no garantiza factibilidad ni óptimo                      |
| Medir el riesgo                                   | Monte Carlo con semilla              | Nunca                                                           |
| Explicar la decisión al directorio                | Cifras del JSON de resultados        | Redacta; un validador rechaza toda cifra que no esté en el JSON |

Los contratos están en \`src/domain/llmContracts.ts\` y tienen tests. En esta demo no se llama a ningún modelo.

## Limitaciones conocidas

- Impuesto a las ganancias del proyecto sin deuda, mensual: el escudo fiscal de los intereses no entra en el costo.
- IVA de la inversión recuperado en partes iguales desde la puesta en marcha, sin modelar el débito fiscal real.
- Leasing tratado como un préstamo francés con opción de compra: no se modela su tratamiento impositivo propio.
- Descuento de echeqs como una línea renovable con interés mensual y devolución al final.
- La caja no rinde intereses; la ON bullet se cubre con caja acumulada y su cuota final no entra en el DSCR trimestral (sí en la caja y en el incumplimiento).
- Condiciones del menú ilustrativas al 01/12/2026, no son ofertas. Empresas y CUIT ficticios.

## Qué cambiaría con datos reales

- Menú cargado desde ofertas reales (con el contrato de extracción y revisión humana), con cupos por empresa y fechas de vigencia.
- Calibración de la volatilidad, la correlación y los saltos del Monte Carlo con la historia del tipo de cambio, la inflación y BADLAR.
- Traslado a precios y rezago estimados con las ventas históricas de la empresa.
- Covenants reales de cada contrato (DSCR, deuda/EBITDA, reservas de servicio) como restricciones propias.
- Ganancias con el escudo fiscal de la deuda y el régimen de amortización acelerada vigente.
`;export{t as n,n as t};