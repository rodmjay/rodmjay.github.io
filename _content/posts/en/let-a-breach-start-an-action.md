---
id: let-a-breach-start-an-action
title: "Let a breach start an action"
dek: The fast loop pairs each detector with one known, bounded action, guards it against acting wrong and records every step.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
When an item in your pipeline breaks its limit, the system should act on it within minutes. If a breach only produces a notice, someone has to read the notice, and that person becomes the limit of the whole pipeline.

The fast loop in my white paper exists to remove that limit. It runs every few minutes, and each run goes through a detector, a playbook, one bounded action and a ledger entry.

![The fast loop as four boxes in a row: a detector finds an item past its limit, the playbook picks one known action, a bounded action runs on one item, and the ledger records who, what, when and why. A dashed arrow returns from the ledger to the detector every few minutes. Gold guard tags hang below: a watchdog on every sensor under the detector, and under the action a rate limit per item and per hour, a second reading before a restart, and a run lock of one run per item. A teal tag under the playbook says Ashby test, causes and responses.](/blog/media/let-a-breach-start-an-action.png "The fast loop and its guards.")

## Detectors

A detector compares each item with the limit for its stage. A pull request has waited too long for review, or a build failed and nobody touched it. Detectors should warn early, for example at half the limit, so the action has time to work before the item breaches.

## The playbook

The playbook maps each detector to one known action: assign an owner, restart a failed build, resolve a conflict, start a fix. Each entry is one small, specific thing the executor may do to a single item.

Two details keep this safe. First, the fast loop tunes nothing. It never moves a limit on open changes or a target, and it only acts on one item at a time. Second, the playbook accepts only known actions. If text in an issue or a file tells an agent to do something else, that text is data and the executor ignores it. An allow-list in the executor enforces this.

## Count causes against responses

Ashby's law of requisite variety says a regulator needs at least as many responses as there are disturbances. For a playbook that gives you a simple test. List the known causes of blocked work, then list the automatic responses. Where causes outnumber responses, the loop can't hold its targets and people cover the difference.

I'd run this test before building anything else in the fast loop. It gives the gap a number, and you can track that number week to week.

## Guard against acting wrong

Wrong automatic actions cost something. Delivery times have a long tail, so an early warning will sometimes fire on an item that's only slow. I'd put these guards in before the first action goes live:

- A rate limit on actions, per item and per hour.
- A second reading before any disruptive action, such as a restart or a reassignment.
- A run lock, so two runs never act on the same item.
- A load guard that stops new work when the machines are busy.
- A watchdog that alarms when a sensor goes silent, because a dead sensor reads as a quiet pipeline.

Track the share of actions that turned out unneeded as an indicator of its own. When one action is wrong often, send it back to a person.

Fault injection belongs here too. Break things on purpose every day to prove the detectors and actions still work. It only proves the system handles the faults you inject, so give each response its own success rate.

## The ledger

Every detection and every action goes into an append-only ledger with who, what, when and why. Nothing gets edited, and a correction is a new entry. Later, when a chart shows review time dropping, the ledger shows which actions ran just before.

## What to do this week

1. Pick the stage where work gets stuck most often and write down its limit.
2. List every cause of stuck work there that you know of. Next to each, write the action a person takes today.
3. Mark the actions that are safe for a machine to run on a single item. Those are your first playbook entries.
4. Count the causes left without a response. That count is the work people still cover by hand.
5. Before you switch on any action, add the rate limit, the run lock and a ledger entry for every run.
6. Set the early warning at half the limit and watch how often it fires on items that would have finished anyway.

Detectors, the playbook and the guards are in section 7 of [the white paper](/white-papers/software-delivery-control-system/).
