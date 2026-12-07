/*
The elementary functions
*/
import { TagTasksMap, Task, TaskMap } from "../Structure/V2_types.ts";
import { FinishedState } from "../Structure/TaskInterfaces.tsx";
import { getFreeTaskIdV2 } from "../Tags/TagHelperV2.ts";

// I have the feeling that there are a couple of atomic tasks:
// 1. Add a task
// 2. Delete a task (and it's connections to other tasks and tags)
// 3. Add a tag
// 4. Delete a tag (and it's connections to other tasks and tags)
// 5. Link a task and a tag (task inside tag or tag inside task)
// 6. Remove a link between task and tag
// 7. Link two tasks (one is parent, one is child)
// 8. Remove a link between tasks
// 9. Link two tags (one is parent, one is child).
// 10. Remove a link between two tags

// We can make more complex operations on top of this:
// Add a subtag = 5 + 7
// Add a subtask = 1 + 6
// Move a task from tag-to-tag = 10 + 9

const generateEmptyTaskV2 = (tasks: TaskMap) => {
  const newId = getFreeTaskIdV2(tasks);
  console.debug(`Generate empty task ${newId}`);
  const newTask: Task = {
    id: newId,
    name: `New Task ${newId}!`,
    finishStatus: FinishedState.NotFinished,
    scheduled: false,
    repeated: false,
    unfolded: false,
    childTaskIds: [],
    parentTaskIds: [],
    dueTime: undefined,
    transitiveDueTime: undefined,
    lastFinished: undefined,
  };
  return newTask;
};

// Assumes taskId is not yet in the TaskMap
// otherwise it will overwrite the existing task
const addOrphanTasktoTaskListV2 = (taskMap: TaskMap, task: Task) => {
  console.info(`Add task with id ${task.id} to tasks`);
  const newTaskMap = { ...taskMap };
  newTaskMap[task.id] = task;
  return newTaskMap;
};

// Insert an existig task (even with no instances) into the tag
// Does not check if task already exsists
// Does not check if tag exists
// Assumes there is only one instance of a task in every topic
// Returns a shallow copy with the changed tasks
const insertTaskInstanceIntoTagV2 = (
  tagTaskMap: TagTasksMap,
  taskId: number,
  tagId: number,
  tagOrderIndex?: number
) => {
  console.info(
    `Insert task instance with task.id: ${taskId} into topic with id: ${tagId} at view index ${tagOrderIndex}`
  );

  if (tagOrderIndex === undefined) {
    tagOrderIndex = 0;
  }
  const newTagTaskMap = { ...tagTaskMap };
  const tasksInTag = newTagTaskMap[tagId];
  // Insert the task at the right position
  tasksInTag.splice(tagOrderIndex, 0, taskId);
  return newTagTaskMap;
};

// Insert an existig subTask (even with no instances) into the current task (as supertask)
// Does not check if subtask already exsists
// Does not check if supertask exists
// Assumes task ids are unique
// Returns a shallow copy with the changed tasks
const insertTaskInstanceIntoTaskV2 = (
  taskMap: TaskMap,
  subTaskId: number,
  superTaskId: number
) => {
  console.info(
    `Insert task instance with task.id: ${subTaskId} into (super)task with id: ${superTaskId}`
  );
  const newTaskMap = { ...taskMap };
  const superTask = newTaskMap[superTaskId];
  const subTask = newTaskMap[subTaskId];
  // Note: push will always add element at the end
  superTask.childTaskIds.push(subTaskId);
  subTask.parentTaskIds.push(superTaskId);
  return newTaskMap;
};

// Assumes the task exists is in the tag
// Assumes tha taskId exists in the tasks
const removeTaskInstanceFromTagV2 = (
  tagTaskMap: TagTasksMap,
  taskId: number,
  tagId: number
) => {
  console.info(
    `Removing task instance with task.id: ${taskId} from topic with id: ${tagId}`
  );
  const newTagTaskMap = { ...tagTaskMap };
  const taskIdList = newTagTaskMap[tagId];
  const newTaskIdList = taskIdList.filter((taskId) => taskId !== taskId);
  newTagTaskMap[tagId] = newTaskIdList;
  return newTagTaskMap;
};

// Assumes tha taskId exists in the tasks
const removeTaskInstanceFromTaskV2 = (
  taskMap: TaskMap,
  taskId: number,
  superTaskId: number
) => {
  console.debug(
    `Removing task instance with task.id: ${taskId} from task with id: ${superTaskId}`
  );
  const newTaskMap = { ...taskMap };
  const superTask = newTaskMap[superTaskId];
  const subTask = newTaskMap[taskId];
  superTask.childTaskIds = superTask.childTaskIds.filter(
    (childTaskId) => childTaskId !== taskId
  );
  subTask.parentTaskIds = subTask.parentTaskIds.filter(
    (parentTaskId) => parentTaskId !== superTaskId
  );
  return newTaskMap;
};

// Pretty much no assumptions.
const deleteEntireTaskV2 = (
  taskMap: TaskMap,
  tagTasksMap: TagTasksMap,
  taskId: number
) => {
  const newTaskMap = { ...taskMap };
  const taskToDelete = newTaskMap[taskId];
  // Remove this id from child tasks and parent tasks
  taskToDelete.childTaskIds.forEach((childTaskId) => {
    const childTask = newTaskMap[childTaskId];
    childTask.parentTaskIds = childTask.parentTaskIds.filter(
      (parentTaskId) => parentTaskId !== taskId
    );
  });
  taskToDelete.parentTaskIds.forEach((parentTaskId) => {
    const parentTask = newTaskMap[parentTaskId];
    parentTask.childTaskIds = parentTask.childTaskIds.filter(
      (childTaskId) => childTaskId !== taskId
    );
  });
  // Remove the task from the taskMap
  delete newTaskMap[taskId];

  // Remove this id from the tagTaskMap
  const newTagTasksMap = { ...tagTasksMap };
  Object.entries(newTagTasksMap).forEach(([tagId, taskIds]) => {
    const newTaskIds = taskIds.filter((curTaskId) => curTaskId !== taskId);
    newTagTasksMap[tagId] = newTaskIds;
  });
  return { newTaskMap, newTagTasksMap };
};

export { generateEmptyTaskV2 };
export { addOrphanTasktoTaskListV2 };
export { insertTaskInstanceIntoTagV2 };
export { removeTaskInstanceFromTagV2 };
export { insertTaskInstanceIntoTaskV2 };
export { removeTaskInstanceFromTaskV2 };
export { deleteEntireTaskV2 };
