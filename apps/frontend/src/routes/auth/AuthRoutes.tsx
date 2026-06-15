import { type FormEvent, type ReactElement, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";

import { useApp } from "../../app/AppProvider.js";
import { chooseAuthenticatedDestination } from "../lists/route-helpers.js";

const usernamePattern = /^[a-z0-9_-]+$/;

/** Renders the login route with credential validation and focus recovery. */
export function LoginRoute(): ReactElement {
  const app = useApp();
  const navigate = useNavigate();
  const usernameId = useId();
  const passwordId = useId();
  const errorId = useId();
  const passwordRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(
    /** Moves focus back to the password field after an invalid login attempt. */
    () => {
      if (error === "Invalid username or password.") {
        passwordRef.current?.focus();
      }
    },
    [error]
  );

  if (app.auth.status === "checking") {
    return <AuthLoading />;
  }

  if (app.auth.status === "authenticated") {
    return <Navigate replace to={chooseAuthenticatedDestination(app)} />;
  }

  /** Submits non-empty credentials and maps API failures into the login UX. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const nextUsername = username.trim();

    if (nextUsername.length === 0 || password.length === 0) {
      setError("Enter a username and password.");
      return;
    }

    setIsSubmitting(true);
    setError(undefined);

    const result = await app.loginWithPassword({
      password,
      username: nextUsername
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setPassword("");
      setError(result.error ?? "Invalid username or password.");
      return;
    }

    navigate(chooseAuthenticatedDestination(app), { replace: true });
  }

  return (
    <AuthFrame title="Log in">
      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
        <Field
          autoComplete="username"
          error={undefined}
          id={usernameId}
          label="Username"
          onChange={setUsername}
          value={username}
        />
        <Field
          autoComplete="current-password"
          error={undefined}
          id={passwordId}
          inputRef={passwordRef}
          label="Password"
          onChange={setPassword}
          type="password"
          value={password}
        />
        {error === undefined ? null : (
          <p className="field-error" id={errorId} role="alert">
            {error}
          </p>
        )}
        <button className="button button--primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Logging in" : "Log in"}
        </button>
        <p className="auth-switch">
          Need an account? <Link to="/register">Create one</Link>
        </p>
      </form>
    </AuthFrame>
  );
}

/** Renders the registration route with client-side account rules. */
export function RegisterRoute(): ReactElement {
  const app = useApp();
  const navigate = useNavigate();
  const usernameId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (app.auth.status === "checking") {
    return <AuthLoading />;
  }

  if (app.auth.status === "authenticated") {
    return <Navigate replace to={chooseAuthenticatedDestination(app)} />;
  }

  /** Submits a validated username/password registration form. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const nextUsername = username.trim();
    const validation = validateRegisterFields(nextUsername, password, confirmPassword);

    setUsernameError(validation.usernameError);
    setPasswordError(validation.passwordError);
    setFormError(undefined);

    if (!validation.ok) {
      return;
    }

    setIsSubmitting(true);

    const result = await app.registerWithPassword({
      password,
      username: nextUsername
    });

    setIsSubmitting(false);

    if (!result.ok) {
      if (result.error === "Username is already taken.") {
        setUsernameError(result.error);
        return;
      }

      setFormError(result.error ?? "Account could not be created.");
      return;
    }

    navigate("/lists/new", { replace: true });
  }

  return (
    <AuthFrame title="Create account">
      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
        <Field
          autoComplete="username"
          error={usernameError}
          id={usernameId}
          label="Username"
          onChange={(value) => {
            setUsername(value.toLowerCase());
            setUsernameError(undefined);
          }}
          value={username}
        />
        <Field
          autoComplete="new-password"
          error={passwordError}
          id={passwordId}
          label="Password"
          onChange={(value) => {
            setPassword(value);
            setPasswordError(undefined);
          }}
          type="password"
          value={password}
        />
        <Field
          autoComplete="new-password"
          error={undefined}
          id={confirmId}
          label="Confirm password"
          onChange={(value) => {
            setConfirmPassword(value);
            setPasswordError(undefined);
          }}
          type="password"
          value={confirmPassword}
        />
        {formError === undefined ? null : (
          <p className="field-error" role="alert">
            {formError}
          </p>
        )}
        <button className="button button--primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating account" : "Create account"}
        </button>
        <p className="auth-switch">
          Have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthFrame>
  );
}

interface FieldProps {
  readonly autoComplete: string;
  readonly error: string | undefined;
  readonly id: string;
  readonly inputRef?: React.Ref<HTMLInputElement>;
  readonly label: string;
  readonly onChange: (value: string) => void;
  readonly type?: "password" | "text";
  readonly value: string;
}

/** Renders a labeled text field with optional validation text. */
function Field(props: FieldProps): ReactElement {
  const { autoComplete, error, id, inputRef, label, onChange, type = "text", value } = props;
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        aria-describedby={error === undefined ? undefined : errorId}
        aria-invalid={error === undefined ? undefined : true}
        autoComplete={autoComplete}
        id={id}
        onChange={(event) => onChange(event.currentTarget.value)}
        ref={inputRef}
        type={type}
        value={value}
      />
      {error === undefined ? null : (
        <p className="field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Renders the centered auth surface shared by login and registration. */
function AuthFrame({ children, title }: { readonly children: ReactNode; readonly title: string }): ReactElement {
  return (
    <main className="auth-page">
      <section aria-labelledby="auth-title" className="auth-panel">
        <h1 id="auth-title">Lists</h1>
        <h2>{title}</h2>
        {children}
      </section>
    </main>
  );
}

/** Renders a neutral loading state while the session check is pending. */
function AuthLoading(): ReactElement {
  return (
    <main className="auth-page">
      <p className="loading-state" role="status">
        Checking session
      </p>
    </main>
  );
}

interface RegisterValidation {
  readonly ok: boolean;
  readonly passwordError?: string;
  readonly usernameError?: string;
}

/** Validates registration fields before sending credentials to the API. */
function validateRegisterFields(username: string, password: string, confirmPassword: string): RegisterValidation {
  const usernameError =
    username.length === 0 || !usernamePattern.test(username)
      ? "Use lowercase letters, numbers, underscores, or hyphens."
      : undefined;
  const passwordError = getPasswordError(password, confirmPassword);

  return {
    ok: usernameError === undefined && passwordError === undefined,
    ...(passwordError === undefined ? {} : { passwordError }),
    ...(usernameError === undefined ? {} : { usernameError })
  };
}

/** Returns the password validation error for registration fields. */
function getPasswordError(password: string, confirmPassword: string): string | undefined {
  if (password.length < 8) {
    return "Password must be at least 8 characters.";
  }

  if (password !== confirmPassword) {
    return "Passwords must match.";
  }

  return undefined;
}
