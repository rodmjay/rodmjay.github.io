---
id: one-change-at-a-time
title: "One change at a time, judged by someone else"
dek: The slow loop tunes the process by experiment. Write the prediction first, move one setting, wait the full window, and let a separate evaluator decide.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
To improve a delivery process, change one setting, wait at least a week, and let someone other than the person who proposed the change decide whether it worked. Most of the time the honest verdict will be "inconclusive", and you should plan for that.

This is the slow loop in my white paper. The fast loop clears stuck work within minutes. The slow loop changes the rules that the fast loop and the pipeline run under, so it needs weeks of evidence. It follows the plan, do, study, act cycle that Deming taught.

![A timeline of the slow loop from left to right: a pre-registered hypothesis that names the lever, old and new value, indicator, direction, baseline, window and smallest effect; one lever change within its bounds and maximum step; a full observation window of at least one weekly cycle, fixed in advance, shown as two weeks; a separate evaluator using raw data and its own identity; and three verdicts, keep, revert and inconclusive, with inconclusive marked as the normal verdict. A strip below says every plan, change and verdict goes into the append-only ledger.](/blog/media/one-change-at-a-time.png "The slow loop: one change, a full window, a separate judge.")

## Write the prediction before the change

Before anyone touches a setting, the planner records a hypothesis. It names the lever, its old and new value, the indicator that should move, the direction, the baseline and the window. It also states the smallest effect that would count.

Writing this down first matters because people are good at finding success after the fact. If the review queue got shorter, the change worked. If lead time dropped instead, that worked too. A prediction recorded in advance takes that freedom away. The evaluator checks the result against what you said would happen.

## Move one lever

A lever is a setting in the registry: a limit on open changes, a batch size, a test cadence. Each one has bounds and a maximum step, so the change applier can only move it a safe distance.

Change one lever per indicator at a time. Say you lower the limit on open changes and switch the test cadence in the same week, and review time improves. You can't tell which change did it, and you can't revert one of them with any confidence. Overlapping changes can't be separated afterward, so don't start them together.

Control engineers have a rule for this. A slow loop must not change a setting again before the effect of the last change is visible. If it does, it chases its own noise and the settings swing.

## Wait the whole window

Fix the window before the change. Make it cover at least one weekly cycle and enough items to judge. Delivery has a weekly rhythm, and a verdict after three days rewards a lucky stretch.

Set a minimum number of items too. If only a handful of changes moved through review during the window, the evaluator has too little to judge.

## Let someone else judge

The planner never judges its own plan. A separate evaluator reads the raw indicator data after the window, compares it with the baseline and the prediction, and records one of three verdicts.

- Keep: the effect is clear and quality did not fall.
- Revert: the indicator moved the wrong way, or quality dropped.
- Inconclusive: the effect is too small or the data too thin to call.

Whoever proposed a change wants it to work, and an agent built to reach a goal is no different. Splitting the roles removes the temptation to call every result a success.

## Expect "inconclusive" most of the time

One experiment in a live pipeline gives weak evidence. There's no control group, the samples are small, and the pipeline changes for other reasons during the window. A plain before and after comparison also picks up regression to the mean: a bad week tends to be followed by a better one whatever you changed.

So treat "inconclusive" as the normal verdict and keep a change only when the effect is clear. Where a lever allows it, alternate the old and new values over several periods. That gives you a fairer comparison than one before and one after.

An inconclusive result still tells you something. Maybe that lever doesn't matter much right now. If review is your constraint, the limit on open changes controls how much work reaches review, and tuning other levers first has little effect.

## Record every step

Every plan, change and verdict goes into an append-only ledger, and a correction is a new entry. Mark each change on the indicator charts at the moment it happened, so a reader sees the cause next to the effect.

Watch the loop itself as well. An experiment past its window with no verdict means the slow loop has stopped, and nobody hears about it unless you track that as an indicator.

## Try it this week

1. Pick one indicator you care about and one setting you think drives it.
2. Write a short hypothesis: old value, new value, expected direction, the smallest effect that counts, the baseline and a two week window.
3. Ask a colleague who didn't propose the change to act as evaluator, and agree on the rule they'll apply before you start.
4. Change the setting, log the date, and leave everything else that affects that indicator alone.
5. When the window closes, let the evaluator record keep, revert or inconclusive, and write the verdict down even when it's inconclusive.

The full model is in [the white paper](/white-papers/software-delivery-control-system/).
