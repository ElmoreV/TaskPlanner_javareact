import React from "react";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import Topic from "../Topics/Topic";
import {
  getMoveTasks,
  getMoveTopicNextTo,
} from "../ADG/ModifyFuncGeneratorsV1";

const makeTask = (id, properties = {}) => ({
  id,
  topics: [],
  topicViewIndices: [],
  subTaskIds: [],
  ...properties,
});

const dropTask = (topicId, superTaskId) => {
  const data = {
    Type: "Task",
    TaskId: "2",
    TopicId: topicId,
    SuperTaskId: superTaskId,
  };
  fireEvent.drop(screen.getByText("Target"), {
    dataTransfer: { getData: (key) => data[key] ?? "" },
  });
};

beforeEach(() => {
  ["debug", "info", "log", "error"].forEach((method) => {
    jest.spyOn(console, method).mockImplementation(() => {});
  });
});
afterEach(() => jest.restoreAllMocks());

test.each(["", "null", "undefined"])(
  "moves a selected dragged occurrence once with absent topic metadata %j",
  (absent) => {
    const tasks = [
      makeTask(1, { subTaskIds: [2, 3] }),
      makeTask(2),
      makeTask(3),
    ];
    let result;
    const moveTasks = jest.fn(
      getMoveTasks([{ id: 20, subtopics: [] }], tasks, (next) => {
        result = next;
      })
    );
    render(
      <Topic
        id={20}
        name="Target"
        moveTasks={moveTasks}
        selectedTasks={[{ taskId: 2, topicId: null, superTaskId: 1 }]}
      />
    );

    dropTask(absent, "1");

    expect(moveTasks).toHaveBeenCalledTimes(1);
    expect(moveTasks).toHaveBeenCalledWith([2], [undefined], [1], 20, 1, null);
    expect(result.find((task) => task.id === 1).subTaskIds).toEqual([3]);
    expect(result.find((task) => task.id === 2)).toMatchObject({
      topics: [20],
      topicViewIndices: [1],
    });
    expect(console.error).not.toHaveBeenCalled();
  }
);

test("keeps distinct source relationships when the dragged task is selected through both", () => {
  const tasks = [
    makeTask(1, { subTaskIds: [2, 3] }),
    makeTask(2),
    makeTask(3),
    makeTask(4, { subTaskIds: [2, 5] }),
    makeTask(5),
  ];
  let result;
  const moveTasks = jest.fn(
    getMoveTasks([{ id: 20, subtopics: [] }], tasks, (next) => {
      result = next;
    })
  );
  render(
    <Topic
      id={20}
      name="Target"
      moveTasks={moveTasks}
      selectedTasks={[
        { taskId: 2, topicId: null, superTaskId: 4 },
        { taskId: 2, topicId: null, superTaskId: 1 },
      ]}
    />
  );

  dropTask("null", "1");

  expect(moveTasks).toHaveBeenCalledWith(
    [2, 2],
    [undefined, undefined],
    [4, 1],
    20,
    1,
    null
  );
  expect(result.find((task) => task.id === 1).subTaskIds).toEqual([3]);
  expect(result.find((task) => task.id === 4).subTaskIds).toEqual([5]);
  expect(result.find((task) => task.id === 2).topics).toEqual([20]);
  expect(console.error).not.toHaveBeenCalled();
});

test("prepends a dragged occurrence whose source differs from the selection", () => {
  const moveTasks = jest.fn();
  render(
    <Topic
      id={20}
      name="Target"
      moveTasks={moveTasks}
      selectedTasks={[{ taskId: 2, topicId: null, superTaskId: 4 }]}
    />
  );

  dropTask("undefined", "1");

  expect(moveTasks).toHaveBeenCalledWith(
    [2, 2],
    [undefined, undefined],
    [1, 4],
    20,
    1,
    null
  );
});

test.each([
  {
    topicId: 0,
    superTaskId: null,
    expectedTopics: [0],
    expectedSupertasks: [undefined],
  },
  {
    topicId: null,
    superTaskId: 0,
    expectedTopics: [undefined],
    expectedSupertasks: [0],
  },
])(
  "matches the selected source when topic=$topicId and supertask=$superTaskId",
  ({ topicId, superTaskId, expectedTopics, expectedSupertasks }) => {
    const tasks = [
      makeTask(0, { subTaskIds: superTaskId === 0 ? [2, 3] : [] }),
      makeTask(2, {
        topics: topicId === 0 ? [0, 30] : [30],
        topicViewIndices: topicId === 0 ? [1, 5] : [5],
      }),
      makeTask(3),
    ];
    let result;
    const moveTasks = jest.fn(
      getMoveTasks(
        [
          { id: 0, subtopics: [] },
          { id: 20, subtopics: [] },
        ],
        tasks,
        (next) => {
          result = next;
        }
      )
    );
    render(
      <Topic
        id={20}
        name="Target"
        moveTasks={moveTasks}
        selectedTasks={[{ taskId: 2, topicId, superTaskId }]}
      />
    );

    dropTask(String(topicId), String(superTaskId));

    expect(moveTasks).toHaveBeenCalledWith(
      [2],
      expectedTopics,
      expectedSupertasks,
      20,
      1,
      null
    );
    expect(result.find((task) => task.id === 0).subTaskIds).toEqual(
      superTaskId === 0 ? [3] : []
    );
    expect(result.find((task) => task.id === 2)).toMatchObject({
      topics: [30, 20],
      topicViewIndices: [5, 1],
    });
    expect(console.error).not.toHaveBeenCalled();
  }
);

test("moves a task into topic 0 without losing its other memberships", () => {
  const tasks = [
    makeTask(2, { topics: [10, 30], topicViewIndices: [1, 5] }),
    makeTask(3, { topics: [0], topicViewIndices: [1] }),
  ];
  let result;
  const moveTasks = getMoveTasks(
    [
      { id: 0, subtopics: [] },
      { id: 10, subtopics: [] },
    ],
    tasks,
    (next) => {
      result = next;
    }
  );
  render(<Topic id={0} name="Target" moveTasks={moveTasks} />);

  dropTask("10", "null");

  expect(result.find((task) => task.id === 2)).toMatchObject({
    topics: [30, 0],
    topicViewIndices: [5, 1],
  });
  expect(result.find((task) => task.id === 3).topicViewIndices).toEqual([2]);
  expect(result.map((task) => task.id)).toEqual([2, 3]);
});

test("Move here handles a supertask-0 source mixed with an orphan into topic 0", () => {
  const tasks = [
    makeTask(0, { subTaskIds: [2, 3] }),
    makeTask(2, { topics: [30], topicViewIndices: [5] }),
    makeTask(3),
    makeTask(4, { subTaskIds: [5] }),
    makeTask(5),
  ];
  let result;
  const moveTasks = getMoveTasks([{ id: 0, subtopics: [] }], tasks, (next) => {
    result = next;
  });
  render(
    <Topic
      id={0}
      name="Target"
      moveTasks={moveTasks}
      selectedTasks={[
        { taskId: 2, topicId: null, superTaskId: 0 },
        { taskId: 4, topicId: null, superTaskId: null },
      ]}
    />
  );

  fireEvent.click(screen.getByText("Move here (2)"));

  expect(result.find((task) => task.id === 0).subTaskIds).toEqual([3]);
  expect(result.find((task) => task.id === 2).topics).toEqual([30, 0]);
  expect(result.find((task) => task.id === 2).topicViewIndices[0]).toBe(5);
  expect(result.find((task) => task.id === 4)).toMatchObject({
    topics: [0],
    topicViewIndices: [1],
    subTaskIds: [5],
  });
  expect(result.map((task) => task.id)).toEqual([0, 2, 3, 4, 5]);
  expect(console.error).not.toHaveBeenCalled();
});

test.each(
  [false, true].flatMap((nested) =>
    ["before", "after"].map((direction) => [nested, direction])
  )
)(
  "rejects moving a topic beside its child (nested=%s, %s)",
  (nested, direction) => {
    const parent = { id: 0, subtopics: [{ id: 2, subtopics: [] }] };
    const topics = nested ? [{ id: 9, subtopics: [parent] }] : [parent];
    const before = JSON.parse(JSON.stringify(topics));
    const setTopics = jest.fn();
    render(
      <Topic
        id={2}
        name="Target"
        moveTopicNextTo={getMoveTopicNextTo(setTopics, topics)}
      />
    );
    jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ top: 0, height: 100 });
    const event = createEvent.drop(screen.getByText("Target"), {
      dataTransfer: {
        getData: (key) => ({ Type: "Topic", id: "0" })[key] ?? "",
      },
    });
    Object.defineProperty(event, "clientY", {
      value: direction === "before" ? 10 : 90,
    });

    fireEvent(screen.getByText("Target"), event);

    expect(setTopics).not.toHaveBeenCalled();
    expect(topics).toEqual(before);
  }
);

test.each(
  [false, true].flatMap((nested) =>
    ["before", "after"].map((direction) => [nested, direction])
  )
)(
  "still reorders ordinary sibling topics (nested=%s, %s)",
  (nested, direction) => {
    const siblings = [0, 1, 2].map((id) => ({ id, subtopics: [] }));
    const topics = nested ? [{ id: 9, subtopics: siblings }] : siblings;
    const setTopics = jest.fn();

    getMoveTopicNextTo(setTopics, topics)(2, 0, direction);

    expect(setTopics).toHaveBeenCalledTimes(1);
    const result = setTopics.mock.calls[0][0];
    const resultSiblings = nested ? result[0].subtopics : result;
    expect(resultSiblings.map((topic) => topic.id)).toEqual(
      direction === "before" ? [2, 0, 1] : [0, 2, 1]
    );
  }
);
