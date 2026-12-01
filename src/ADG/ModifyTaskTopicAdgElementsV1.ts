/*
The elementary functions
*/
import { V1_Task } from "../Structure/V1_types.ts";
import { FinishedState } from "../Structure/TaskInterfaces.tsx";
import { getFreeTaskIdV1 } from "../Topics/TopicHelperV1.ts";

const generateEmptyTaskV1 = (tasks: V1_Task[]): V1_Task => {
  const newId = getFreeTaskIdV1(tasks);
  console.debug(`Generate empty task ${newId}`);
  const newTask = {
    name: `New Task ${newId}!`,
    id: newId,
    topics: [],
    topicViewIndices: [],
    subTaskIds: [],
    completed: false,
    finishStatus: FinishedState.NotFinished,
    thisWeek: false,
    repeated: false,
    scheduled: false,
    weekOrderIndex: 0,
    unfolded: false,
    dueTime: undefined,
    transitiveDueTime: undefined,
    lastFinished: undefined,
  };
  return newTask;
};

const addOrphanTasktoTaskListV1 = (tasks: V1_Task[], task: V1_Task) => {
  console.info(`Add task with id ${task.id} to tasks`);
  const newTasks = [...tasks];
  newTasks.push(task);
  return newTasks;
};

// Insert an existig task (even with no instances) into the topic
// Does not check if task already exsists
// Does not check if topic exists
// Does not check if the task is well-shaped (same length taskIds as topicViewIndices)
// Assumes there is only one instance of a task in every topic
// Returns a shallow copy with the changed tasks
const insertTaskInstanceIntoTopicV1 = (
  tasks: V1_Task[],
  taskId: number,
  topicId: number,
  topicViewIndex?: number
) => {
  console.info(
    `Insert task instance with task.id: ${taskId} into topic with id: ${topicId} at view index ${topicViewIndex}`
  );

  if (topicViewIndex === undefined) {
    topicViewIndex = 0;
  }
  const newTasks = [...tasks];
  // Find all tasks that are in the topic
  const tasksInTopic = newTasks.filter((task) => task.topics.includes(topicId));
  const thisTask = newTasks.find((task) => task.id === taskId)!;
  //Shift up all tasks at or above the topicOrderIndex
  tasksInTopic.forEach((taskInTopic) => {
    const topicIdx = taskInTopic.topics.findIndex(
      (taskTopicId) => topicId == taskTopicId
    );
    if (taskInTopic.topicViewIndices[topicIdx] >= topicViewIndex) {
      taskInTopic.topicViewIndices[topicIdx] =
        taskInTopic.topicViewIndices[topicIdx] + 1;
    }
  });
  // Add topicId and topicViewIndex
  thisTask.topics.push(topicId);
  thisTask.topicViewIndices.push(topicViewIndex);
  return newTasks;
};

// Insert an existig subTask (even with no instances) into the current task (as supertask)
// Does not check if subtask already exsists
// Does not check if supertask exists
// Assumes task ids are unique
// Returns a shallow copy with the changed tasks
// Caller must preserve the DAG; no cycle check here.
const insertTaskInstanceIntoTaskV1 = (
  tasks: V1_Task[],
  subTaskId: number,
  superTaskId: number
) => {
  console.info(
    `Insert task instance with task.id: ${subTaskId} into (super)task with id: ${superTaskId}`
  );
  const newTasks = [...tasks];
  const superTask = newTasks.find((task) => task.id == superTaskId);
  superTask?.subTaskIds.unshift(subTaskId);
  return newTasks;
};

// Insert an existig subTask (even with no instances) into the current task (as supertask)
// Does not check if subtask already exsists
// Does not check if supertask exists
// Assumes task ids are unique
// Returns a shallow copy with the changed tasks
// Caller must preserve the DAG; no cycle check here.
const insertTaskInstanceIntoTaskV1Idempotent = (
  tasks: V1_Task[],
  subTaskId: number,
  superTaskId: number,
  superTaskViewIndex: number | undefined
) => {
  console.info(
    `Insert task instance with task.id: ${subTaskId} into (super)task with id: ${superTaskId}`
  );
  const superTask = tasks.find((task) => task.id == superTaskId);
  if (superTask === undefined) {
    console.warn(`Supertask ${superTaskId} does not exist`);
    return tasks;
  }
  if (superTaskViewIndex === undefined) {
    superTaskViewIndex = 0;
  }
  return tasks.map((task) => {
    if (task.id === superTaskId) {
      const effectiveSuperTaskViewIndex = Math.max(
        Math.min(superTaskViewIndex, task.subTaskIds.length),
        0
      );
      return {
        ...task,
        subTaskIds: [
          ...task.subTaskIds.slice(0, effectiveSuperTaskViewIndex),
          subTaskId,
          ...task.subTaskIds.slice(effectiveSuperTaskViewIndex),
        ],
      };
    }
    return task;
  });
};

// Assumes the viewIndices of all tasks exists
// Assumes the task is in the topic
// Assumes tha taskId exists in the tasks
// Assumes the topicViewIndices are all positive (and more assumptions)
//
const removeTaskInstanceFromTopicV1 = (
  tasks: V1_Task[],
  taskId: number,
  topicId: number
) => {
  console.info(
    `Removing task instance with task.id: ${taskId} from topic with id: ${topicId}`
  );

  const newTasks = [...tasks];
  const tasksInTopic = newTasks.filter((task) => task.topics.includes(topicId));
  const thisTask = newTasks.find((task) => task.id === taskId)!;
  const topicIdIdx = thisTask.topics.findIndex(
    (taskTopicId) => taskTopicId === topicId
  );
  const topicViewIndex = thisTask.topicViewIndices[topicIdIdx];

  //Shift down all tasks at or above the topicOrderIndex
  tasksInTopic.forEach((taskInTopic) => {
    const topicIdx = taskInTopic.topics.findIndex(
      (taskTopicId) => topicId === taskTopicId
    );
    if (taskInTopic.topicViewIndices[topicIdx] > topicViewIndex) {
      taskInTopic.topicViewIndices[topicIdx] -= 1;
    }
  });
  // Remove topicId and topicViewIndex
  thisTask.topics.splice(topicIdIdx, 1);
  thisTask.topicViewIndices.splice(topicIdIdx, 1);
  return newTasks;
};

// Assumes tha taskId exists in the tasks
// Assumes that the superTaskId exists in the tasks
const removeTaskInstanceFromTaskV1 = (
  tasks: V1_Task[],
  taskId: number,
  superTaskId: number
) => {
  console.debug(
    `Removing task instance with task.id: ${taskId} from task with id: ${superTaskId}`
  );

  const newTasks = [...tasks];
  const superTask = newTasks.find((task) => task.id === superTaskId)!;
  // let subTask = newTasks.find((task) => (task.id === taskId))
  const subTaskIdIdx = superTask.subTaskIds.findIndex(
    (subTaskId) => subTaskId === taskId
  );
  if (subTaskIdIdx === -1) {
    console.error(`Task ${taskId} is not a subtask of task ${superTaskId}.`);
    return tasks;
  }

  // Remove subTask
  superTask.subTaskIds.splice(subTaskIdIdx, 1);
  return newTasks;
};

// Pretty much no assumptions.
const deleteEntireTaskV1 = (tasks: V1_Task[], taskId: number) => {
  let newTasks = [...tasks];
  newTasks = newTasks.filter((task) => task.id !== taskId);
  // Remove this id from subtasks
  newTasks = newTasks.map((task) => {
    return {
      ...task,
      subTaskIds: task.subTaskIds
        ? task.subTaskIds.filter((st) => st !== taskId)
        : [],
    };
  });

  return newTasks;
};

export { generateEmptyTaskV1 };
export { addOrphanTasktoTaskListV1 };
export { insertTaskInstanceIntoTopicV1 };
export { removeTaskInstanceFromTopicV1 };
export { insertTaskInstanceIntoTaskV1 };
export { insertTaskInstanceIntoTaskV1Idempotent };
export { removeTaskInstanceFromTaskV1 };
export { deleteEntireTaskV1 };
