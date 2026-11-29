 Every goal *g* can have a supergoal $S$, where completing goal *g* will complete the conditions needed to satisfy *S*. Goal *g* can be called a subgoal of $S$.

A goal *g* is called a subgoal of *S*, when *S* is a supergoal of *g*.

A supergoal forms the purpose, the why of a goal. The subgoal shows a possible implementation or task to complete the goal. The idea is that if the supergoal is divided entirely in a set of subgoals, the completion of all subgoals will lead to the supergoals completion.
This is not true when there are multiple paths to completion.


It can be easily misused to allow goals and actions to be intermixed.

It would need to be called subgoals and subprocesses/actions.

||Supertask|Subtask(s)|
|-|-|-|
||Gives purpose|Implementation|
||The End|The means|
||Epic|User story|
||User story|Tasks|
|Value|Generates value|Might not generate value|
|Production|Product|Process|


## Relations between tasks

### Dependencies (internal + external)

- Direct dependency, cannot do one without the first having happened (by protocol or causally)
- Correlation (one will complete easier when the other has been done, e.g. automating one part)
- Anticorrelation (if one is completed, the other one is less important/unnecessary)
- Mutually exclusive (if one will be done, the other one will be impossible (some contrained resource, like money, time, etc.)


#### Internal

Internal dependencies: tasks are dependent on each before they are ready to start.

The dependencies I know of are:

- Branching paths: doing one path might make the other path unrewarded work
	+ To get a girlfriend, you either
		* go outside and find a girlfriend
		* go online and find an online girlfriend
- Causal dependencies: completing one task is necessary for the other task
	+ You first need to go outside to hug a tree
- Diminishing returns: doing the other task first would be more efficient (organizing/planning/automation)
	+ Automating task planning, would reduce the time spent planning tasks, but you need to first develop the task planning
- Informational dependencies: one task might be irrelevant if the other task is done
	+ If I understand how to make a wheel, I don't need to reinvent it
- 

Async tasks:

- Task 2 cannot be started when Task 1 is not finished (Singleton resource from task 1)
- Task 2 cannot be finished until Task 1 is finished (Resource from task 1 dependent)
- Task 2 cannot be started when Task 1 is not started (Resource from task 1 dependent.)
- Task 2 cannot be finished when Task 1 is not started. (Must not reach target tasks)

- Also a way of asynchronous tasking will make the dependence weirder (partial task frees up another task.)




#### External

External dependencies: tasks are dependent on resources (physical, digital or informational) of another person until they are ready to start.


### Progression (how to measure)

In Taskplanner: the only way to measure the progression of a goal, is through subgoals/tasks


