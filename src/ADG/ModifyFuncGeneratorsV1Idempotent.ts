import { V1_Task, V1_Topic } from "../Structure/V1_types.ts";
import {
  findTaskByTaskIdV1,
  findTopicByTopicIdV1,
  isTaskInSubTaskTrees,
} from "./FindItemsV1.ts";
import {
  addOrphanTasktoTaskListV1,
  deleteEntireTaskV1,
  generateEmptyTaskV1,
  insertTaskInstanceIntoTopicV1,
  removeTaskInstanceFromTopicV1,
  removeTaskInstanceFromTaskV1,
  insertTaskInstanceIntoTaskV1Idempotent,
} from "./ModifyTaskTopicAdgElementsV1.ts";

type TaskInstanceLocation =
  | { type: "task"; superTaskId: number }
  | { type: "topic"; topicId: number };

type TaskInstanceSource = TaskInstanceLocation | { type: "none" };

const moveTaskInstanceV1Pure = (
  tasks: V1_Task[],
  taskId: number,
  sourceLocation: TaskInstanceSource,
  targetLocation: TaskInstanceLocation,
  targetViewIndex: number | undefined,
  targetTaskId: number | undefined,
  insertAfterSubtask: boolean | undefined
): { newTasks: V1_Task[]; success: boolean } => {
  let newTasks = [...tasks];
  let moveAllowed = true;
  if (targetLocation.type === "task") {
    // Cycle prevention disabled; should check reachability from task to target.
    moveAllowed = !isTaskInSubTaskTrees(tasks, targetLocation.superTaskId, [
      taskId,
    ]);
  }
  if (!moveAllowed) {
    console.warn(
      `Move of task id ${taskId} to task with id ${targetLocation.type === "task" ? targetLocation.superTaskId : undefined} is not allowed: task already in target task subtree.`
    );
    return { newTasks: tasks, success: false };
  }

  // Removing from source location (task or topic)
  if (sourceLocation.type === "topic") {
    const sourceTask = newTasks.find((task) => task.id === taskId);
    if (
      sourceTask === undefined ||
      !sourceTask.topics.includes(sourceLocation.topicId)
    ) {
      console.warn(
        `Task ${taskId} is not in source topic ${sourceLocation.topicId}.`
      );
      return { newTasks: tasks, success: false };
    }
    newTasks = removeTaskInstanceFromTopicV1(
      newTasks,
      taskId,
      sourceLocation.topicId
    );
  } else if (sourceLocation.type === "task") {
    // TODO: check if task is in task
    newTasks = removeTaskInstanceFromTaskV1(
      newTasks,
      taskId,
      sourceLocation.superTaskId
    );
  } else if (sourceLocation.type === "none") {
    // Do nothing, it doesn't need to be 'removed'
  }
  // Adding to destination location (task or topic)
  if (targetLocation.type === "topic") {
    // If the task is already in the targetTopic, remove it
    const taskTopics = newTasks.find((task) => task.id == taskId);
    if (
      taskTopics !== undefined &&
      taskTopics.topics.includes(targetLocation.topicId)
    ) {
      console.info(
        `Task ${taskId} is already in topic ${targetLocation.topicId}`
      );

      newTasks = removeTaskInstanceFromTopicV1(
        newTasks,
        taskId,
        targetLocation.topicId
      );
    }
    newTasks = insertTaskInstanceIntoTopicV1(
      newTasks,
      taskId,
      targetLocation.topicId,
      targetViewIndex
    );
  } else if (targetLocation.type === "task") {
    // If task already in target supertask, remove it
    const superTask = newTasks.find(
      (task) => task.id === targetLocation.superTaskId
    );

    if (superTask === undefined) {
      console.warn(`Supertask ${targetLocation.superTaskId} does not exist`);
      return { newTasks: tasks, success: false };
    }
    if (superTask.subTaskIds && superTask.subTaskIds.includes(taskId)) {
      console.info(
        `Task ${taskId} is already in supertask ${targetLocation.superTaskId}`
      );
      newTasks = removeTaskInstanceFromTaskV1(
        newTasks,
        taskId,
        targetLocation.superTaskId
      );
    }
    // TODO: prevent a cycle to exist (task1<-task2<-task1<-task2<-...)

    if (superTask.subTaskIds === undefined) {
      superTask.subTaskIds = [];
    }

    newTasks = insertTaskInstanceIntoTaskV1Idempotent(
      newTasks,
      taskId,
      targetLocation.superTaskId,

      targetTaskId === undefined
        ? 0
        : superTask.subTaskIds.findIndex(
            (subTaskId) => subTaskId === targetTaskId
          ) + (insertAfterSubtask ? 1 : 0)
    );
  }
  return { newTasks: newTasks, success: true };
};
// Now need four functions
// Move from task in topic to subtask in task
// Move from task in subtask to subtask in other task
// Move from task in subtask to task in topic
// Move from task in topic to task in topic

const moveTasksV1Pure = (
  topics: V1_Topic[],
  tasks: V1_Task[],
  taskIds: number[],
  sourceTopicIds: (number | undefined)[],
  sourceSuperTaskIds: (number | undefined)[],
  targetTopicId: number | undefined | null,
  targetViewIndex: number | undefined | null,
  targetSuperTaskId: number | undefined | null,
  targetTaskId: number | undefined | null,
  insertAfterSubtask: boolean | undefined
): V1_Task[] => {
  // taskIds here is the id of the task
  // sourceTopicIds is the topic-object where the task came from
  // targetTopicId is the topic-object where the task is going to
  // const moveTasks = (taskIds, sourceTopicIds, targetTopicId, targetViewIndex) => {

  // Validation checks + defaults
  if (!Array.isArray(taskIds)) {
    taskIds = [taskIds];
  } else if (taskIds.length === 0) {
    return tasks;
  }

  // normalize all nulls to undefined
  if (targetTopicId === null) targetTopicId = undefined;
  if (targetViewIndex === null) targetViewIndex = undefined;
  if (targetSuperTaskId === null) targetSuperTaskId = undefined;
  if (targetTaskId === null) targetTaskId = undefined;

  if (!Array.isArray(sourceTopicIds)) {
    sourceTopicIds = [sourceTopicIds];
  }
  if (!Array.isArray(sourceSuperTaskIds)) {
    sourceSuperTaskIds = [sourceSuperTaskIds];
  }
  if (sourceSuperTaskIds.length != taskIds.length) {
    console.error(
      "The length of the taskIds and sourceSuperTaskIds should be the same"
    );
    return tasks; // return unchanged tasks
  }
  if (sourceTopicIds.length != taskIds.length) {
    console.error(
      "The length of the taskIds and sourceTopicIds should be the same"
    );
    return tasks;
  }
  // Atomic operations mutate task objects and their arrays.
  let newTasks = tasks.map((task) => ({
    ...task,
    topics: [...(task.topics ?? [])],
    topicViewIndices: [...(task.topicViewIndices ?? [])],
    subTaskIds: [...(task.subTaskIds ?? [])],
  }));
  let targetLocation: TaskInstanceLocation;
  if (targetTopicId !== undefined) {
    const targetTopic = findTopicByTopicIdV1(topics, targetTopicId);
    if (!targetTopic) {
      console.warn(`Target topic ${targetTopicId} does not exist.`);
      return tasks;
    }
    targetLocation = { type: "topic", topicId: targetTopicId };
  } else if (targetSuperTaskId !== undefined) {
    const targetTask = findTaskByTaskIdV1(tasks, targetSuperTaskId);
    if (!targetTask) {
      console.warn(`Target super task ${targetSuperTaskId} does not exist.`);
      return tasks;
    }
    targetLocation = { type: "task", superTaskId: targetSuperTaskId };
    const moveAllowed = !isTaskInSubTaskTrees(
      tasks,
      targetSuperTaskId,
      taskIds
    );
    if (!moveAllowed) {
      return tasks;
    }
  } else {
    console.warn(
      "Either targetSuperTaskId or targetTopicId needs to be specified."
    );
    return tasks;
  }

  // go through all 'operations' 1-by-1
  const indices = taskIds.map((_, idx) => idx);
  if (insertAfterSubtask) {
    // to preserve order of selected tasks when inserting after
    indices.reverse();
  }
  for (const idx of indices) {
    const taskId = taskIds[idx];
    let sourceLocation: TaskInstanceSource;
    if (sourceTopicIds[idx] !== undefined) {
      sourceLocation = { type: "topic", topicId: sourceTopicIds[idx] };
    } else if (sourceSuperTaskIds[idx] !== undefined) {
      sourceLocation = { type: "task", superTaskId: sourceSuperTaskIds[idx] };
    } else {
      sourceLocation = { type: "none" };
    }

    const result = moveTaskInstanceV1Pure(
      newTasks,
      taskId,
      sourceLocation,
      targetLocation,
      targetViewIndex,
      targetTaskId,
      insertAfterSubtask
    );
    if (!result.success) {
      return tasks; //abort
    }
    newTasks = result.newTasks;
  }
  return newTasks;
};

const duplicateTaskV1Pure = (
  topics: V1_Topic[],
  tasks: V1_Task[],
  taskIds: number[], // to be duplicated
  targetTopicId: number | undefined | null, // topic id of task on which is dropped
  targetViewIndex: number | undefined | null, // topic id view index on which is dropped, default = 1
  targetSuperTaskId: number | undefined | null, // supertask in which this task is currently viewed, only used when topicId is undefined
  targetTaskId: number | undefined | null, // the id of this task
  addTaskAfter: boolean | undefined
) => {
  // Validation checks + defaults
  // Convert single items to a list
  if (!Array.isArray(taskIds)) {
    taskIds = [taskIds];
  } else if (taskIds.length === 0) {
    return tasks;
  }
  if (targetViewIndex === undefined || targetViewIndex === null) {
    targetViewIndex = 1;
  }
  if (targetTopicId == null && targetSuperTaskId == null) {
    console.warn(
      "Either a target topic or a target supertask needs to be given"
    );
    return tasks;
  }
  let targetTopic;
  let targetSuperTask: V1_Task | undefined;
  if (targetTopicId != null) {
    targetTopic = findTopicByTopicIdV1(topics, targetTopicId);
    if (!targetTopic) {
      console.warn(`Target topic ${targetTopicId} does not exist.`);
      return tasks;
    }
  } else if (targetSuperTaskId != null) {
    targetSuperTask = findTaskByTaskIdV1(tasks, targetSuperTaskId);
    if (!targetSuperTask) {
      console.warn(`Target super task ${targetSuperTaskId} does not exist.`);
      return tasks;
    }
    if (
      targetTaskId != null &&
      !targetSuperTask.subTaskIds?.includes(targetTaskId)
    ) {
      console.warn(
        `Target task ${targetTaskId} is not a subtask of target supertask ${targetSuperTaskId}.`
      );
      return tasks;
    }
    const duplicationAllowed = !isTaskInSubTaskTrees(
      tasks,
      targetSuperTaskId,
      taskIds
    );
    if (!duplicationAllowed) {
      console.warn(
        `Duplication of ${taskIds} into ${targetSuperTaskId} would cause a cycle. Preventing duplication.`
      );
      return tasks;
    }
  }

  // Copy tasks, semi-deep
  let newTasks = tasks.map((task) => ({
    ...task,
    topics: [...(task.topics ?? [])],
    topicViewIndices: [...(task.topicViewIndices ?? [])],
    subTaskIds: [...(task.subTaskIds ?? [])],
  }));
  // To keep, when selected A,B,C, the order the same when it is dropped
  const orderedTaskIds = addTaskAfter ? [...taskIds].reverse() : [...taskIds];
  orderedTaskIds.forEach((taskId) => {
    // target task could be in the dropped tasks list
    if (taskId === targetTaskId) {
      return; // do not handle targetTaskId
    }

    const taskToDuplicate = newTasks.find((task) => task.id == taskId);
    if (!taskToDuplicate) {
      console.warn(`Task ${taskId} does not exist`);
      return tasks;
    }
    if (targetTopicId != null) {
      if (taskToDuplicate.topics.includes(targetTopicId)) {
        console.info(
          `Task ${taskToDuplicate.id} is already in topic ${targetTopicId}`
        );
        return tasks;
      }
      newTasks = insertTaskInstanceIntoTopicV1(
        newTasks,
        taskId,
        targetTopicId,
        targetViewIndex
      );
    } else if (targetSuperTaskId != null) {
      targetSuperTask = findTaskByTaskIdV1(newTasks, targetSuperTaskId);
      // Cycle prevention disabled for this added relationship too.
      const moveAllowed = !isTaskInSubTaskTrees(newTasks, targetSuperTaskId, [
        taskId,
      ]);
      if (!moveAllowed) {
        console.warn(
          `Move of task id ${taskId} to task with id ${targetSuperTaskId} is not allowed: task already in target task subtree.`
        );
        return tasks;
      }

      if (
        targetSuperTask &&
        targetSuperTask.subTaskIds &&
        targetSuperTask.subTaskIds.includes(taskId)
      ) {
        console.info(
          `Task ${taskId} is already in supertask ${targetSuperTaskId}`
        );
        newTasks = removeTaskInstanceFromTaskV1(
          newTasks,
          taskId,
          targetSuperTaskId
        );
      }
      if (targetTaskId != null) {
        let targetTaskViewIndex = targetSuperTask?.subTaskIds.findIndex(
          (x) => x === targetTaskId
        );
        if (targetTaskViewIndex !== undefined && addTaskAfter) {
          targetTaskViewIndex += 1;
        }
        // add above/below (addTaskAfter) targeted task
        newTasks = insertTaskInstanceIntoTaskV1Idempotent(
          newTasks,
          taskId,
          targetSuperTaskId,
          targetTaskViewIndex
        );
      } else {
        // add at the top
        newTasks = insertTaskInstanceIntoTaskV1Idempotent(
          newTasks,
          taskId,
          targetSuperTaskId,
          undefined
        );
      }
    } else {
      console.warn("No target topic or supertask specified");
      return tasks;
    }
  });
  return newTasks;
};

const addNewSubtaskV1Pure = (tasks: V1_Task[], superTaskId: number) => {
  let newTasks = [...tasks];
  // Check if supertask belonging to superTaskId exists
  // Generate new (sub)task
  // insert it into (super)task
  const superTask = findTaskByTaskIdV1(tasks, superTaskId);
  if (!superTask) {
    return tasks;
  }
  if (superTask.subTaskIds == undefined) {
    superTask.subTaskIds = [];
  }
  const newSubTask = generateEmptyTaskV1(newTasks);
  newTasks = addOrphanTasktoTaskListV1(newTasks, newSubTask);

  newTasks = insertTaskInstanceIntoTaskV1Idempotent(
    newTasks,
    newSubTask.id,
    superTaskId,
    0
  );
  return newTasks;
};

const deleteTaskV1Pure = (tasks: V1_Task[], id: number) => {
  const newTasks = deleteEntireTaskV1(tasks, id);
  return newTasks;
};

const setTaskTopicV1Pure = (
  topics: V1_Topic[],
  tasks: V1_Task[],
  taskId: number,
  topicId: number,
  assigned: boolean
): V1_Task[] => {
  const task = findTaskByTaskIdV1(tasks, taskId);
  if (!task || !findTopicByTopicIdV1(topics, topicId)) return tasks;
  if (task.topics.includes(topicId) === assigned) return tasks;

  // Atomic operations mutate task objects and membership arrays.
  const tasksCopy = tasks.map((entry) => ({
    ...entry,
    topics: [...entry.topics],
    topicViewIndices: [...entry.topicViewIndices],
  }));

  return assigned
    ? insertTaskInstanceIntoTopicV1(tasksCopy, taskId, topicId, 1)
    : removeTaskInstanceFromTopicV1(tasksCopy, taskId, topicId);
};

const removeSubtaskV1Pure = (
  tasks: V1_Task[],
  taskId: number,
  superTaskId: number
): V1_Task[] => {
  const superTask = findTaskByTaskIdV1(tasks, superTaskId);
  if (!superTask?.subTaskIds?.includes(taskId)) return tasks;

  // The atomic removal mutates the supertask's subTaskIds.
  const tasksCopy = tasks.map((task) =>
    task === superTask ? { ...task, subTaskIds: [...task.subTaskIds] } : task
  );
  return removeTaskInstanceFromTaskV1(tasksCopy, taskId, superTaskId);
};

export { deleteTaskV1Pure };
export { duplicateTaskV1Pure };
export { moveTasksV1Pure };
export { addNewSubtaskV1Pure };
export { setTaskTopicV1Pure };
export { removeSubtaskV1Pure };
