import {
  type FormEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState
} from "react";
import { Link, Navigate, NavLink, useNavigate, useParams } from "react-router";

import { type AppContextValue, useApp } from "../../app/AppProvider.js";
import { IdentityMarker } from "../../components/IdentityMarker.js";
import type { ListMemberView, TodoItemView, TodoListId, TodoListView, UserId } from "../../api/types.js";
import {
  getAssigneeLabel,
  getAssignmentOptions,
  getCompleterLabel,
  getGroupedItems,
  getListCounts,
  isListOwner
} from "../../state/list-selectors.js";
import { chooseAuthenticatedDestination, readValidStoredListId } from "./route-helpers.js";

/** Redirects the root route after the initial auth and list checks complete. */
export function RootRoute(): ReactElement {
  const app = useApp();

  if (
    app.auth.status === "checking" ||
    (app.auth.status === "authenticated" && (app.listsLoad.status === "idle" || app.listsLoad.status === "loading"))
  ) {
    return <AppLoading />;
  }

  if (app.auth.status === "unauthenticated") {
    return <Navigate replace to="/login" />;
  }

  if (app.listsLoad.status === "error") {
    return <AppError message={app.listsLoad.message} />;
  }

  return <Navigate replace to={chooseAuthenticatedDestination(app)} />;
}

/** Renders the authenticated parent list route. */
export function ListsIndexRoute(): ReactElement {
  const app = useApp();

  if (!isProtectedRouteReady(app)) {
    return <ProtectedRouteGate />;
  }

  if (app.lists.length === 0) {
    return <Navigate replace to="/lists/new" />;
  }

  if (!app.isMobile) {
    return <Navigate replace to={chooseDesktopListPath(app)} />;
  }

  return <ListWorkspace mode="index" />;
}

/** Renders the authenticated new-list route. */
export function NewListRoute(): ReactElement {
  const app = useApp();

  if (!isProtectedRouteReady(app)) {
    return <ProtectedRouteGate />;
  }

  return <ListWorkspace mode="new" />;
}

/** Renders the authenticated list detail route. */
export function ListDetailRoute(): ReactElement {
  const app = useApp();

  if (!isProtectedRouteReady(app)) {
    return <ProtectedRouteGate />;
  }

  return <ListWorkspace mode="detail" />;
}

/** Renders the protected route gate for loading and unauthenticated states. */
function ProtectedRouteGate(): ReactElement {
  const app = useApp();

  if (app.auth.status === "unauthenticated") {
    return <Navigate replace to="/login" />;
  }

  if (app.auth.status === "checking" || app.listsLoad.status === "loading" || app.listsLoad.status === "idle") {
    return <AppLoading />;
  }

  return <AppError message={app.listsLoad.status === "error" ? app.listsLoad.message : "Lists could not be loaded."} />;
}

/** Checks whether protected list routes can render application content. */
function isProtectedRouteReady(app: AppContextValue): boolean {
  return app.auth.status === "authenticated" && app.listsLoad.status === "ready";
}

type WorkspaceMode = "detail" | "index" | "new";

/** Renders the responsive authenticated list workspace. */
function ListWorkspace({ mode }: { readonly mode: WorkspaceMode }): ReactElement {
  const app = useApp();
  const params = useParams();
  const listId = params["listId"];
  const selectedList = listId === undefined ? undefined : app.lists.find((list) => list.id === listId);

  if (mode === "detail" && selectedList === undefined) {
    if (app.lostAccessMessage !== undefined) {
      return <Navigate replace to={chooseLostAccessDestination(app)} />;
    }

    return (
      <WorkspaceFrame>
        <UnavailableList />
      </WorkspaceFrame>
    );
  }

  return (
    <WorkspaceFrame>
      {mode === "index" ? <MobileListIndex /> : null}
      {mode === "new" ? <CreateListScreen title={app.lists.length === 0 ? "Create your first list" : "Create list"} /> : null}
      {mode === "detail" && selectedList !== undefined ? <ListDetail list={selectedList} /> : null}
    </WorkspaceFrame>
  );
}

/** Renders the shared workspace chrome for desktop and mobile routes. */
function WorkspaceFrame({ children }: { readonly children: ReactNode }): ReactElement {
  const app = useApp();

  return (
    <main className="app-shell">
      {app.lostAccessMessage === undefined ? null : (
        <div className="global-status" role="status">
          {app.lostAccessMessage}
          <button className="text-button" onClick={app.clearLostAccessMessage} type="button">
            Dismiss
          </button>
        </div>
      )}
      {isConnectionDegraded(app.connection.status) ? (
        <div className="connection-status" role="status">
          {getConnectionLabel(app.connection.status)}
        </div>
      ) : null}
      <div className="workspace">
        {!app.isMobile ? <ListSidebar /> : null}
        <section className="workspace-main">{children}</section>
      </div>
    </main>
  );
}

/** Renders the desktop sidebar with list navigation and account controls. */
function ListSidebar(): ReactElement {
  return (
    <aside className="list-sidebar" aria-label="Lists">
      <div className="sidebar-header">
        <h1>Lists</h1>
        <Link className="button button--secondary" to="/lists/new">
          New
        </Link>
      </div>
      <ListNavigation />
      <AccountControl />
    </aside>
  );
}

/** Renders the visible list navigation. */
function ListNavigation(): ReactElement {
  const app = useApp();

  if (app.lists.length === 0) {
    return <p className="empty-note">No lists yet.</p>;
  }

  return (
    <nav aria-label="Your lists" className="list-nav">
      {app.lists.map((list) => (
        <ListNavLink highlighted={app.highlightedListIds.includes(list.id)} key={list.id} list={list} />
      ))}
    </nav>
  );
}

/** Renders one list navigation row with derived counts. */
function ListNavLink({ highlighted, list }: { readonly highlighted: boolean; readonly list: TodoListView }): ReactElement {
  const counts = getListCounts(list);

  return (
    <NavLink
      className={({ isActive }) =>
        ["list-nav-row", isActive ? "list-nav-row--active" : "", highlighted ? "list-nav-row--highlighted" : ""]
          .filter(Boolean)
          .join(" ")
      }
      to={`/lists/${encodeURIComponent(list.id)}`}
    >
      <span className="list-row-title">{list.title}</span>
      <span className="list-row-counts">
        {counts.openItems} open · {counts.completedItems} done · {counts.memberCount} members
      </span>
      {highlighted ? <span className="unread-dot" aria-label="Updated" /> : null}
    </NavLink>
  );
}

/** Renders the signed-in user account control. */
function AccountControl(): ReactElement {
  const app = useApp();

  if (app.auth.status !== "authenticated") {
    return <div className="account-control" />;
  }

  return (
    <div className="account-control">
      <span className="account-user">
        <IdentityMarker size="small" user={app.auth.user} />
        {app.auth.user.username}
      </span>
      <button className="button button--ghost" onClick={() => void app.signOut()} type="button">
        Log out
      </button>
    </div>
  );
}

/** Renders the mobile parent list page. */
function MobileListIndex(): ReactElement {
  return (
    <div className="mobile-page">
      <div className="mobile-page-header">
        <h1>Lists</h1>
        <Link className="button button--primary" to="/lists/new">
          New list
        </Link>
      </div>
      <ListNavigation />
      <AccountControl />
    </div>
  );
}

/** Renders the create-list route content. */
function CreateListScreen({ title }: { readonly title: string }): ReactElement {
  const app = useApp();
  const navigate = useNavigate();
  const inputId = useId();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Creates a list and navigates to its detail route after confirmation. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const listName = name.trim();

    if (listName.length === 0) {
      setError("Enter a list name.");
      return;
    }

    setIsSubmitting(true);
    setError(undefined);

    const result = await app.createTodoList(listName);

    setIsSubmitting(false);

    if (!result.ok || result.value === undefined) {
      setError(result.error ?? "List could not be created.");
      return;
    }

    navigate(`/lists/${encodeURIComponent(result.value.id)}`, { replace: true });
  }

  return (
    <div className="create-list-view">
      {app.isMobile && app.lists.length > 0 ? (
        <Link className="back-link" to="/lists">
          Back
        </Link>
      ) : null}
      <h1>{title}</h1>
      <form className="inline-form create-list-form" onSubmit={(event) => void handleSubmit(event)}>
        <div className="field">
          <label htmlFor={inputId}>List name</label>
          <input id={inputId} onChange={(event) => setName(event.currentTarget.value)} value={name} />
        </div>
        {error === undefined ? null : (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button className="button button--primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating" : "Create list"}
        </button>
      </form>
    </div>
  );
}

/** Renders the selected list detail and item workflow. */
function ListDetail({ list }: { readonly list: TodoListView }): ReactElement {
  const app = useApp();
  const groupedItems = getGroupedItems(list);

  return (
    <div className="list-detail">
      {app.isMobile ? (
        <Link className="back-link" to="/lists">
          Back
        </Link>
      ) : null}
      <div className="detail-header">
        <div>
          <h1>{list.title}</h1>
          <ListCountsText list={list} />
        </div>
        {app.isMobile ? <MobileMembers list={list} /> : <MemberStrip list={list} />}
      </div>
      <ItemComposer listId={list.id} />
      <section className="items-section" aria-label="Open items">
        {groupedItems.open.length === 0 && groupedItems.completed.length === 0 ? <p className="empty-note">No items yet.</p> : null}
        {groupedItems.open.map((todo) => (
          <ItemRow key={todo.id} list={list} todo={todo} />
        ))}
      </section>
      {groupedItems.completed.length > 0 ? (
        <section className="items-section items-section--completed" aria-label="Completed items">
          <h2>Completed</h2>
          {groupedItems.completed.map((todo) => (
            <ItemRow key={todo.id} list={list} todo={todo} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

/** Renders compact count metadata for the current list. */
function ListCountsText({ list }: { readonly list: TodoListView }): ReactElement {
  const counts = getListCounts(list);

  return (
    <p className="detail-counts">
      {counts.openItems} open · {counts.completedItems} done · {counts.memberCount} members
    </p>
  );
}

/** Renders the inline item creation composer. */
function ItemComposer({ listId }: { readonly listId: TodoListId }): ReactElement {
  const app = useApp();
  const inputId = useId();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Creates an item from the inline composer after validation. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const itemTitle = title.trim();

    if (itemTitle.length === 0) {
      setError("Enter an item.");
      return;
    }

    setIsSubmitting(true);
    setError(undefined);

    const result = await app.addItem(listId, itemTitle);

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? "Item could not be added.");
      return;
    }

    setTitle("");
  }

  return (
    <form className="item-composer" onSubmit={(event) => void handleSubmit(event)}>
      <label htmlFor={inputId}>New item</label>
      <div className="item-composer-row">
        <input id={inputId} onChange={(event) => setTitle(event.currentTarget.value)} value={title} />
        <button className="button button--primary" disabled={isSubmitting} type="submit">
          Add
        </button>
      </div>
      {error === undefined ? null : (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Renders one item row with completion and assignment controls. */
function ItemRow({ list, todo }: { readonly list: TodoListView; readonly todo: TodoItemView }): ReactElement {
  const app = useApp();
  const completed = todo.completedAt !== undefined;
  const [error, setError] = useState<string | undefined>();
  const [isCompleting, setIsCompleting] = useState(false);
  const currentUserId = app.auth.status === "authenticated" ? app.auth.user.id : undefined;

  /** Completes the item after REST confirmation. */
  async function handleComplete(): Promise<void> {
    if (completed || isCompleting) {
      return;
    }

    setIsCompleting(true);
    setError(undefined);

    const result = await app.completeItem(list.id, todo.id);

    setIsCompleting(false);

    if (!result.ok) {
      setError(result.error ?? "Item could not be completed.");
    }
  }

  return (
    <article className={completed ? "item-row item-row--completed" : "item-row"}>
      <label className="item-check">
        <input
          aria-label={completed ? `"${todo.title}" is complete` : `Mark "${todo.title}" complete`}
          checked={completed}
          disabled={completed || isCompleting}
          onChange={() => void handleComplete()}
          type="checkbox"
        />
      </label>
      <div className="item-content">
        <h2>{todo.title}</h2>
        <ItemMetadata currentUserId={currentUserId} todo={todo} />
        {error === undefined ? null : (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <AssigneeControl list={list} todo={todo} />
    </article>
  );
}

/** Renders completion metadata for an item when applicable. */
function ItemMetadata({
  currentUserId,
  todo
}: {
  readonly currentUserId: UserId | undefined;
  readonly todo: TodoItemView;
}): ReactElement | null {
  const completer = getCompleterLabel(todo, currentUserId);

  if (todo.completedAt === undefined || completer === undefined) {
    return null;
  }

  return (
    <p className="item-meta">
      Completed by {completer}
      <span className="meta-time"> {formatTimestamp(todo.completedAt)}</span>
    </p>
  );
}

/** Renders the assignee button and picker for one item. */
function AssigneeControl({ list, todo }: { readonly list: TodoListView; readonly todo: TodoItemView }): ReactElement {
  const app = useApp();
  const currentUser = app.auth.status === "authenticated" ? app.auth.user : undefined;
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [pendingAssigneeId, setPendingAssigneeId] = useState<UserId | undefined>();
  const completed = todo.completedAt !== undefined;
  const label = getAssigneeLabel(todo, currentUser?.id);
  const buttonLabel = todo.assignedTo === undefined ? `Assign "${todo.title}"` : `Assign "${todo.title}" to ${label}`;
  const assigneeUser = todo.assignedToUser;

  /** Assigns the item to the selected collaborator. */
  async function handleAssign(assigneeId: UserId): Promise<void> {
    setPendingAssigneeId(assigneeId);
    setError(undefined);

    const result = await app.assignItem(list.id, todo.id, assigneeId);

    setPendingAssigneeId(undefined);

    if (!result.ok) {
      setError(result.error ?? "Item could not be assigned.");
      return;
    }

    setIsOpen(false);
  }

  return (
    <div className="assignee-control">
      <button
        aria-label={buttonLabel}
        aria-expanded={isOpen}
        className={todo.assignedTo === currentUser?.id ? "assignee-button assignee-button--you" : "assignee-button"}
        disabled={completed}
        onClick={() => setIsOpen((value) => !value)}
        type="button"
      >
        {assigneeUser === undefined ? null : <IdentityMarker size="small" user={assigneeUser} />}
        <span>{label}</span>
      </button>
      {isOpen && currentUser !== undefined ? (
        <div className="assignment-picker" aria-label={`Assign "${todo.title}"`}>
          {getAssignmentOptions(list, currentUser.id, todo).map((option) => (
            <button
              className="picker-option"
              disabled={pendingAssigneeId !== undefined}
              key={`${todo.id}-${option.userId}-${option.label}`}
              onClick={() => void handleAssign(option.userId)}
              type="button"
            >
              <IdentityMarker size="small" user={option.user} />
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
      {error === undefined ? null : (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Renders desktop member management near the list title. */
function MemberStrip({ list }: { readonly list: TodoListView }): ReactElement {
  const app = useApp();
  const currentUserId = app.auth.status === "authenticated" ? app.auth.user.id : "";
  const canManage = isListOwner(list, currentUserId);

  return (
    <div className="member-strip" aria-label="Members">
      <div className="member-pills">
        {list.members.map((member) => (
          <span className="member-strip-entry" key={member.userId}>
            <MemberPill member={member} />
            {canManage && member.role !== "owner" ? <RemoveMemberControl list={list} member={member} /> : null}
          </span>
        ))}
      </div>
      {canManage ? <AddCollaboratorForm listId={list.id} /> : null}
    </div>
  );
}

/** Renders one compact member pill. */
function MemberPill({ member }: { readonly member: ListMemberView }): ReactElement {
  return (
    <span className="member-pill">
      <IdentityMarker size="small" user={member.user} />
      {member.user.username}
      {member.role === "owner" ? <span className="owner-label">Owner</span> : null}
    </span>
  );
}

/** Renders mobile member management in a modal sheet. */
function MobileMembers({ list }: { readonly list: TodoListView }): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button className="button button--secondary" onClick={() => setIsOpen(true)} ref={openerRef} type="button">
        Members
      </button>
      {isOpen ? <MembersDialog list={list} onClose={() => setIsOpen(false)} restoreFocusRef={openerRef} /> : null}
    </>
  );
}

/** Renders the mobile members dialog. */
function MembersDialog({
  list,
  onClose,
  restoreFocusRef
}: {
  readonly list: TodoListView;
  readonly onClose: () => void;
  readonly restoreFocusRef: ReadonlyFocusRef;
}): ReactElement {
  const app = useApp();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const currentUserId = app.auth.status === "authenticated" ? app.auth.user.id : "";
  const canManage = isListOwner(list, currentUserId);

  return (
    <ModalDialog initialFocusRef={closeRef} labelledBy={titleId} onClose={onClose} restoreFocusRef={restoreFocusRef}>
      <div className="dialog-header">
        <h2 id={titleId}>Members</h2>
        <button className="button button--ghost" onClick={onClose} ref={closeRef} type="button">
          Close
        </button>
      </div>
      <div className="member-list">
        {list.members.map((member) => (
          <MemberManagementRow canManage={canManage} key={member.userId} list={list} member={member} />
        ))}
      </div>
      {canManage ? <AddCollaboratorForm listId={list.id} /> : null}
    </ModalDialog>
  );
}

/** Renders one member row with optional remove action. */
function MemberManagementRow({
  canManage,
  list,
  member
}: {
  readonly canManage: boolean;
  readonly list: TodoListView;
  readonly member: ListMemberView;
}): ReactElement {
  return (
    <div className="member-management-row">
      <MemberPill member={member} />
      {canManage && member.role !== "owner" ? <RemoveMemberControl list={list} member={member} /> : null}
    </div>
  );
}

/** Renders the add-collaborator form for owners. */
function AddCollaboratorForm({ listId }: { readonly listId: TodoListId }): ReactElement {
  const app = useApp();
  const inputId = useId();
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  /** Adds a collaborator by exact username. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const collaborator = username.trim().toLowerCase();

    if (collaborator.length === 0) {
      setError("Enter a username.");
      return;
    }

    setIsSubmitting(true);
    setError(undefined);

    const result = await app.addCollaborator(listId, collaborator);

    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? "Collaborator could not be added.");
      return;
    }

    setUsername("");
  }

  return (
    <form className="add-member-form" onSubmit={(event) => void handleSubmit(event)}>
      <label htmlFor={inputId}>Collaborator username</label>
      <div className="add-member-row">
        <input id={inputId} onChange={(event) => setUsername(event.currentTarget.value)} value={username} />
        <button className="button button--secondary" disabled={isSubmitting} type="submit">
          Add collaborator
        </button>
      </div>
      {error === undefined ? null : (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Renders a remove-member confirmation flow. */
function RemoveMemberControl({ list, member }: { readonly list: TodoListView; readonly member: ListMemberView }): ReactElement {
  const app = useApp();
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const openerRef = useRef<HTMLButtonElement>(null);

  /** Removes the selected collaborator after confirmation. */
  async function handleRemove(): Promise<void> {
    const result = await app.removeCollaborator(list.id, member.userId);

    if (!result.ok) {
      setError(result.error ?? "Collaborator could not be removed.");
      return;
    }

    setIsConfirming(false);
  }

  return (
    <>
      <button
        className="button button--ghost"
        onClick={() => {
          setError(undefined);
          setIsConfirming(true);
        }}
        ref={openerRef}
        type="button"
        aria-label={`Remove ${member.user.username} from ${list.title}`}
      >
        Remove
      </button>
      {error === undefined ? null : (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      {isConfirming ? (
        <RemoveMemberDialog
          list={list}
          member={member}
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => void handleRemove()}
          restoreFocusRef={openerRef}
        />
      ) : null}
    </>
  );
}

/** Renders the collaborator removal confirmation dialog. */
function RemoveMemberDialog({
  list,
  member,
  onCancel,
  onConfirm,
  restoreFocusRef
}: {
  readonly list: TodoListView;
  readonly member: ListMemberView;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
  readonly restoreFocusRef: ReadonlyFocusRef;
}): ReactElement {
  const titleId = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <ModalDialog
      initialFocusRef={cancelRef}
      labelledBy={titleId}
      onClose={onCancel}
      panelClassName="dialog-panel dialog-panel--narrow"
      restoreFocusRef={restoreFocusRef}
    >
      <h2 id={titleId}>Remove collaborator</h2>
      <p>
        Remove {member.user.username} from {list.title}?
      </p>
      <div className="dialog-actions">
        <button className="button button--ghost" onClick={onCancel} ref={cancelRef} type="button">
          Cancel
        </button>
        <button className="button button--danger" onClick={onConfirm} type="button">
          Remove collaborator
        </button>
      </div>
    </ModalDialog>
  );
}

type ReadonlyFocusRef = {
  readonly current: HTMLElement | null;
};

interface ModalDialogProps {
  readonly children: ReactNode;
  readonly initialFocusRef: ReadonlyFocusRef;
  readonly labelledBy: string;
  readonly onClose: () => void;
  readonly panelClassName?: string;
  readonly restoreFocusRef: ReadonlyFocusRef;
}

/** Renders a route-local modal dialog with keyboard focus containment. */
function ModalDialog({
  children,
  initialFocusRef,
  labelledBy,
  onClose,
  panelClassName = "dialog-panel",
  restoreFocusRef
}: ModalDialogProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(
    /** Moves focus into the dialog and restores it when the dialog closes. */
    () => {
      const previouslyFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
      const fallbackFocusTarget = getFirstFocusableElement(dialogRef.current) ?? dialogRef.current;

      (initialFocusRef.current ?? fallbackFocusTarget)?.focus();

      return () => {
        const restoreTarget = restoreFocusRef.current ?? previouslyFocusedElement;

        if (restoreTarget instanceof HTMLElement && document.contains(restoreTarget)) {
          restoreTarget.focus();
        }
      };
    },
    [initialFocusRef, restoreFocusRef]
  );

  /** Keeps keyboard focus inside the open modal dialog. */
  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key === "Tab") {
      trapDialogFocus(event, dialogRef.current);
    }
  }

  return (
    <dialog
      aria-labelledby={labelledBy}
      aria-modal="true"
      className="dialog-backdrop"
      onKeyDown={handleKeyDown}
      open
      ref={dialogRef}
      tabIndex={-1}
    >
      <div className={panelClassName}>{children}</div>
    </dialog>
  );
}

/** Keeps Tab and Shift+Tab movement inside the dialog container. */
function trapDialogFocus(event: KeyboardEvent<HTMLElement>, dialogElement: HTMLElement | null): void {
  if (dialogElement === null) {
    return;
  }

  const focusableElements = getFocusableElements(dialogElement);
  const firstElement = focusableElements[0];
  const lastElement = focusableElements.at(-1);

  if (firstElement === undefined || lastElement === undefined) {
    event.preventDefault();
    dialogElement.focus();
    return;
  }

  const activeElement = document.activeElement;

  if (event.shiftKey && activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
    return;
  }

  if (!event.shiftKey && activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
    return;
  }

  if (activeElement instanceof HTMLElement && !dialogElement.contains(activeElement)) {
    event.preventDefault();
    firstElement.focus();
  }
}

/** Returns the first focusable element inside a dialog container. */
function getFirstFocusableElement(dialogElement: HTMLElement | null): HTMLElement | undefined {
  return getFocusableElements(dialogElement)[0];
}

/** Returns visible enabled focus targets inside a dialog container. */
function getFocusableElements(dialogElement: HTMLElement | null): readonly HTMLElement[] {
  if (dialogElement === null) {
    return [];
  }

  return Array.from(
    dialogElement.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter(isFocusableElement);
}

/** Checks whether a candidate element should receive modal focus. */
function isFocusableElement(element: HTMLElement): boolean {
  return element.getAttribute("aria-hidden") !== "true" && !element.hasAttribute("disabled");
}

/** Renders the unavailable-list recovery state. */
function UnavailableList(): ReactElement {
  return (
    <div className="empty-screen">
      <h1>List unavailable</h1>
      <p>You may not have access to that list.</p>
      <Link className="button button--secondary" to="/lists">
        View lists
      </Link>
    </div>
  );
}

/** Renders an app-wide loading state. */
function AppLoading(): ReactElement {
  return (
    <main className="app-shell app-shell--centered">
      <p className="loading-state" role="status">
        Loading
      </p>
    </main>
  );
}

/** Renders an app-wide error state. */
function AppError({ message }: { readonly message: string }): ReactElement {
  return (
    <main className="app-shell app-shell--centered">
      <p className="field-error" role="alert">
        {message}
      </p>
    </main>
  );
}

/** Returns the desktop detail path using remembered or first visible list. */
function chooseDesktopListPath(app: AppContextValue): string {
  const selectedListId = readValidStoredListId(app.selectedListStorage.read(), app.lists);
  const listId = selectedListId ?? app.lists[0]?.id;

  return listId === undefined ? "/lists/new" : `/lists/${encodeURIComponent(listId)}`;
}

/** Chooses a visible route after the user loses access to the current detail route. */
function chooseLostAccessDestination(app: AppContextValue): string {
  if (app.isMobile) {
    return "/lists";
  }

  return chooseDesktopListPath(app);
}

/** Checks whether a realtime connection status should be visible. */
function isConnectionDegraded(status: string): boolean {
  return status === "closed" || status === "reconnecting" || status === "failed";
}

/** Returns a compact label for degraded realtime connection states. */
function getConnectionLabel(status: string): string {
  if (status === "reconnecting") {
    return "Reconnecting";
  }

  if (status === "failed") {
    return "Realtime unavailable";
  }

  return "Disconnected";
}

/** Formats an ISO timestamp for compact metadata. */
function formatTimestamp(timestamp: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(timestamp));
}
