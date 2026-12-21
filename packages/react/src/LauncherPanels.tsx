"use client";
import { pinSizes, type LauncherApp, type PinSize } from "./launcherModel.js";
import type { useLauncher, LauncherSurfaceProps } from "./useLauncher.js";
export function LauncherPanels<T extends LauncherApp>({
  model,
  props,
  pin,
}: {
  model: ReturnType<typeof useLauncher<T>>;
  props: LauncherSurfaceProps<T>;
  pin: (id: string) => void;
}) {
  const { renderArt, pins } = props;
  const {
    menu,
    actionApp,
    shortcuts,
    runShortcut,
    alias,
    setAlias,
    hide,
    saveLabel,
    closeMenu,
    concealed,
    options,
    folder,
    folderFor,
    configure,
    composing,
    setFolder,
    saveFolder,
    choices,
    members,
    openMember,
    compact,
    collapse,
    above,
    unpin,
    details,
    inventory,
    editing,
    moving,
    selected,
    selectedIndex,
    selection,
    visible,
    update,
    closeEditor,
  } = model;

  return (
    <>
      {menu !== null && (
        <div
          className="wp-folder"
          role="dialog"
          aria-modal="true"
          aria-label={actionApp?.label ?? "Hidden apps"}
        >
          <h2>{actionApp?.label ?? "hidden apps"}</h2>
          {actionApp ? (
            <>
              {props.onOptionsChange && !options.locked && (
                <>
                  <button type="button" onClick={() => pin(actionApp.id)}>
                    {pins.some((p) => p.id === actionApp.id)
                      ? "Find on Start"
                      : "Pin to Start"}
                  </button>
                  <input
                    aria-label="App label"
                    value={alias}
                    maxLength={48}
                    placeholder="original label"
                    onChange={(e) => setAlias(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveLabel();
                    }}
                  />
                  <button type="button" onClick={saveLabel}>
                    Save label
                  </button>
                  {actionApp.id !== props.settingsId && (
                    <button type="button" onClick={() => hide(actionApp)}>
                      Hide app
                    </button>
                  )}
                  {pins.some((p) => p.id === actionApp.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        update({ type: "unpin", id: actionApp.id });
                        closeMenu();
                      }}
                    >
                      Unpin from Start
                    </button>
                  )}
                </>
              )}
              {shortcuts.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => runShortcut(item.id)}
                >
                  {item.label}
                </button>
              ))}
              {props.appDetails && props.external?.(actionApp) && (
                <button
                  type="button"
                  aria-label={"App info " + actionApp.label}
                  onClick={() => details(actionApp)}
                >
                  App info
                </button>
              )}
            </>
          ) : (
            concealed.map((app) => (
              <button type="button" key={app.id} onClick={() => hide(app)}>
                Show {app.label}
              </button>
            ))
          )}
          <button type="button" onClick={closeMenu}>
            Cancel
          </button>
        </div>
      )}
      {folder && (
        <div
          className="wp-folder"
          role="dialog"
          aria-modal="true"
          aria-label={composing ? "Edit folder" : folder.name}
        >
          <h2>{composing ? "folder" : folder.name}</h2>
          {composing ? (
            <>
              <input
                aria-label="Folder name"
                placeholder="folder name"
                maxLength={48}
                value={folder.name}
                onChange={(e) => setFolder({ ...folder, name: e.target.value })}
              />
              <div className="wp-folder-actions">
                <button
                  type="button"
                  disabled={!folder.name.trim() || folder.ids.length < 2}
                  onClick={() => saveFolder()}
                >
                  Save folder
                </button>
                {folderFor(folder.ids[0]) && (
                  <button type="button" onClick={() => saveFolder(true)}>
                    Ungroup
                  </button>
                )}
                <button type="button" onClick={closeEditor}>
                  Cancel
                </button>
              </div>
              <p>
                {inventory.get(folder.ids[0])?.label} + {folder.ids.length - 1}{" "}
                · choose pinned apps
              </p>
              {choices.map((app) => {
                const added = folder.ids.includes(app.id);
                return (
                  <button
                    type="button"
                    key={app.id}
                    aria-label={(added ? "Remove " : "Add ") + app.label}
                    aria-pressed={added}
                    onClick={() =>
                      setFolder({
                        ...folder,
                        ids: added
                          ? folder.ids.filter((id) => id !== app.id)
                          : [...folder.ids, app.id],
                      })
                    }
                  >
                    {added ? "✓" : "+"} {app.label}
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <div className="wp-folder-actions">
                {props.onOptionsChange && !options.locked && (
                  <button type="button" onClick={() => configure(folder)}>
                    Edit folder
                  </button>
                )}
                <button type="button" onClick={closeEditor}>
                  Close folder
                </button>
              </div>
              <div className="wp-folder-members">
                {members(folder).map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    aria-label={"Open " + app.label}
                    onClick={() => openMember(app)}
                  >
                    {renderArt(app, "list", { active: false, size: "small" })}
                    <span>{app.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {editing && !moving && selected && selectedIndex >= 0 && (
        <div
          className="wp-launch-editor"
          data-above={above || undefined}
          role="group"
          aria-label={"Edit " + selected.label}
        >
          {compact ? (
            <div>
              <strong>{folderFor(selection)?.name ?? selected.label}</strong>
              <button type="button" onClick={() => collapse(false)}>
                Options
              </button>
              <button type="button" onClick={closeEditor}>
                done
              </button>
            </div>
          ) : (
            <>
              <strong>{folderFor(selection)?.name ?? selected.label}</strong>
              <div>
                {(Object.keys(pinSizes) as PinSize[]).map((k) => (
                  <button
                    type="button"
                    key={k}
                    aria-pressed={
                      visible[selectedIndex].span.columns ===
                      pinSizes[k].columns
                    }
                    onClick={() =>
                      update({
                        type: "resize",
                        id: selection,
                        span: pinSizes[k],
                      })
                    }
                  >
                    {k}
                  </button>
                ))}
              </div>
              <div>
                {(
                  [
                    ["Move first", 0],
                    ["Earlier", selectedIndex - 1],
                    ["Later", selectedIndex + 1],
                  ] as const
                ).map(([label, index]) => (
                  <button
                    type="button"
                    key={label}
                    disabled={
                      index < 0 ||
                      index === selectedIndex ||
                      index >= visible.length
                    }
                    onClick={() =>
                      update({ type: "reorder", id: selection, index })
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div>
                <button type="button" onClick={unpin}>
                  {folderFor(selection) ? "Ungroup" : "Unpin"}
                </button>
                {props.onOptionsChange && (
                  <button
                    type="button"
                    onClick={() => configure(folderFor(selection))}
                  >
                    {folderFor(selection) ? "Edit folder" : "New folder"}
                  </button>
                )}
                <button type="button" onClick={closeEditor}>
                  done
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
