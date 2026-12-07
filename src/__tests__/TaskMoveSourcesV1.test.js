import React from "react";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { getSourceInfoFromDraggedTasks } from "../Tasks/TaskHelperFuncs";
import Task from "../Tasks/Task.tsx";

const transfer = (topicId, superTaskId, taskId = "2") => ({
  getData: (key) =>
    ({
      Type: "Task",
      TaskId: taskId,
      TopicId: topicId,
      SuperTaskId: superTaskId,
    })[key],
});
const freezeSelection = (selection) =>
  selection == null
    ? selection
    : Object.freeze(selection.map((source) => Object.freeze(source)));

test.each([
  {
    name: "includes a different source of the same selected task",
    selection: [{ taskId: 2, topicId: null, superTaskId: 4 }],
    data: transfer("null", "1"),
    expected: [
      [2, 2],
      [undefined, undefined],
      [1, 4],
    ],
  },
  {
    name: "keeps selection order when the dragged source is already selected",
    selection: [
      { taskId: 2, topicId: null, superTaskId: 4 },
      { taskId: 2, topicId: null, superTaskId: 1 },
    ],
    data: transfer("undefined", "1"),
    expected: [
      [2, 2],
      [undefined, undefined],
      [4, 1],
    ],
  },
  {
    name: "preserves repeated entries already in the selection",
    selection: [
      { taskId: 2, topicId: 10, superTaskId: null },
      { taskId: 2, topicId: 10, superTaskId: null },
    ],
    data: transfer("10", ""),
    expected: [
      [2, 2],
      [10, 10],
      [undefined, undefined],
    ],
  },
  {
    name: "keeps zero task and topic IDs",
    selection: [{ taskId: 0, topicId: 0, superTaskId: null }],
    data: transfer("0", "null", "0"),
    expected: [[0], [0], [undefined]],
  },
  {
    name: "keeps a zero supertask ID",
    selection: [{ taskId: 2, topicId: null, superTaskId: 0 }],
    data: transfer("", "0"),
    expected: [[2], [undefined], [0]],
  },
  {
    name: "forwards both source IDs when both are supplied",
    selection: [{ taskId: 2, topicId: 10, superTaskId: 1 }],
    data: transfer("10", "1"),
    expected: [[2], [10], [1]],
  },
  {
    name: "normalizes malformed source IDs to missing metadata",
    selection: [{ taskId: 2, topicId: "invalid", superTaskId: null }],
    data: transfer("invalid", "null"),
    expected: [[2], [undefined], [undefined]],
  },
  {
    name: "forwards selected task IDs without converting or equating strings",
    selection: [{ taskId: "2", topicId: 10, superTaskId: null }],
    data: transfer("10", "null"),
    expected: [
      [2, "2"],
      [10, 10],
      [undefined, undefined],
    ],
  },
])("$name", ({ selection, data, expected }) => {
  const [taskIds, sourceTopicIds, sourceSuperTaskIds] = expected;
  expect(
    getSourceInfoFromDraggedTasks(data, freezeSelection(selection))
  ).toEqual({
    taskIds,
    sourceTopicIds,
    sourceSuperTaskIds,
  });
});

test.each(["", "null", "undefined", null, undefined])(
  "matches an orphan source with missing metadata %j",
  (missing) => {
    const selection = freezeSelection([
      { taskId: 2, topicId: missing, superTaskId: missing },
    ]);
    expect(
      getSourceInfoFromDraggedTasks(transfer("null", "undefined"), selection)
    ).toEqual({
      taskIds: [2],
      sourceTopicIds: [undefined],
      sourceSuperTaskIds: [undefined],
    });
  }
);

test.each([{ selection: undefined }, { selection: null }, { selection: [] }])(
  "uses the dragged source when selection is $selection",
  ({ selection }) => {
    expect(
      getSourceInfoFromDraggedTasks(
        transfer("10", ""),
        freezeSelection(selection)
      )
    ).toEqual({
      taskIds: [2],
      sourceTopicIds: [10],
      sourceSuperTaskIds: [undefined],
    });
  }
);

test.each([
  { zone: "before", y: 10, destination: [10, 3, undefined, 9, false] },
  {
    zone: "inside",
    y: 50,
    destination: [undefined, undefined, 9, undefined, false],
  },
  { zone: "after", y: 90, destination: [10, 4, undefined, 9, true] },
])(
  "task drop $zone keeps source occurrences and destination arguments",
  ({ y, destination }) => {
    const moveTasks = jest.fn();
    render(
      <Task
        id={9}
        name="Target"
        taskTopics={[]}
        currentTopicId={10}
        currentTopicViewIndex={3}
        moveTasks={moveTasks}
        selectedTasks={freezeSelection([
          { taskId: 2, topicId: null, superTaskId: 4 },
        ])}
      />
    );
    const target = screen.getByText("Target").closest('[draggable="true"]');
    jest
      .spyOn(target, "getBoundingClientRect")
      .mockReturnValue({ top: 0, height: 100 });
    const event = createEvent.drop(target, {
      dataTransfer: transfer("null", "1"),
    });
    Object.defineProperty(event, "clientY", { value: y });

    fireEvent(target, event);

    expect(moveTasks).toHaveBeenCalledTimes(1);
    expect(moveTasks).toHaveBeenCalledWith(
      [2, 2],
      [undefined, undefined],
      [1, 4],
      ...destination
    );
  }
);

beforeEach(() => {
  ["debug", "info", "log"].forEach((method) => {
    jest.spyOn(console, method).mockImplementation(() => {});
  });
});
afterEach(() => jest.restoreAllMocks());
