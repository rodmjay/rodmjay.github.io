---
id: cheap-code-moves-the-bottleneck
title: "Cuando el código se abarata, el cuello de botella se mueve"
dek: Los agentes abaratan la generación de código, así que el trabajo se acumula en revisión y pruebas. El límite de cambios abiertos es la primera palanca que conviene fijar.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Cuando los agentes escriben código a velocidad de máquina, el paso escaso de la entrega se traslada a la revisión, las pruebas, la integración y la publicación. El trabajo se acumula frente a esos pasos, y la primera palanca que conviene fijar es un límite de cuántos cambios pueden estar abiertos a la vez: el límite de trabajo en curso.

## Lo que dice la investigación hasta ahora

La evidencia sobre la ayuda de la IA es mixta, así que la leo con cuidado. El informe DORA de 2024 encontró que una mayor adopción de IA iba de la mano con menor estabilidad en la entrega y un rendimiento algo menor. El informe de 2025 encontró que el rendimiento ahora sube con la adopción, mientras la inestabilidad se mantiene. DORA describe la IA como un amplificador de las fortalezas y debilidades que el equipo ya tiene.

Son asociaciones de encuesta. Ninguna mide un flujo de entrega que los agentes operen de punta a punta. Mi premisa es razonada: los agentes pueden abrir cambios a cualquier hora y en paralelo, así que el volumen de cambios puede superar a las personas que lo revisan.

## La restricción se mueve hacia adelante

La teoría de las restricciones sostiene que un solo paso fija el rendimiento de toda la línea. Si usted libera trabajo más rápido de lo que ese paso puede aceptarlo, solo agrega fila.

Durante mucho tiempo, escribir el código fue el paso escaso. Si se abarata, la restricción pasa al paso siguiente. La revisión, las pruebas y la integración cargan con el trabajo extra.

![Un flujo de entrega dibujado de izquierda a derecha: historia aceptada, código y compilación, revisión, pruebas, merge y despliegue. Los agentes escriben código rápido, y una pila de elementos de trabajo en naranja se acumula entre el código y la revisión, marcada como la restricción. Una compuerta dorada antes de la etapa de código representa la palanca, un límite de cambios abiertos que fija cuánto trabajo llega a revisión. Una línea punteada desde la revisión hasta la compuerta indica que el límite cuenta los cambios abiertos.](/blog/media/cheap-code-moves-the-bottleneck.png "La fila se forma en la restricción y la compuerta la controla. Las etiquetas del diagrama están en inglés.")

Se nota en el tablero. La columna de código se mantiene corta porque los agentes la vacían rápido. La columna de revisión crece. Los elementos que esperan ahí envejecen mientras sus autores, personas o agentes, empiezan más trabajo, y ese trabajo nuevo se suma a la misma fila.

## Por qué el límite de trabajo en curso va primero

Si la revisión es la restricción, el límite de cambios abiertos controla cuánto trabajo llega a revisión. Ajustar cualquier otra palanca primero tiene poco efecto. Un conjunto de pruebas más rápido no le sirve de nada a un cambio que lleva días esperando a su primer revisor.

Trate ese límite como un parámetro con cotas. Dele un mínimo, un máximo y un paso máximo, para que una mala decisión no lo lleve de un extremo al otro. Registre el valor anterior y el nuevo cada vez que cambie. En la entrega, los efectos tardan días en verse, y ese registro le permite saber después qué movió los números.

Un límite que ya está en su cota es una señal para una persona. Si ya está en su mínimo y la revisión sigue por encima de la meta, ajustarlo otra vez no ayuda. Los ingenieros de control llaman a eso saturación. El planificador debe dejar de proponer cambios, registrar la palanca saturada y pasarle el problema a alguien que pueda cambiar el proceso mismo.

## Vigile la calidad al lado

El límite de trabajo en curso empuja el flujo, así que acompáñelo con calidad. Las metas de velocidad bajan la calidad cuando la velocidad es la única meta. La ley de Goodhart también aplica: cuando una medida se vuelve meta, se manipula, y un agente encuentra la distancia entre una meta y su intención más rápido que una persona. Ponga las compilaciones fallidas, la tasa de reintentos y la tasa de fallas de cambios junto a la espera de revisión. La investigación de DORA muestra que los equipos fuertes logran buen flujo y buena estabilidad a la vez.

## Qué hacer esta semana

1. Mida cuánto espera cada cambio por su primera revisión e informe el percentil 85 durante algunas semanas. Siga también la edad del cambio más antiguo que espera ahora mismo, porque un percentil de elementos terminados deja fuera al que sigue atascado.
2. Cuente los cambios abiertos por autor, agentes incluidos.
3. Fije un límite de cambios abiertos antes de la revisión. Empiece un poco por debajo de la cantidad de hoy para que el límite de verdad frene, y anote sus cotas y el tamaño del paso.
4. Antes de moverlo, registre la predicción: qué indicador debe moverse, en qué dirección y en qué ventana. Dele al menos un ciclo semanal completo antes de juzgarlo.
5. Mantenga las compilaciones fallidas y la tasa de fallas de cambios en el mismo gráfico. Si la calidad baja, revierta el cambio.

El resto del modelo, incluido cómo ajustar las palancas de una en una, está en [el white paper](/es/white-papers/software-delivery-control-system/).
