"use client";

import { Loader } from "../ui/Loader";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { AuthRequestError, completeEmailLogin, loginWithPassword, startEmailLogin } from "../../lib/authRequests";
import { ensureGuestCartId, getGuestCartId } from "../../lib/auth";
import { completeAuth } from "../../lib/completeAuth";
import { startYandexAuth } from "../../lib/yandexAuth";
import { safeReturnPath } from "../../lib/safeReturnPath";
import { authRegistrationEnabled } from "../../lib/config";
import { validateAuthFields } from "../../lib/authValidation";
import { useFieldValidation } from "../../lib/useFieldValidation";
import { scrollToFirstValidationError } from "../../lib/formValidation";
import { Button } from "../ui/Button";
import { ActionPrompt } from "../ui/ActionPrompt";
import { Icon } from "../ui/Icon";
import { TextInput } from "../ui/TextInput";
import { OneTimeCodeInput } from "../ui/OneTimeCodeInput";
import styles from "./AuthForm.module.css";

type Step = "email" | "code" | "password";
export const AUTH_ENTRY_TITLE = authRegistrationEnabled ? "Войти или зарегистрироваться" : "Войти";
// Keep the resend gate when switching views or reopening the shared form.
const resendDeadlines = new Map<string, number>();
const retryDeadlines = new Map<string, number>();

export function AuthForm({ next = "/", onAuthenticated, onBack, onBusyChange, disabled = false, showEntryTitle = true }: {
  next?: string;
  onAuthenticated: () => void | Promise<void>;
  onBack?: () => void;
  onBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
  showEntryTitle?: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const lock = useRef(false);
  const mounted = useRef(true);
  const id = useId();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const validation = useFieldValidation({ email, password }, values => {
    const checked = validateAuthFields(values.email, values.password, false);
    return { ...(checked.emailError ? { email: checked.emailError } : {}),
      ...(step === "password" && checked.passwordError ? { password: checked.passwordError } : {}) };
  });
  const { email: emailError, password: passwordError } = validation.errors;
  const [now, setNow] = useState(0);
  const identity = email.trim().toLowerCase();
  const seconds = Math.max(0, Math.ceil(((resendDeadlines.get(identity) ?? 0) - now) / 1000));
  const retrySeconds = Math.max(0, Math.ceil(((retryDeadlines.get(identity) ?? 0) - now) / 1000));
  const blocked = busy || disabled;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [busy, onBusyChange]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>(step === "code"
      ? 'input[name="code"]' : step === "password" ? 'input[name="password"]' : 'input[name="email"]')?.focus());
    return () => cancelAnimationFrame(frame);
  }, [step]);

  function reset(nextStep: Step) {
    if (lock.current || disabled) return;
    setCode(""); setPassword(""); setPasswordVisible(false);
    setError(null); validation.reset();
    setNow(Date.now()); setStep(nextStep);
  }
  function back() {
    if (lock.current || disabled) return;
    if (step !== "email") reset("email");
    else onBack?.();
  }
  function begin() {
    if (lock.current || disabled) return false;
    lock.current = true; setBusy(true); setError(null);
    return true;
  }
  function finish() {
    lock.current = false;
    if (mounted.current) setBusy(false);
  }
  function showFailure(failure: unknown) {
    if (!mounted.current) return;
    setError(failure instanceof AuthRequestError ? failure.message : "Не удалось войти — попробуйте ещё раз");
    if (failure instanceof AuthRequestError && failure.status === 429 && failure.retryAfterSeconds !== null) {
      retryDeadlines.set(identity, Date.now() + failure.retryAfterSeconds * 1000);
      setNow(Date.now());
    }
  }
  async function sendCode(event?: FormEvent) {
    event?.preventDefault();
    if (lock.current || disabled || retrySeconds > 0) return;
    const invalid = validation.validate().email;
    if (invalid) { scrollToFirstValidationError({ root: form.current }); return; }
    if ((resendDeadlines.get(identity) ?? 0) > Date.now()) {
      setNow(Date.now()); setStep("code"); return;
    }
    if (!begin()) return;
    try {
      const result = await startEmailLogin(identity);
      resendDeadlines.set(identity, Date.now() + result.resendAfterSeconds * 1000);
      if (!mounted.current) return;
      setNow(Date.now()); setCode(""); setStep("code");
      requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('input[name="code"]')?.focus());
    } catch (failure) { showFailure(failure); }
    finally { finish(); }
  }
  async function authenticate(value?: string) {
    if (lock.current || disabled) return;
    if (step === "password") {
      const invalid = validation.validate();
      if (invalid.email || invalid.password) {
        scrollToFirstValidationError({ root: form.current }); return;
      }
    } else if (!/^[0-9]{6}$/.test(value ?? code)) return;
    if (!begin()) return;
    try {
      const cartId = getGuestCartId() || await ensureGuestCartId();
      const result = step === "password" ? await loginWithPassword(email.trim(), password, cartId)
        : await completeEmailLogin(identity, value ?? code, cartId);
      await completeAuth(result.cartId);
      if (mounted.current) await onAuthenticated();
    } catch (failure) {
      showFailure(failure);
      if (mounted.current && step === "code") {
        setCode("");
        requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('input[name="code"]')?.focus());
      }
    } finally { finish(); }
  }
  async function yandex() {
    if (!begin()) return;
    try { await startYandexAuth(safeReturnPath(next)); }
    catch (failure) { showFailure(failure); finish(); }
  }
  const title = step === "code" ? "Введите код из письма" : step === "password" ? "Войти по паролю" : AUTH_ENTRY_TITLE;
  const yandexButton = <Button type="button" variant="secondary" size="large" className={styles.method} startIcon={<Image src="/logos/yandex-id-icon.svg" width={20} height={20} alt="" />} aria-label="Войти через Яндекс ID" disabled={blocked} onClick={() => void yandex()}>
    Войти с Яндекс ID
  </Button>;
  const modeToggle = <Button type="button" variant={step === "password" ? "ghost" : "utility"} size={step === "password" ? "default" : "compact"} className={styles.modeToggle} reserveLabelSpace={false} disabled={blocked} onClick={() => reset(step === "password" ? "email" : "password")}>
    {step === "password" ? "Войти по коду" : "Войти по паролю"}
  </Button>;

  return <form ref={form} className={styles.form} noValidate autoComplete="on" aria-busy={busy || undefined}
    aria-labelledby={step !== "email" || showEntryTitle ? `${id}-title` : undefined}
    aria-label={step === "email" && !showEntryTitle ? AUTH_ENTRY_TITLE : undefined} onSubmit={event => {
      event.preventDefault();
      if (step === "email") void sendCode(); else void authenticate();
    }}>
    {(onBack || step !== "email") && <button type="button" className={styles.back} onClick={back} disabled={blocked}>
      <Icon name="chevron-left" size={20} strokeWidth={1} />Назад
    </button>}
    {(step !== "email" || showEntryTitle) && <div className={styles.intro}>
      <h2 id={`${id}-title`} className={step === "email" ? `${styles.entryHeading} textTitle` : undefined}>{title}</h2>
      {step !== "email" && <p>{step === "code" ? <>Введите код для <span>{identity}</span>. Действует код из последнего запроса.</> : "Используйте пароль своего аккаунта"}</p>}
    </div>}
    {step === "email" && !authRegistrationEnabled &&
      <div className={styles.intro}><p>Доступ только для существующих аккаунтов</p></div>}
    {step === "code" ? <>
      <OneTimeCodeInput value={code} disabled={blocked} error={error} enterKeyHint="done" onChange={value => {
        if (lock.current) return;
        setCode(value); setError(null);
        if (value.length === 6) void authenticate(value);
      }} />
      <div className={styles.codeActions}>
        <div className={styles.status}>{busy && <Loader inline label="Проверка кода" />}</div>
        <button type="button" className={styles.textAction} disabled={blocked || seconds > 0 || retrySeconds > 0} onClick={() => void sendCode()}>
          {Math.max(seconds, retrySeconds) > 0 ? `Отправить код ещё раз через ${Math.max(seconds, retrySeconds)} с` : "Отправить код ещё раз"}
        </button>
      </div>
      <button type="submit" className="visuallyHidden" tabIndex={-1} disabled={blocked || code.length !== 6}>Подтвердить код</button>
    </> : <div className={styles.credentials}>
      <TextInput label="Введите электронную почту" id={`${id}-email`} name="email" type="email" autoComplete="email" enterKeyHint="next" maxLength={254}
        value={email} error={emailError} disabled={blocked} required onChange={event => {
          setEmail(event.target.value); validation.changed("email"); setError(null); setNow(Date.now());
        }} />
      {step === "password" &&
        <TextInput label="Пароль" name="password" type={passwordVisible ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done"
          value={password} error={passwordError} disabled={blocked} required
          trailing={<Button type="button" variant="ghost" iconOnly aria-label={passwordVisible ? "Скрыть пароль" : "Показать пароль"}
            disabled={blocked} onClick={() => setPasswordVisible(!passwordVisible)}>
            <Icon name={passwordVisible ? "eye-off" : "eye"} size={20} strokeWidth={1} />
          </Button>}
          onChange={event => { setPassword(event.target.value); validation.changed("password"); setError(null); }} />}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {step === "password" && <Link className={styles.forgot} href={`/auth/password/reset?next=${encodeURIComponent(safeReturnPath(next))}`}
        aria-disabled={blocked || undefined} onClick={event => { if (blocked) event.preventDefault(); }}>Забыли пароль?</Link>}
      <div className={styles.submitActions}>
        <Button type="submit" variant="primary" size="large" className={styles.primary} loading={busy} disabled={disabled || !identity || (step === "password" ? !password : retrySeconds > 0)}>
          {step === "password" ? "Войти" : retrySeconds > 0 ? `Повторить через ${retrySeconds} с` : seconds > 0 ? "Ввести код" : "Получить код"}
        </Button>
        {yandexButton}
      </div>
    </div>}
    {step === "code" && yandexButton}
    <div className={styles.footer}>
      {step === "email" && <div className={styles.legal}>
        <Link href="/legal/terms" target="_blank">Условия использования</Link>
        <Link href="/legal/privacy" target="_blank">Политика конфиденциальности</Link>
      </div>}
      {step === "password" ? <ActionPrompt className={styles.modePrompt} hint="Без пароля?">{modeToggle}</ActionPrompt> : modeToggle}
    </div>
  </form>;
}
