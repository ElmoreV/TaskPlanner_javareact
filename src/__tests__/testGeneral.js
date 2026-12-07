import { parseJSON } from "../ImportExport/ParseJSON";
import { exportJSON } from "../ImportExport/SaveAsJSON";
import { saveFile } from "../ImportExport/LoadFile";
import { Version } from "../Structure/Versions";
import { FinishedState } from "../Structure/TaskInterfaces";
import { compareV1 } from "../Structure/Comparison/compareV1";
import { datesEqual } from "../Structure/Comparison";
import {
  completeTaskV1Semipure,
  setTaskFinishStatusV1Semipure,
  setTaskDueTimeV1Semipure,
} from "../Tasks/TaskModifyFuncGensV1Pure";
import {
  getCompleteTaskV1,
  getSetTaskFinishStatusV1,
  getSetTaskDueTimeV1,
} from "../Tasks/TaskModifyFuncGensV1";
import {
  completeTaskV2,
  setTaskFinishStatusV2,
  setTaskDueTimeV2,
} from "../Tasks/TaskModifyFuncGensV2";
import { getFutureDate, isTaskDueIn, showTasksDueIn } from "../Timing";
import {
  translateLastCompletedDatetime,
  translateTimeDifference,
} from "../Tasks/TaskHelperFuncs";

jest.mock("../ImportExport/LoadFile", () => ({ saveFile: jest.fn() }));

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import App from "../App";
import Task from "../Tasks/Task";
import ImportExport from "../ImportExport/ImportExport";

it("renders without crashing", () => {
  render(<App />);
});

// Smoke test
// Shallow rendering
// Testing output
// Full renderingtesting component lifecycle/state changes

describe("task date properties", () => {
  const fields = ["dueTime", "lastFinished", "transitiveDueTime"];
  const iso = "2026-12-07T12:34:56.789Z";
  const makeTask = (extra = {}) => ({
    id: 1,
    name: "Task",
    topics: [],
    topicViewIndices: [],
    subTaskIds: [],
    childTaskIds: [],
    parentTaskIds: [],
    completed: false,
    finishStatus: FinishedState.NotFinished,
    thisWeek: false,
    weekOrderIndex: 0,
    repeated: false,
    scheduled: false,
    unfolded: false,
    ...extra,
  });
  const makeData = (version, task) =>
    version === Version.V1
      ? { version, tasks: [task], topics: [] }
      : {
          version,
          taskMap: { 1: task },
          tagMap: {},
          tagTasksMap: {},
          plannedTaskIdList: [],
        };
  const firstTask = (data) => data.tasks?.[0] ?? data.taskMap[1];

  beforeEach(() => {
    ["log", "debug", "info", "warn", "error"].forEach((method) =>
      jest.spyOn(console, method).mockImplementation(() => {})
    );
    jest.useFakeTimers().setSystemTime(new Date(iso));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test("completion labels use the supplied Date without modifying it", () => {
    const lastFinished = new Date("2026-12-07T12:31:56.789Z");
    expect(translateLastCompletedDatetime(lastFinished)).toBe("3 minutes ago");
    expect(lastFinished.toISOString()).toBe("2026-12-07T12:31:56.789Z");
  });

  test.each([
    ["2026-12-07T12:31:56.789Z", "3 minutes ago"],
    ["2026-12-07T12:37:56.789Z", "In 3 minutes"],
  ])("deadline labels read %s without modifying it", (value, label) => {
    const deadline = new Date(value);
    expect(translateTimeDifference(deadline)).toBe(label);
    expect(deadline.toISOString()).toBe(value);
  });

  // Run with TZ=Europe/Amsterdam to exercise both daylight-saving transitions.
  test.each([
    [
      "spring",
      "2026-03-29T00:30:00.789Z",
      2 * 60 * 60,
      "2026-03-29T02:30:00.789Z",
      true,
    ],
    [
      "autumn",
      "2026-10-25T00:30:00.789Z",
      60 * 60,
      "2026-10-25T01:30:00.789Z",
      false,
    ],
  ])(
    "relative deadlines use elapsed seconds across the %s clock change without modifying now",
    (_season, start, seconds, cutoff, includesNinetyMinutes) => {
      const now = new Date(start);
      jest.setSystemTime(now);
      const deadline = new Date(now.getTime() + 90 * 60 * 1000);

      expect(getFutureDate(seconds)).toEqual(new Date(cutoff));
      expect(isTaskDueIn({ transitiveDueTime: deadline }, now, seconds)).toBe(
        includesNinetyMinutes
      );
      expect(now.toISOString()).toBe(start);
      // The filter passes a temporary timestamp; the exact cutoff is excluded.
      expect(
        isTaskDueIn(
          { transitiveDueTime: new Date(cutoff).getTime() },
          now,
          seconds
        )
      ).toBe(false);
      expect(now.toISOString()).toBe(start);
    }
  );

  test("due-task lists use seconds and preserve the strict cutoff and supplied dates", () => {
    const now = new Date(iso);
    const tasks = [
      { id: 1, dueTime: new Date("2026-12-07T12:33:56.789Z") },
      { id: 2, dueTime: new Date("2026-12-07T12:49:56.789Z") },
      { id: 3, dueTime: new Date("2026-12-07T13:04:56.789Z") },
      { id: 4, dueTime: new Date("2026-12-07T13:05:56.789Z") },
      { id: 5 },
    ];
    const before = tasks.map((task) => task.dueTime?.getTime());

    expect(showTasksDueIn(tasks, now, 30 * 60)).toEqual([tasks[0], tasks[1]]);
    expect(now.toISOString()).toBe(iso);
    expect(tasks.map((task) => task.dueTime?.getTime())).toEqual(before);
  });

  test.each([
    [Version.V1, Version.V1],
    [Version.V1, Version.V2],
    [Version.V2, Version.V1],
    [Version.V2, Version.V2],
  ])(
    "date loading and ISO export round trip from %s to %s",
    (source, target) => {
      const task = makeTask({
        dueTime: iso,
        lastFinished: Date.parse(iso),
        transitiveDueTime: "2026-12-07T13:34:56.789+01:00",
      });
      const loaded = parseJSON(JSON.stringify(makeData(source, task)), target);
      for (const field of fields) {
        expect(firstTask(loaded)[field]).toBeInstanceOf(Date);
        expect(firstTask(loaded)[field].toISOString()).toBe(iso);
      }
      exportJSON(loaded, { current: "tasks" }, target);
      const json = saveFile.mock.calls[0][0];
      expect(fields.map((field) => firstTask(JSON.parse(json))[field])).toEqual(
        [iso, iso, iso]
      );
      const reloaded = parseJSON(json, target);
      expect(firstTask(reloaded)).toEqual(firstTask(loaded));
    }
  );

  test.each([Version.V1, Version.V2])(
    "missing/null dates become undefined in %s",
    (version) => {
      for (const value of [undefined, null]) {
        const task = makeTask(
          Object.fromEntries(fields.map((field) => [field, value]))
        );
        const loaded = parseJSON(
          JSON.stringify(makeData(version, task)),
          version
        );
        fields.forEach((field) =>
          expect(firstTask(loaded)[field]).toBeUndefined()
        );
        exportJSON(loaded, { current: "tasks" }, version);
        fields.forEach((field) =>
          expect(
            firstTask(JSON.parse(saveFile.mock.calls.at(-1)[0]))
          ).not.toHaveProperty(field)
        );
      }
    }
  );

  test.each([
    0,
    -1,
    1.5,
    8640000000000000,
    -8640000000000000,
    "2024-02-29T12:00:00Z",
    "2000-02-29T12:00:00-05:30",
    "2026-12-07T12:34Z",
    "2026-12-07T12:34+01:00",
    "+010000-01-01T00:00:00.000Z",
  ])("accepts valid date %s", (value) => {
    const loaded = parseJSON(
      JSON.stringify(makeData(Version.V1, makeTask({ dueTime: value }))),
      Version.V1
    );
    expect(loaded.tasks[0].dueTime).toEqual(new Date(value));
  });

  test.each([
    "",
    "2026-12-07",
    "2026-12-07T12:34:56",
    "12/07/2026",
    "1796646896789",
    "2026-02-29T12:00:00Z",
    "2024-02-30T12:00:00Z",
    "1900-02-29T12:00:00Z",
    "2026-13-01T00:00:00Z",
    "2026-01-00T00:00:00Z",
    "2026-01-01T25:00:00Z",
    "2026-01-01T00:60:00Z",
    "2026-01-01T00:00:00+24:00",
    "not a date",
    8640000000000001,
    -8640000000000001,
    true,
    false,
    {},
    [],
  ])("rejects invalid/ambiguous date %j in every date field", (value) => {
    for (const version of [Version.V1, Version.V2]) {
      for (const field of fields) {
        const json = JSON.stringify(
          makeData(version, makeTask({ [field]: value }))
        );
        expect(() => parseJSON(json, version)).toThrow(/Invalid date/);
      }
    }
  });

  test("rejects non-finite numeric timestamps in JSON", () => {
    const json = JSON.stringify(
      makeData(Version.V1, makeTask({ dueTime: "overflow" }))
    ).replace('"overflow"', "1e400");
    expect(() => parseJSON(json, Version.V1)).toThrow(
      /Invalid date.*received Infinity/
    );
  });

  test("legacy V0 imports still load without dates", () => {
    const loaded = parseJSON(
      JSON.stringify({
        tasks: [
          {
            taskName: "Old",
            key: 1,
            topics: [],
            completed: false,
            thisWeek: false,
          },
        ],
        topics: [],
      }),
      Version.V1
    );
    expect(loaded.tasks[0].name).toBe("Old");
    fields.forEach((field) => expect(loaded.tasks[0][field]).toBeUndefined());
  });

  const writers = [
    [
      "V1 semipure",
      (task) => completeTaskV1Semipure([task], 1)[0],
      (task, status) => setTaskFinishStatusV1Semipure([task], 1, status)[0],
      (task, date) => setTaskDueTimeV1Semipure([task], 1, date)[0],
    ],
    [
      "V1 legacy",
      (task) => {
        const publish = jest.fn();
        getCompleteTaskV1(publish, [task], 1)();
        return publish.mock.calls[0][0][0];
      },
      (task, status) => {
        const publish = jest.fn();
        getSetTaskFinishStatusV1(publish, [task], 1)(status);
        return publish.mock.calls[0][0][0];
      },
      (task, date) => {
        const publish = jest.fn();
        getSetTaskDueTimeV1(publish, [task], 1)(date);
        return publish.mock.calls[0][0][0];
      },
    ],
    [
      "V2",
      (task) => completeTaskV2({ 1: task }, 1)[1],
      (task, status) => setTaskFinishStatusV2({ 1: task }, 1, status)[1],
      (task, date) => setTaskDueTimeV2({ 1: task }, 1, date)[1],
    ],
  ];

  test.each(writers)(
    "%s writers store Dates and preserve finishing semantics",
    (_name, complete, finish, setDue) => {
      const completed = complete(makeTask());
      expect(completed.lastFinished).toEqual(new Date(iso));
      expect(completed.finishStatus).toBe(FinishedState.Completed);
      const reopened = complete(completed);
      expect(reopened.finishStatus).toBe(FinishedState.NotFinished);
      expect(reopened.lastFinished).toBe(completed.lastFinished);
      for (const status of [
        FinishedState.Completed,
        FinishedState.Irrelevant,
        FinishedState.Impossible,
      ]) {
        const task = finish(makeTask(), status);
        expect(task.lastFinished).toEqual(new Date(iso));
        expect(task.finishStatus).toBe(status);
        // Explicit status changes retain the legacy completed flag.
        if ("completed" in task) expect(task.completed).toBe(false);
        expect(finish(task, FinishedState.NotFinished).lastFinished).toBe(
          task.lastFinished
        );
      }
      const deadline = getFutureDate(2 * 60 * 60);
      const task = setDue(makeTask(), deadline);
      expect(task.dueTime).toBeInstanceOf(Date);
      expect(task.dueTime.toISOString()).toBe("2026-12-07T14:34:56.789Z");
      const cleared = setDue(task, undefined);
      expect(cleared.dueTime).toBeUndefined();
      expect(JSON.parse(JSON.stringify(cleared))).not.toHaveProperty("dueTime");
    }
  );

  test.each(fields)(
    "V1 compares %s by instant, including undefined",
    (field) => {
      const task = makeTask({ [field]: new Date(iso) });
      expect(
        compareV1([task], [], [{ ...task, [field]: new Date(iso) }], [])
      ).toBe(true);
      expect(
        compareV1(
          [task],
          [],
          [{ ...task, [field]: new Date(Date.parse(iso) + 1) }],
          []
        )
      ).toBe(false);
      expect(compareV1([task], [], [{ ...task, [field]: undefined }], [])).toBe(
        false
      );
      expect(compareV1([makeTask()], [], [makeTask()], [])).toBe(true);
      expect(
        datesEqual(new Date(iso), new Date("2026-12-07T13:34:56.789+01:00"))
      ).toBe(true);
    }
  );

  test.each([undefined, new Date(iso)])(
    "deadline selection sets and clears dates while the current-value option does nothing (%s)",
    (currentDueTime) => {
      const setDueTime = jest.fn();
      render(
        <Task
          id={1}
          name="Task"
          taskTopics={[]}
          setDueTime={setDueTime}
          currentDueTime={currentDueTime}
        />
      );
      const select = screen.getByRole("combobox");
      if (currentDueTime)
        fireEvent.change(select, { target: { value: "default" } });
      expect(setDueTime).not.toHaveBeenCalled();
      fireEvent.change(select, { target: { value: "2hrs" } });
      expect(setDueTime).toHaveBeenCalledTimes(1);
      expect(setDueTime).toHaveBeenCalledWith(
        1,
        new Date("2026-12-07T14:34:56.789Z")
      );
      if (currentDueTime)
        fireEvent.change(select, { target: { value: "default" } });
      expect(setDueTime).toHaveBeenCalledTimes(1);
      fireEvent.change(select, { target: { value: "none" } });
      expect(setDueTime).toHaveBeenCalledTimes(2);
      expect(setDueTime).toHaveBeenLastCalledWith(1, undefined);
    }
  );

  test.each([Version.V1, Version.V2])(
    "invalid JSON dates do not replace application state in %s",
    (version) => {
      const appData = makeData(version, makeTask({ dueTime: new Date(iso) }));
      const before = JSON.stringify(appData);
      const setAppData = jest.fn();
      const invalid = makeData(
        version,
        makeTask({ dueTime: iso, lastFinished: "2026-02-30T12:00:00Z" })
      );
      jest.spyOn(window, "FileReader").mockImplementation(() => ({
        readAsText() {
          this.onload({ target: { result: JSON.stringify(invalid) } });
        },
      }));
      const { container } = render(
        <ImportExport
          appData={appData}
          setAppData={setAppData}
          targetVersion={version}
        />
      );
      fireEvent.click(screen.getByRole("button", { name: /Import \/ Export/ }));
      fireEvent.change(container.querySelector('input[type="file"]'), {
        target: {
          files: [new File([""], "invalid.json", { type: "application/json" })],
        },
      });
      expect(console.error).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          message: expect.stringMatching(/Invalid date/),
        })
      );
      expect(setAppData).not.toHaveBeenCalled();
      expect(JSON.stringify(appData)).toBe(before);
    }
  );
});
