---
id: let-a-breach-start-an-action
title: "Que cada incumplimiento dispare una acción"
dek: El lazo rápido une cada detector con una acción conocida y acotada, la protege contra errores y anota cada paso.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Cuando un elemento de su flujo de entrega rebasa su límite, el sistema debería actuar sobre él en cuestión de minutos. Si el incumplimiento solo genera un aviso, alguien tiene que leerlo, y esa persona pasa a ser el límite de todo el flujo.

El lazo rápido de mi documento técnico existe para quitar ese límite. Corre cada pocos minutos, y cada corrida pasa por un detector, un manual de respuestas, una acción acotada y una entrada en el registro de solo anexión.

![El lazo rápido como cuatro recuadros en fila: un detector encuentra un elemento fuera de su límite, el manual de respuestas elige una acción conocida, una acción acotada corre sobre un solo elemento y el registro de solo anexión la anota. Una flecha punteada regresa del registro al detector cada pocos minutos. Debajo cuelgan protecciones en dorado: un vigilante en cada sensor bajo el detector, y bajo la acción un límite de ritmo por elemento y por hora, una segunda lectura antes de reiniciar y un bloqueo de una corrida por elemento. Una etiqueta verde bajo el manual dice prueba de Ashby, causas y respuestas.](/blog/media/let-a-breach-start-an-action.png "El lazo rápido y sus protecciones. Las etiquetas del diagrama están en inglés.")

## Detectores

Un detector compara cada elemento con el límite de su etapa. Un pull request lleva demasiado tiempo esperando revisión, o una compilación falló y nadie la tocó. Conviene que los detectores avisen temprano, por ejemplo a la mitad del límite, para que la acción tenga tiempo de surtir efecto antes del incumplimiento.

## El manual de respuestas

El manual asigna a cada detector una acción conocida: asignar un responsable, reiniciar una compilación fallida, resolver un conflicto, empezar una corrección. Cada entrada es una cosa pequeña y concreta que el ejecutor puede hacerle a un solo elemento.

Dos detalles lo mantienen seguro. Primero, el lazo rápido no ajusta nada. Nunca mueve un límite de cambios abiertos ni una meta, y actúa sobre un elemento a la vez. Segundo, el manual solo acepta acciones conocidas. Si el texto de un issue o de un archivo le pide a un agente otra cosa, ese texto es un dato y el ejecutor lo ignora. Una lista de acciones permitidas dentro del ejecutor lo hace cumplir.

## Cuente causas contra respuestas

La ley de la variedad requerida de Ashby dice que un regulador necesita al menos tantas respuestas como perturbaciones haya. Para el manual de respuestas eso da una prueba sencilla. Haga una lista de las causas conocidas de trabajo bloqueado y otra de las respuestas automáticas. Donde hay más causas que respuestas, el lazo no puede sostener sus metas y las personas cubren la diferencia.

Yo haría esta prueba antes de construir cualquier otra parte del lazo rápido. Le pone un número a la brecha, y ese número se puede seguir semana a semana.

## Protéjase de las acciones equivocadas

Una acción automática equivocada tiene un costo. Los tiempos de entrega tienen una cola larga, así que un aviso temprano a veces saltará con un elemento que solo va lento. Yo pondría estas protecciones antes de activar la primera acción:

- Un límite de ritmo para las acciones, por elemento y por hora.
- Una segunda lectura antes de cualquier acción disruptiva, como un reinicio o una reasignación.
- Un bloqueo de corrida, para que dos corridas nunca actúen sobre el mismo elemento.
- Un freno de carga que detiene el trabajo nuevo cuando las máquinas están ocupadas.
- Un vigilante que da la alarma cuando un sensor se queda callado, porque un sensor muerto se ve igual que un flujo tranquilo.

Mida como indicador propio la proporción de acciones que resultaron innecesarias. Cuando una acción se equivoca seguido, devuélvala a una persona.

La inyección de fallas también va aquí. Rompa cosas a propósito todos los días para comprobar que los detectores y las acciones siguen funcionando. Solo prueba que el sistema maneja las fallas que usted inyecta, así que dele a cada respuesta su propia tasa de éxito.

## El registro

Cada detección y cada acción entran en el registro, con quién, qué, cuándo y por qué. Nada se edita, y una corrección es una entrada nueva. Más adelante, cuando una gráfica muestre que bajó el tiempo de revisión, el registro le dirá qué acciones corrieron justo antes.

## Qué hacer esta semana

1. Elija la etapa donde el trabajo se atora más seguido y anote su límite.
2. Haga una lista de cada causa de trabajo atorado que conozca en esa etapa. Junto a cada una, escriba la acción que hoy toma una persona.
3. Marque las acciones que una máquina puede correr sin riesgo sobre un solo elemento. Esas son sus primeras entradas del manual.
4. Cuente las causas que quedan sin respuesta. Ese número es el trabajo que las personas siguen cubriendo a mano.
5. Antes de activar cualquier acción, agregue el límite de ritmo, el bloqueo de corrida y una entrada en el registro por cada corrida.
6. Ponga el aviso temprano a la mitad del límite y observe cuántas veces salta con elementos que de todos modos iban a terminar.

Los detectores, el manual de respuestas y las protecciones están en la sección 7 del [documento técnico](/es/white-papers/software-delivery-control-system/).
