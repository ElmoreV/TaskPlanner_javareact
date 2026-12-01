import { useState, useRef, useEffect, memo, useMemo } from "react";
import TaskContent from "./TaskContent.tsx";
import { FinishedState } from "../Structure/TaskInterfaces.tsx";
import {
  translateLastCompletedDatetime,
  translateTimeDifference,
} from "./TaskHelperFuncs.js";
import { convertDueDateNameToSeconds, getFutureDate } from "../Timing.ts";

// Outside of component to prevent rerender
const SELECTED_STYLE = {
      outline: "dashed 2px", // border affects the total size of the element
    };
const UNSELECTED_STYLE = {};

// Outside of component to prevent recreation during every rerender (improve memoization)
// takes function like (e)=> do(e)
// and returns: e.stopPropagation; do(e);
const captureClick = (func) => {
  const wrapper = (e) => {
    if (func) {
      e.stopPropagation();
      return func();
    }
  };
  return wrapper;
};

const captureClick1= captureClick(() =>{});

const Task = (props) => {
  const {
    id,
    name,
    setTaskName,
    deleteTask,
    completed,
    completeTask,
    toggleFold,
    unfolded,
    taskFinishStatus,
    setTaskFinishStatus,
    currentTopicName,
    currentTopicId,
    moveTasks,
    currentTopicViewIndex,
    scheduled,
    planned,
    plan,
    unplan,
    currentSuperTaskId,
    repeated,
    toggleRepeatTask,
    taskLastCompletion,
    selectedTasks,
    addToSelection,
    deleteFromSelection,
    selected,
    duplicateTask,
    removeInstance,
    taskTopics,
    addSubTask,
    hasSubTasks,
    fancy,
    setDueTime,
    currentDueTime,
    // Review the below
    parentTaskPaths,
    tags,
    selectableTags,
    onTopicChange,
  } = props;
  // console.debug("Rendering Task: " + name)
  const folded_symbol = ">";
  const unfolded_symbol = "v";

  if (taskFinishStatus === undefined) {
    // TODO: implement something here
    
  }

  const [isEditing, setIsEditing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDraggingAllowed, setIsDraggingAllowed] = useState(true);

  // let repeated = true
  const markTaskIrrelevant = () => {
    if (taskFinishStatus == FinishedState.Irrelevant) {
      setTaskFinishStatus(id, FinishedState.NotFinished);
    } else {
      setTaskFinishStatus(id, FinishedState.Irrelevant);
    }
  };

  const markTaskImpossible = () => {
    if (taskFinishStatus == FinishedState.Impossible) {
      setTaskFinishStatus(id, FinishedState.NotFinished);
    } else {
      setTaskFinishStatus(id, FinishedState.Impossible);
    }
  };



  const handleDragStart = (e) => {
    setIsDragging(true);
    e.dataTransfer.setData("Type", "Task");
    e.dataTransfer.setData("TaskId", id);
    e.dataTransfer.setData("TopicName", currentTopicName);
    e.dataTransfer.setData("TopicId", currentTopicId);
    e.dataTransfer.setData("SuperTaskId", currentSuperTaskId);
    console.info("Dragging task");
    console.log("Inside dragging task");
    // console.log(tasks)
  };
  const handleDragEnd = () => {
    console.info("Stop dragging task");
    setIsDragging(false);
  };

  const handleDuplicateDragStart = (e) => {
    e.stopPropagation();
    setIsDragging(true);
    e.dataTransfer.setData("Type", "TaskDuplicate");
    e.dataTransfer.setData("TaskId", id);
    console.info("Duplicate dragging task");
  };

  const handleDuplicateDragEnd = (e) => {
    e.stopPropagation();
    console.info("Stop duplicate dragging task");
    setIsDragging(false);
  };

  const handleToggleFold = () => {
    if (!isEditing) {
      toggleFold(id);
    }
  };

  function getDropZone(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    // const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (y < rect.height * 0.4) {
      return "before";
    } else if (y > rect.height * 0.6) {
      return "after";
    } else {
      return "inside";
    }
  }

  const handleTaskDrop = (e) => {
    // A task is dragged and dropped in this task
    const dropZone = getDropZone(e);
    if (!moveTasks) {
      return;
    }
    const parseNumberData = (data: string): number | undefined => {
      if (
        data === "" ||
        data === "null" ||
        data === "undefined" ||
        data === null ||
        data === undefined
      ) {
        return undefined;
      }
      return Number(data);
    };

    // dragged task
    const task_id = Number(e.dataTransfer.getData("TaskId"));
    const oldTopicId = parseNumberData(e.dataTransfer.getData("TopicId"));
    const oldSuperTaskId = parseNumberData(e.dataTransfer.getData("SuperTaskId"));
    console.info(
      `Dropped task with id ${task_id} with old topic id ${oldTopicId}/ old supertask id ${oldSuperTaskId} on task (id:${id}) within topic with id ${currentTopicId}/ supertask with id ${currentSuperTaskId}`
    );
    console.info(selectedTasks);
    const taskIds = [];
    const oldTopicIds = [];
    const oldSuperTaskIds = [];
    if (selectedTasks && selectedTasks.length > 0) {
      selectedTasks.forEach((st) => {
        console.info(
          `Changing location of task with id ${st.taskId} from topic with id ${st.topicId}/supertask with id ${st.superTaskId}`
        );
        taskIds.push(st.taskId);
        oldTopicIds.push(parseNumberData(st.topicId));
        oldSuperTaskIds.push(parseNumberData(st.superTaskId));
      });
    }
    // check if the task is already in the right location
    const alreadyInSelection =
      selectedTasks &&
      selectedTasks.some(
        (st) =>
          st.taskId === task_id &&
          parseNumberData(st.topicId) === oldTopicId &&
          parseNumberData(st.superTaskId) === oldSuperTaskId
      );
    if (!alreadyInSelection) {
      // prepend the task to the input arguments
      taskIds.unshift(task_id);
      oldTopicIds.unshift(oldTopicId);
      oldSuperTaskIds.unshift(oldSuperTaskId);
    }

    console.log(taskIds, oldTopicIds, oldSuperTaskIds);

    if (dropZone == "before") {
      moveTasks(
        taskIds,
        oldTopicIds,
        oldSuperTaskIds,
        currentTopicId,
        currentTopicViewIndex,
        currentSuperTaskId,
        id,
        false
      );
    } else if (dropZone == "inside") {
      moveTasks(
        taskIds,
        oldTopicIds,
        oldSuperTaskIds,
        undefined,
        undefined,
        id,
        undefined,
        false
      );
    } else if (dropZone == "after") {
      moveTasks(
        taskIds,
        oldTopicIds,
        oldSuperTaskIds,
        currentTopicId,
        currentTopicViewIndex !== undefined
          ? currentTopicViewIndex + 1
          : undefined,
        currentSuperTaskId,
        id,
        true
      );
    } else {
      console.warn("In handleTaskDrop, dropZone is invalid");
    }
  };

  const handleTaskDuplicateDrop = (e) => {
    // A task is duplicate dragged and dropped in this task
    const dropZone = getDropZone(e);
    if (!duplicateTask) {
      return;
    }
    const parseNumberData = (data: string): number | undefined => {
      if (
        data === "" ||
        data === "null" ||
        data === "undefined" ||
        data === null ||
        data === undefined
      ) {
        return undefined;
      }
      return Number(data);
    };
    const taskId = Number(e.dataTransfer.getData("TaskId"));
    console.info(
      `Duplicate dropped task with id ${taskId} on this topic with id ${currentTopicId}/the supertask with id ${currentSuperTaskId}`
    );
    const taskIds = [];
    if (selectedTasks && selectedTasks.length > 0) {
      selectedTasks.forEach((st) => {
        console.info(
          `Duplicating task with id ${st.taskId} to topic with id ${currentTopicId}`
        );
        taskIds.push(st.taskId);
      });
    }
    // check if the dragged task is already in the right location
    const alreadyInSelection =
      selectedTasks &&
      selectedTasks.some(
        (st) =>
          st.taskId === taskId
      );
    if (!alreadyInSelection) {
      // prepend the task to the input arguments
      taskIds.unshift(taskId);
    }
    if (dropZone === "before")
    {
      // so we give the currentTopicId, the currentTopicViewIndex and the currentSuperTaskId, and the id.
      // why do we need the id?
      duplicateTask(
        taskIds, // to be duplicated
        currentTopicId, // topic id of task on which is dropped
        currentTopicViewIndex, // topic id view index on which is dropped
        currentSuperTaskId, // supertask in which this task is currently viewed
        id // the id of this task
      );
    } else if (dropZone === "inside")
    {
      duplicateTask(
        taskIds,
        undefined, // no known topic id
        undefined, // no known topic view index
        id, // would be new supertask
        undefined // unclear on what is dropped
      );

    }
    else if (dropZone === "after")
    {
      duplicateTask(
        taskIds,
        currentTopicId,
        currentTopicViewIndex !== undefined? currentTopicViewIndex+1 : undefined,
        currentSuperTaskId,
        id,
        true
      ); 
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    console.info("Dropping on a task");
    const type = e.dataTransfer.getData("Type");

    if (type == "Task") {
      handleTaskDrop(e);
    } else if (type == "TaskDuplicate") {
      handleTaskDuplicateDrop(e);
    } else {
      console.info("On a task, you can only drop another task (not a topic)");
    }

    e.target.setAttribute("dropZone", null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    // this is not perfect, because I always want the <div class='task'> to be the target..
    const dropZone = getDropZone(e);
    e.currentTarget.setAttribute("dropZone", dropZone);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.target.setAttribute("dropZone", null);
  };

  const onDueDateChange = (event) => {
    const dueDateName = event.target.value;
    console.log("Setting due date");
    if (dueDateName === "noChange") {
      return;
    }
    setDueTime(id, getFutureDate(convertDueDateNameToSeconds(dueDateName)));
  };

  let class_str = "task";
  // Completion has precedence over planned
  if (completed || taskFinishStatus === FinishedState.Completed) {
    class_str = "taskCompleted";
  } else if (taskFinishStatus === FinishedState.Irrelevant) {
    class_str = "taskIrrelevant";
  } else if (taskFinishStatus === FinishedState.Impossible) {
    class_str = "taskImpossible";
  } else if (planned) {
    class_str = "taskPlanned";
  } else if (scheduled) {
    class_str = "taskPlanned";
  } else if (repeated) {
    class_str = "taskRepeated";
  } else if (hasSubTasks) {
    class_str = "taskIncompleteParent";
  }

  let selectStyle = selected? SELECTED_STYLE : UNSELECTED_STYLE;
  let dueTimeStr: string | undefined = undefined;
  if (currentDueTime) {
    dueTimeStr = translateTimeDifference(currentDueTime);
    console.log("Due time str");
    console.log(currentDueTime);
    console.log(dueTimeStr);
  }

  const toggleEdit = () => {
    setIsEditing(true);
    // TODO: Should actually clear the entire selection maybe?
    if (selected) {
      deleteFromSelection(id, currentTopicId, currentSuperTaskId);
    }
    setIsDraggingAllowed(false);
    // inputRef.current.focus()
    // TODO: set focus on text edit box
  };




  const inputRef = useRef(null);
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]); // Dependency array ensures this runs only when isEditing changes


  const unselect = (func) => {
    const wrapper = (e) => {
      if (selected) {
        deleteFromSelection(id, currentTopicId, currentSuperTaskId);
      }
      return func();
    };
    return wrapper;
  };

  const dragHandlers =
    isDraggingAllowed && moveTasks
      ? {
          draggable: true,
          onDragStart: handleDragStart,
          onDragEnd: handleDragEnd,
        }
      : undefined;
  const dropHandlers =
    isDragging || (!moveTasks && !duplicateTask)
      ? {}
      : {
          onDrop: handleDrop,
          onDragOver: handleDragOver,
          onDragLeave: handleDragLeave,
        };
  const textEditHandlers = useMemo(() => {

    const handleChange = (e) => {
      console.info(e.target.value);
      setTaskName(id, e.target.value);
    };
    const handleBlur =() => {
      setIsDraggingAllowed(true);
      setIsEditing(false);
    };

    const handleKeyDown = (event) => {
      // Check if the Enter key was pressed
      if (event.key === "Enter") {
        // Call handleBlur or directly implement logic to finish editing
        handleBlur();
        // Prevents the form from being submitted if your input is part of one
        event.preventDefault();
      }
    };

    return {
    onChange: handleChange,
    onBlur: handleBlur,
    onKeyDown: handleKeyDown,
      onClick: captureClick1,
    }
  }, [setTaskName, id]);

  let selectHandlers = undefined;
  if (deleteFromSelection && addToSelection) {
    selectHandlers = selected
      ? {
          onClick: captureClick(() =>
            deleteFromSelection(id, currentTopicId, currentSuperTaskId)
          ),
        }
      : {
          onClick: captureClick(() =>
            addToSelection(
              id,
              currentTopicId,
              currentTopicViewIndex,
              currentSuperTaskId
            )
          ),
        };
  }

  let fullName = name;
  if (
    (taskFinishStatus !== FinishedState.Impossible ||
      taskFinishStatus !== FinishedState.Irrelevant) &&
    taskLastCompletion &&
    !isEditing
  ) {
    fullName += " / " + translateLastCompletedDatetime(taskLastCompletion);
  }
  const duplicateDragHandlers =
    isDraggingAllowed && duplicateTask
      ? {
          draggable: true,
          onDragStart: handleDuplicateDragStart,
          onDragEnd: handleDuplicateDragEnd,
        }
      : undefined;

  return (
    <TaskContent
      classStr={class_str}
      selectStyle={selectStyle}
      selectHandlers={selectHandlers}
      dragHandlers={dragHandlers}
      dropHandlers={dropHandlers}
      name={fullName}
      foldingSymbol={
        hasSubTasks ? (unfolded ? unfolded_symbol : folded_symbol) : null
      }
      toggleFold={hasSubTasks && toggleFold ? handleToggleFold : undefined}
      unfolded={unfolded}
      textEditHandlers={textEditHandlers}
      inputRef={inputRef}
      isEditing={isEditing}
      toggleEdit={setTaskName ? toggleEdit : undefined}
      deleteTask={deleteTask && unselect(() => deleteTask(id))}
      addSubTask={addSubTask && unselect(() => addSubTask(id))}
      completeTask={completeTask && (() => completeTask(id))}
      markTaskIrrelevant={setTaskFinishStatus ? markTaskIrrelevant : undefined}
      markTaskImpossible={setTaskFinishStatus ? markTaskImpossible : undefined}
      taskFinishStatus={
        taskFinishStatus
          ? taskFinishStatus
          : completed
            ? FinishedState.Completed
            : FinishedState.NotFinished
      }
      planned={planned}
      plan={
        plan &&
        (() => {
          plan(id);
        })
      }
      unplan={
        unplan &&
        (() => {
          unplan(id);
        })
      }
      repeated={repeated}
      toggleRepeatTask={
        toggleRepeatTask &&
        (() => {
          toggleRepeatTask(id);
        })
      }
      duplicateDragHandlers={duplicateDragHandlers}
      removeInstance={
        removeInstance && unselect(() => removeInstance(id, currentTopicId, currentSuperTaskId))
      }
      fancy={fancy}
      onDueDateChange={setDueTime ? onDueDateChange : undefined}
      currentDueDateStr={dueTimeStr}
      //Review the below
      topicCount={tags === undefined ? taskTopics.length : undefined}
      parentTaskPaths={parentTaskPaths}
      tags={tags}
      selectableTags={selectableTags}
      onTopicChange={onTopicChange}
    />
  );
};

export default memo(Task);
