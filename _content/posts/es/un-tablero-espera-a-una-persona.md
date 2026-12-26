---
id: dashboard-waits-for-a-person
title: "Un tablero espera a una persona"
dek: Una pantalla que muestra trabajo atascado no hace nada hasta que alguien la lee. Un lazo de control compara la brecha con la meta y actúa en minutos.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Un tablero le muestra que el trabajo está atascado y luego espera a que alguien lo mire. Un lazo de control mide la misma brecha, la compara con una meta y actúa en minutos, siempre. La mayoría de los equipos responde con un tablero.

La diferencia crece cuando los agentes hacen el trabajo. Los agentes pueden abrir cambios a cualquier hora y en paralelo, así que el volumen de cambios puede superar la atención de las personas que lo vigilan. Cuando eso pasa, la persona que tiene que notar cada elemento atascado marca el ritmo de todo el flujo de entrega.

![Dos lazos lado a lado. A la izquierda, el lazo abierto: el flujo de entrega alimenta un tablero que muestra la brecha, la brecha espera a que una persona la lea y la persona actúa después, con una flecha de regreso punteada marcada horas o días. A la derecha, el lazo cerrado: el flujo de entrega alimenta un sensor que mide cada etapa, la lectura se compara con la consigna, un manual de respuestas ejecuta una acción acotada sobre el flujo en minutos y un registro guarda cada acción.](/blog/media/dashboard-waits-for-a-person.png "La misma brecha, dos tiempos de respuesta. Las etiquetas del diagrama están en inglés.")

## El vocabulario del control

El control por retroalimentación tiene un vocabulario corto, y encaja bien con la entrega de software. Un sensor mide la salida. Un comparador contrasta la medición con una meta, que los ingenieros llaman consigna. Un controlador decide qué hacer con la brecha y un actuador lo hace.

Un tablero por sí solo cubre el sensor y ahí se detiene. Mide y muestra. En términos de control, eso es un lazo abierto, porque nada lleva la medición de vuelta a una acción.

Ponga a una persona frente al tablero y el lazo sí se cierra, solo que con un controlador lento. La atención de esa persona fija el tiempo de respuesta. Si revisa el tablero después del almuerzo, la revisión atascada espera hasta después del almuerzo. Si está de licencia, espera más.

Un lazo automático funciona con un horario fijo. Cada pocos minutos compara cada elemento con el límite de su etapa. Cuando un elemento pasa el límite, un manual de respuestas asocia ese incumplimiento con una acción conocida: asignar un responsable, reiniciar una compilación fallida, resolver un conflicto o empezar una corrección. La acción se ejecuta y queda anotada en un registro de solo anexión.

## Por qué cuesta tanto un controlador lento

La teoría de control llama tiempo muerto a la espera entre una acción y su efecto visible. Un tiempo muerto largo hace que cualquier lazo sea más difícil de mantener estable. Una persona que lee una pantalla suma tiempo muerto a cada corrección, y la fila de cosas por leer crece con el volumen de trabajo.

Su percepción de la velocidad no le va a avisar. Un ensayo aleatorizado de METR en 2025, con 16 desarrolladores experimentados de código abierto, encontró que tardaron un 19% más con herramientas de IA, aunque creían que iban más rápido. Una creencia sobre la velocidad es una suposición hasta que se mide, así que el flujo de entrega tiene que medir su propio avance.

## Que el incumplimiento ponga el trabajo en marcha

La regla de diseño que uso para el lazo rápido es sencilla: un incumplimiento inicia una acción. Un aviso le devuelve el problema a una persona, y esa persona es justo el límite que el lazo debe quitar.

Las personas siguen al mando. Son dueñas de las metas, de las decisiones costosas o irreversibles y del interruptor de paro. Lo que cambia es adónde va su atención: la dedican a las reglas y a los límites, y el lazo se ocupa de los elementos de rutina.

Las acciones automáticas a veces se van a equivocar. Los tiempos de entrega tienen una cola larga, así que una alerta temprana va a saltar con un elemento que solo va lento. Limite cuántas acciones corren por elemento y por hora. Tome una segunda lectura antes de cualquier acción disruptiva, como un reinicio o una reasignación. Mida qué parte de las acciones resultó innecesaria y devuelva a una persona la acción que se equivoca a menudo.

## Busque un lazo abierto esta semana

Elija una etapa donde el trabajo espera. La revisión es una buena primera opción.

1. Anote qué pasa hoy cuando un elemento se queda ahí demasiado tiempo. Si la respuesta es "alguien se da cuenta", usted tiene un lazo abierto con un controlador humano.
2. Fije un límite para esa etapa y una alerta temprana a la mitad del límite.
3. Haga una lista de las causas conocidas por las que un elemento se atasca ahí y la respuesta a cada una. La ley de la variedad requerida de Ashby le da la prueba: donde las causas superan a las respuestas, las personas tienen que cubrir la diferencia.
4. Automatice la respuesta en la que más confía, con un límite de frecuencia y una entrada en el registro por cada ejecución.
5. Agregue un vigilante que dé la alarma cuando el sensor se quede en silencio. Un sensor muerto se ve igual que una etapa tranquila.

Deje el tablero para las tendencias que la gente quiere ver. Después mida el tiempo entre el incumplimiento y la acción, para saber si el lazo se cerró.

El modelo completo, con sus salvaguardas, está en [el white paper](/es/white-papers/software-delivery-control-system/).
