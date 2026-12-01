export enum FinishedState {
  NotFinished,
  Completed,
  Irrelevant,
  Impossible,
}

export type SelectedCategoryTask = {
  taskId: number;
  topicId?: number;
  topicViewIndex?: number;
  superTaskId?: number;
};
