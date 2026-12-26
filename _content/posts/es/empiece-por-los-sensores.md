---
id: start-with-the-sensors
title: "Empiece por los sensores"
dek: Cinco etapas para poner la entrega de software bajo control, en el orden que funciona. Primero se mide y al final se ajusta el proceso.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Si quiere poner su pipeline de entrega bajo control por retroalimentación, empiece por medirlo. Cada una de las cinco etapas que siguen sirve por sí sola y prepara la siguiente, y el lazo lento que ajusta su proceso va al final.

Este es el último artículo de la serie, así que me limito a lo que usted haría a partir del lunes. Cada etapa termina con una línea de "lista cuando" para que sepa cuándo pasar a la siguiente.

![Cinco escalones que suben de izquierda a derecha. Escalón 1, instrumentar: lista cuando cada etapa tiene un tiempo de permanencia medido y cada sensor una verificación de frescura. Escalón 2, fijar metas: lista cuando cada indicador muestra un estado, con la calidad junto al flujo. Escalón 3, cerrar el lazo rápido: lista cuando cada causa conocida de trabajo atascado tiene una acción automática, probada con inyección de fallas. Escalón 4, registrar las palancas: lista cuando cada ajuste modificable está en el registro de palancas y cada cambio en el registro de solo anexión. Escalón 5, cerrar el lazo lento: lista cuando cada experimento tiene una hipótesis registrada de antemano, una ventana fija y un veredicto.](/blog/media/start-with-the-sensors.png "Las cinco etapas de adopción y cuándo está lista cada una. Las etiquetas del diagrama están en inglés.")

## 1. Instrumentar

Arme flujos de eventos desde las herramientas que ya usa y un indicador por etapa, para saber cuánto tiempo pasa el trabajo en revisión, prueba, integración y lanzamiento. Está lista cuando cada etapa del pipeline tiene un tiempo de permanencia medido y cada sensor tiene una verificación de frescura.

No se salte la verificación de frescura. Un sensor muerto se lee igual que un pipeline tranquilo. Si el flujo de revisión deja de enviar eventos, la cola parece vacía y el gráfico se ve muy bien. Dele a cada sensor un vigilante.

## 2. Fijar metas

Dele a cada indicador un objetivo, guárdelo como dato y nombre a la persona responsable. Lista cuando cada indicador muestra un estado, con la calidad junto al flujo.

Acompañe cada meta de velocidad con una de calidad. Una meta de velocidad sola le va a costar calidad, porque ninguna métrica por sí sola describe la entrega. El sistema nunca puede aflojar una meta para que un resultado se vea mejor. Solo su responsable la cambia.

## 3. Cerrar el lazo rápido

Aquí el sistema empieza a actuar. Los detectores comparan cada elemento con el límite de su etapa. Un manual de respuestas asigna a cada detector una acción conocida, como asignar un responsable, reiniciar una compilación fallida o resolver un conflicto. Un ejecutor realiza la acción y la anota en el registro. Lista cuando cada causa conocida de trabajo atascado tiene una acción automática, probada con inyección de fallas.

Esa prueba consiste en romper cosas a propósito. Haga fallar una compilación, deje un elemento sin responsable y observe cómo el lazo lo atiende.

## 4. Registrar las palancas

El lazo rápido va antes por una razón. Sus acciones trabajan sobre elementos individuales y no cambian ningún ajuste, así que se puede operar antes de que haya límites. Ahora ponga en un registro de palancas cada ajuste que el sistema puede cambiar, como el límite de cambios abiertos, el tamaño de lote y la frecuencia de pruebas. Cada palanca lleva un mínimo, un máximo, un paso máximo y un nivel de aprobación. Lista cuando cada ajuste modificable está en el registro de palancas y cada cambio queda en el registro.

## 5. Cerrar el lazo lento

Por último, deje que el sistema ajuste el proceso mediante experimentos. Un planificador elige una palanca y registra una hipótesis antes de mover nada: el valor anterior y el nuevo, el indicador que debería moverse, la dirección, la línea base y la ventana. Un aplicador de cambios mueve la palanca. Un evaluador separado juzga el resultado al cerrar la ventana. Lista cuando cada experimento tiene una hipótesis registrada de antemano, una ventana fija y un veredicto.

Haga un experimento a la vez y fije cada ventana de antemano, de al menos un ciclo semanal. Cuente con muchos veredictos "no concluyente", que es el resultado normal.

## En todas las etapas

Pruebe cada acción automática primero en un alcance limitado, con una forma probada de revertirla. Revise las metas, los niveles y los modos de falla con un calendario fijo, porque su pipeline cambia a medida que cambian su equipo y sus herramientas.

Mida antes y después. Registre los tiempos por etapa y los indicadores de calidad durante varias semanas antes de cada etapa, y luego compare. Si una etapa no mejora el flujo sin pérdida de calidad, deténgala o reviértala. Lo digo con claridad porque el modelo es un diseño de referencia. Generaliza un pipeline real operado por agentes y no ha tenido una evaluación controlada, así que tómelo como un diseño para probar con sus propios números.

Un equipo pequeño que trabaja a ritmo humano quizá no necesite los lazos. Ahí pueden bastar un tablero y una revisión semanal. La etapa uno igual rinde por sí sola, porque medir cada paso le muestra dónde espera el trabajo.

## Esta semana

Elija una etapa de su pipeline. La revisión es una buena primera opción cuando los agentes ya escriben código. Reúna sus eventos en un solo lugar, calcule cuánto tiempo lleva ahí cada elemento abierto y agregue una alerta para cuando el flujo se quede en silencio. Con eso tiene la etapa uno en una parte del pipeline, y desde ahí puede ampliarla.

Cada etapa está explicada en [el documento técnico](/es/white-papers/software-delivery-control-system/).
