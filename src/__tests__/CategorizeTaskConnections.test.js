import React, { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import TaskList from "../TaskViews/TaskList";
import { createFilterSettings } from "../Filters/filterSettings";

jest.mock("../Topics/TopicContainer.tsx", () => ({
  __esModule: true,
  default: ({ topic }) => <span>{topic.name}</span>,
}));

const makeTask = (id, name, extra = {}) => ({
  id,
  name,
  topics: [],
  topicViewIndices: [],
  subTaskIds: [],
  completed: false,
  finishStatus: 0,
  unfolded: true,
  ...extra,
});
const makeData = (childTopicId = 10) => ({
  topics: [
    { id: 10, name: "Tag A", unfolded: true, subtopics: [] },
    { id: 20, name: "Tag B", unfolded: true, subtopics: [] },
  ],
  tasks: [
    makeTask(1, "A", { topics: [10], topicViewIndices: [0], subTaskIds: [2] }),
    makeTask(2, "B", {
      topics: [childTopicId],
      topicViewIndices: [1],
      subTaskIds: [3],
    }),
    makeTask(3, "C"),
  ],
});
const Harness = ({ initialData, onRender, fancy = true }) => {
  const [appData, setAppData] = useState(initialData);
  onRender?.(appData);
  return <TaskList appData={appData} setAppData={setAppData} fancy={fancy} />;
};
const removalButtons = () =>
  screen.queryAllByRole("button", {
    name: "Remove task instance",
  });

test.each([10, 20])(
  "a topic and a supertask both give B an X, while repeated C has none (topic=%s)",
  (topicId) => {
    render(<Harness initialData={makeData(topicId)} />);
    expect(screen.getAllByText("B", { exact: true })).toHaveLength(2);
    expect(screen.getAllByText("C", { exact: true })).toHaveLength(2);
    expect(removalButtons()).toHaveLength(2);
    for (const task of screen.getAllByText("B", { exact: true })) {
      expect(
        within(task.closest("li")).getByRole("button", {
          name: "Remove task instance",
        })
      ).toBeVisible();
    }
    for (const child of screen.getAllByText("C", { exact: true })) {
      expect(
        within(child.closest("li")).queryByRole("button", {
          name: "Remove task instance",
        })
      ).toBeNull();
    }
  }
);

test.each(["tag", "supertask"])(
  "removing B from its %s keeps B and C through the remaining connection",
  (connection) => {
    const data = makeData(20);
    const before = JSON.stringify(data);
    const onRender = jest.fn();
    render(<Harness initialData={data} onRender={onRender} />);
    // The nested B appears before B's direct occurrence in Tag B.
    fireEvent.click(removalButtons()[connection === "tag" ? 1 : 0]);
    expect(screen.getAllByText("B", { exact: true })).toHaveLength(1);
    expect(screen.getAllByText("C", { exact: true })).toHaveLength(1);
    expect(removalButtons()).toHaveLength(0);
    const updated = onRender.mock.calls[onRender.mock.calls.length - 1][0];
    expect(updated.tasks).toHaveLength(3);
    expect(updated.tasks[0].subTaskIds).toEqual(
      connection === "tag" ? [2] : []
    );
    expect(updated.tasks[1].topics).toEqual(connection === "tag" ? [] : [20]);
    expect(updated.tasks[1].subTaskIds).toEqual([3]);
    expect(updated.tasks[2]).toEqual(data.tasks[2]);
    expect(updated.topics).toBe(data.topics);
    expect(JSON.stringify(data)).toBe(before);
  }
);

test("two supertasks qualify B without topics, but their ancestor routes do not qualify C", () => {
  const data = {
    topics: [],
    tasks: [
      makeTask(1, "Same name", { subTaskIds: [0] }),
      makeTask(4, "Same name", { subTaskIds: [0] }),
      makeTask(0, "B", { subTaskIds: [3] }),
      makeTask(3, "C"),
    ],
  };
  const before = JSON.stringify(data);
  render(<Harness initialData={data} fancy={false} />);
  expect(screen.getAllByText("B", { exact: true })).toHaveLength(2);
  expect(screen.getAllByText("C", { exact: true })).toHaveLength(2);
  expect(removalButtons()).toHaveLength(2);
  fireEvent.click(removalButtons()[0]);
  expect(screen.getAllByText("B", { exact: true })).toHaveLength(1);
  expect(screen.getAllByText("C", { exact: true })).toHaveLength(1);
  expect(removalButtons()).toHaveLength(0);
  expect(JSON.stringify(data)).toBe(before);
});

test("folded and filtered supertasks still count as direct connections", () => {
  const data = makeData(20);
  const props = { appData: data, setAppData: jest.fn(), fancy: true };
  const { rerender } = render(
    <TaskList
      {...props}
      filterSettings={createFilterSettings({ match: { tasks: { text: "B" } } })}
    />
  );
  expect(screen.getAllByText("B", { exact: true })).toHaveLength(1);
  expect(screen.queryByText("A", { exact: true })).toBeNull();
  expect(removalButtons()).toHaveLength(1);

  rerender(
    <TaskList
      {...props}
      appData={{
        ...data,
        tasks: data.tasks.map((task) =>
          task.id === 1 ? { ...task, unfolded: false } : task
        ),
      }}
    />
  );
  expect(screen.getAllByText("B", { exact: true })).toHaveLength(1);
  expect(removalButtons()).toHaveLength(1);
});
