---
id: measure-the-stuck-work
title: "Measure the work that is still stuck"
dek: A percentile of finished items can't see the item that never finished. Track the oldest open item in each stage, and check that every sensor still reports.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
Most delivery reports describe work that already finished, and a percentile of finished items doesn't count the item that is still stuck. So beside the usual percentiles I track two more things: the age of the oldest open item in each stage, and whether each sensor is still reporting.

![A chart with one row per pipeline stage: accepted work, code and build, test and review, merge, deploy. Each row has a teal bar for the 85th percentile of finished items and an orange bar for the age of the oldest open item, against a dashed stage limit and a dotted warning line at half the limit. In test and review the percentile sits well inside the limit while the oldest item is over it. In deploy the sensor is marked silent and the oldest-item bar shows no data, so the stage reads as empty.](/blog/media/measure-the-stuck-work.png "The percentile looks fine in every stage. The oldest item and the silent sensor tell the rest.")

## Why the percentile misses it

I like percentiles for delivery times. The times have a long tail, and an average hides the tail. Many flow practitioners use the 85th percentile, and so do I.

The gap is in what goes into the calculation. An item gets a cycle time only when it finishes. A pull request that nobody has reviewed has no cycle time yet, so it adds nothing to the number. The longer it waits, the longer it stays out of the report. When agents open changes faster than people review them, those waiting items are the ones you most need to find, and the percentile can't show them.

## Track the oldest item per stage

Split the pipeline into stages: accepted work, code and build, test and review, merge, deploy. For each stage, record the age of the oldest item in it right now. That number moves the moment something gets stuck, long before any percentile shifts.

Give each stage a limit and compare the oldest item with it. I warn early, at half the limit, so there's time to act before the breach. The comparison has two results, inside the limit or over it, and a simple rule can act on that. An item over the limit starts a known action, such as assigning an owner or restarting a failed build.

Write each objective in full, with the share, the limit and the period. The example I use: 85% of changes receive a first review within four working hours, measured over 28 days. Now the oldest item in review has a limit to compare against.

Keep the finished-item percentile too, and read it beside the oldest item. It shows how the process behaves over weeks, and you'll want that trend when you tune the process.

## Check the sensors themselves

There's a quieter failure. A feed stops reporting, the stage looks empty, and the board turns green. A control system that can't observe its own sensors will read a dead sensor as a quiet plant.

So every sensor gets a freshness indicator, the time since it last reported, and a watchdog that alarms when a feed goes silent. I'd show freshness next to every number on the board, so nobody trusts a stale reading by accident.

While you're there, mark the proxies. A build rerun is a hint of a flaky test, and a sampled value is a lower bound. Label each one, so a loop never acts on a proxy as if it were proof.

## Watch the queue that waits on a person

Some items wait on a person: an approval, or a decision only someone with authority can make. Give that queue its own oldest-item indicator. One slow approval step can dominate total time, and this keeps it in plain view.

## What to do this week

1. List the stages of your pipeline and write down the age of the oldest open item in each. A query over repository events and board moves is enough to start.
2. Set a limit for each stage and a warning at half of it.
3. Add a last-reported time to every feed behind your dashboard, and alarm when one goes quiet.
4. Mark each indicator that is a proxy and write what it stands in for.
5. Add one line for the oldest item waiting on a person.

On Monday morning, start with the oldest items on that list.

The full model is in [the white paper](/white-papers/software-delivery-control-system/).
