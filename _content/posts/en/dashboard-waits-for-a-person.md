---
id: dashboard-waits-for-a-person
title: "A dashboard waits for a person"
dek: A screen that shows stuck work does nothing until someone reads it. A control loop compares the gap with a target and acts on it in minutes.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
A dashboard shows you that work is stuck, and then it waits for someone to look. A control loop measures the same gap, compares it with a target and acts on it in minutes, every time. Most teams respond with a dashboard.

The difference gets bigger when agents do the work. Agents can open changes at any hour and in parallel, so the volume of change can grow past the attention of the people who watch it. Once that happens, the person who has to notice each stuck item sets the pace for the whole pipeline.

![Two loops side by side. On the left, the open loop: the pipeline feeds a dashboard that shows the gap, the gap waits for a person to read it, and the person acts later, with a dashed return arrow marked hours or days. On the right, the closed loop: the pipeline feeds a sensor that measures each stage, the reading is compared with the target, a playbook runs one bounded action back on the pipeline within minutes, and a ledger records every action.](/blog/media/dashboard-waits-for-a-person.png "The same gap, two response times.")

## The words control engineers use

Feedback control has a small vocabulary, and it maps well onto delivery. A sensor measures the output. A comparator checks the measurement against a target, which engineers call the setpoint. A controller decides what to do about the gap, and an actuator does it.

A dashboard on its own covers the sensor and stops there. It measures and displays. In control terms that's an open loop, because nothing feeds the measurement back into an action.

Put a person in front of the dashboard and the loop does close. It just has a slow controller. That person's attention sets the response time. If they check the board after lunch, the stuck review waits until after lunch. If they're on leave, it waits longer.

An automatic loop runs on a schedule. Every few minutes it compares each item with the limit for its stage. When an item crosses the limit, a playbook maps that breach to one known action: assign an owner, restart a failed build, resolve a conflict or start a fix. The action runs, and the run goes into an append-only record.

## Why a slow controller costs so much

Control theory calls the wait between an action and its visible effect dead time. Long dead time makes any loop harder to hold steady. A person who reads a screen adds dead time to every correction, and the queue of things to read grows with the volume of work.

Your sense of speed won't warn you. A 2025 randomised trial from METR with 16 experienced open-source developers found they took 19% longer with AI tools, while they believed they were faster. A belief about speed is a guess until you measure it, so the pipeline has to measure its own flow.

## Make the breach start the work

The design rule I use for the fast loop is simple: a breach starts an action. A notice hands the problem back to a person, and that person is the limit the loop exists to remove.

People stay in charge. They own the targets, the costly or irreversible decisions and the stop switch. What changes is where their attention goes. They spend it on the rules and the limits, and the loop handles routine items.

Automatic actions will sometimes be wrong. Delivery times have a long tail, so an early warning will fire on an item that's only slow. Cap how many actions run per item and per hour. Take a second reading before anything disruptive, such as a restart or a reassignment. Track the share of actions that turned out to be unneeded, and send an action that's often wrong back to a person.

## Find one open loop this week

Pick one stage where work waits. Review is a good first choice.

1. Write down what happens today when an item sits there too long. If the answer is "someone notices", you have an open loop with a human controller.
2. Set a limit for that stage, plus an early warning at half the limit.
3. List the known causes of an item getting stuck there and the response to each one. Ashby's law of requisite variety gives you the test: where causes outnumber responses, people have to cover the difference.
4. Automate the response you trust most, with a rate limit and a ledger entry for every run.
5. Add a watchdog that alarms when the sensor goes silent. A dead sensor reads exactly like a quiet stage.

Keep the dashboard for the trends people want to see. Then measure the time from breach to action, so you know whether the loop closed.

The full model, with its safeguards, is in [the white paper](/white-papers/software-delivery-control-system/).
