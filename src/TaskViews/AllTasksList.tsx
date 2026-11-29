import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import TaskContainer from "../Tasks/TaskContainer";
import { getSelectableTags } from "../Tasks/TaskTagHelpers.js";
import FilterBar from "../Filters/FilterBar";
import { useTaskFilter } from "../Filters/useTaskFilter";
import { View } from "../Structure/View";
import type { TaskID, TagID } from "../Structure/IDs.ts";
import type { V1_Task, V1_Topic } from "../Structure/V1_types.ts";

// Need a stable object, even for empty arrays. Object.is([],[]) will be false.
const EMPTY_PARENT_PATHS: string[] = [];
const EMPTY_TAGS: [] = [];

// Each chip contains its tag ID, full path, and displayed label.
//map of: {id, {id,name,full_path,[id1,id2]}}
// Returns [{id:1, "parent1/tagName", "parent1/tagName"},..] when showFullTagPaths is true
// Returns [{id:1, "parent1/tagName", "tagName"},..] when showFullTagPaths is false
const buildTaskTags = (
  topicIds: readonly number[],
  tagsById,
  showFullTagPaths: boolean
): { id: TagID; path: string; label: string }[] =>
  topicIds.map((topicId) => {
    const id = topicId as TagID;
    const tag = tagsById.get(id);
    const path: string = tag?.path || `Unknown tag (${id})`;
    const label: string = tag
      ? showFullTagPaths
        ? tag.path
        : tag.name
      : `Unknown tag (${id})`;
    return { id, path, label };
  });

// Returns a cached FUNCTIOON
// Supply the complete task list so filtered and folded supertasks stay in paths.
const createParentTaskPathLookupV1 = (
  tasks: readonly V1_Task[]
): ((taskId: TaskID, fullPaths: boolean) => string[]) => {
  const parentsById = new Map<TaskID, { id: TaskID; name: string }[]>();
  tasks.forEach((task) => {
    const parent = { id: task.id as TaskID, name: task.name };
    new Set(task.subTaskIds || []).forEach((id) => {
      const childId = id as TaskID;
      const parents = parentsById.get(childId) || [];
      parentsById.set(childId, [...parents, parent]);
    });
  });

  const shortPathsById = new Map<TaskID, string[]>();
  parentsById.forEach((parents, id) => {
    shortPathsById.set(id, parents.map((parent) => parent.name));
  });

  // Calculate full paths only when requested, reusing shared ancestors and
  // repeated task rows for as long as the caller retains this lookup.
  // Assumes a DAG; cycles make cached paths depend on lookup order.
  const cachedPaths = new Map<TaskID, string[]>();
  // Example: grandparent A -> parent B -> { id: 44, name: "I'm a leaf!" }.
  // getPaths(44) returns ["grandparent A/parent B"], excluding the leaf task's name.
  // A task without supertasks returns [].
  const getPaths = (
    taskId: TaskID,
    ancestors: readonly TaskID[] = []
  ): string[] => {
    const cached = cachedPaths.get(taskId);
    if (cached !== undefined) return cached;
    const currentPath = [...ancestors, taskId];
    const paths = (parentsById.get(taskId) || []).flatMap((parent) => {
      // Stops cyclic traversal; does not validate relationships.
      if (currentPath.includes(parent.id)) return [];
      const prefixes = getPaths(parent.id, currentPath);
      return prefixes.length>0
        ? prefixes.map((prefix) => `${prefix}/${parent.name}`)
        : [parent.name];
    });
    const uniquePaths = [...new Set(paths)];
    cachedPaths.set(taskId, uniquePaths);
    return uniquePaths;
  };

  return (taskId: TaskID, fullPaths: boolean): string[] =>
    fullPaths
      ? getPaths(taskId)
      : shortPathsById.get(taskId) ?? EMPTY_PARENT_PATHS;
};

const AllTasksList = ({
  appData,
  setAppData,
  fancy,
  filterSettings,
  setFilterSettings,
}) => {
  const tasks: V1_Task[] = appData.tasks;
  const topics: V1_Topic[] = appData.topics;

  // View settings
  const [showFullTagPaths, setShowFullTagPaths] = useState(false);
  const [showFullParentPaths, setShowFullParentPaths] = useState(false);

  //Filtering
  const taskFilter = useTaskFilter(
    appData,
    View.VIEW_TAG_ALL_TASKS,
    filterSettings,
    setFilterSettings
  );
  const { isTaskVisible } = taskFilter;
  // The filter reads only the ID; V1 stores it as an ordinary number.
  const visibleTasks = tasks.filter((task) =>
    isTaskVisible({ id: task.id as TaskID })
  );

  // Prepare task display data
  // Needed for performance
  const tasksById = new Map<TaskID, V1_Task>(
    tasks.map((task) => [task.id as TaskID, task])
  );
  // Needs a better name
  const selectableTags = useMemo(() => getSelectableTags(topics), [topics]);
  // {id, {id,name,full_path,[id1,id2]}}
  const tagsById = useMemo(
    () => new Map(selectableTags.map((tag) => [tag.id, tag])),
    [selectableTags]
  );

  const tagsByTaskId = useMemo(
    () => new Map(tasks.map((task) => [
      task.id as TaskID,
      task.topics.length
        ? buildTaskTags(task.topics, tagsById, showFullTagPaths)
        : EMPTY_TAGS,
    ])),
    [tasks, tagsById, showFullTagPaths]
  );

  // Review: needs documentation
  const getParentTaskPaths = useMemo(
    () => createParentTaskPathLookupV1(tasks),
    [tasks]
  );

  // Rendering tasks
  const renderTask = (
    task: V1_Task,
    supertasks: readonly TaskID[] = []
  ): ReactElement => {

    const taskId = task.id as TaskID;
    const currentPath = [...supertasks, taskId];
    // Deduplicate subTaskIds (or empty)
    // Filter id for
    //  - if the tasksById has the id
    //  - if the current path doesn't already include the id
    //  - if the task is visible
    // returns a set/array of (a subset of) task.subTaskIds
    const children = [...new Set((task.subTaskIds || []) as TaskID[])].filter(
      (id) =>
        tasksById.has(id) &&
        !currentPath.includes(id) && // current-path cycle prevention
        isTaskVisible({ id })
    );

    const tags = tagsByTaskId.get(taskId);

    return (
      <li key={task.id}>
        <TaskContainer
          view={View.VIEW_TAG_ALL_TASKS}
          task={task}
          setAppData={setAppData}
          fancy={fancy}
          parentTaskPaths={getParentTaskPaths(taskId, showFullParentPaths)}
          tags={tags}
          selectableTags={selectableTags}
        />
        {task.unfolded && children.length > 0 && (
          <ul>
            {children.map((id) => 
              renderTask(tasksById.get(id)!, currentPath)
            )}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="task-list" role="region" aria-label="All tasks">
      <FilterBar taskFilter={taskFilter}>
        <label>
          <input
            type="checkbox"
            checked={showFullTagPaths}
            onChange={(event) => setShowFullTagPaths(event.target.checked)}
          />
          Show full tag paths
        </label>
        <label>
          <input
            type="checkbox"
            checked={showFullParentPaths}
            onChange={(event) => setShowFullParentPaths(event.target.checked)}
          />
          Show full parent paths
        </label>
      </FilterBar>
      {visibleTasks.length ? (
        <ul>{visibleTasks.map((task) => renderTask(task))}</ul>
      ) : (
        <p>{tasks.length ? "No matching tasks." : "No tasks yet."}</p>
      )}
    </div>
  );
};

export default AllTasksList;
