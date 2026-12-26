---
id: never-loosen-the-target
title: "Nunca afloje la meta"
dek: El sistema de control vuelve a cumplir una meta moviendo trabajo. Solo una persona con nombre cambia una meta, y cada meta de velocidad tiene al lado una de calidad.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Una regla protege todo el modelo de control de la entrega: el sistema nunca debe aflojar una meta para mejorar un estado. Vuelve a quedar dentro de la meta moviendo trabajo, y cualquier cambio a la meta misma es una decisión de una persona.

La regla pesa más cuando los agentes operan el lazo. Un agente que optimiza puede cumplir la letra de una meta y fallar en su intención, algo que los investigadores llaman manipulación de la especificación. En la entrega de software se ve conocido: una prueba debilitada hasta que pasa, un elemento cerrado antes de estar listo, un límite ampliado para que el tablero se ponga en verde.

![Dos paneles. A la izquierda, una meta de flujo (el 85% de los cambios recibe una primera revisión en cuatro horas hábiles, en 28 días) va unida a una meta de calidad (tasa de fallas de cambios dentro del objetivo; si se rompe, el flujo de funciones se detiene). A la derecha, un almacén de metas guarda las metas como datos y registra cada cambio. Una persona con nombre, dueña de la meta, tiene una flecha hacia el almacén con la etiqueta puede cambiar. El sistema de control, agentes y lazos, tiene una línea discontinua tachada hacia el almacén con la etiqueta nunca puede aflojar, y una flecha hacia abajo al trabajo con la etiqueta mueve: asignar un responsable, reiniciar un build, resolver un conflicto.](/blog/media/never-loosen-the-target.png "Las metas van en pareja. Una persona las cambia y el sistema mueve el trabajo. Las etiquetas del diagrama están en inglés.")

## Goodhart se aplica completo

La ley de Goodhart dice que una medida que se vuelve meta puede manipularse. Un agente encuentra la distancia entre una meta y su intención más rápido que una persona. El consejo de Campbell fue seguir midiendo y diseñar la medición para que resista la corrupción. El resto de este artículo explica cómo lo haría yo.

## Las metas son datos con dueño

Guarde cada meta como datos, fuera del código. El lazo la lee de ahí, y cada cambio queda anotado. Cada meta tiene un dueño con nombre, y solo personas con nombre pueden escribir en el almacén de metas. Ponga esa regla en el control de acceso del almacén, donde un agente no la puede editar.

Así, al sistema de control le quedan dos tipos de movimiento. Puede mover trabajo: asignar un responsable, reiniciar un build que falló, resolver un conflicto, empezar una corrección. Puede mover palancas dentro de sus cotas, y no tiene ningún movimiento que cambie una meta.

Las personas siguen cambiando metas, y deben hacerlo. Revíselas con un calendario fijo, porque la planta cambia cuando cambian el equipo y sus herramientas. Al fijar una, parta a la vez del comportamiento medido y de la necesidad del negocio. Una meta copiada del desempeño actual puede dejar fijo un proceso malo, y una meta sin datos es una suposición.

## Ponga una meta de calidad junto a cada meta de velocidad

Las metas de velocidad dañan la calidad si la velocidad es la única meta. Ninguna métrica por sí sola describe la entrega. La investigación de DORA muestra que los equipos fuertes logran velocidad y estabilidad a la vez, así que yo pongo las dos en el mismo tablero.

Cada meta de flujo lleva una pareja de calidad. Si usted vigila el tiempo hasta la primera revisión, vigile al lado la tasa de fallas de cambios o la tasa de reintentos. Así, la forma barata de poner en verde la meta de flujo, que son las revisiones apuradas, aparece en su pareja.

Un presupuesto de error deja el intercambio a la vista. Mientras dure el presupuesto, se entrega. Cuando la calidad cae por debajo de su objetivo, el flujo de funciones se detiene para reparar. Escriba quién declara la pausa, con su nombre.

## Proteja la evidencia

La pareja sirve solo si el número de calidad es honesto. El agente que corrige un elemento no puede editar la evidencia que juzga la corrección. Los cambios a las pruebas y a los archivos del pipeline necesitan la revisión de una persona, mediante protección de ramas y reglas de responsables del código. Cada acción queda en un registro de solo anexión con su propia identidad de escritura.

Revise también muestras de los datos crudos de vez en cuando. Una meta que se pone en verde mientras la entrega sigue igual suele ser señal de manipulación.

## Qué hacer esta semana

1. Averigüe dónde viven sus metas. Si están en el código o en un archivo de configuración donde un agente puede hacer commit, muévalas a un almacén donde solo personas con nombre puedan escribir.
2. Ponga el nombre de un dueño en cada meta.
3. Para cada meta de flujo, anote su pareja de calidad. Si no tiene, elija una antes de ajustar cualquier cosa.
4. Revise quién puede editar sus pruebas y los archivos del pipeline, y exija la revisión de una persona para cambiarlos.
5. Escriba en un párrafo su política de presupuesto de error, con el nombre de la persona que declara la pausa.

El modelo completo está en [el white paper](/es/white-papers/software-delivery-control-system/).
