---
id: start-with-the-sensors
title: "Start with the sensors"
dek: Five stages to put software delivery under control, in the order that works. Measure first and tune the process last.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
If you want to put your delivery pipeline under feedback control, start by measuring it. Each of the five stages below is useful alone and sets up the next, and the slow loop that tunes your process comes last.

This is the final post in the series, so I'll keep it to what you'd do starting Monday. Each stage ends with a "done when" line so you know when to move on.

![Five steps rising from left to right. Step 1, instrument: done when each stage has a measured dwell time and each sensor a freshness check. Step 2, set targets: done when each indicator shows a status, with quality beside flow. Step 3, close the fast loop: done when each known cause of blocked work has an automatic action, proven by fault injection. Step 4, register the levers: done when every changeable setting is in the registry and every change is in the ledger. Step 5, close the slow loop: done when each experiment has a pre-recorded hypothesis, a fixed window and a verdict.](/blog/media/start-with-the-sensors.png "The five adoption stages and when each one is done.")

## 1. Instrument

Build event feeds from the tools you already run and an indicator for each stage, so you know how long work sits in review, test, integration and release. You're done when each stage has a measured dwell time and each sensor has a freshness check.

Don't skip the freshness check. A dead sensor reads exactly like a quiet pipeline. If the review feed stops sending events, the queue looks empty and the chart looks great. Give every sensor a watchdog.

## 2. Set targets

Give each indicator an objective, store it as data, and name the person who owns it. Done when each indicator shows a status, with quality beside flow.

Pair every speed target with a quality target. A speed target on its own will cost you quality, because no single metric describes delivery. The system may never loosen a target to make a result look better. Only its owner changes it.

## 3. Close the fast loop

Now the system starts acting. Detectors compare each item with the limit for its stage. A playbook maps each detector to one known action, like assigning an owner, restarting a failed build or resolving a conflict. An executor runs the action and writes it to an append-only ledger. Done when each known cause of blocked work has an automatic action, proven by fault injection.

That proof means breaking things on purpose. Fail a build, leave an item with no owner, and watch the loop pick it up.

## 4. Register the levers

The fast loop comes first for a reason. Its actions work on single items and change no settings, so it's safe to run before anything has bounds. Now put every setting the system may change in a registry, such as the limit on open changes, batch size and test cadence. Each lever gets a minimum, a maximum, a maximum step and an approval tier. Done when every changeable setting is in the registry and every change is in the ledger.

## 5. Close the slow loop

Last, let the system tune the process by experiment. A planner picks one lever and records a hypothesis before anything moves: the old and new value, the indicator that should move, the direction, the baseline and the window. A change applier moves the lever. A separate evaluator judges the result when the window ends. Done when each experiment has a pre-recorded hypothesis, a fixed window and a verdict.

Run one experiment at a time and fix each window in advance, at least one weekly cycle long. Expect plenty of inconclusive verdicts, since that's the normal result.

## At every stage

Try each automatic action in a limited scope first, with a tested way to revert it. Review targets, tiers and failure modes on a fixed schedule, because your pipeline changes as your team and its tools change.

Measure before and after. Record stage times and quality indicators for several weeks before each stage, then compare. If a stage doesn't improve flow without a loss of quality, stop or revert it. I say this plainly because the model is a reference design. It generalises one working, agent-operated pipeline and hasn't had a controlled evaluation, so treat it as a design to test against your own numbers.

A small team working at human pace may not need the loops at all. A board and a weekly review can be enough there. Stage one still pays off on its own, because measuring each step shows you where work waits.

## This week

Pick one stage of your pipeline. Review is a good first choice once agents are writing code. Get its events into one place, compute how long each open item has sat there, and add a check that alerts you when the feed goes quiet. That's stage one for a single part of the pipeline, and you can widen it from there.

Every stage is laid out in [the white paper](/white-papers/software-delivery-control-system/).
