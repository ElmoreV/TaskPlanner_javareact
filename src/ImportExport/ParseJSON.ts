import { AppData } from "../Structure/AppDataTypes.ts";
import { Version } from "../Structure/Versions.ts";
import { convertAppdata } from "../Converters/VersionConversion.ts";

export const parseJSON = (
  jsonStr: string,
  targetVersion: Version
): AppData | undefined => {
  const importedData = JSON.parse(jsonStr);
  // Imported task relationships are not checked for cycles.
  const convertedAppData = convertAppdata(importedData, targetVersion);
  return convertedAppData;
};
