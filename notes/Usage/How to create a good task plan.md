# Principles

Main principles:

- The task DAG is for managing goals and contributions to those goals
- The tag hierarchy is for quick retrieval of those tasks


## 1. Tasks and goals are sides of the same goal

## 2. When a task has a subtask, it means the subtask contributes to the goal

The contribution can be of the form:

- Acquisition of necessary or helpful knowledge
- Acquisition of capabilities (building a tool)
- A decision that needs to be made

A subtask may not be necessary or essential to completing the task. Two subtasks may be alternative approaches. This means a supertask can be completed without all subtasks being completed.



# 3. Tags are used to easier retrieve, not to classify

This implies something different:

- Not every task should have a tag.
- A supertask should not neccesarily have the tags of their subtasks


# 4. Tags are orthogonal to goals

- Tags should not be a goal or a task.

Useful tags could be:

- Type of work
- A technology
- A theme
- An environment
- Location
- Work packet

# 5. Transitivity of task relations

> Principle A: If A is a subtask of B (A contributes to B) and B is a subtask of C (B contributes to C), then A is a subsubtask of C (A should contribute to C).

You can test this by asking: does A really contribute to C, even if indirectly through B?

Example: 
<TODO>


If A contributes to B, and B contributes to C, and A contributes to C, then A is a subtask of B, and A could be a subtask of C.

If A doesn't contribute to C when B becomes irrelevant, then A should not be a subtask of C.



## Task workflows

### Planning

Observations:

1. It seems like planning a task/goal is also planning to work on the supergoal.
2. However, planning a supergoal, does not necessarily mean that all subgoals are planned.
3. So priorization is basically choosing the subgoal(s) that best achieve the goal.
4. And planning supergoals is less precise than planning subgoals.

For the example:

- Do 1h of exercise this week
  - Spend 1h in the gym
  - Do 1h of walking in the park
  - Do Yoga for 1 hour

So planning "Do 1h of exercise this week" is worse prioritized than "Do 1h of walking in the park."

Not entirely sure yet what this means in the design.

### Scheduling

I define scheduling as allocating time to do anything that works towards completing a goal. That makes it a threshold-sub-goal. (Do not work on anything else for x amount of time.) 

#### When can a goal be scheduled?

#### Unexpected events


### How can I do meta-planning well in the taskplanner? Continuous task-list? What would be a good flow?


#### Replanning

1. Clear all completed(is also unscheduled) items from the planned list
2. Unschedule all (really unscheduled) items
3. Unplan/resort a few tasks from the bottom of the planned list
4. Add all task and time-planning tasks from the list
5. Collect all tasks
6. Prioritize tasks by sorting them
7. Schedule tasks

#### Rescheduling

1. Items that were not completed: unschedule or Impossible them
2. Reprioritize them
3. Reschedule tasks for until next Replanning

#### Explanation

Note: scheduling is only a thing for a time-span. You can schedule a day, a week. But after a while, the schedule is ruined. What do you do? You create a new schedule, but some tasks are still scheduled, some are not. Do you reschedule everything? You need an end horizon for this maybe. How do you handle repeated items within the time span?

The planning view is a snapshot of what needs to be done. The topic view is a snapshot of how or why it needs to be done. The scheduling would be a when does it need to be done. The scheduling part is the most volatile view, then the planning view, then the topic view.
