import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import Topic from "../Topics/Topic";
import { getMoveTasks } from "../ADG/ModifyFuncGeneratorsV1";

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
    const tasks = [makeTask(1, { subTaskIds: [2, 3] }), makeTask(2), makeTask(3)];
    let result;
    const moveTasks = jest.fn(getMoveTasks(
      [{ id: 20, subtopics: [] }], tasks, (next) => { result = next; }
    ));
    render(<Topic id={20} name="Target" moveTasks={moveTasks}
      selectedTasks={[{ taskId: 2, topicId: null, superTaskId: 1 }]} />);

    dropTask(absent, "1");

    expect(moveTasks).toHaveBeenCalledTimes(1);
    expect(moveTasks).toHaveBeenCalledWith([2], [undefined], [1], 20, 1, null);
    expect(result.find((task) => task.id === 1).subTaskIds).toEqual([3]);
    expect(result.find((task) => task.id === 2)).toMatchObject({
      topics: [20], topicViewIndices: [1],
    });
    expect(console.error).not.toHaveBeenCalled();
  }
);

test("keeps distinct source relationships when the dragged task is selected through both", () => {
  const tasks = [
    makeTask(1, { subTaskIds: [2, 3] }), makeTask(2), makeTask(3),
    makeTask(4, { subTaskIds: [2, 5] }), makeTask(5),
  ];
  let result;
  const moveTasks = jest.fn(getMoveTasks(
    [{ id: 20, subtopics: [] }], tasks, (next) => { result = next; }
  ));
  render(<Topic id={20} name="Target" moveTasks={moveTasks} selectedTasks={[
    { taskId: 2, topicId: null, superTaskId: 4 },
    { taskId: 2, topicId: null, superTaskId: 1 },
  ]} />);

  dropTask("null", "1");

  expect(moveTasks).toHaveBeenCalledWith([2, 2], [undefined, undefined], [4, 1], 20, 1, null);
  expect(result.find((task) => task.id === 1).subTaskIds).toEqual([3]);
  expect(result.find((task) => task.id === 4).subTaskIds).toEqual([5]);
  expect(result.find((task) => task.id === 2).topics).toEqual([20]);
  expect(console.error).not.toHaveBeenCalled();
});

test("prepends a dragged occurrence whose source differs from the selection", () => {
  const moveTasks = jest.fn();
  render(<Topic id={20} name="Target" moveTasks={moveTasks}
    selectedTasks={[{ taskId: 2, topicId: null, superTaskId: 4 }]} />);

  dropTask("undefined", "1");

  expect(moveTasks).toHaveBeenCalledWith([2, 2], [undefined, undefined], [1, 4], 20, 1, null);
});

test.each([
  { topicId: 0, superTaskId: null, expectedTopics: [0], expectedSupertasks: [undefined] },
  { topicId: null, superTaskId: 0, expectedTopics: [undefined], expectedSupertasks: [0] },
])("matches the selected source when topic=$topicId and supertask=$superTaskId", ({
  topicId, superTaskId, expectedTopics, expectedSupertasks,
}) => {
  const moveTasks = jest.fn();
  render(<Topic id={20} name="Target" moveTasks={moveTasks}
    selectedTasks={[{ taskId: 2, topicId, superTaskId }]} />);

  dropTask(String(topicId), String(superTaskId));

  expect(moveTasks).toHaveBeenCalledWith([2], expectedTopics, expectedSupertasks, 20, 1, null);
});
