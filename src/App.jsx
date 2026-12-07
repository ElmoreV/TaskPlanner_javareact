import ViewSelector from "./ViewSelector";
import TaskList from "./TaskViews/TaskList.jsx";
import AllTasksList from "./TaskViews/AllTasksList";
import TaskGraphView from "./TaskViews/TaskGraphView.jsx";
import PlannedList from "./TaskViews/PlannedList.jsx";
import { useState } from "react";
import ImportExport from "./ImportExport/ImportExport.tsx";
import Theme from "./Theme";
import AddTaskView from "./TaskViews/NewTaskList.jsx";
import { initialTasksV1, initialTopicsV1 } from "./InitialState_V1.ts";
import {
  convert_v1_to_v2,
  convert_v2_to_v1,
  ensureRoundtripStability,
} from "./Converters/Migration_V1_V2/UpdateV1ToV2.ts";
import {
  initialTags,
  initialTasks,
  initialPlannedTaskIdList,
  initialTagTasks,
} from "./InitialState_V2.ts";
import { Version } from "./Structure/Versions.ts";
import { TestDraggedItem, TestHoverOverItem } from "./TestItem.jsx";
import { View } from "./Structure/View";

// 1. Go through all tasks and search if their .supertasks list contains [task.id] N*E(M) , E(M) is avg of supertasks per task
// 2. Go through all tasks and search if the ids match one of the .subtasks List N*P P is # of subtasks in task

// type AppData = {
//   topics: V1_Topic[];
//   tasks: V1_Task[];
// }

function App() {
  console.debug("Rendering App");

  const [debugMode, setDebugMode] = useState(false);

  //v1
  const [appData, setAppData] = useState({
    topics: initialTopicsV1,
    tasks: initialTasksV1,
  });

  // const [topics, setTopics] = useState(initialTopicsV1);
  // const [tasks, setTasks] = useState(initialTasksV1)

  // const  [tasks, setTasks] = useState([])
  // Should use generation functions here, to make it immediately issueless

  // const [topics,setTopics] = useState([])
  // createNewRootTopic(topics,...)
  // should up generation functions here

  const [view, setView] = useState(View.VIEW_ALL_TASKS);
  const [fancy, setFancy] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [filterSettingsByView, setFilterSettingsByView] = useState({});

  const setCurrentViewFilterSettings = (updateSettings) => {
    setFilterSettingsByView((previous) => ({
      ...previous,
      [view]: updateSettings(previous[view]),
    }));
  };

  const onMakeFancyChange = () => {
    setFancy(!fancy);
  };

  const onTest2 = () => {
    ensureRoundtripStability(appData.tasks, appData.topics);
    const { newTaskMap, newTagMap, newTagTaskMap, newPlannedTaskIds } =
      convert_v1_to_v2(appData.tasks, appData.topics);
    const res2 = convert_v2_to_v1(
      newTaskMap,
      newTagMap,
      newTagTaskMap,
      newPlannedTaskIds
    );
    const { topicsV1, tasksV1 } = res2;
    setAppData({ topics: topicsV1, tasks: tasksV1 });
  };

  const onLogStatistics = () => {
    const countTopics = (topics) =>
      topics.reduce(
        (count, topic) => count + 1 + countTopics(topic.subtopics),
        0
      );
    console.log(
      JSON.stringify(
        {
          tasks: appData.tasks.length,
          topics: countTopics(appData.topics),
          taskTopicAssignments: appData.tasks.reduce(
            (count, task) => count + task.topics.length,
            0
          ),
        },
        null,
        2
      )
    );
  };

  const onDarkModeChange = () => {
    setDarkMode(!darkMode);
  };

  const onDebugModeChange = () => {
    setDebugMode(!debugMode);
  };

  return (
    <Theme darkMode={darkMode}>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css"
      />

      <div className="App">
        <div className="contents">
          <ImportExport
            appData={appData}
            setAppData={setAppData}
            targetVersion={Version.V1}
          />
          <ViewSelector viewSetter={setView} />
          {view === View.VIEW_ADD_TASKS && (
            <AddTaskView
              appData={appData}
              setAppData={setAppData}
              fancy={fancy}
              filterSettings={filterSettingsByView[view]}
              setFilterSettings={setCurrentViewFilterSettings}
            />
          )}
          {view === View.VIEW_ALL_TASKS && (
            <TaskList
              appData={appData}
              setAppData={setAppData}
              fancy={fancy}
              filterSettings={filterSettingsByView[view]}
              setFilterSettings={setCurrentViewFilterSettings}
            />
          )}
          {view === View.VIEW_PLANNED_TASKS && (
            <PlannedList
              appData={appData}
              setAppData={setAppData}
              fancy={fancy}
              filterSettings={filterSettingsByView[view]}
              setFilterSettings={setCurrentViewFilterSettings}
            />
          )}
          {view === View.VIEW_DAILY_PLANNING}
          {view === View.VIEW_COMPLETE_TASKS}
          {view === View.VIEW_TASK_GRAPH && (
            <TaskGraphView
              appData={appData}
              filterSettings={filterSettingsByView[view]}
              setFilterSettings={setCurrentViewFilterSettings}
            />
          )}
          {view === View.VIEW_TAG_ALL_TASKS && (
            <AllTasksList
              appData={appData}
              setAppData={setAppData}
              fancy={fancy}
              filterSettings={filterSettingsByView[view]}
              setFilterSettings={setCurrentViewFilterSettings}
            />
          )}

          <div classStr="settingsUI">
            {/* <label><input
              type="checkbox"
              name='MakeFancy'
              onChange={onMakeFancyChange}
              className="form-check-input"
              defaultChecked={fancy}
            />Fancy layout</label><br /> */}
            <label>
              <input
                type="checkbox"
                name="DarkMode"
                onChange={onDarkModeChange}
                className="form-check-input"
                defaultChecked={darkMode}
              />
              Dark Mode
            </label>
          </div>
        </div>
        <a
          href="https://github.com/ElmoreV/TaskPlanner_javareact"
          target="_blank"
        >
          <button>
            {" "}
            <i className="fa fa-github"></i> GitHub: ElmoreV
          </button>
        </a>
        <br />
        <label>
          <input
            type="checkbox"
            name="DebugMode"
            onChange={onDebugModeChange}
            className="form-check-input"
            defaultChecked={debugMode}
          />
          Debug Mode
        </label>
        <button onClick={onTest2}>Test2</button>
        <button onClick={onLogStatistics}>Log statistics</button>
      </div>
      <TestDraggedItem />
      <TestHoverOverItem />
    </Theme>
  );
}

export default App;
