import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import AddTaskView from "../TaskViews/NewTaskList";
import { generateEmptyTaskV1 } from "../ADG/ModifyTaskTopicAdgElementsV1";
import { Version } from "../Structure/Versions";

const StatefulView = ({ initialData, onChange }) => {
  const [appData, setAppData] = useState(initialData);
  return (
    <AddTaskView
      appData={appData}
      setFilterSettings={jest.fn()}
      setAppData={(next) => {
        onChange(next);
        setAppData(next);
      }}
    />
  );
};

beforeEach(() => {
  ["debug", "info", "log"].forEach((method) => {
    jest.spyOn(console, method).mockImplementation(() => {});
  });
});
afterEach(() => jest.restoreAllMocks());

test.each([0, 1])(
  "Add task button %i stores new records in an empty dataset",
  (buttonIndex) => {
    const initialData = { version: Version.V1, tasks: [], topics: [] };
    const onChange = jest.fn();
    render(<StatefulView initialData={initialData} onChange={onChange} />);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Add task" })[buttonIndex]
    );

    expect(screen.getByText("New Task 1!")).toBeInTheDocument();
    expect(onChange.mock.calls[0][0]).toMatchObject({
      version: Version.V1,
      tasks: [{ id: 1, topics: [], topicViewIndices: [], subTaskIds: [] }],
    });

    fireEvent.click(
      screen.getAllByRole("button", { name: "Add task" })[buttonIndex]
    );

    expect(screen.getByText("New Task 1!")).toBeInTheDocument();
    expect(screen.getByText("New Task 2!")).toBeInTheDocument();
    expect(onChange.mock.calls[1][0].tasks.map((task) => task.id)).toEqual([
      1, 2,
    ]);
    expect(initialData.tasks).toEqual([]);
  }
);

test.each([0, 1])(
  "Add task button %i preserves existing and hidden records",
  (buttonIndex) => {
    const initialData = {
      version: Version.V1,
      topics: [{ id: 10, name: "Work", subtopics: [] }],
      tasks: [
        { ...generateEmptyTaskV1([]), id: 0, name: "Existing task" },
        {
          ...generateEmptyTaskV1([]),
          id: 7,
          name: "Assigned task",
          topics: [10],
          topicViewIndices: [1],
        },
      ],
    };
    const onChange = jest.fn();
    render(<StatefulView initialData={initialData} onChange={onChange} />);

    fireEvent.click(
      screen.getAllByRole("button", { name: "Add task" })[buttonIndex]
    );

    expect(screen.getByText("Existing task")).toBeInTheDocument();
    expect(screen.getByText("New Task 8!")).toBeInTheDocument();
    expect(screen.queryByText("Assigned task")).not.toBeInTheDocument();
    const next = onChange.mock.calls[0][0];
    expect(next.tasks.map((task) => task.id)).toEqual([0, 7, 8]);
    expect(next.tasks.slice(0, 2)).toEqual(initialData.tasks);
    expect(next.topics).toBe(initialData.topics);
    expect(next.version).toBe(Version.V1);
  }
);
