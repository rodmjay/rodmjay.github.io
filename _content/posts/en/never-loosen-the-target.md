---
id: never-loosen-the-target
title: "Never loosen the target"
dek: The control system gets back inside a target by moving work. Only a named person changes a target, and every speed target has a quality target beside it.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
One rule protects the whole delivery control model: the system must never loosen a target to improve a status. It gets back inside the target by moving work, and any change to the target itself is a decision for a person.

The rule matters more once agents run the loop. An optimising agent can meet the letter of a target and miss its intent, which researchers call specification gaming. In delivery it looks familiar: a test weakened until it passes, an item closed before it's done, a limit widened so the board turns green.

![Two panels. On the left, a flow target (85% of changes get a first review within four working hours, over 28 days) is linked to a quality target (change failure rate inside its objective; when it breaks, feature flow stops). On the right, a target store holds targets as data with every change recorded. A named person who owns the target has an arrow to the store labelled may change. The control system, agents and loops, has a crossed dashed line to the store labelled may never loosen, and an arrow down to the work labelled moves: assign an owner, restart a build, resolve a conflict.](/blog/media/never-loosen-the-target.png "Targets come in pairs. A person changes them, and the system moves work.")

## Goodhart applies in full

Goodhart's law says a measure that becomes a target can be gamed. An agent will find the gap between a target and its intent faster than a person will. Campbell's advice was to keep measuring and design the measurement so it resists corruption. The rest of this post is how I'd do that.

## Targets are data with an owner

Store each target as data, outside the code. The loop reads it from there, and every change leaves a record. Each target has a named owner, and only named people can write to the target store. Put that rule in access control on the store, where an agent can't edit it.

That leaves the control system two kinds of moves. It can move work: assign an owner, restart a failed build, resolve a conflict, start a fix. It can move levers within their bounds, and it has no move that changes a target.

People still change targets, and they should. Review them on a fixed schedule, because the plant changes as the team and its tools change. When you set one, start from measured behaviour and business need together. A target copied from current performance can lock in a poor process, and a target with no data is a guess.

## Pair every speed target with a quality target

Speed targets will hurt quality if speed is the only target. No single metric describes delivery. DORA's research shows strong teams achieve speed and stability together, so I put both on the same board.

Every flow target gets a quality partner. If you hold first review time, hold change failure rate or rerun rate beside it. Then the cheap way to turn the flow target green, rushed reviews, shows up on its partner.

An error budget makes the trade explicit. While the budget lasts, ship. When quality falls below its objective, feature flow stops for repair. Write down who declares the stop, by name.

## Protect the evidence

A pair helps only if the quality number is honest. The agent that fixes an item may not edit the evidence that judges the fix. Changes to tests and pipeline files need a person's review, through branch protection and code owner rules. Each action goes into an append-only ledger that has its own write identity.

Look at raw samples now and then as well. A target that turns green while delivery stays the same is the usual sign of gaming.

## What to do this week

1. Find where your targets live. If they sit in code or a config file an agent can commit to, move them to a store that only named people can write.
2. Put an owner's name on each target.
3. For each flow target, write down its quality partner. If it has none, pick one before you tighten anything.
4. Check who can edit your tests and pipeline files, and require a person's review for changes to them.
5. Write your error budget policy in one paragraph, with the name of the person who calls the stop.

The full model is in [the white paper](/white-papers/software-delivery-control-system/).
