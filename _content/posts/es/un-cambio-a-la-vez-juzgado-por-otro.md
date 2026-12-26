---
id: one-change-at-a-time
title: "Un cambio a la vez, juzgado por otro"
dek: El lazo lento ajusta el proceso con experimentos. Primero se escribe la predicción, se mueve una sola palanca, se espera la ventana completa y decide un evaluador separado.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Para mejorar un proceso de entrega, cambie una sola configuración, espere al menos una semana y deje que decida si funcionó alguien distinto de quien propuso el cambio. Casi siempre el veredicto honesto será "no concluyente", y conviene contar con eso.

Este es el lazo lento de mi documento técnico. El lazo rápido destraba el trabajo atascado en minutos. El lazo lento cambia las reglas bajo las que corren el lazo rápido y el pipeline, así que necesita semanas de evidencia. Sigue el ciclo planear, hacer, estudiar, actuar que enseñó Deming.

![Una línea de tiempo del lazo lento de izquierda a derecha: una hipótesis registrada antes, que nombra la palanca, el valor viejo y el nuevo, el indicador, la dirección, la base, la ventana y el efecto mínimo; el cambio de una palanca dentro de sus límites y su paso máximo; una ventana de observación de al menos un ciclo semanal, fijada de antemano y dibujada como dos semanas; un evaluador separado con datos crudos e identidad propia; y tres veredictos, mantener, revertir y no concluyente, este último marcado como el veredicto normal. Una franja abajo indica que cada plan, cambio y veredicto queda en el registro de solo anexión.](/blog/media/one-change-at-a-time.png "El lazo lento: un cambio, una ventana completa, otro juez. Las etiquetas del diagrama están en inglés.")

## Escriba la predicción antes del cambio

Antes de tocar una configuración, el planificador registra una hipótesis. Nombra la palanca, su valor viejo y el nuevo, el indicador que debería moverse, la dirección, la base y la ventana. También fija el efecto más pequeño que contaría como resultado.

Anotarlo primero importa porque a las personas se nos da muy bien encontrar éxitos después. Si la cola de revisión bajó, el cambio funcionó. Si bajó el tiempo de entrega, también. Una predicción registrada de antemano quita esa libertad. El evaluador compara el resultado con lo que usted dijo que iba a pasar.

## Mueva una palanca

Una palanca es una configuración del registro de palancas: un límite de cambios abiertos, un tamaño de lote, una frecuencia de pruebas. Cada una tiene límites y un paso máximo, así que quien aplica el cambio solo puede moverla una distancia segura.

Cambie una palanca por indicador a la vez. Suponga que baja el límite de cambios abiertos y modifica la frecuencia de pruebas en la misma semana, y el tiempo de revisión mejora. No podrá saber cuál de los dos lo logró, ni revertir uno con confianza. Los cambios superpuestos no se pueden separar después, así que no los empiece juntos.

Los ingenieros de control tienen una regla para esto. Un lazo lento no debe volver a cambiar una configuración antes de que se vea el efecto del cambio anterior. Si lo hace, persigue su propio ruido y las configuraciones oscilan.

## Espere la ventana completa

Fije la ventana antes del cambio. Debe cubrir al menos un ciclo semanal y suficientes elementos para juzgar. La entrega tiene un ritmo semanal, y un veredicto a los tres días premia una racha de suerte.

Fije también un número mínimo de elementos. Si durante la ventana pasaron por revisión apenas unos pocos cambios, el evaluador tiene muy poco para juzgar.

## Que juzgue otro

El planificador nunca juzga su propio plan. Un evaluador separado lee los datos crudos del indicador al cerrar la ventana, los compara con la base y con la predicción, y registra uno de tres veredictos.

- Mantener: el efecto es claro y la calidad no bajó.
- Revertir: el indicador se movió al revés, o bajó la calidad.
- No concluyente: el efecto es muy pequeño o los datos no alcanzan para decidir.

Quien propone un cambio quiere que funcione, y a un agente hecho para alcanzar una meta le pasa igual. Separar los papeles quita la tentación de declarar un éxito con cualquier resultado.

## Espere "no concluyente" casi siempre

Un experimento en un pipeline en vivo da evidencia débil. No hay grupo de control, las muestras son pequeñas y el pipeline cambia por otras razones durante la ventana. Una simple comparación de antes y después también recoge la regresión a la media: a una semana mala suele seguirle una mejor, cambie usted lo que cambie.

Por eso trate "no concluyente" como el veredicto normal y mantenga un cambio solo cuando el efecto sea claro. Donde la palanca lo permita, alterne el valor viejo y el nuevo durante varios periodos. Así obtiene una comparación más justa que un solo antes y un solo después.

Un resultado no concluyente igual le dice algo. Tal vez esa palanca pesa poco en este momento. Si la revisión es su restricción, el límite de cambios abiertos controla cuánto trabajo llega a revisión, y ajustar otras palancas primero tiene poco efecto.

## Registre cada paso

Cada plan, cambio y veredicto queda en un registro de solo anexión, y una corrección es una entrada nueva. Marque cada cambio en las gráficas de indicadores en el momento en que ocurrió, para que quien lea vea la causa junto al efecto.

Vigile también el propio lazo. Un experimento que pasó su ventana sin veredicto indica que el lazo lento se detuvo, y nadie se entera a menos que usted lo mida como indicador.

## Pruébelo esta semana

1. Elija un indicador que le importe y una configuración que, según usted, lo mueve.
2. Escriba una hipótesis corta: valor viejo, valor nuevo, dirección esperada, el efecto más pequeño que cuenta, la base y una ventana de dos semanas.
3. Pida a un colega que no propuso el cambio que sea el evaluador, y acuerden antes de empezar la regla que va a aplicar.
4. Cambie la configuración, anote la fecha y no toque nada más que afecte ese indicador.
5. Al cerrar la ventana, deje que el evaluador registre mantener, revertir o no concluyente, y anote el veredicto aunque sea no concluyente.

El modelo completo está en [el documento técnico](/es/white-papers/software-delivery-control-system/).
