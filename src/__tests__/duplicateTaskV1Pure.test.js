import structuredClone from "@ungap/structured-clone";
import { duplicateTaskV1Pure } from "../ADG/ModifyFuncGeneratorsV1Idempotent.ts";

const makeTask = (id, extra = {}) => ({
  id,
  name: `Task ${id}`,
  topics: [],
  topicViewIndices: [],
  subTaskIds: [],
  ...extra,
});

test.each([undefined, null])(
  "duplicates into a task when legacy arrays are %s",
  (missing) => {
    const tasks = [
      makeTask(1, {
        topics: missing,
        topicViewIndices: missing,
        subTaskIds: missing,
      }),
      makeTask(9, { subTaskIds: missing }),
      makeTask(5, { subTaskIds: missing }),
    ];
    const before = structuredClone(tasks);

    const next = duplicateTaskV1Pure(
      [],
      tasks,
      [1],
      undefined,
      undefined,
      9,
      undefined,
      false
    );

    expect(next.map((task) => task.id)).toEqual([1, 9, 5]);
    expect(next[0]).toMatchObject({
      topics: [],
      topicViewIndices: [],
      subTaskIds: [],
    });
    expect(next[1].subTaskIds).toEqual([1]);
    expect(next[2].subTaskIds).toEqual([]);
    expect(tasks).toEqual(before);
  }
);

test("duplicates into a topic when source and unrelated task arrays are missing", () => {
  const topics = [{ id: 0, name: "Tag", subtopics: [] }];
  const tasks = [
    makeTask(1, {
      topics: undefined,
      topicViewIndices: undefined,
      subTaskIds: undefined,
    }),
    makeTask(2, { topics: [0], topicViewIndices: [1] }),
    makeTask(5, { subTaskIds: undefined }),
  ];
  const before = structuredClone(tasks);

  const next = duplicateTaskV1Pure(
    topics,
    tasks,
    [1],
    0,
    1,
    undefined,
    2,
    false
  );

  expect(next[0]).toMatchObject({ topics: [0], topicViewIndices: [1] });
  expect(next[1].topicViewIndices).toEqual([2]);
  expect(tasks).toEqual(before);
});

test.each(
  [0, 4, 999].flatMap((anchorId) =>
    [false, true].map((after) => [anchorId, after])
  )
)(
  "rejects the entire group for invalid anchor %i (after=%s)",
  (anchorId, after) => {
    const tasks = [
      makeTask(1),
      makeTask(2),
      makeTask(3),
      makeTask(4),
      makeTask(9, { subTaskIds: [1, 3] }),
    ];
    const before = structuredClone(tasks);

    const next = duplicateTaskV1Pure(
      [],
      tasks,
      [1, 2],
      undefined,
      undefined,
      9,
      anchorId,
      after
    );

    expect(next).toBe(tasks);
    expect(tasks).toEqual(before);
  }
);

test.each([undefined, null])(
  "rejects an anchored drop when the destination subtask array is %s",
  (missing) => {
    const tasks = [
      makeTask(1),
      makeTask(0),
      makeTask(9, { subTaskIds: missing }),
    ];
    const before = structuredClone(tasks);

    const next = duplicateTaskV1Pure(
      [],
      tasks,
      [1],
      undefined,
      undefined,
      9,
      0,
      false
    );

    expect(next).toBe(tasks);
    expect(tasks).toEqual(before);
  }
);

test.each([
  { after: false, expected: [1, 2, 0, 3] },
  { after: true, expected: [0, 1, 2, 3] },
])(
  "preserves valid group placement around task 0 (after=$after)",
  ({ after, expected }) => {
    const tasks = [
      makeTask(0),
      makeTask(1),
      makeTask(2),
      makeTask(3),
      makeTask(9, { subTaskIds: [1, 0, 3] }),
    ];
    const before = structuredClone(tasks);

    const next = duplicateTaskV1Pure(
      [],
      tasks,
      [1, 2],
      null,
      null,
      9,
      0,
      after
    );

    expect(next[4].subTaskIds).toEqual(expected);
    expect(next.map((task) => task.id)).toEqual([0, 1, 2, 3, 9]);
    expect(tasks).toEqual(before);
  }
);
