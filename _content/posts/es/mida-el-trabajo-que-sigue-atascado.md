---
id: measure-the-stuck-work
title: "Mida el trabajo que sigue atascado"
dek: Un percentil de los elementos terminados no ve el que sigue atascado. Siga la edad del elemento abierto más antiguo de cada etapa y compruebe que cada sensor reporta.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Casi todos los reportes de entrega describen trabajo que ya terminó, y un percentil de los elementos terminados no cuenta el elemento que sigue atascado. Por eso, junto a los percentiles de siempre, sigo dos cosas más: la edad del elemento abierto más antiguo en cada etapa y si cada sensor todavía reporta.

![Un gráfico con una fila por etapa del flujo: trabajo aceptado, código y compilación, prueba y revisión, fusión y despliegue. Cada fila tiene una barra verde azulado para el percentil 85 de los elementos terminados y una barra naranja para la edad del elemento abierto más antiguo, frente a una línea discontinua con el límite de la etapa y una línea punteada de aviso a la mitad del límite. En prueba y revisión el percentil queda muy dentro del límite mientras el elemento más antiguo lo supera. En despliegue el sensor aparece en silencio y la barra del elemento más antiguo no tiene datos, así que la etapa se lee como vacía.](/blog/media/measure-the-stuck-work.png "El percentil se ve bien en todas las etapas. El elemento más antiguo y el sensor en silencio cuentan lo demás. Las etiquetas del diagrama están en inglés.")

## Por qué el percentil no lo ve

Me gustan los percentiles para los tiempos de entrega. Esos tiempos tienen una cola larga, y un promedio la esconde. Muchos especialistas en flujo usan el percentil 85, y yo también.

El problema está en lo que entra al cálculo. Un elemento recibe su tiempo de ciclo solo cuando termina. Un pull request que nadie ha revisado todavía no tiene tiempo de ciclo, así que no suma nada al número. Mientras más espera, más tiempo queda fuera del reporte. Cuando los agentes abren cambios más rápido de lo que las personas los revisan, esos elementos en espera son justo los que usted más necesita encontrar, y el percentil no puede mostrarlos.

## Siga el elemento más antiguo de cada etapa

Divida el flujo en etapas: trabajo aceptado, código y compilación, prueba y revisión, fusión y despliegue. En cada etapa, registre la edad del elemento más antiguo que hay en ella ahora mismo. Ese número se mueve en cuanto algo se atasca, mucho antes de que cambie cualquier percentil.

Dé a cada etapa un límite y compare con él el elemento más antiguo. Yo aviso temprano, a la mitad del límite, para tener tiempo de actuar antes del incumplimiento. La comparación tiene dos resultados, dentro del límite o por encima, y una regla sencilla puede actuar sobre eso. Un elemento fuera del límite inicia una acción conocida, como asignar un responsable o reiniciar un build que falló.

Escriba cada objetivo completo, con la proporción, el límite y el período. El ejemplo que uso: el 85% de los cambios recibe una primera revisión en cuatro horas hábiles, medido sobre 28 días. Así el elemento más antiguo en revisión ya tiene un límite contra el cual compararse.

Conserve también el percentil de los terminados y léalo junto al elemento más antiguo. Muestra cómo se comporta el proceso a lo largo de las semanas, y esa tendencia le servirá cuando ajuste el proceso.

## Revise los propios sensores

Hay una falla más silenciosa. Una fuente de datos deja de reportar, la etapa parece vacía y el tablero se pone en verde. Un sistema de control que no puede observar sus propios sensores lee un sensor muerto como una planta tranquila.

Por eso cada sensor lleva un indicador de frescura, el tiempo desde su último reporte, y un vigilante que da la alarma cuando una fuente se queda en silencio. Yo mostraría la frescura junto a cada número del tablero, para que nadie confíe por descuido en una lectura vieja.

Ya que está en eso, marque los indicadores aproximados. Un build que se vuelve a correr es un indicio de una prueba inestable, y un valor muestreado es un límite inferior. Etiquete cada uno, para que un lazo nunca trate una aproximación como si fuera prueba.

## Vigile la fila que espera a una persona

Algunos elementos esperan a una persona: una aprobación, o una decisión que solo puede tomar alguien con autoridad. Dé a esa fila su propio indicador del elemento más antiguo. Un solo paso de aprobación lento puede dominar el tiempo total, y así queda a la vista.

## Qué hacer esta semana

1. Haga la lista de las etapas de su flujo y anote la edad del elemento abierto más antiguo en cada una. Para empezar basta una consulta sobre los eventos del repositorio y los movimientos del tablero.
2. Fije un límite para cada etapa y un aviso a la mitad.
3. Agregue la hora del último reporte a cada fuente detrás de su tablero, y active una alarma cuando una se calle.
4. Marque cada indicador que sea aproximado y escriba qué representa.
5. Agregue una línea para el elemento más antiguo que espera a una persona.

El lunes en la mañana, empiece por los elementos más antiguos de esa lista.

El modelo completo está en [el white paper](/es/white-papers/software-delivery-control-system/).
