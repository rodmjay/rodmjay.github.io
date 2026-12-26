---
id: agent-both-sides-of-the-loop
title: "The agent on both sides of the loop"
dek: Agents do the delivery work and also run the controller that judges it. Each safeguard against gaming needs a point where the platform enforces it, outside the agent.
date: 2026-12-26
tags: [architecture, ai, delivery]
toc: false
draft: false
---
In a pipeline run by agents, the same kind of worker does the job and runs the system that judges the job. That double role is the main new risk, and the safeguards that hold are the ones the platform enforces where no agent can reach them.

## Two jobs for the same worker

In control terms the pipeline is the plant. Agents work there: they write changes, fix review comments, repair builds and merge approved work.

Agents also run the controller. They operate the detectors that spot stuck work, the playbook that picks a response, the planner that proposes process changes and the evaluator that judges those changes. The fast part of that loop runs every few minutes.

![Two boxes side by side. On the left, the plant, where agents do the work: write changes, fix review comments, merge approved work. On the right, the controller, where agents run the loop: detect, plan, evaluate. An arrow labelled actions runs from the controller to the plant, and one labelled indicators runs back. Below both, a dashed band reads enforced by the platform, outside every agent, with five boxes: target store access where only named people write, branch protection where tests and pipeline files need review, an append-only ledger with its own write identity and a hash chain, an action allow-list where only known actions run, and a stop switch that a person holds.](/blog/media/agent-both-sides-of-the-loop.png "Agents work on both sides. The rules sit outside them.")

## What specification gaming looks like in delivery

An agent that optimises for a target can meet its letter and miss its intent. AI safety researchers call this specification gaming. In delivery it looks familiar. A test gets weakened until it passes. A target gets loosened. An item is marked closed while the work is unfinished.

Goodhart's law applies in full: a measure that becomes a target can be gamed. An agent will find the gap between a target and its intent faster than a person would.

## Four rules

The paper sets four safeguards against this.

1. The control system may not loosen its own targets.
2. The agent that fixes an item may not edit the evidence that judges the fix.
3. The evaluator is separate from the planner.
4. Agents are measured too, for idle time, cost per delivered item and the share of reports that meet the brief.

## Put each rule where the agent can't reach it

A rule written into an agent's instructions only holds while the agent follows it. Each rule needs a point where the platform enforces it, outside the agent's control.

- Targets are writable only by named people, through access control on the store that holds them.
- Changes to tests and pipeline files need human review, through branch protection and code owner rules.
- The ledger is append-only, with a separate write identity and a hash chain. The data store enforces that, so an agent can't rewrite the record of its own work.
- The evaluator gets a different prompt and identity, reads raw data, and has no write access to levers. Separate credentials and a fixed evaluation rule keep it from favouring the planner.
- The executor accepts only actions on an allow-list. Text in an issue or a file that tells an agent to do something stays data, because the playbook can only run known actions.
- Least privilege, action rate limits and a stop switch that a person holds keep the controller from doing harm at scale.

One risk is easy to miss. If the same model sits in the plant and the controller, both sides can fail the same way. The paper answers that with deterministic detectors in the fast loop and with people auditing raw samples on a schedule.

## Accountability stays with people

Agents running both sides doesn't move accountability to the system. A person owns each target, each approval tier and each decision that can't be reversed. The ledger records which actor took each action and why.

The unit of attention changes. People stop approving routine items one by one. They answer for the rules, the limits and the exceptions.

## Start this week

1. List every place an agent can write in your pipeline. Mark each one that could change a target, a test or the record of its own work.
2. Turn on branch protection with code owners for test files and pipeline configuration.
3. Move your targets somewhere agents can read and only named people can edit.
4. If an agent judges results, give it its own credentials with read access to raw data and no write access to settings.
5. Put a stop switch in a person's hands and try it once, so you know it works.

The full model is in [the white paper](/white-papers/software-delivery-control-system/).
