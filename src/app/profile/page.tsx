"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SidebarLayout } from "@/components/layout/SidebarLayout";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { AuthUser, useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/api";
import { getSubscriptionStatus, SubscriptionStatus } from "@/lib/payment";

function titleCase(value?: string) {
  if (!value) {
    return "Unavailable";
  }

  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({ value }: { value?: string }) {
  const isActive = value === "active" || value === "trial" || value === "paid";

  return (
    <span className={`inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
      isActive
        ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
        : "border-amber-400/25 bg-amber-400/10 text-amber-200"
    }`}>
      {titleCase(value)}
    </span>
  );
}

function FieldValue({ label, value }: { label: string; value?: string }) {
  return (
    <div className="rounded-[0.625rem] border border-[color:var(--foreground-muted)]/12 bg-[color:var(--background)] px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">{label}</p>
      <p className="mt-2 break-words text-sm font-medium text-[color:var(--foreground)]">{value || "Unavailable"}</p>
    </div>
  );
}

export default function ProfilePage() {
  const { user, isLoading: isAuthLoading, refreshUser } = useAuth();
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);
  const [subscriptionError, setSubscriptionError] = useState<string | null>(null);
  const [isSubscriptionLoading, setIsSubscriptionLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    let isMounted = true;

    async function loadSubscription() {
      try {
        const status = await getSubscriptionStatus();
        if (isMounted) {
          setSubscription(status);
          setSubscriptionError(null);
        }
      } catch (loadError) {
        if (isMounted) {
          setSubscription(null);
          setSubscriptionError(loadError instanceof Error ? loadError.message : "Unable to load subscription status");
        }
      } finally {
        if (isMounted) {
          setIsSubscriptionLoading(false);
        }
      }
    }

    void loadSubscription();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCancel = useCallback(() => {
    setIsEditing(false);
    setError(null);
    setMessage(null);
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
  }, [user?.email, user?.name]);

  const handleSubmit = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    setError(null);
    setMessage(null);
    setIsSaving(true);

    try {
      await apiRequest<AuthUser>("/auth/me", {
        method: "PATCH",
        body: {
          name: name.trim(),
          email: email.trim(),
        },
      });
      await refreshUser();
      setMessage("Profile updated successfully.");
      setIsEditing(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update profile");
    } finally {
      setIsSaving(false);
    }
  }, [email, isSaving, name, refreshUser]);

  return (
    <AuthGuard allowedRoles={["customer"]}>
      <SidebarLayout>
        <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-50 sm:px-6 lg:px-8">
          <Container>
            <Breadcrumbs items={[{ href: "/dashboard", label: "Dashboard" }, { label: "Profile" }]} />

            <div className="mx-auto max-w-4xl space-y-6">
              <section className="rounded-[0.75rem] border border-[color:var(--foreground-muted)]/14 bg-[color:var(--card)] p-6 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--secondary)]">
                      Account Settings
                    </p>
                    <h1 className="mt-3 text-2xl font-semibold text-[color:var(--foreground)]">Profile</h1>
                    <p className="mt-2 text-sm leading-6 text-[color:var(--foreground-secondary)]">
                      View your GARUD AI account details and keep your contact information current.
                    </p>
                  </div>
                  {!isEditing ? (
                    <Button type="button" onClick={() => setIsEditing(true)} className="w-full sm:w-auto">
                      Edit Profile
                    </Button>
                  ) : null}
                </div>
              </section>

              <section className="rounded-[0.75rem] border border-[color:var(--foreground-muted)]/14 bg-[color:var(--card)] p-6 sm:p-7">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-xl font-semibold text-[color:var(--foreground)]">Basic Details</h2>
                  <StatusBadge value={user?.status} />
                </div>

                {isAuthLoading ? (
                  <div className="mt-6 rounded-[0.625rem] border border-[color:var(--foreground-muted)]/12 bg-[color:var(--background)] px-4 py-5 text-center text-sm text-[color:var(--foreground-secondary)]">
                    Loading profile.
                  </div>
                ) : isEditing ? (
                  <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="profile-name" className="mb-2 block text-sm font-medium text-[color:var(--foreground)]">
                          Name
                        </label>
                        <input
                          id="profile-name"
                          value={name}
                          onChange={(event) => setName(event.target.value)}
                          required
                          minLength={2}
                          maxLength={80}
                          className="w-full rounded-[0.5rem] border border-[color:var(--foreground-muted)]/20 bg-[color:var(--background)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--primary)]"
                        />
                      </div>
                      <div>
                        <label htmlFor="profile-email" className="mb-2 block text-sm font-medium text-[color:var(--foreground)]">
                          Email
                        </label>
                        <input
                          id="profile-email"
                          type="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          required
                          className="w-full rounded-[0.5rem] border border-[color:var(--foreground-muted)]/20 bg-[color:var(--background)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--primary)]"
                        />
                      </div>
                    </div>

                    {error ? <p className="text-sm font-medium text-[color:var(--error)]">{error}</p> : null}

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Button type="submit" disabled={isSaving} className="w-full sm:w-auto">
                        {isSaving ? "Saving" : "Save Changes"}
                      </Button>
                      <Button type="button" variant="secondary" onClick={handleCancel} disabled={isSaving} className="w-full sm:w-auto">
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    <FieldValue label="Name" value={user?.name} />
                    <FieldValue label="Email" value={user?.email} />
                    <div className="rounded-[0.625rem] border border-[color:var(--foreground-muted)]/12 bg-[color:var(--background)] px-4 py-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Account Status</p>
                      <div className="mt-2">
                        <StatusBadge value={user?.status} />
                      </div>
                    </div>
                  </div>
                )}

                {message ? <p className="mt-5 text-sm font-medium text-[color:var(--secondary)]">{message}</p> : null}
              </section>

              <section className="rounded-[0.75rem] border border-[color:var(--foreground-muted)]/14 bg-[color:var(--card)] p-6 sm:p-7">
                <h2 className="text-xl font-semibold text-[color:var(--foreground)]">Subscription Status</h2>
                <div className="mt-5 rounded-[0.625rem] border border-[color:var(--foreground-muted)]/12 bg-[color:var(--background)] px-4 py-5 text-sm text-[color:var(--foreground-secondary)]">
                  {isSubscriptionLoading ? (
                    <p>Loading subscription status.</p>
                  ) : subscriptionError ? (
                    <p className="text-[color:var(--error)]">{subscriptionError}</p>
                  ) : subscription ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Plan</p>
                        <p className="mt-2 font-medium text-[color:var(--foreground)]">{titleCase(subscription.plan)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Status</p>
                        <div className="mt-2">
                          <StatusBadge value={subscription.status} />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p>No subscription status available.</p>
                  )}
                </div>
              </section>
            </div>
          </Container>
        </main>
      </SidebarLayout>
    </AuthGuard>
  );
}
