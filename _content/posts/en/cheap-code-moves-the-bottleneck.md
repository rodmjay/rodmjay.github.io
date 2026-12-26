---
id: cheap-code-moves-the-bottleneck
title: "When code gets cheap, the bottleneck moves"
dek: Agents make code generation cheap, so work piles up at review and test. A limit on open changes is the first lever to set.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
When agents write code at machine speed, the scarce step in delivery moves to review, test, integration and release. Work collects in front of those steps, and the first lever to set is a limit on how many changes can be open at once, the work in progress (WIP) limit.

## What the research shows so far

The evidence on AI help is mixed, so I read it carefully. The 2024 DORA report found that higher AI adoption went with lower delivery stability and slightly lower throughput. The 2025 report found that throughput now rises with adoption while the instability remains. DORA describes AI as an amplifier of a team's existing strengths and weaknesses.

Those are survey associations. None of them measures a pipeline that agents run end to end. My premise is a reasoned one: agents can open changes at any hour and in parallel, so the volume of change can outgrow the people who review it.

## The constraint moves downstream

The Theory of Constraints holds that one step sets the throughput of the whole line. If you release work faster than that step can accept it, you only add queue.

For a long time, writing the code was the scarce step. Make it cheap and the constraint moves to whatever comes next. Review, test and integration take the extra load.

![A delivery pipeline drawn left to right: story accepted, code and build, review, test, merge and deploy. Agents write code fast, and a stack of orange work items piles up between code and review, which is marked as the constraint. A gold gate before the code stage stands for the lever, a limit on open changes that sets how much work reaches review. A dashed line from review back to the gate shows that the limit counts the open changes.](/blog/media/cheap-code-moves-the-bottleneck.png "The queue forms at the constraint, and the gate controls it.")

You can see it on a board. The code column stays short because agents clear it quickly. The review column grows. Items there get older while their authors, human or agent, start more work, and that new work joins the same line.

## Why the WIP limit comes first

If review is the constraint, the limit on open changes controls how much work arrives at review. Tuning any other lever first has little effect. A faster test suite does nothing for a change that's been waiting days for its first reviewer.

Treat that limit as a setting with bounds. Give it a minimum, a maximum and a maximum step, so one wrong call can't swing it from one extreme to the other. Record the old and new value every time it changes. Effects in delivery take days to show, and the record is how you'll tell later what moved the numbers.

A limit sitting at its bound is a signal for a person. If it's already at its minimum and review is still over target, another tightening won't help. Control engineers call that saturation. The planner should stop proposing changes, log the saturated lever and hand the problem to someone who can change the process itself.

## Watch quality beside it

A WIP limit pushes on flow, so pair it with quality. Speed targets reduce quality when speed is the only target. Goodhart's law applies too: once a measure becomes a target it gets gamed, and an agent will find the gap between a target and its intent faster than a person will. Put failed builds, rerun rate and change failure rate next to review wait. DORA's research shows strong teams reach good flow and good stability together.

## What to do this week

1. Measure how long each change waits for its first review, and report the 85th percentile over a few weeks. Also track the age of the oldest change waiting right now, because a percentile of finished items skips the one that's still stuck.
2. Count open changes per author, agents included.
3. Set a limit on open changes before review. Start a little below today's count so the limit actually binds, and write down its bounds and step size.
4. Before you move it, record the prediction: which indicator should move, in which direction, and over what window. Give it at least one full weekly cycle before you judge it.
5. Keep failed builds and change failure rate on the same chart. If quality falls, revert the change.

The rest of the model, including how to tune levers one at a time, is in [the white paper](/white-papers/software-delivery-control-system/).
