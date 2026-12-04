'use client';

import { useState } from 'react';
import { apiRequest, type AdminApiError } from '@/admin/services/adminApi';
import { PageHero } from '@/components/site/page-hero';
import { Reveal } from '@/components/site/reveal';

export default function DeleteAccountPage() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; otp?: string; confirmed?: string }>({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleSendCode = async () => {
    if (!emailRegex.test(email.trim())) {
      setErrors({ email: 'Enter a valid email address.' });
      return;
    }
    setErrors({});
    setApiError('');
    setBusy(true);
    try {
      await apiRequest('/public/delete-account/send-otp', 'POST', {
        auth: false,
        body: { email: email.trim() },
      });
      setOtpSent(true);
    } catch (err) {
      setApiError((err as AdminApiError).message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    const newErrors: typeof errors = {};
    if (!/^\d{6}$/.test(otp)) newErrors.otp = 'Enter the 6-digit code we emailed you.';
    if (!confirmed) {
      newErrors.confirmed = 'Please confirm that you understand this action is permanent.';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const ok = window.confirm(
      'Are you sure you want to delete your account?\n\nThis action is permanent and cannot be undone.'
    );
    if (!ok) return;

    setApiError('');
    setBusy(true);
    try {
      await apiRequest('/public/delete-account', 'POST', {
        auth: false,
        body: { email: email.trim(), otp },
      });
      setSuccess(true);
    } catch (err) {
      setApiError((err as AdminApiError).message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Delete My Account"
        description="Request permanent deletion of your Calgen account."
      />

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">

          <Reveal>
            <div className="rounded-2xl border p-8 shadow-sm">

              {!success ? (
                <>
                  <p className="text-muted-foreground leading-7">
                    We're sorry to see you leave.
                  </p>

                  <p className="mt-4 text-muted-foreground leading-7">
                    Deleting your account will permanently remove your profile,
                    wallet information, preferences, and personal data associated
                    with your Calgen account. This action cannot be undone.
                  </p>

                  <div className="mt-8 space-y-6">

                    <div>
                      <label className="mb-2 block font-medium">
                        Email Address
                      </label>

                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={otpSent}
                        className="w-full rounded-lg border px-4 py-3"
                        placeholder="you@example.com"
                      />

                      {errors.email && (
                        <p className="mt-2 text-sm text-red-500">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    {!otpSent ? (
                      <button
                        type="button"
                        onClick={handleSendCode}
                        disabled={busy}
                        className="rounded-lg border px-6 py-3 font-semibold transition hover:bg-muted disabled:opacity-60"
                      >
                        {busy ? 'Sending...' : 'Send verification code'}
                      </button>
                    ) : (
                      <div>
                        <label className="mb-2 block font-medium">Verification code</label>
                        <input
                          inputMode="numeric"
                          maxLength={6}
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                          className="w-full rounded-lg border px-4 py-3 tracking-widest"
                          placeholder="6-digit code"
                        />
                        <p className="mt-2 text-sm text-muted-foreground">
                          If an account exists for this email, we sent a code to it. It expires in 10 minutes.
                        </p>
                        {errors.otp && <p className="mt-2 text-sm text-red-500">{errors.otp}</p>}
                      </div>
                    )}

                    <div>
                      <label className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={confirmed}
                          onChange={(e) => setConfirmed(e.target.checked)}
                          className="mt-1"
                        />

                        <span className="text-sm text-muted-foreground">
                          I understand that deleting my account is permanent
                          and cannot be undone.
                        </span>
                      </label>

                      {errors.confirmed && (
                        <p className="mt-2 text-sm text-red-500">
                          {errors.confirmed}
                        </p>
                      )}
                    </div>

                    {apiError && (
                      <p role="alert" className="text-sm text-red-500">
                        {apiError}
                      </p>
                    )}

                    {otpSent && (
                      <button
                        onClick={handleDelete}
                        disabled={busy}
                        className="rounded-lg bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                      >
                        {busy ? 'Deleting...' : 'DELETE MY ACCOUNT'}
                      </button>
                    )}

                  </div>

                  <div className="mt-12 rounded-xl bg-muted p-6">
                    <h2 className="text-lg font-semibold">
                      Important Notes
                    </h2>

                    <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
                      <li>
                        Account deletion is permanent and cannot be reversed.
                      </li>

                      <li>
                        Please make sure you have backed up any important
                        information before proceeding.
                      </li>

                      <li>
                        Some information may be retained where required by law
                        or for fraud prevention purposes.
                      </li>

                      <li>
                        If you have any active subscriptions or pending
                        transactions, ensure they are completed before
                        requesting deletion.
                      </li>
                    </ul>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center">
                  <h2 className="text-2xl font-bold text-green-700">
                    Account Deleted
                  </h2>

                  <p className="mt-4 text-muted-foreground">
                    Your Calgen account has been deleted.
                  </p>

                  <p className="mt-2 text-muted-foreground">
                    You have been signed out of the app. Some information may be retained where
                    required by law or for fraud prevention.
                  </p>

                  <p className="mt-2 text-muted-foreground">
                    If this was a mistake, contact our support team.
                  </p>
                </div>
              )}

            </div>
          </Reveal>

        </div>
      </section>
    </>
  );
}