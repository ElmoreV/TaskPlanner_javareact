import structuredClone from "@ungap/structured-clone";
import {
  getAddTask,
  getAddTaskWithoutTopic,
  getDeleteTopic,
  getDuplicateTask,
  getMoveTasks,
  getSpawnNewTask,
} from "../ADG/ModifyFuncGeneratorsV1";

const makeTask = (id, properties = {}) => ({
  id,
  name: `Task ${id}`,
  topics: [],
  topicViewIndices: [],
  subTaskIds: [],
  thisWeek: false,
  weekOrderIndex: 0,
  ...properties,
});

const makeData = () => ({
  topics: [10, 20].map((id) => ({ id, name: `Topic ${id}`, subtopics: [] })),
  tasks: [
    makeTask(0, {
      topics: [10],
      topicViewIndices: [1],
      subTaskIds: [1, 2],
      thisWeek: true,
      weekOrderIndex: 1,
      dueTime: new Date("2099-01-01"),
      note: { text: "Keep this" },
    }),
    makeTask(1, {
      topics: [10, 20],
      topicViewIndices: [2, 2],
      thisWeek: true,
      weekOrderIndex: 2,
    }),
    makeTask(2, {
      topics: [20],
      topicViewIndices: [1],
      thisWeek: true,
      weekOrderIndex: 3,
    }),
    makeTask(3),
  ],
});

const operations = [
  {
    name: "topic-header move",
    create: (data, publish) => () =>
      getMoveTasks(data.topics, data.tasks, publish)(
        [1],
        [undefined],
        [0],
        20,
        1,
        null
      ),
    changedTaskId: 0,
    expected: { subTaskIds: [2] },
  },
  {
    name: "topic-header duplication",
    create: (data, publish) => () =>
      getDuplicateTask(publish, data.tasks, data.topics)([3], 20),
    changedTaskId: 3,
    expected: { topics: [20], topicViewIndices: [1] },
  },
  {
    name: "topic Add task",
    create: (data, publish) => getAddTask(publish, data.tasks, data.topics, 10),
    changedTaskId: 4,
    expected: { topics: [10], topicViewIndices: [1] },
  },
  {
    name: "topic deletion",
    create: (data, publish) =>
      getDeleteTopic((next) => publish(next.tasks), data, 10),
    changedTaskId: 0,
    expected: { topics: [], topicViewIndices: [], subTaskIds: [1, 2] },
  },
  {
    name: "Planned Spawn",
    create: (data, publish) =>
      getSpawnNewTask(publish, data.tasks, data.tasks[1]),
    changedTaskId: 4,
    expected: {
      name: "Task 1 spawn",
      topics: [10, 20],
      topicViewIndices: [2, 2],
      thisWeek: true,
      weekOrderIndex: 1,
    },
  },
];

beforeEach(() => {
  ["debug", "info", "log", "warn", "error"].forEach((method) => {
    jest.spyOn(console, method).mockImplementation(() => {});
  });
});
afterEach(() => jest.restoreAllMocks());

test.each(operations)(
  "$name preserves input and earlier results across replay and later edits",
  ({ create, changedTaskId, expected }) => {
    const data = makeData();
    const before = structuredClone(data);
    const publish = jest.fn();
    const operation = create(data, publish);

    operation();
    const first = publish.mock.calls[0][0];
    const firstBefore = structuredClone(first);
    expect(data).toEqual(before);
    expect(first.find((task) => task.id === changedTaskId)).toMatchObject(
      expected
    );
    expect(first.find((task) => task.id === 0)).toMatchObject({
      dueTime: before.tasks[0].dueTime,
      note: { text: "Keep this" },
    });

    operation();

    expect(publish.mock.calls[1][0]).toEqual(firstBefore);
    expect(data).toEqual(before);
    expect(first).toEqual(firstBefore);

    const publishLater = jest.fn();
    getDeleteTopic(
      (next) => publishLater(next.tasks),
      { ...data, tasks: first },
      20
    )();

    expect(publishLater).toHaveBeenCalledTimes(1);
    expect(
      publishLater.mock.calls[0][0].find((task) => task.id === 2).topics
    ).toEqual([]);
    expect(data).toEqual(before);
    expect(first).toEqual(firstBefore);
  }
);

test.each([
  {
    name: "topic-header move",
    create: (data, publish) => () =>
      getMoveTasks(data.topics, data.tasks, publish)(
        [1, 999],
        [undefined, undefined],
        [0, 0],
        20,
        1,
        null
      ),
  },
  {
    name: "topic-header duplication",
    create: (data, publish) => () =>
      getDuplicateTask(publish, data.tasks, data.topics)([3, 999], 20),
  },
])(
  "$name leaves original and earlier state intact when a later member throws",
  ({ create }) => {
    const data = makeData();
    const before = structuredClone(data);
    let earlier;
    getAddTaskWithoutTopic((next) => {
      earlier = next;
    }, data.tasks)();
    const earlierBefore = structuredClone(earlier);
    const publish = jest.fn();

    expect(create({ ...data, tasks: earlier }, publish)).toThrow(TypeError);

    expect(publish).not.toHaveBeenCalled();
    expect(data).toEqual(before);
    expect(earlier).toEqual(earlierBefore);
  }
);
