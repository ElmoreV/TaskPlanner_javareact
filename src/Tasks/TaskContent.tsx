//TaskContent.tsx
// These are the contents of the TaskBar
// Leave any logic out of the contents component
// Instead, make it a prop of the TaskContent

import React, { useState } from "react";
import deleteIcon from "./delete.svg";
import closeIcon from "./close.svg";
import fancyStyles from "./TaskContentFancy.module.css";
import simpleStyles from "./TaskContentSimple.module.css";
import splitButtonStyles from "./SplitButton.module.css";
import { FinishedState } from "../Structure/TaskInterfaces.tsx";
import TaskTags from "../Tags/TaskTags"; // review
import contextStyles from "./TaskContext.module.css"; //review

const captureClick = (func) => {
  const wrapper = (e) => {
    e.stopPropagation();
    return func();
  };
  return wrapper;
};

const TaskContent = (props) => {
  "use memo";
  const {
    classStr,
    selectStyle,
    selectHandlers,
    dragHandlers,
    dropHandlers,
    duplicateDragHandlers,
    removeInstance,
    name,
    textEditHandlers,
    inputRef,
    isEditing,
    toggleEdit,
    topicPath,
    textBarWidth,
    deleteTask,
    addSubTask,
    completeTask,
    markTaskIrrelevant,
    markTaskImpossible,
    taskFinishStatus,
    planned,
    plan,
    unplan,
    repeated,
    toggleRepeatTask,
    scheduled,
    scheduleTask,
    spawnNewTask,
    toggleFold,
    foldingSymbol,
    fancy,
    topicCount,
    onDueDateChange,
    currentDueDateStr,
    //review the below
    parentTaskPaths,
    tags,
    selectableTags,
    onTopicChange,
  } = props;
  // console.debug(`Rendering TaskContent ${name}`);
  // let taskFinishStatus = FinishedState.Irrelevant;
  // let completed = (taskFinishStatus == Finished.Completed)
  const styles = fancy ? fancyStyles : simpleStyles;

  // Applying dynamic class names based on the classStr prop
  const taskClassNames = [
    styles.task,
    styles[classStr],
    tags !== undefined && contextStyles.withTags,
  ]
    .filter(Boolean)
    .join(" ");

  const textBarClassNames =
    tags === undefined
      ? styles.textBar
      : `${styles.textBar} ${contextStyles.text}`;
  return (
    // <div className={styles.task}>
    <div className={styles.taskContent}>
      <div
        className={taskClassNames}
        style={selectStyle}
        {...selectHandlers}
        {...dragHandlers}
        {...dropHandlers}
      >
        {toggleFold && (
          <button
            type="button"
            className={styles.foldingButton}
            onClick={captureClick(toggleFold)}
          >
            {foldingSymbol}
          </button>
        )}
        <div className={textBarClassNames}>
          <span className={styles.taskText}>
            {isEditing ? (
              <input
                type="text"
                value={name}
                {...textEditHandlers}
                ref={inputRef}
              />
            ) : (
              <span onDoubleClick={toggleEdit}>{name}</span>
            )}
          </span>
          {topicPath && <span className={styles.topicPath}>{topicPath}</span>}
          {/* Review the below */}
          {parentTaskPaths?.length > 0 && (
            <span className={contextStyles.parents}>
              {parentTaskPaths.join(", ")}
            </span>
          )}
        </div>
        {/* Note: we depend on this being nested inside the task for the normal draghandlers to not be called */}
        <div className={styles.buttonList}>
          {topicCount > 1 && <span>+{topicCount - 1} more</span>}
          {/* {topicCount>1 && (<button className={styles.taskComplete} onClick={()=>{}}>Delete copy</button>)} */}
          {duplicateDragHandlers && (
            <span className={styles.buttonDuplicate} {...duplicateDragHandlers}>
              + Duplicate +
            </span>
          )}

          {removeInstance && (
            <button
              type="button"
              className={styles.taskRemoveInstance}
              onClick={captureClick(removeInstance)}
            >
              <img
                src={closeIcon}
                alt="Remove task instance"
                width={18.5}
                height={18.5}
                style={{ display: "block" }}
              />
            </button>
          )}

          {(completeTask || markTaskIrrelevant || markTaskImpossible) && (
            <FinishTaskSplitButton
              completeTask={completeTask}
              markTaskIrrelevant={markTaskIrrelevant}
              markTaskImpossible={markTaskImpossible}
              taskFinishStatus={taskFinishStatus}
            />
          )}
          {taskFinishStatus == FinishedState.NotFinished &&
            unplan &&
            planned && (
              <button
                className={styles.moveToWeek}
                onClick={captureClick(unplan)}
              >
                {" "}
                Unplan{" "}
              </button>
            )}
          {taskFinishStatus == FinishedState.NotFinished &&
            plan &&
            !planned && (
              <button
                className={styles.moveToWeek}
                onClick={captureClick(plan)}
              >
                {" "}
                Plan{" "}
              </button>
            )}

          {toggleRepeatTask && repeated && (
            <button
              className={styles.makeRepeated}
              onClick={captureClick(toggleRepeatTask)}
            >
              {" "}
              Repeat{" "}
            </button>
          )}
          {toggleRepeatTask && !repeated && (
            <button
              className={styles.makeRepeated}
              onClick={captureClick(toggleRepeatTask)}
            >
              {" "}
              <s>Repeat</s>{" "}
            </button>
          )}
          {taskFinishStatus == FinishedState.NotFinished &&
            scheduled &&
            scheduleTask && (
              <button
                className={styles.taskSchedule}
                onClick={captureClick(scheduleTask)}
              >
                Scheduled!
              </button>
            )}
          {taskFinishStatus == FinishedState.NotFinished &&
            !scheduled &&
            scheduleTask && (
              <button
                className={styles.taskSchedule}
                onClick={captureClick(scheduleTask)}
              >
                Unscheduled
              </button>
            )}
          {spawnNewTask && (
            <button
              className={styles.taskSpawn}
              onClick={captureClick(spawnNewTask)}
            >
              Spawn
            </button>
          )}
          {addSubTask && (
            <button
              className={styles.taskSpawn}
              onClick={captureClick(addSubTask)}
            >
              Add subtask
            </button>
          )}
          {onDueDateChange && (
            <select
              id="select_due_date"
              name="due_date"
              onClick = {captureClick(()=>{})}
              onChange={onDueDateChange}
            >
              {currentDueDateStr && (
                <option value="default">{currentDueDateStr}</option>
              )}
              <option value="none" disabled={!currentDueDateStr} selected>
                {currentDueDateStr ? "Remove deadline" : "Due in:"}
              </option>
              <option value="2hrs">In 2 hours</option>
              <option value="8hrs">In 8 hours</option>
              <option value="1day">In 1 day</option>
              <option value="4day">In 4 day</option>
              <option value="1week">In 1 week</option>
              <option value="2week">In 2 weeks</option>
              <option value="4week">In 4 weeks</option>
              <option value="1month">In 1 month</option>
              <option value="2month">In 2 months</option>
              <option value="3month">In 3 months</option>
            </select>
          )}
          {/* Note: the title tooltip doesn't show up 
          when the browser window is not in focus
          even when hovering over it */}
          {deleteTask && (
            <button
              className={styles.taskDelete}
              title="Delete task"
              onClick={captureClick(deleteTask)}
            >
              <img
                src={deleteIcon}
                alt="Delete task"
                width={18.5}
                height={18.5}
                style={{ display: "block", opacity: 0.6 }}
              />
            </button>
          )}
          {/* Review the below */}
          {tags !== undefined && (
            <TaskTags
              tags={tags}
              selectableTags={selectableTags}
              onTopicChange={onTopicChange}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const FinishTaskSplitButton = (props) => {
  // props
  const {
    completeTask,
    markTaskIrrelevant,
    markTaskImpossible,
    taskFinishStatus,
  } = props;
  // open and close dropdown
  const [open, setOpen] = useState(false);
  const toggleDropdown = () => {
    setOpen((prevOpen) => !prevOpen);
  };
  let defaultAction;
  let defaultText;
  switch (taskFinishStatus) {
    case FinishedState.Completed:
      defaultAction = completeTask;
      defaultText = "Decomplete";
      break;

    case FinishedState.Irrelevant:
      defaultAction = markTaskIrrelevant;
      defaultText = "Relevant";
      break;

    case FinishedState.Impossible:
      defaultAction = markTaskImpossible;
      defaultText = "Possible";
      break;

    default:
      defaultAction = completeTask;
      defaultText = "Complete";
      break;
  }

  // Final dom structure
  // <default (complete) button>
  // <dropdown button>
  //   <dropdown menu>
  return (
    <div className={splitButtonStyles.splitButtonContainer}>
      <div className={splitButtonStyles.splitButton}>
        {/* defaultAction can be undefined when the function is undefined */}
        {defaultAction && (
          <button
            onClick={captureClick(defaultAction)}
            className={splitButtonStyles.splitButtonDefault}
          >
            {defaultText}
          </button>
        )}
        <button
          onClick={captureClick(toggleDropdown)}
          className={splitButtonStyles.splitButtonDropdown}
        >
          ▼
        </button>
      </div>
      {open && (
        <ul className={splitButtonStyles.dropdownMenu}>
          {taskFinishStatus !== FinishedState.Completed &&
            taskFinishStatus !== FinishedState.NotFinished &&
            completeTask && (
              <li onClick={captureClick(completeTask)}>Complete</li>
            )}
          {taskFinishStatus !== FinishedState.Irrelevant &&
            markTaskIrrelevant && (
              <li onClick={captureClick(markTaskIrrelevant)}>Irrelevant</li>
            )}
          {taskFinishStatus !== FinishedState.Impossible &&
            markTaskImpossible && (
              <li onClick={captureClick(markTaskImpossible)}>Impossible</li>
            )}
        </ul>
      )}
    </div>
  );
};

export default TaskContent;
