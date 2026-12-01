import { V1_Task, V1_Topic } from "../Structure/V1_types";
import type { TaskID } from "../Structure/IDs.ts";

const findTopicByTopicIdV1R = (
  topics: V1_Topic[],
  topic_key: number
): V1_Topic | null => {
  // console.debug(topics);
  for (const topic of topics) {
    // console.debug(topic.id);
    if (topic.id === topic_key) {
      // console.debug('Fount it!');
      return topic;
    }
    const topic_res = findTopicByTopicIdV1R(topic.subtopics, topic_key);
    if (topic_res) {
      // console.debug('Bubble up');
      return topic_res;
    } 
  }
  return null;
};

const findTopicByTopicIdV1 = (topics: V1_Topic[], topic_key: number) => {
  return findTopicByTopicIdV1R(topics, topic_key);
};

const findSupertopicByTopicIdV1_r = (
  topic: V1_Topic,
  subtopicId: number
): V1_Topic | null => {
  // For every subtopic, see if it matches the id
  // otherwise, search through the subtopics of the subtopic
  for (const subtopic of topic.subtopics) {
    console.debug(subtopic.id);
    if (subtopic.id === subtopicId) {
      console.info("Found subtopic id in a topic");
      return topic;
    }
    const topic_res = topic.subtopics
      .map((t) => findSupertopicByTopicIdV1_r(t, subtopicId))
      .filter((s) => s);
    console.debug(topic_res);
    if (topic_res.length > 0) {
      console.debug("Bubble up"); 
      return topic_res[0];
    }
  }
  return null;
};
const findSupertopicByTopicIdV1 = (topics: V1_Topic[], subtopic_id: number) => {
  // Assumptions: ids are unique
  // For all root topics,
  const topic_res = topics
    .map((topic) => findSupertopicByTopicIdV1_r(topic, subtopic_id))
    .filter((s) => s);
  console.debug(topic_res);
  if (topic_res) {
    return topic_res[0];
  }
  return null;
};

const findSubtopicsByTopicIdV1 = (topics: V1_Topic[], topicId: number) => {
  const topic = findTopicByTopicIdV1(topics, topicId);
  if (topic === null) {
    throw new TypeError(`Topic with id ${topicId} does not exist.`);
  }
  return topic.subtopics;
};

const findTasksByTopicIdV1 = (tasks: V1_Task[], topicId: number) => {
  return tasks.filter((t) => t.topics.includes(topicId));
};

const findTaskByTaskIdV1 = (tasks: V1_Task[], taskId: number) => {
  return tasks.find((t) => t.id == taskId);
};

const findTopicsByTaskIdV1 = (
  tasks: V1_Task[],
  topics: V1_Topic[],
  taskId: number
): (V1_Topic | null)[] => {
  const task = findTaskByTaskIdV1(tasks, taskId);
  if (task === undefined) {
    throw new TypeError(`Task with id ${taskId} does not exist.`);
  }
  return task.topics.map((topicId) => findTopicByTopicIdV1(topics, topicId));
};

// Assumes a DAG; no cycle guard.
export const isTaskInSubTaskTrees: (
  tasks: V1_Task[],
  superTaskId: number,
  taskIds: number[],
) => boolean = (tasks, superTaskId, taskIds) => {
   // Question of: will putting any of taskIds inside targetSuperTaskId create a cycle?
   // is the same as: does any of the descendants from taskIds contain the targetSuperTaskId?
   const tasksById = new Map(tasks.map(task => [task.id, task]));
   // Queue of ids to check that will be inside the supertask
   const pendingIds = [...new Set(taskIds)];
   // Ids that have been queued already onces
   const visitedIds = new Set(pendingIds);
 
   while (pendingIds.length > 0) {
     // take an id from the queue
     const taskId = pendingIds.pop()!;
 
     // if the id that should be inside IS the superTask
     // there is a cycle!
     if (taskId === superTaskId) return true;
 
     
     for (const subTaskId of tasksById.get(taskId)?.subTaskIds ?? []) {
       // loop through the subtaskIds
       // don't queue it again
       if (visitedIds.has(subTaskId)) continue;
       // add the subtasks to list of already queued taskIds
       visitedIds.add(subTaskId);
       // and add it to the queued ids.
       pendingIds.push(subTaskId);
     }
   }
   return false;
};


// Keep the empty result stable between repeated task occurrences.
const EMPTY_PARENT_PATHS: string[] = [];

// Supply the complete task list so filtered and folded supertasks stay in paths.
const createParentTaskPathLookupV1 = (
  tasks: readonly V1_Task[]
): ((taskId: TaskID, fullPaths: boolean) => string[]) => {
  const parentsById = new Map<TaskID, { id: TaskID; name: string }[]>();
  tasks.forEach((task) => {
    const parent = { id: task.id as TaskID, name: task.name };
    new Set(task.subTaskIds || []).forEach((id) => {
      const childId = id as TaskID;
      const parents = parentsById.get(childId) || [];
      parentsById.set(childId, [...parents, parent]);
    });
  });

  const shortPathsById = new Map<TaskID, string[]>();
  parentsById.forEach((parents, id) => {
    shortPathsById.set(id, parents.map((parent) => parent.name));
  });

  // Calculate full paths only when requested, reusing shared ancestors and
  // repeated task rows for as long as the caller retains this lookup.
  // Assumes a DAG; cycles make cached paths depend on lookup order.
  const cachedPaths = new Map<TaskID, string[]>();
  // Example: grandparent A -> parent B -> { id: 44, name: "I'm a leaf!" }.
  // getPaths(44) returns ["grandparent A/parent B"], excluding the leaf task's name.
  // A task without supertasks returns [].
  const getPaths = (
    taskId: TaskID,
    ancestors: readonly TaskID[] = []
  ): string[] => {
    const cached = cachedPaths.get(taskId);
    if (cached !== undefined) return cached;
    const currentPath = [...ancestors, taskId];
    const paths = (parentsById.get(taskId) || []).flatMap((parent) => {
      // Stops cyclic traversal; does not validate relationships.
      if (currentPath.includes(parent.id)) return [];
      const prefixes = getPaths(parent.id, currentPath);
      return prefixes.length>0
        ? prefixes.map((prefix) => `${prefix}/${parent.name}`)
        : [parent.name];
    });
    const uniquePaths = [...new Set(paths)];
    cachedPaths.set(taskId, uniquePaths);
    return uniquePaths;
  };

  return (taskId: TaskID, fullPaths: boolean): string[] =>
    fullPaths
      ? getPaths(taskId)
      : shortPathsById.get(taskId) ?? EMPTY_PARENT_PATHS;
};


export { findTopicByTopicIdV1 };
export { findTopicByTopicIdV1R };
export { findSupertopicByTopicIdV1 };
export { findSubtopicsByTopicIdV1 };
export { findTasksByTopicIdV1 };
export { findTaskByTaskIdV1 };
export { findTopicsByTaskIdV1 };
export { createParentTaskPathLookupV1 }; 