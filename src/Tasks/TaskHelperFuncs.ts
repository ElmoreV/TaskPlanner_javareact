import type { SelectedCategoryTask } from "../Structure/TaskInterfaces";

const translateLastCompletedDatetime = (lastCompletionDatetime) => {
  const now = new Date();
  const lastFinished = new Date(lastCompletionDatetime);

  const timeDeltaInSeconds = Math.floor((now - lastFinished) / 1000);
  const minutes = Math.floor(timeDeltaInSeconds / 60);
  const hours = Math.floor(timeDeltaInSeconds / 3600);
  const days = Math.floor(timeDeltaInSeconds / 86400);
  const weeks = Math.floor(timeDeltaInSeconds / (86400 * 7));
  const months = Math.floor(timeDeltaInSeconds / (86400 * 30.42));
  let timeDeltaString;
  if (timeDeltaInSeconds < 15) {
    timeDeltaString = "just now";
  } else if (timeDeltaInSeconds < 60) {
    timeDeltaString = "less than a minute ago";
  } else if (timeDeltaInSeconds < 3600) {
    timeDeltaString = `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  } else if (timeDeltaInSeconds < 86400) {
    timeDeltaString = `${hours} hour${hours > 1 ? "s" : ""} ago`;
  } else if (days < 7) {
    timeDeltaString = `${days} day${days > 1 ? "s" : ""} ago`;
  } else if (weeks < 5) {
    timeDeltaString = `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  } else {
    timeDeltaString = `${months} month${months > 1 ? "s" : ""} ago`;
  }

  return timeDeltaString;
};

const translateTimeDifference = (dateTimeToCompare) => {
  const now = new Date();
  const compareTime = new Date(dateTimeToCompare);
  let timeDeltaInSeconds = Math.floor((now - compareTime) / 1000);
  console.log(timeDeltaInSeconds);
  let minutes = Math.floor(timeDeltaInSeconds / 60);
  let hours = Math.floor(timeDeltaInSeconds / 3600);
  let days = Math.floor(timeDeltaInSeconds / 86400);
  let weeks = Math.floor(timeDeltaInSeconds / (86400 * 7));
  let months = Math.floor(timeDeltaInSeconds / (86400 * 30.42));
  let timeDeltaString;
  if (timeDeltaInSeconds > 0) {
    if (timeDeltaInSeconds < 15) {
      timeDeltaString = "just now";
    } else if (timeDeltaInSeconds < 60) {
      timeDeltaString = "less than a minute ago";
    } else if (timeDeltaInSeconds < 3600) {
      timeDeltaString = `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
    } else if (timeDeltaInSeconds < 86400) {
      timeDeltaString = `${hours} hour${hours > 1 ? "s" : ""} ago`;
    } else if (days < 7) {
      timeDeltaString = `${days} day${days > 1 ? "s" : ""} ago`;
    } else if (weeks < 5) {
      timeDeltaString = `${weeks} week${weeks > 1 ? "s" : ""} ago`;
    } else {
      timeDeltaString = `${months} month${months > 1 ? "s" : ""} ago`;
    }
  } else {
    hours = -hours;
    minutes = -minutes;
    days = -days;
    weeks = -weeks;
    months = -months;
    timeDeltaInSeconds = -timeDeltaInSeconds;
    if (timeDeltaInSeconds < 60) {
      timeDeltaString = "In less than a minute";
    } else if (timeDeltaInSeconds < 3600) {
      timeDeltaString = `In ${minutes} minute${minutes > 1 ? "s" : ""}`;
    } else if (timeDeltaInSeconds < 86400) {
      timeDeltaString = `In ${hours} hour${hours > 1 ? "s" : ""}`;
    } else if (days < 7) {
      timeDeltaString = `In ${days} day${days > 1 ? "s" : ""}`;
    } else if (weeks < 5) {
      timeDeltaString = `In ${weeks} week${weeks > 1 ? "s" : ""}`;
    } else {
      timeDeltaString = `In ${months} month${months > 1 ? "s" : ""}`;
    }
  }

  return timeDeltaString;
};



export const getSourceInfoFromDraggedTasks = (dataTransfer: DataTransfer, 
  selectedTasks: SelectedCategoryTask[]|undefined,
  isDuplicateDrag:boolean = false) => {
    const parseNumberData = (data: number|string|undefined|null): number => {
      if (
        data === null ||
        data === undefined ||
        (typeof data === "string" && data.trim() === "") // missing data gives "", " " would also go wrong
      ) {
        return undefined;
      }
      const number = Number(data);
      // Guard against Number("null") = NaN and other nonsense
      return Number.isSafeInteger(number)? number:undefined;
    };

    // dragged task
    const taskId = parseNumberData(dataTransfer.getData("TaskId"));
    const sourceTopicId = !isDuplicateDrag?parseNumberData(dataTransfer.getData("TopicId")):undefined;
    const sourceSuperTaskId = !isDuplicateDrag?parseNumberData(dataTransfer.getData("SuperTaskId")):undefined;

    if (isDuplicateDrag)
    {
      console.log(
          `Duplicate-dropping task with id ${taskId}`
      )
    } else {
      console.log(
          `Dropping task with id ${taskId} from source topic ${sourceTopicId}/ source supertask ${sourceSuperTaskId}`
      )
    }

    console.info(selectedTasks);
    const taskIds: number[] = [];
    const sourceTopicIds: (number|undefined)[] = [];
    const sourceSuperTaskIds: (number|undefined)[] = [];
    if (selectedTasks && selectedTasks.length > 0) {
      selectedTasks.forEach((st) => {
        console.log(
          `Dropping task with id ${st.taskId} from topic with id ${st.topicId}/supertask with id ${st.superTaskId}`
        )
        taskIds.push(st.taskId);
        sourceTopicIds.push(parseNumberData(st.topicId));
        sourceSuperTaskIds.push(parseNumberData(st.superTaskId));
      });
    }
    if (taskId !== undefined)
    {
      // check if the task is already in the right location
      const alreadyInSelection =
        selectedTasks?.some(
          (st) =>
            st.taskId === taskId && (
              isDuplicateDrag || (
            parseNumberData(st.topicId) === sourceTopicId &&
            parseNumberData(st.superTaskId) === sourceSuperTaskId)
            )
        );
      if (!alreadyInSelection) {
        // prepend the task to the input arguments
        taskIds.unshift(taskId);
        sourceTopicIds.unshift(sourceTopicId);
        sourceSuperTaskIds.unshift(sourceSuperTaskId);
      }
    } else
    {
      console.warn("Dragged task didn't have a valid id! It is ignored.")
    }
    return {taskIds, sourceTopicIds, sourceSuperTaskIds}
  }

export { translateLastCompletedDatetime, translateTimeDifference };
