/**
 * DATA.JS - Estructura de Datos Abierta y Modular
 * Asignatura: Base de Datos (UTU Bachillerato Tecnológico)
 * Tema: HAVING en MySQL
 */

const MODULES_DATA = [
  {
    id: "m1",
    unit: 1,
    title: "Distinguiendo el Filtro: WHERE vs. HAVING",
    purpose: "Diferenciar conceptual y prácticamente la filtración de registros individuales (WHERE) de la filtración de datos agrupados (HAVING).",
    initialQuestion: "Antes de comenzar, ¿qué sé o qué pienso sobre cuándo debo usar WHERE y cuándo HAVING en una consulta?",
    finalQuestion: "Después del recorrido, ¿qué sé ahora sobre la diferencia esencial entre WHERE y HAVING?",
    metaQuestion: "¿Qué cambió entre mi respuesta inicial y mi respuesta final respecto a cómo trabaja cada filtro?",
    evidenceRequirement: "Captura o texto exportado del cuaderno con la clasificación justificada de las 5 condiciones del ejercicio de transferencia.",
    
    activity: {
      instruction: "Clasificá cada una de las siguientes condiciones asignándola a la cláusula correspondiente ('WHERE' o 'HAVING').",
      items: [
        { id: "item1", text: "Filtrar productos cuyo precio unitario sea mayor a $100.", correct: "WHERE", hint: "Recordá que este filtro no requiere calcular ningún total ni resumen; evalúa fila por fila." },
        { id: "item2", text: "Filtrar clientes con un total de compras acumuladas mayor a $5000.", correct: "HAVING", hint: "Esta condición requiere sumar primero todas las compras de cada cliente." },
        { id: "item3", text: "Filtrar departamentos que tengan más de 5 empleados asignados.", correct: "HAVING", hint: "El motor no puede contar empleados antes de hacer la agrupación por departamento." },
        { id: "item4", text: "Filtrar estudiantes cuya fecha de nacimiento sea posterior a 2005.", correct: "WHERE", hint: "Es un atributo directo de la fila del estudiante, no depende de un cálculo agrupado." },
        { id: "item5", text: "Filtrar categorías con un precio promedio superior a $50.", correct: "HAVING", hint: "El promedio es un valor agregado resultado de un GROUP BY." }
      ]
    },

    transfer: {
      instruction: "Escenario: Tienda en línea. Seleccioná la consulta SQL correcta para el requerimiento: 'Mostrar clientes que hayan realizado más de 3 compras'.",
      options: [
        {
          id: "optA",
          sql: "SELECT id_cliente, COUNT(*) \nFROM ventas \nWHERE COUNT(*) > 3 \nGROUP BY id_cliente;",
          correct: false,
          feedback: "Incorrecto. 'WHERE COUNT(*) > 3' genera error en MySQL porque WHERE no procesa funciones de agregación."
        },
        {
          id: "optB",
          sql: "SELECT id_cliente, COUNT(*) \nFROM ventas \nGROUP BY id_cliente \nHAVING COUNT(*) > 3;",
          correct: true,
          feedback: "¡Correcto! COUNT(*) es una agregación, por lo que debe filtrarse en el HAVING luego de agrupar por id_cliente."
        }
      ]
    }
  },

  {
    id: "m2",
    unit: 2,
    title: "El Requisito de Agregación: GROUP BY y HAVING",
    purpose: "Comprender la relación de dependencia entre las funciones de agregación (SUM, AVG, COUNT, MAX, MIN), la cláusula GROUP BY y el filtro HAVING.",
    initialQuestion: "Antes de comenzar, ¿qué sé o qué pienso sobre qué tipo de condiciones se pueden escribir dentro de un HAVING?",
    finalQuestion: "Después del recorrido, ¿qué sé ahora sobre la relación entre las funciones de agregación y la cláusula HAVING?",
    metaQuestion: "¿Qué cambió entre mi respuesta inicial y mi respuesta final sobre cómo se escriben las condiciones en HAVING?",
    evidenceRequirement: "La estructura SQL final construida y la justificación de por qué fue necesaria la función de agregación elegida.",

    activity: {
      instruction: "Completa los espacios de la consulta para obtener los cursos que tienen un promedio de nota superior o igual a 8.",
      sqlTemplate: "SELECT curso, ___AGREGACION___(nota) AS promedio \nFROM examenes \nGROUP BY ___COLUMNA___ \nHAVING ___CONDICION___ >= 8;",
      tokens: {
        agregacion: ["AVG", "SUM", "COUNT", "MAX"],
        columna: ["curso", "nota", "id_alumno"],
        condicion: ["AVG(nota)", "nota", "SUM(nota)"]
      },
      correctAnswers: {
        agregacion: "AVG",
        columna: "curso",
        condicion: "AVG(nota)"
      },
      hints: {
        agregacion: "Para calcular la nota media de un curso se necesita la función de Promedio (AVG).",
        columna: "Debes agrupar por la entidad que junta los registros: 'curso'.",
        condicion: "HAVING espera una operación sobre el grupo: 'AVG(nota)', no la columna individual 'nota'."
      }
    },

    transfer: {
      instruction: "Analizá el requerimiento: 'Listar proveedores que ofrecen más de 10 productos distintos'. Escribí qué función de agregación debes incluir obligatoriamente en la cláusula HAVING y por qué.",
      placeholder: "Escribí aquí tu respuesta técnica...",
      sampleCorrect: "Se debe usar COUNT(DISTINCT id_producto) o COUNT(*) dentro de HAVING porque se requiere contabilizar la cantidad total de filas o productos asociados a cada grupo de proveedor."
    }
  },

  {
    id: "m3",
    unit: 3,
    title: "Detectar y Corregir: Depuración de Consultas",
    purpose: "Identificar y corregir errores comunes de sintaxis y de lógica de ejecución al utilizar WHERE, GROUP BY y HAVING.",
    initialQuestion: "Antes de comenzar, ¿qué sé o qué pienso sobre cuál es el orden correcto en que MySQL procesa las cláusulas de una consulta?",
    finalQuestion: "Después del recorrido, ¿qué sé ahora sobre cómo detectar fallos en consultas con HAVING?",
    metaQuestion: "¿Qué cambió entre mi respuesta inicial y mi respuesta final sobre la importancia del orden de las cláusulas en SQL?",
    evidenceRequirement: "Explicación técnica redactada por el estudiante sobre la causa del error MySQL presentado y el código corregido.",

    activity: {
      instruction: "Hacé clic sobre la línea de código SQL que contiene el error de orden/sintaxis:",
      codeLines: [
        { id: "line1", code: "SELECT departamento, AVG(salario)" },
        { id: "line2", code: "FROM empleados" },
        { id: "line3", code: "HAVING AVG(salario) > 5000" },
        { id: "line4", code: "GROUP BY departamento;" }
      ],
      errorLineId: "line3",
      reasons: [
        { id: "r1", text: "La cláusula HAVING debe colocarse DESPUÉS de GROUP BY en el orden sintáctico.", correct: true },
        { id: "r2", text: "No se puede usar AVG() dentro de la cláusula HAVING.", correct: false },
        { id: "r3", text: "La palabra SELECT está mal escrita.", correct: false }
      ],
      hints: "Ubicaste la falla. Recordá que el orden obligatorio de escritura en MySQL es: SELECT -> FROM -> WHERE -> GROUP BY -> HAVING -> ORDER BY."
    },

    transfer: {
      instruction: "Ante el error real devuelto por MySQL: 'ERROR 1111 (HY000): Invalid use of group function', explicá qué lo causa cuando se coloca un COUNT() en el WHERE y reescribí el código corregido.",
      placeholder: "Explicación técnica y código corregido...",
      sampleCorrect: "Causa: Las funciones de grupo no se pueden evaluar en el WHERE porque WHERE filtra filas antes de agrupar. Corrección: Mover la condición al HAVING."
    }
  },

  {
    id: "m4",
    unit: 4,
    title: "Desafío de Aplicación: Consultas de Producción",
    purpose: "Diseñar e integrar consultas SQL eficientes combinando WHERE y HAVING simultáneamente para resolver casos de negocio reales.",
    initialQuestion: "Antes de comenzar, ¿qué sé o qué pienso sobre cómo afectan WHERE y HAVING al rendimiento cuando se usan en la misma consulta?",
    finalQuestion: "Después del recorrido, ¿qué sé ahora sobre la estrategia óptima para combinar WHERE y HAVING?",
    metaQuestion: "¿Qué cambió entre mi respuesta inicial y mi respuesta final respecto al impacto de mis decisiones de diseño en SQL?",
    evidenceRequirement: "Comparativa explicada entre la consulta ineficiente original y la versión optimizada propuesta por el estudiante.",

    activity: {
      instruction: "Requerimiento de Negocio: 'Listar las categorías de productos ACTIVOS que tengan más de 50 ventas realizadas'. Clasificá los criterios para maximizar el rendimiento:",
      criteria: [
        { id: "c1", text: "estado_producto = 'ACTIVO'", target: "WHERE", hint: "Ese filtro descarta filas individuales. Si lo hacés en WHERE, reducís los datos ANTES de agrupar, optimizando la memoria." },
        { id: "c2", text: "COUNT(id_venta) > 50", target: "HAVING", hint: "El número total de ventas depende de una agregación, por lo que debe ir obligatoriamente en HAVING." }
      ]
    },

    transfer: {
      instruction: "Consulta Ineficiente Presentada:\nSELECT categoria, COUNT(*)\nFROM productos\nGROUP BY categoria\nHAVING estado = 'ACTIVO' AND COUNT(*) > 50;\n\nOptimizá esta consulta escribiendo la versión correcta combinando WHERE y HAVING.",
      placeholder: "SELECT ... WHERE ... GROUP BY ... HAVING ...",
      sampleCorrect: "SELECT categoria, COUNT(*)\nFROM productos\nWHERE estado = 'ACTIVO'\nGROUP BY categoria\nHAVING COUNT(*) > 50;"
    }
  }
];