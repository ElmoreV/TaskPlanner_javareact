If I move a task within a topic, the order should change, but the topic shouldn't

If I move a task to another topic, the order of the tasks in hte old topic might change, and the order of the tasks in the new topic might change, and the task that is moved will probably also have a new order within that topic.

This is hard in local and global ordering.

Moving a topic keeps the ordering of the tasks within constant, this is hard with global ordering, but easy with local ordering.


## Timing, what would the lowest set of instructions be to get the most amount of reliability?

Assumptions: the units of time that people care about are
- Day
- Month (is not always 30 days)
- Week
- Year
- Day of week (business days vs weekends)

People do not care about
- Hour, minute, second

I want to have a system that can handle all of the schedules.
Each scheduling event is a set of days given some offset. 

It might be:

- Every x days (tasks that do not remove everything that is generated)
- x days after last completion (maintenance tasks that remove everything that is generated)
- Every x days, which doubles?
- Completely custom schedule (with memorization tasks)

But yeah, it's not just a set of dates. It's a set of dates with some conditions.

It needs to be able to do lot's of different schedules based on all different combinations.
But also needs to be consistent?

In this case, there is also a difference between automatic task execution and manual (fallible) task execution.

Maybe just start with the easy ones:
- Every x days
- x days after last completion

### Deadlines/due dates

They should propagate to the higher level tasks in the tree view
(supergoal needs to be tended to in min(dueDate of all subgoals))

It seems like we almost need to compile some tree variables from the system.

Calculations:

- Transient due dates
- Transient relevance/impossibility.

Maybe when a task itself (or a topic) doesn't match a filter, then make it a minimal layout, and make the relevant tasks big.

