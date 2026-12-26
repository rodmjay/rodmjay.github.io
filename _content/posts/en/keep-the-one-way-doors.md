---
id: keep-the-one-way-doors
title: "Keep the one-way doors"
dek: Let the pipeline decide what it can undo, give people what it can't, and measure how long they keep it waiting.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
When agents run a delivery pipeline, people should keep the decisions that can't be undone and hand over the rest. The system takes every decision it can reverse, as long as it records what it did and why.

That split needs a rule you can apply without a meeting. I use the one from Jeff Bezos's 2015 letter to shareholders, which sorts decisions into two-way doors and one-way doors. A two-way door is easy to walk back through. A one-way door is hard or impossible to reverse.

![Pipeline decisions sorted into two groups. Two-way doors, such as restarting a failed build, assigning an owner, moving a lever one step inside its bounds and merging approved work that passes every check, are decided by the system and recorded in the ledger. One-way doors, namely money, security posture, permissions, data deletion, publication and messages to people, go to a person through a human queue, which is measured by the age of its oldest item.](/blog/media/keep-the-one-way-doors.png "Two-way doors go to the system, one-way doors go to a person.")

## What sits behind each door

Most pipeline decisions are two-way doors. Restarting a failed build, assigning an owner to a stuck item, moving a setting one step inside its bounds: if any of those turns out wrong, you undo it. The control system makes these calls and the ledger records each one.

The one-way doors are a short list:

- money
- security posture
- permissions
- data deletion
- publication
- messages to other people
- any change to the protected branch that lacks the required approval

A merge sits close to the line, so I spell it out. If a person approved it and it passes every required check, it's routine and the system may do it. The system may never skip the approval or the checks to get there.

## Put the door in the data

A rule that an agent is only told to follow isn't a safeguard. Every setting the system can change sits in a registry with an approval tier, and the tier says who may move it. The platform enforces that tier outside the agent's reach. The stop switch works the same way. A person holds it, and platform permissions and a safe mode make it real.

Accountability stays with people. A named person owns each target, each tier and each one-way door, and the ledger records which actor took each action and why. What changes is where people spend attention. They stop approving routine items one by one and answer for the rules, the limits and the exceptions.

## The human queue is still a queue

It's easy to automate the routine work and stop looking at the work that waits for people. Every one-way door adds a wait outside the controller's authority, and one human approval step can dominate total delivery time.

So measure it like any other stage. The indicator I'd add first is the age of the oldest item waiting on a person. That number catches the single request that has sat for days. When that number climbs, batch the requests so a person can clear several at once, and find out what's stretching the wait.

## Why people stay in the loop

Human factors research backs the split. Parasuraman, Sheridan and Wickens argued that automation should be chosen separately for sensing, analysis, decision and action. A pipeline can automate sensing and analysis completely and still leave some decisions to a person.

Bainbridge named the risk on the other side in 1983: the ironies of automation. Automation takes the easy tasks and leaves people the hardest ones, with the least practice. If your people only see the pipeline when something has gone badly wrong, they'll be slow and unsure at the worst moment. Regular reviews, drills and a ledger a person can actually read keep that skill alive.

Regulation points the same way. The EU AI Act requires that people can oversee and stop a high-risk system.

## Do this week

1. List every decision your pipeline makes today, whether a tool makes it or a person does.
2. Mark each one two-way or one-way. Start from the list above and add anything specific to your team.
3. Write down the one person who owns each one-way door.
4. Check that the platform enforces the split. Permissions, branch protection and code-owner rules should stop the system at a one-way door even if an agent tries to go through.
5. Add one indicator: the age of the oldest item waiting on a person. Put it on the same screen as your stage times.
6. Name who holds the stop switch and who declares a stop, and make sure they know how.

The full model, with sources, is in [the white paper](/white-papers/software-delivery-control-system/).
