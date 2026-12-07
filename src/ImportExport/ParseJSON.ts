import { AppData } from "../Structure/AppDataTypes.ts";
import { Version } from "../Structure/Versions.ts";
import { convertAppdata } from "../Converters/VersionConversion.ts";

export const parseJSON = (
  jsonStr: string,
  targetVersion: Version
): AppData | undefined => {
  const importedData = JSON.parse(jsonStr);

  // import the taskDates
  if (Array.isArray(importedData.tasks)) {
    importedData.tasks.forEach((task) => {
      task.dueTime = parseTaskDate(task.dueTime);
      task.lastFinished = parseTaskDate(task.lastFinished);
      task.transitiveDueTime = parseTaskDate(task.transitiveDueTime);
    });
  } else if (importedData.taskMap) {
    Object.values(
      importedData.taskMap as Record<string, Record<string, unknown>>
    ).forEach((task) => {
      task.dueTime = parseTaskDate(task.dueTime);
      task.lastFinished = parseTaskDate(task.lastFinished);
      task.transitiveDueTime = parseTaskDate(task.transitiveDueTime);
    });
  }
  // Imported task relationships are not checked for cycles.
  const convertedAppData = convertAppdata(importedData, targetVersion);
  return convertedAppData;
};

const parseTaskDate = (value: unknown): Date | undefined => {
  if (value === undefined || value === null) return undefined;

  let date: Date | undefined;
  if (typeof value === "number") {
    // it was a timestamp (accidentally), so load it in
    date = new Date(value);
  } else if (typeof value === "string" && isISODatetimeString(value)) {
    date = new Date(value);
  }

  if (!date || !Number.isFinite(date.getTime())) {
    throw new Error(
      `Invalid date; expected an ISO date-time with an explicit timezone or a numeric millisecond timestamp; received ${typeof value === "number" ? String(value) : JSON.stringify(value)}.`
    );
  }
  return date;
};

const isISODatetimeString = (value: string): boolean => {
  // Careful: it's not fully validating, but thatś okay.
  const iso = value.match(
    /^(\d{4}|[+-]\d{6})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/
  );
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = [
      31,
      leapYear ? 29 : 28,
      31,
      30,
      31,
      30,
      31,
      31,
      30,
      31,
      30,
      31,
    ];
    // Date parsing otherwise silently rolls dates such as February 30 into March.
    if (day >= 1 && day <= daysInMonth[month - 1]) {
      return true;
    }
  }
  return false;
};
