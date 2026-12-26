---
id: process-rules-are-settings
title: "Sus reglas de proceso son configuraciones"
dek: El límite de cambios abiertos, el tamaño de lote y la cadencia de pruebas van en un solo registro, cada uno con límites, un paso máximo y un nivel de aprobación.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Todo equipo tiene reglas sobre cómo fluye el trabajo: un límite de cambios abiertos, un tamaño de lote, cada cuánto corre la batería completa de pruebas. Yo trato cada una de esas reglas como una configuración y las guardo todas en un solo registro, con límites, un paso máximo y un nivel de aprobación en cada fila.

En el modelo de control de mi documento técnico, ese registro es el actuador. Cuando un agente o una persona quiere cambiar cómo corre el flujo de entrega, mueve una palanca del registro, y el cambio queda anotado.

![Una fila del registro de palancas dibujada como un control deslizante: el límite de cambios abiertos, con el efecto esperado de menos trabajo en espera de revisión y un nivel de aprobación de sistema más persona. El valor actual está en el mínimo, el valor anterior queda un paso máximo a la derecha, y una flecha va del valor fijo en el mínimo a un recuadro que dice decide una persona. Una nota dice: la palanca está en su límite y el indicador sigue por encima de la meta, así que el planificador se detiene, la marca como saturada y pasa el caso a una persona.](/blog/media/process-rules-are-settings.png "Una palanca en su límite pasa a una persona. Las etiquetas del diagrama están en inglés.")

## Una regla en un documento no se puede ajustar

Casi todas las reglas de proceso viven en una página de wiki o en un acuerdo del equipo. Alguien eligió un número una vez y nadie sabe si todavía sirve. No se puede probar, porque no hay registro de cuándo cambió ni de qué pasó después. Tampoco se puede revertir, porque nadie guardó el valor anterior.

Si la misma regla vive en una fila del registro, se puede medir. Usted la cambia, espera, revisa el indicador que debería moverse y la regresa si el resultado empeoró.

Los límites de seguridad quedan fuera. Restringen al propio sistema de control, así que el sistema no debe ajustarlos.

## Qué lleva una fila

Una fila por palanca, y cada fila guarda:

- El valor actual y el anterior, para poder deshacer cada cambio.
- Un mínimo y un máximo, que acotan el daño de una mala decisión.
- Un paso máximo, que limita cuánto puede mover la configuración un solo cambio.
- Un nivel de aprobación: el sistema solo, el sistema con el acuerdo de una persona, o solo una persona.
- Los indicadores que la palanca debería mover, con la dirección esperada, para que un evaluador compare el cambio con una predicción.

El paso máximo pesa más cuando los efectos tardan días en notarse, y en la entrega de software suelen tardar. Un lazo que todavía no ve el efecto empuja más fuerte. Sin paso máximo puede llevar una configuración de un extremo al otro antes de que el primer cambio haga efecto.

## El nivel dice quién decide

El nivel de aprobación escribe la autoridad como dato. Una configuración fácil de revertir puede moverse sola. Una que afecta el costo, la seguridad o a otras personas necesita a una persona. Prefiero esa regla en una columna que cualquiera puede leer, donde nadie tiene que acordarse de ella.

## Una palanca en su límite pasa a una persona

De todo el registro, esta es la regla que más me gusta. Suponga que el límite de cambios abiertos ya está en su mínimo y la revisión sigue por encima de la meta. El lazo podría proponer el mismo movimiento una y otra vez sin lograr nada. Entonces el planificador se detiene, anota que la palanca está saturada y le pasa el problema a una persona.

Los ingenieros de control llaman a esto protección antiwindup. Para un equipo de entrega, una palanca fija en su límite indica que el problema está fuera del alcance de las configuraciones. Tal vez la revisión necesita otra persona que revise, o la meta no le queda a este equipo. Esas decisiones son de personas, y el caso llega con el registro de cuándo la palanca tocó su límite.

## Registre primero la restricción

La teoría de las restricciones de Goldratt le dice por dónde empezar. Si la revisión es su restricción, el límite de cambios abiertos controla cuánto trabajo llega a revisión. Ajustar primero la cadencia de pruebas o el tamaño de lote rendirá poco mientras la revisión frene todo.

## Qué hacer esta semana

1. Haga una lista de cada regla de proceso de su equipo que tenga un número.
2. Elija la que alimenta su restricción. Con agentes que escriben código, suele ser el límite de cambios abiertos antes de revisión.
3. Escriba su fila: valor actual, valor anterior, mínimo, máximo, paso máximo, nivel y el indicador que debería mover.
4. Guarde la fila en un lugar que anote quién la cambió, qué cambió, cuándo y por qué.
5. La próxima vez que alguien quiera otro valor, cámbielo a través de la fila y anote la fecha. Así tendrá una línea base.
6. Decida desde ahora qué pasa cuando llegue a un límite y nombre a la persona que recibe el caso.

El modelo completo, con el lazo lento que mueve estas palancas de una en una, está en [el documento técnico](/es/white-papers/software-delivery-control-system/).
