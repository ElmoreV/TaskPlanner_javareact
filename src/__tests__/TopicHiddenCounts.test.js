import React from "react";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import TaskList from "../TaskViews/TaskList";
import { createFilterSettings } from "../Filters/filterSettings";
import { useTaskFilter } from "../Filters/useTaskFilter";
import { View } from "../Structure/View";

// Exercise the real topic rows and filtering without rendering task controls.
jest.mock("../Tasks/TaskContainer.tsx", () => ({
  __esModule: true,
  default: ({ task }) => <span>{task.name}</span>,
}));

const task = (id, name, extra = {}) => ({
  id,
  name,
  topics: [],
  topicViewIndices: [],
  subTaskIds: [],
  finishStatus: 0,
  unfolded: true,
  ...extra,
});
const makeData = () => ({
  topics: [
    {
      id: 10,
      name: "Work",
      unfolded: true,
      subtopics: [
        {
          id: 11,
          name: "Branch",
          unfolded: true,
          subtopics: [{ id: 12, name: "Leaf", unfolded: true, subtopics: [] }],
        },
      ],
    },
    { id: 20, name: "Other", unfolded: true, subtopics: [] },
  ],
  tasks: [
    task(1, "A", {
      topics: [10, 20],
      topicViewIndices: [0, 0],
      subTaskIds: [2],
      finishStatus: 1,
    }),
    task(2, "B", { subTaskIds: [3] }),
    task(3, "C"),
    task(4, "Visible", { topics: [10, 20], topicViewIndices: [1, 1] }),
  ],
});
const setFilterSettings = jest.fn();
const view = (appData, filterSettings, fancy = true) => (
  <TaskList
    appData={appData}
    setAppData={jest.fn()}
    setFilterSettings={setFilterSettings}
    filterSettings={filterSettings}
    fancy={fancy}
  />
);
const row = (name) =>
  within(screen.getByText(name, { exact: true }).closest("li"));
const searchSettings = () =>
  createFilterSettings({ match: { tasks: { text: "Visible" } } });

beforeEach(() => {
  for (const method of ["debug", "info", "log"])
    jest.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test.each([true, false])(
  "counts only direct task memberships and immediate subtags (fancy=%s)",
  (fancy) => {
    render(view(makeData(), searchSettings(), fancy));
    expect(row("Work").getByTitle("1 task, 1 subtag hidden")).toBeVisible();
    expect(row("Other").getByTitle("1 task hidden")).toBeVisible();
    const icon = row("Work").getByRole("img", {
      name: "Hidden tasks or subtags",
    });
    expect(icon).toHaveAttribute("src", "visibility_off.svg");
    expect(icon.closest("button")).toBeNull();
    expect(screen.queryByText(/1 task.*hidden/)).not.toBeInTheDocument();
    expect(
      screen.queryByText("Branch", { exact: true })
    ).not.toBeInTheDocument();
    expect(screen.queryByText("A", { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText("B", { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText("C", { exact: true })).not.toBeInTheDocument();
  }
);

test("folding topics and tasks preserves counts and omits visible folded children", () => {
  const data = makeData();
  const settings = searchSettings();
  const { rerender } = render(view(data, settings));
  const folded = {
    ...data,
    topics: data.topics.map((topic) => ({ ...topic, unfolded: false })),
    tasks: data.tasks.map((entry) => ({ ...entry, unfolded: false })),
  };
  rerender(view(folded, settings));
  expect(row("Work").getByTitle("1 task, 1 subtag hidden")).toBeVisible();
  expect(row("Other").getByTitle("1 task hidden")).toBeVisible();
  // With no exclusions, the folded children alone do not produce a count.
  rerender(
    view(folded, createFilterSettings({ presentation: { tags: "all" } }))
  );
  expect(screen.queryByTitle(/ hidden$/)).not.toBeInTheDocument();
  expect(
    screen.queryByRole("img", { name: "Hidden tasks or subtags" })
  ).not.toBeInTheDocument();
});

test("counts status exclusions with default settings and omits zero subtags", () => {
  render(view(makeData(), undefined));
  expect(row("Work").getByTitle("1 task hidden")).toBeVisible();
  expect(row("Other").getByTitle("1 task hidden")).toBeVisible();
  expect(row("Branch").queryByTitle(/ hidden$/)).not.toBeInTheDocument();
});

test("context and tag presentation update counts using final visibility", () => {
  const data = makeData();
  data.tasks[3].subTaskIds = [1];
  const { rerender } = render(view(data, searchSettings()));
  expect(row("Work").getByTitle("1 task, 1 subtag hidden")).toBeVisible();
  rerender(
    view(
      data,
      createFilterSettings({
        match: { tasks: { text: "Visible" } },
        context: { tasks: "descendants" },
      })
    )
  );
  expect(row("Work").getByTitle("1 subtag hidden")).toBeVisible();
  expect(row("Other").queryByTitle(/ hidden$/)).not.toBeInTheDocument();
  rerender(
    view(
      data,
      createFilterSettings({
        match: { tasks: { text: "Visible" } },
        presentation: { tags: "all" },
      })
    )
  );
  expect(row("Work").getByTitle("1 task hidden")).toBeVisible();
  expect(screen.getByText("Leaf", { exact: true })).toBeVisible();
});

test("counts update after membership changes and pluralize nonzero totals", () => {
  const data = makeData();
  const settings = searchSettings();
  const { rerender } = render(view(data, settings));
  const next = {
    ...data,
    topics: data.topics.map((topic) =>
      topic.id === 10
        ? {
            ...topic,
            subtopics: [
              ...topic.subtopics,
              { id: 13, name: "Empty", unfolded: true, subtopics: [] },
            ],
          }
        : topic
    ),
    tasks: data.tasks.map((entry) =>
      entry.id === 2 ? { ...entry, topics: [10], topicViewIndices: [2] } : entry
    ),
  };
  rerender(view(next, settings));
  expect(row("Work").getByTitle("2 tasks, 2 subtags hidden")).toBeVisible();
  expect(row("Other").getByTitle("1 task hidden")).toBeVisible();
  rerender(view(next, createFilterSettings({ presentation: { tags: "all" } })));
  expect(screen.queryByTitle(/ hidden$/)).not.toBeInTheDocument();
});

test("count lookups retain their identity across renders with unchanged filter inputs", () => {
  const data = makeData();
  const settings = searchSettings();
  let taskFilter;
  const Probe = () => {
    taskFilter = useTaskFilter(
      data,
      View.VIEW_ALL_TASKS,
      settings,
      setFilterSettings
    );
    return null;
  };
  const { rerender } = render(<Probe />);
  const first = taskFilter;
  rerender(<Probe />);
  expect(taskFilter.getHiddenTaskCount).toBe(first.getHiddenTaskCount);
  expect(taskFilter.getHiddenSubtagCount).toBe(first.getHiddenSubtagCount);
  expect(taskFilter.getHiddenTaskCount({ id: 10 })).toBe(1);
  expect(taskFilter.getHiddenSubtagCount({ id: 10 })).toBe(1);
  expect(taskFilter.getHiddenTaskCount({ id: 999 })).toBe(0);
  expect(taskFilter.getHiddenSubtagCount({ id: 999 })).toBe(0);
});
