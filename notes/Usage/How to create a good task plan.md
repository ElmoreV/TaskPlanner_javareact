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


