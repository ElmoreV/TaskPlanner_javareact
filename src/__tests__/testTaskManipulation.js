import structuredClone from "@ungap/structured-clone";
import { getDeleteTopic, getMoveTasks } from "../ADG/ModifyFuncGeneratorsV1";
import { removeTaskInstanceFromTaskV1 } from "../ADG/ModifyTaskTopicAdgElementsV1";

//1. Prepare a tasks/topics example
const tasks = [
  {
    name: "Fiets repareren",
    id: 0,
    topics: [12],
    topicViewIndices: [1],
    subTaskIds: [],
    completed: true,
    thisWeek: false,
  },
  {
    name: "Outer Wilds",
    id: 1,
    topics: [21, 1],
    topicViewIndices: [1, 1],
    subTaskIds: [],
    completed: false,
    thisWeek: false,
  },
  {
    name: "Badkamer",
    id: 2,
    topics: [1],
    topicViewIndices: [2],
    subTaskIds: [],
    completed: true,
    thisWeek: false,
  },
  {
    name: "Backup opruimen",
    id: 5,
    topics: [1],
    topicViewIndices: [3],
    subTaskIds: [],
    completed: false,
    thisWeek: false,
  },
];
console.log(`Node Version: ${process.version}`);
let newTasks = structuredClone(tasks);
const setTasks = (newTasksToSet) => {
  newTasks = newTasksToSet;
};

const topics = [
  {
    name: "Onderhoud",
    id: 1,
    unfolded: false,
    subtopics: [
      { name: "Vervangen", id: 11, unfolded: false, subtopics: [] },
      { name: "Repareren", id: 12, unfolded: false, subtopics: [] },
    ],
  },
  {
    name: "Ontspanning",
    id: 2,
    unfolded: false,
    subtopics: [{ name: "Gamen", id: 21, unfolded: false, subtopics: [] }],
  },
];
let newTopics = structuredClone(topics);
const setTopics = (newTopicsToSet) => {
  newTopics = newTopicsToSet;
};
const setAppData = ({ topics, tasks }) => {
  setTopics(topics);
  setTasks(tasks);
};

it("deleteTopic_invalid_topic_id", () => {
  //Arrange
  const freshTasks = structuredClone(tasks);
  const freshTopics = structuredClone(topics);
  newTasks = structuredClone(tasks);
  newTopics = structuredClone(topics);
  const invalidId = 240;
  //Act
  getDeleteTopic(
    setAppData,
    { topics: freshTopics, tasks: freshTasks },
    invalidId
  )();
  expect(newTopics).toEqual(topics);
  expect(newTasks).toEqual(tasks);
});

//2. Call different functions
it("deleteTopic_happy_path", () => {
  //Arrange
  const freshTasks = structuredClone(tasks);
  const freshTopics = structuredClone(topics);
  newTasks = structuredClone(tasks);
  newTopics = structuredClone(topics);
  const validId = 1;
  //Act
  getDeleteTopic(
    setAppData,
    { topics: freshTopics, tasks: freshTasks },
    validId
  )();
  //Assert
  expect(newTopics).toEqual([
    {
      name: "Ontspanning",
      id: 2,
      unfolded: false,
      subtopics: [{ name: "Gamen", id: 21, unfolded: false, subtopics: [] }],
    },
  ]);
  expect(newTasks).toEqual([
    { ...tasks[0], topics: [], topicViewIndices: [] },
    {
      name: "Outer Wilds",
      id: 1,
      topics: [21],
      topicViewIndices: [1],
      subTaskIds: [],
      completed: false,
      thisWeek: false,
    },
    { ...tasks[2], topics: [], topicViewIndices: [] },
    { ...tasks[3], topics: [], topicViewIndices: [] },
  ]);
});

const makeTask = (id, properties = {}) => ({
  id,
  name: `Task ${id}`,
  topics: [],
  topicViewIndices: [],
  subTaskIds: [],
  ...properties,
});

it("keeps orphan records and shared subtasks when deleting topics", () => {
  const appData = {
    topics: [
      { id: 10, subtopics: [{ id: 11, subtopics: [] }] },
      { id: 20, subtopics: [] },
      { id: 30, subtopics: [] },
    ],
    tasks: [
      makeTask(0, { subTaskIds: [3] }),
      makeTask(1, {
        topics: [10, 11],
        topicViewIndices: [1, 1],
        subTaskIds: [2],
        repeated: true,
      }),
      makeTask(2),
      makeTask(3),
      makeTask(4, {
        topics: [30, 11],
        topicViewIndices: [7, 2],
        subTaskIds: [2],
      }),
    ],
  };
  let result;

  getDeleteTopic(
    (next) => {
      result = next;
    },
    appData,
    10
  )();

  const expectedTasks = [
    makeTask(0, { subTaskIds: [3] }),
    makeTask(1, { subTaskIds: [2], repeated: true }),
    makeTask(2),
    makeTask(3),
    makeTask(4, {
      topics: [30],
      topicViewIndices: [7],
      subTaskIds: [2],
    }),
  ];
  expect(result.tasks).toEqual(expectedTasks);
  expect(result.topics.map((topic) => topic.id)).toEqual([20, 30]);

  getDeleteTopic(
    (next) => {
      result = next;
    },
    result,
    20
  )();

  expect(result.tasks).toEqual(expectedTasks);
  expect(result.topics.map((topic) => topic.id)).toEqual([30]);
});

it("reports a missing subtask relationship without removing a sibling", () => {
  const sourceTasks = [
    makeTask(1, { subTaskIds: [2, 3] }),
    makeTask(2),
    makeTask(3),
  ];
  const error = jest.spyOn(console, "error").mockImplementation(() => {});

  try {
    const once = removeTaskInstanceFromTaskV1(sourceTasks, 2, 1);
    const twice = removeTaskInstanceFromTaskV1(once, 2, 1);

    expect(twice.find((task) => task.id === 1).subTaskIds).toEqual([3]);
    expect(error).toHaveBeenCalledWith("Task 2 is not a subtask of task 1.");
  } finally {
    error.mockRestore();
  }
});

it("removes both distinct source relationships for a shared selected task", () => {
  const sourceTasks = [
    makeTask(1, { subTaskIds: [2, 3] }),
    makeTask(2),
    makeTask(3),
    makeTask(4, { subTaskIds: [2, 5] }),
    makeTask(5),
  ];
  let result;

  getMoveTasks([{ id: 20, subtopics: [] }], sourceTasks, (next) => {
    result = next;
  })([2, 2], [undefined, null], [1, 4], 20, 1, null);

  expect(result.find((task) => task.id === 1).subTaskIds).toEqual([3]);
  expect(result.find((task) => task.id === 4).subTaskIds).toEqual([5]);
  expect(result.find((task) => task.id === 2)).toMatchObject({
    topics: [20],
    topicViewIndices: [1],
  });
});

import { getAddSubtopic } from "../ADG/ModifyFuncGeneratorsV1";

it("addSubtopic_good", () => {
  //Arrange
  const freshTopics = structuredClone(topics);
  newTopics = structuredClone(topics);
  //Act

  getAddSubtopic(setTopics, freshTopics, freshTopics[0])();
  expect(newTopics).toEqual([
    {
      name: "Onderhoud",
      id: 1,
      unfolded: false,
      subtopics: [
        { name: "New Topic 22", id: 22, unfolded: true, subtopics: [] },
        { name: "Vervangen", id: 11, unfolded: false, subtopics: [] },
        { name: "Repareren", id: 12, unfolded: false, subtopics: [] },
      ],
    },
    {
      name: "Ontspanning",
      id: 2,
      unfolded: false,
      subtopics: [{ name: "Gamen", id: 21, unfolded: false, subtopics: [] }],
    },
  ]);
});

it("addSubtopic_invalidSupertopic", () => {
  //Arrange
  const freshTopics = structuredClone(topics);
  newTopics = structuredClone(topics);
  //Act

  getAddSubtopic(setTopics, freshTopics, {})();
  expect(newTopics).toEqual([
    {
      name: "Onderhoud",
      id: 1,
      unfolded: false,
      subtopics: [
        { name: "Vervangen", id: 11, unfolded: false, subtopics: [] },
        { name: "Repareren", id: 12, unfolded: false, subtopics: [] },
      ],
    },
    {
      name: "Ontspanning",
      id: 2,
      unfolded: false,
      subtopics: [{ name: "Gamen", id: 21, unfolded: false, subtopics: [] }],
    },
  ]);
});

// it('changeTaskTopic_validtask_to_validtopic', () => {
//     //Arrange
//     let freshTasks = structuredClone(tasks)
//     newTasks = structuredClone(tasks)
//     //Act

//     getChangeTaskTopic(setTasks, tasks)(5, 1, 11)
//     expect(newTasks).toEqual(
//         [
//             { name: "Fiets repareren", id: 0, topics: [12], completed: true, thisWeek: false },
//             { name: "Outer Wilds", id: 1, topics: [21, 1], completed: false, thisWeek: false },
//             { name: "Badkamer", id: 2, topics: [1], completed: true, thisWeek: false },
//             { name: "Backup opruimen", id: 5, topics: [11], completed: false, thisWeek: false },
//         ]
//     )

// })

// it('changeTaskTopic_invalidtask_to_validtopic', () => {
//     //Arrange
//     let freshTasks = structuredClone(tasks)
//     newTasks = structuredClone(tasks)
//     //Act

//     getChangeTaskTopic(setTasks, tasks)(404, 1, 11)
//     expect(newTasks).toEqual(tasks)
// })

// it('changeTaskTopic_validtask_to_invalidtopic', () => {
//     //Arrange
//     let freshTasks = structuredClone(tasks)
//     newTasks = structuredClone(tasks)
//     //Act
//     getChangeTaskTopic(setTasks, freshTasks)(5, 1, 201)
//     //Assert
//     //TODO: this is clearly a mistake
//     expect(newTasks).toEqual(        [
//         { name: "Fiets repareren", id: 0, topics: [12], completed: true, thisWeek: false },
//         { name: "Outer Wilds", id: 1, topics: [21, 1], completed: false, thisWeek: false },
//         { name: "Badkamer", id: 2, topics: [1], completed: true, thisWeek: false },
//         { name: "Backup opruimen", id: 5, topics: [11], completed: false, thisWeek: false },
//     ]
// )
// })

// it('changeTaskTopic_validtask_from_invalidtopic', () => {
//     //Arrange
//     let freshTasks = structuredClone(tasks)
//     newTasks = structuredClone(tasks)
//     //Act
//     getChangeTaskTopic(setTasks, freshTasks)(5, 202, 1)
//     //Assert
//     expect(newTasks.toString()).toEqual(tasks.toString())
// })

// it('changeTaskTopic_validtask_to_invalidtopic', () => {
//     //Arrange
//     let freshTasks = structuredClone(tasks)
//     newTasks = structuredClone(tasks)
//     //Act
//     getChangeTaskTopic(setTasks, freshTasks)(5, 202, 404)
//     //Assert
//     expect(newTasks.toString()).toEqual(tasks.toString())
// })
