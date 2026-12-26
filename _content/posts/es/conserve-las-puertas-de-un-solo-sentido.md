---
id: keep-the-one-way-doors
title: "Conserve las puertas de un solo sentido"
dek: Deje que el pipeline decida lo que puede deshacer, deje a las personas lo que no, y mida cuánto lo hacen esperar.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Cuando los agentes operan un pipeline de entrega, las personas deben quedarse con las decisiones que no se pueden deshacer y delegar el resto. El sistema toma toda decisión que pueda revertir, siempre que registre qué hizo y por qué.

Esa división necesita una regla que se aplique sin convocar una reunión. Yo uso la de la carta a los accionistas de Jeff Bezos de 2015, que separa las decisiones en puertas de dos sentidos y puertas de un solo sentido. Por una puerta de dos sentidos se puede volver con facilidad. Una puerta de un solo sentido es difícil o imposible de revertir.

![Las decisiones del pipeline, separadas en dos grupos. Las puertas de dos sentidos, como reiniciar una compilación fallida, asignar un responsable, mover una palanca un paso dentro de sus límites y fusionar trabajo aprobado que pasa todas las verificaciones, las decide el sistema y quedan en el registro de solo anexión. Las puertas de un solo sentido, que son el dinero, la postura de seguridad, los permisos, el borrado de datos, la publicación y los mensajes a personas, pasan a una persona por una cola humana, que se mide por la antigüedad de su elemento más viejo.](/blog/media/keep-the-one-way-doors.png "Las puertas de dos sentidos van al sistema; las de un solo sentido, a una persona. Las etiquetas del diagrama están en inglés.")

## Qué hay detrás de cada puerta

Casi todas las decisiones de un pipeline son puertas de dos sentidos. Reiniciar una compilación fallida, asignar un responsable a un elemento atascado, mover un ajuste un paso dentro de sus límites: si alguna sale mal, se deshace. El sistema de control toma esas decisiones y anota cada una en el registro.

Las puertas de un solo sentido son una lista corta:

- el dinero
- la postura de seguridad
- los permisos
- el borrado de datos
- la publicación
- los mensajes a otras personas
- cualquier cambio en la rama protegida que no tenga la aprobación requerida

La fusión de código queda cerca del límite, así que la detallo. Si una persona la aprobó y pasa todas las verificaciones requeridas, es rutina y el sistema puede hacerla. El sistema nunca puede saltarse la aprobación ni las verificaciones para llegar ahí.

## Ponga la puerta en los datos

Una regla que al agente solo se le pide seguir no protege nada. Cada ajuste que el sistema puede cambiar vive en un registro de palancas con un nivel de aprobación, y ese nivel dice quién puede moverlo. La plataforma hace cumplir el nivel fuera del alcance del agente. El interruptor de paro funciona igual. Lo tiene una persona, y los permisos de la plataforma y un modo seguro lo hacen efectivo.

La responsabilidad sigue en manos de personas. Una persona con nombre es dueña de cada meta, cada nivel y cada puerta de un solo sentido, y el registro anota qué actor tomó cada acción y por qué. Lo que cambia es dónde ponen la atención. Dejan de aprobar elementos de rutina uno por uno y responden por las reglas, los límites y las excepciones.

## La cola humana también es una cola

Es fácil automatizar el trabajo de rutina y dejar de mirar el trabajo que espera a una persona. Cada puerta de un solo sentido agrega una espera fuera de la autoridad del controlador, y un solo paso de aprobación humana puede dominar el tiempo total de entrega.

Por eso conviene medirla como cualquier otra etapa. El primer indicador que yo agregaría es la antigüedad del elemento más viejo que espera a una persona. Ese número muestra la solicitud que lleva días parada. Cuando ese número sube, agrupe las solicitudes para que una persona resuelva varias a la vez, y averigüe qué alarga la espera.

## Por qué las personas siguen en el lazo

La investigación en factores humanos respalda la división. Parasuraman, Sheridan y Wickens propusieron elegir la automatización por separado para la percepción, el análisis, la decisión y la acción. Un pipeline puede automatizar por completo la percepción y el análisis y aun así dejar algunas decisiones a una persona.

Bainbridge nombró el riesgo del otro lado en 1983: las ironías de la automatización. La automatización se queda con las tareas fáciles y le deja a la gente las más difíciles, con la menor práctica. Si su equipo solo ve el pipeline cuando algo salió muy mal, va a actuar lento y con dudas en el peor momento. Las revisiones periódicas, los simulacros y un registro que una persona pueda leer de verdad mantienen viva esa habilidad.

La regulación apunta en la misma dirección. La Ley de IA de la Unión Europea exige que las personas puedan supervisar y detener un sistema de alto riesgo.

## Para hacer esta semana

1. Haga una lista de cada decisión que hoy toma su pipeline, sea una herramienta o una persona quien la toma.
2. Marque cada una como de dos sentidos o de un solo sentido. Parta de la lista de arriba y agregue lo propio de su equipo.
3. Anote la única persona dueña de cada puerta de un solo sentido.
4. Compruebe que la plataforma hace cumplir la división. Los permisos, la protección de ramas y las reglas de responsables de código deben detener al sistema ante una puerta de un solo sentido aunque un agente intente cruzarla.
5. Agregue un indicador: la antigüedad del elemento más viejo que espera a una persona. Póngalo en la misma pantalla que los tiempos por etapa.
6. Defina quién tiene el interruptor de paro y quién declara una detención, y asegúrese de que sepan cómo hacerlo.

El modelo completo, con sus fuentes, está en [el documento técnico](/es/white-papers/software-delivery-control-system/).
