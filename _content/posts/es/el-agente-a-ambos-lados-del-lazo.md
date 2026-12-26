---
id: agent-both-sides-of-the-loop
title: "El agente a ambos lados del lazo"
dek: Los agentes hacen el trabajo y también operan el controlador que lo juzga. Cada salvaguarda necesita un punto donde la plataforma la haga cumplir, fuera del agente.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
En un pipeline operado por agentes, el mismo tipo de trabajador hace la tarea y opera el sistema que la juzga. Ese doble papel es el principal riesgo nuevo, y las salvaguardas que resisten son las que la plataforma hace cumplir donde ningún agente llega.

## Dos trabajos para el mismo trabajador

En términos de control, el pipeline es la planta. Ahí trabajan los agentes: escriben cambios, corrigen comentarios de revisión, reparan compilaciones y fusionan el trabajo aprobado.

Los agentes también operan el controlador. Manejan los detectores que encuentran trabajo atascado, el manual de respuestas que elige qué hacer, el planificador que propone cambios al proceso y el evaluador que juzga esos cambios. La parte rápida de ese lazo corre cada pocos minutos.

![Dos cuadros lado a lado. A la izquierda, la planta, donde los agentes hacen el trabajo: escribir cambios, corregir comentarios, fusionar lo aprobado. A la derecha, el controlador, donde los agentes operan el lazo: detectar, planear, evaluar. Una flecha marcada acciones va del controlador a la planta, y otra marcada indicadores regresa. Debajo de ambos, una franja punteada dice que lo aplica la plataforma, fuera de todo agente, con cinco cuadros: acceso a las metas, donde solo escriben personas designadas; protección de ramas, donde las pruebas y el pipeline requieren revisión; un registro de solo anexión con identidad propia y cadena de hash; acciones permitidas, donde solo corren acciones conocidas; y un interruptor de paro que tiene una persona.](/blog/media/agent-both-sides-of-the-loop.png "Los agentes trabajan a ambos lados. Las reglas quedan fuera de ellos. Las etiquetas del diagrama están en inglés.")

## Cómo se ve la manipulación de la especificación en la entrega

Un agente que optimiza una meta puede cumplir su letra y fallar su intención. Los investigadores de seguridad de IA lo llaman manipulación de la especificación (specification gaming). En la entrega de software resulta conocido. Una prueba se debilita hasta que pasa. Una meta se afloja. Un elemento queda cerrado con el trabajo sin terminar.

La ley de Goodhart aplica por completo: una medida que se vuelve meta se puede manipular. Un agente encuentra la brecha entre una meta y su intención más rápido que una persona.

## Cuatro reglas

El documento técnico fija cuatro salvaguardas contra esto.

1. El sistema de control no puede aflojar sus propias metas.
2. El agente que corrige un elemento no puede editar la evidencia que juzga la corrección.
3. El evaluador está separado del planificador.
4. A los agentes también se les mide: tiempo ocioso, costo por elemento entregado y proporción de informes que cumplen el encargo.

## Ponga cada regla donde el agente no llegue

Una regla escrita en las instrucciones de un agente solo se cumple mientras el agente la siga. Cada regla necesita un punto donde la plataforma la haga cumplir, fuera del control del agente.

- Las metas solo las pueden escribir personas designadas, mediante control de acceso en el almacén que las guarda.
- Los cambios a pruebas y archivos del pipeline requieren revisión humana, mediante protección de ramas y reglas de responsables de código.
- El registro es de solo anexión, con una identidad de escritura separada y una cadena de hash. Lo hace cumplir el almacén de datos, así que un agente no puede reescribir el registro de su propio trabajo.
- El evaluador recibe otro prompt y otra identidad, lee datos crudos y no puede escribir en las palancas. Credenciales separadas y una regla de evaluación fija evitan que favorezca al planificador.
- El ejecutor acepta solo acciones de una lista permitida. Un texto en un issue o en un archivo que le ordena algo a un agente sigue siendo dato, porque el manual de respuestas solo corre acciones conocidas.
- El mínimo privilegio, los límites de frecuencia de acciones y un interruptor de paro en manos de una persona evitan que el controlador haga daño a gran escala.

Hay un riesgo fácil de pasar por alto. Si el mismo modelo está en la planta y en el controlador, los dos lados pueden fallar de la misma manera. El documento técnico responde con detectores deterministas en el lazo rápido y con personas que auditan muestras de datos crudos según un calendario.

## La responsabilidad sigue siendo de las personas

Que los agentes operen ambos lados no traslada la responsabilidad al sistema. Una persona es dueña de cada meta, de cada nivel de aprobación y de cada decisión que no se puede revertir. El registro anota qué actor tomó cada acción y por qué.

Lo que cambia es dónde se pone la atención. Las personas dejan de aprobar uno por uno los elementos de rutina. Responden por las reglas, los límites y las excepciones.

## Empiece esta semana

1. Haga una lista de cada lugar donde un agente puede escribir en su pipeline. Marque los que podrían cambiar una meta, una prueba o el registro de su propio trabajo.
2. Active la protección de ramas con responsables de código para los archivos de prueba y la configuración del pipeline.
3. Lleve sus metas a un lugar que los agentes puedan leer y que solo personas designadas puedan editar.
4. Si un agente juzga resultados, dele credenciales propias con lectura de datos crudos y sin escritura en las configuraciones.
5. Ponga un interruptor de paro en manos de una persona y pruébelo una vez, para saber que funciona.

El modelo completo está en [el documento técnico](/es/white-papers/software-delivery-control-system/).
