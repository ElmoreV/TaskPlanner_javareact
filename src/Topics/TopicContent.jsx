//TopicContent.js
import fancyStyles from "./TopicContentFancy.module.css";
import simpleStyles from "./TopicContentSimple.module.css";
import visibilityOffIcon from "./visibility_off.svg";
import deleteIcon from "../Tasks/delete.svg";

const TopicContent = (props) => {
  const {
    name,
    handleToggleFold,
    handleFoldDoubleClick,
    dragHandlers,
    dropHandlers,
    textEditHandlers,
    foldingSymbol,
    isEditing,
    inputRef,
    toggleEdit,
    handleAddTaskClick,
    handleAddTopicClick,
    handleDeleteClick,
    handleMoveSelectionClick,
    selectionCount,
    fancy,
    hiddenTaskCount = 0,
    hiddenSubtagCount = 0,
  } = props;
  console.debug(`Rendering TopicContent ${name}`);

  const styles = fancy ? fancyStyles : simpleStyles;

  const hiddenItemsStr =
    [
      hiddenTaskCount > 0 &&
        `${hiddenTaskCount} ${hiddenTaskCount === 1 ? "task" : "tasks"}`,
      hiddenSubtagCount > 0 &&
        `${hiddenSubtagCount} ${hiddenSubtagCount === 1 ? "subtag" : "subtags"}`,
    ]
      .filter(Boolean)
      .join(", ") + " hidden";

  return (
    <div
      className={styles.topic}
      onClick={handleToggleFold}
      {...dragHandlers}
      {...dropHandlers}
    >
      <span onDoubleClick={handleFoldDoubleClick}>{foldingSymbol}</span>
      <div className={styles.textBar}>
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
      </div>
      <div className={styles.buttonList}>
        {(hiddenTaskCount > 0 || hiddenSubtagCount > 0) && (
          <img
            src={visibilityOffIcon}
            alt="Hidden tasks or subtags"
            title={hiddenItemsStr}
            width={22}
            height={22}
            className={styles.hiddenItemsIcon}
          />
        )}
        {handleMoveSelectionClick ? (
          <button
            className={styles.topicMoveSelection}
            onClick={handleMoveSelectionClick}
          >
            Move here
            {typeof selectionCount === "number" ? ` (${selectionCount})` : ""}
          </button>
        ) : (
          <button disabled>Move here (0)</button>
        )}

        {handleAddTaskClick && (
          <button className={styles.topicAddTask} onClick={handleAddTaskClick}>
            Add task
          </button>
        )}
        {handleAddTopicClick && (
          <button
            className={styles.topicAddTopic}
            onClick={handleAddTopicClick}
          >
            Add topic
          </button>
        )}
        {handleDeleteClick && (
          <button
            className={styles.topicDelete}
            onClick={handleDeleteClick}
            title="Delete tag"
          >
            <img
              src={deleteIcon}
              alt="Delete tag"
              width={18.5}
              height={18.5}
              style={{ display: "block", opacity: 0.6 }}
            />
          </button>
        )}
      </div>
    </div>
  );
};

export default TopicContent;
