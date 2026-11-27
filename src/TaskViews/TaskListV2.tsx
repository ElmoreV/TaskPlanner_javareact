import { useState, useEffect } from "react";
import React from "react";
import {
  TagMap,
  TagTasksMap,
  TaskMap,
  TaskTagsMap,
} from "../Structure/V2_types.ts";
import TaskContainerV2 from "../Tasks/TaskContainerV2.tsx";
import TagContainer from "../Tags/TagContainerV2.tsx";
import { generateEmptyTagV2 } from "../Tags/TagHelperV2.ts";
import FilterBar from "../Filters/FilterBar";
import { useTaskFilter } from "../Filters/useTaskFilter";
import type {
  FilterSettings,
  FilterSettingsSetter,
} from "../Filters/FilterTypes";
import { View } from "../Structure/View";

const TaskListV2 = (props: TaskListPropsV2) => {
  console.debug("Rendering TaskListV2");
  const { appData, setAppData, fancy, filterSettings, setFilterSettings } =
    props;
  const taskFilter = useTaskFilter(
    appData,
    View.VIEW_ALL_TASKS,
    filterSettings,
    setFilterSettings
  );
  const { tagMap, taskMap, tagTasksMap, plannedTaskIdList } = appData;
  // Invert the tagTaskMap
  // So that we have
  // taskTagsMap[taskId] = [tagId1, tagId2, ...]
  // to do this: initialize with empty array (1) and add tagIds to it (2)
  const taskTagsMap: TaskTagsMap = {};
  for (const taskId in taskMap) {
    if (!taskTagsMap[taskId]) {
      taskTagsMap[taskId] = [];
    }
  }
  for (const tagId in tagTasksMap) {
    for (const taskId of tagTasksMap[tagId]) {
      taskTagsMap[taskId].push(Number(tagId));
    }
  }

  const showUntaggedTasks = () => {
    // 1. Find all tasks that are not tagged
    // 2. Find all of those that are 'root' tasks (no supertasks)
    // 2. Show them (and their subtasks)
    const taggedTaskIds = new Set<number>();
    for (const tagId in tagTasksMap) {
      const taskIds = tagTasksMap[tagId];
      taskIds.forEach((tid) => taggedTaskIds.add(tid));
    }

    return (
      <div key="untagged-tasks">
        {Object.keys(taskMap)
          .filter((tid) => !taggedTaskIds.has(Number(tid)))
          .filter((tid) => taskMap[tid].parentTaskIds.length === 0)
          .map((taskId) =>
            recursiveShowTaskDAG(Number(taskId), undefined, undefined)
          )}
      </div>
    );
  };

  const createTaskReactElement = (
    taskId: number,
    parentTaskId: number | undefined,
    parentTagId: number | undefined
  ) => {
    return (
      <TaskContainerV2
        appData={appData}
        setAppData={setAppData}
        taskId={taskId}
        taskTagsMap={taskTagsMap}
        parentTaskId={parentTaskId}
        currentTagId={parentTagId}
        currentTagName={parentTagId && tagMap[parentTagId].name}
        fancy={fancy}
      />
    );
  };

  const createTagReactElement = (tagId: number) => {
    return (
      <TagContainer tagId={tagId} appData={appData} setAppData={setAppData} />
    );
  };

  const recursiveShowTaskDAG = (
    taskId: number,
    parentTaskId: number | undefined,
    parentTagId: number | undefined
  ) => {
    // 1. Show task
    // 2. Show all subtasks

    // Return the following HTML structure
    //  <>
    //      <li tag.id - parentTask.id - task id>
    //      <Task>
    //      <ul>
    //          subtasks
    //
    return (
      <>
        <li key={`tk-${parentTagId}-${parentTaskId}-${taskId}`}>
          {createTaskReactElement(taskId, parentTaskId, parentTagId)}
        </li>
        <ul key={`tk-${parentTagId}-${parentTaskId}-${taskId}-subtasks`}>
          {taskMap[taskId].unfolded &&
            taskMap[taskId].childTaskIds.map((childTaskId) =>
              recursiveShowTaskDAG(childTaskId, taskId, parentTagId)
            )}
        </ul>
      </>
    );
  };

  const showTagDAG = () => {
    // 1. Find all root tags
    // 2. Show them (and their subtags)
    return Object.keys(tagMap)
      .filter((tagId) => tagMap[tagId].parentTagIds.length === 0)
      .map((tagId) => recursiveShowTagDAG(Number(tagId)));
  };

  const recursiveShowTagDAG = (tagId: number) => {
    if (!taskFilter.isTagVisible(tagMap[tagId])) return null;
    // 1. Show topic
    // 2. Show all subtopics (and their subtopics and tasks)
    // 3. Show all tasks

    // Return the following HTML structure
    //  <div div_topic_id>
    //      <li>
    //          <Topic>
    //      <ul>
    //          Other subtopics
    //      <ul>
    //          Tasks inside of topic
    return (
      <div key={"div-tg-" + tagId}>
        <li key={"tg-" + tagId}>{createTagReactElement(tagId)}</li>
        <ul key={"tg-" + tagId + "-tags"}>
          {tagMap[tagId].unfolded &&
            tagMap[tagId].childTagIds.map((childTagId) => {
              return recursiveShowTagDAG(childTagId);
            })}
        </ul>
        <ul key={"tg-" + tagId + "-tasks"}>
          {tagMap[tagId].unfolded &&
            tagTasksMap[tagId].map((taskId) =>
              recursiveShowTaskDAG(taskId, undefined, tagId)
            )}
        </ul>
      </div>
    );
  };
  // const addRootTag = (tagMap: TagMap) => {
  //   console.log("Adding root tag");
  //   const newTagMap = { ...tagMap };
  //   const newTag = generateEmptyTagV2(newTagMap);
  //   newTagMap[newTag.id] = newTag;
  //   // return {newTagMap;
  // };

  const addRootTagCallback = () => {
    setAppData((oldAppData: AppData) => {
      const newTag = generateEmptyTagV2(oldAppData.tagMap);
      console.log(newTag);
      console.log(oldAppData.tagMap);
      console.log(oldAppData.tagTasksMap);
      console.log({ ...oldAppData.tagTasksMap, [newTag.id]: [] });
      return {
        ...oldAppData,
        tagMap: {
          ...oldAppData.tagMap,
          [newTag.id]: newTag,
        },
        tagTasksMap: { ...oldAppData.tagTasksMap, [newTag.id]: [] },
      };
    });
  };

  /// Add filters
  // TODO: add due filter
  // TODO: hide completed filter
  // TODO: show repeated only filter

  // Add selection mechanisms

  // Add due date mechanisms

  return (
    <div className="task-list">
      <FilterBar taskFilter={taskFilter}>
        <button onClick={addRootTagCallback}> Add new root tag </button>
      </FilterBar>
      <h1>Tag Task DAG </h1>
      <ul key="root-tags">
        {showUntaggedTasks()}
        {showTagDAG()}
      </ul>
      <button onClick={() => console.log(appData)}>Test Function</button>
    </div>
  );
};

interface AppData {
  tagMap: TagMap;
  taskMap: TaskMap;
  tagTasksMap: TagTasksMap;
  plannedTaskIdList: number[];
}

interface TaskListPropsV2 {
  appData: AppData;
  setAppData: (appData: AppData) => void;
  fancy: boolean;
  filterSettings: FilterSettings;
  setFilterSettings: FilterSettingsSetter;
}

export { TaskListV2 };
