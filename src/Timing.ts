// Shows tasks that are due in the next timeIntervalInSeconds
const showTasksDueIn = <T extends { dueTime?: Date }>(
  tasks: T[],
  now: Date,
  timeIntervalInSeconds: number
): T[] => {
  const dueTime = new Date(now.getTime() + timeIntervalInSeconds*1000);
  return tasks.filter((task) => task.dueTime && task.dueTime < dueTime);
};

// Pass a freshly calculated deadline; saved task.transitiveDueTime is no longer maintained.
const isTaskDueIn = (
  task: { transitiveDueTime?: Date | number },
  now: Date,
  timeIntervalInSeconds: number
): boolean => {
  const dueTime = now.getTime() + timeIntervalInSeconds*1000;
  if (task.transitiveDueTime === undefined) return false;
  return Number(task.transitiveDueTime) < dueTime;
};

const convertDueDateNameToSeconds = (
  dueDateName: string
): number | undefined => {
  switch (dueDateName) {
    case "none":
      return undefined;
    case "30min":
      return 30 * 60;
    case "2hrs":
      return 2 * 60 * 60;
    case "8hrs":
      return 8 * 60 * 60;
    case "1day":
      return 24 * 60 * 60;
    case "4day":
      return 4 * 24 * 60 * 60;
    case "1week":
      return 7 * 24 * 60 * 60;
    case "2week":
      return 2 * 7 * 24 * 60 * 60;
    case "4week":
      return 4 * 7 * 24 * 60 * 60;
    case "1month":
      return 31 * 24 * 60 * 60;
    case "2month":
      return 61 * 24 * 60 * 60;
    case "3month":
      return 92 * 24 * 60 * 60;
    default:
      return undefined;
  }
};

const getFutureDate = (seconds: number): Date => {
  return new Date(Date.now() + seconds*1000);
};

export {
  isTaskDueIn,
  showTasksDueIn,
  convertDueDateNameToSeconds,
  getFutureDate,
};
