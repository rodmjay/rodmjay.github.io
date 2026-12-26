---
id: process-rules-are-settings
title: "Your process rules are settings"
dek: Put the limit on open changes, batch size and test cadence in one registry, with bounds, a step limit and an approval tier for each.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Every team has rules for how work flows: a limit on open changes, a batch size, how often the full test suite runs. I treat each of those rules as a setting and keep all of them in one registry, with bounds, a step limit and an approval tier on every row.

In the control model from my white paper, that registry is the actuator. When an agent or a person wants to change how the pipeline runs, they move a lever in the registry, and the ledger records the change.

![One lever registry row drawn as a slider: the limit on open changes, with its expected effect of less work waiting at review and an approval tier of system plus person. The current value sits at the minimum, the previous value is one max step to the right, and an arrow runs from the pinned value to a box that says a person decides. A note reads: the lever is at its bound and the indicator is still over target, so the planner stops, records the lever as saturated and hands it to a person.](/blog/media/process-rules-are-settings.png "A lever pinned at its bound goes to a person.")

## A rule in a document can't be tuned

Most process rules live on a wiki page or in a team agreement. Someone picked a number once, and nobody can say whether it's still right. You can't test it, because there's no record of when it changed or what happened next. You can't revert it either, because nobody kept the old value.

Put the same rule in a registry row and it becomes something you can measure. You change it, wait, check the indicator it should move, and put it back if things got worse.

Safety and security limits stay out. They constrain the control system itself, so the system shouldn't be tuning them.

## What goes in a row

One row per lever, and each row holds:

- The current value and the previous value, so every change can be undone.
- A minimum and a maximum, which cap the damage of a wrong decision.
- A maximum step, which limits how far one change can move the setting.
- An approval tier: the system alone, the system with a person's agreement, or a person only.
- The indicators the lever should affect, with the direction you expect, so an evaluator can test the change against a prediction.

The step limit matters most when effects take days to show, and in delivery they often do. A loop that sees no effect yet will push harder. Without a step limit it can swing a setting from one extreme to the other before the first change has landed.

## Tiers record who decides

The tier writes authority into data. A setting that's cheap to reverse can move on its own. A setting that touches cost, security or other people needs a person. I want that rule in a column anyone can read, where nobody has to remember it.

## A lever at its bound goes to a person

This is my favorite rule in the registry. Say the limit on open changes is already at its minimum and review is still over target. The loop could keep proposing the same move and achieve nothing. So the planner stops, records that the lever is saturated, and hands the problem to a person.

Control engineers call this anti-windup protection. For a delivery team, a pinned lever means the problem sits outside what the settings can reach. Review may need another reviewer, or the target may be wrong for this team. Those are decisions for people, and the handoff arrives with a record of when the lever hit its bound.

## Register the constraint first

Goldratt's Theory of Constraints tells you where to start. If review is your constraint, the limit on open changes controls how much work reaches review. Tuning test cadence or batch size first won't do much while review holds everything up.

## What to do this week

1. List every process rule your team follows that has a number in it.
2. Pick the one that feeds your constraint. With agents writing code, that's often the limit on open changes in front of review.
3. Write its row: current value, previous value, minimum, maximum, maximum step, tier, and the indicator it should move.
4. Store the row somewhere that records who changed it, what, when and why.
5. The next time someone wants a different value, change it through the row and note the date, so you have a baseline.
6. Decide now what happens when it hits a bound, and name the person who gets the handoff.

The full model, including the slow loop that moves these levers one at a time, is in [the white paper](/white-papers/software-delivery-control-system/).
