import { V1_Task, V1_Topic } from "../Structure/V1_types";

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
export const isTaskInSubTaskTree: (
  tasks: V1_Task[],
  rootTaskId: number,
  taskIdToSearch: number
) => boolean = (tasks, rootTaskId, taskIdToSearch) => {
  if (rootTaskId === taskIdToSearch) {
    return true;
  }
  const rootTask = findTaskByTaskIdV1(tasks, rootTaskId);
  if (rootTask === undefined) {
    console.warn(
      `Searched for task with id ${rootTaskId} but could not find it.`
    );
    return false;
  }
  if (rootTask.subTaskIds === undefined) {
    console.warn(`the task ${rootTaskId} has no subTaskIds`);
    return false;
  } else if (rootTask.subTaskIds.includes(taskIdToSearch)) {
    return true;
  } else {
    return rootTask.subTaskIds
      .map((st) => isTaskInSubTaskTree(tasks, st, taskIdToSearch))
      .reduce((acc, curr) => (curr ? acc || curr : acc), false);
  }
};

export { findTopicByTopicIdV1 };
export { findTopicByTopicIdV1R };
export { findSupertopicByTopicIdV1 };
export { findSubtopicsByTopicIdV1 };
export { findTasksByTopicIdV1 };
export { findTaskByTaskIdV1 };
export { findTopicsByTaskIdV1 };
