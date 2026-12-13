"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SidebarLayout } from "@/components/layout/SidebarLayout";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { ApiError, apiRequest } from "@/lib/api";

type ExpertReviewStatus = "pending" | "verified" | "rejected" | "needs_changes";

interface UploadSummary {
  _id: string;
  originalFileName?: string;
  metadata?: Record<string, unknown>;
  uploadStatus?: string;
  predictionStatus?: string;
  confidenceScore?: number;
  detectedMinerals?: string[];
  createdAt?: string;
}

interface ExpertReport {
  _id: string;
  uploadId?: UploadSummary;
  prediction?: unknown;
  generatedAt?: string;
  reportStatus: string;
  expertReviewStatus?: ExpertReviewStatus;
  expertRemarks?: string;
  reviewedAt?: string;
  reviewedBy?: {
    name?: string;
    email?: string;
  };
}

const reviewStatusOptions: Array<{ value: ExpertReviewStatus; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "needs_changes", label: "Needs Changes" },
];

function titleCase(value?: string) {
  if (!value) {
    return "Unavailable";
  }

  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value?: string) {
  if (!value) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function statusBadgeClass(status?: string) {
  if (status === "verified") {
    return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
  }

  if (status === "rejected") {
    return "border-red-400/25 bg-red-400/10 text-red-200";
  }

  if (status === "needs_changes") {
    return "border-amber-400/25 bg-amber-400/10 text-amber-200";
  }

  return "border-indigo-400/25 bg-indigo-400/10 text-indigo-200";
}

function getPredictionSummary(prediction: unknown) {
  if (!prediction || typeof prediction !== "object") {
    return "No prediction summary available.";
  }

  const predictionData = prediction as Record<string, unknown>;
  if (typeof predictionData.summary === "string") {
    return predictionData.summary;
  }

  const minerals = Array.isArray(predictionData.detectedMinerals)
    ? predictionData.detectedMinerals.filter((item): item is string => typeof item === "string")
    : [];

  if (minerals.length > 0) {
    return `Detected minerals: ${minerals.join(", ")}`;
  }

  return "Prediction result is available for review.";
}

function getLocationLabel(metadata?: Record<string, unknown>) {
  const location = metadata?.location;
  if (!location || typeof location !== "object") {
    return "No location metadata";
  }

  const { latitude, longitude } = location as { latitude?: unknown; longitude?: unknown };
  if (typeof latitude !== "number" || typeof longitude !== "number") {
    return "No location metadata";
  }

  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

export default function ExpertPage() {
  const [reports, setReports] = useState<ExpertReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<ExpertReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpening, setIsOpening] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [featureUnavailable, setFeatureUnavailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<ExpertReviewStatus>("pending");
  const [remarks, setRemarks] = useState("");

  const reviewCounts = useMemo(() => {
    return reports.reduce(
      (counts, report) => {
        const status = report.expertReviewStatus ?? "pending";
        counts[status] += 1;
        return counts;
      },
      { pending: 0, verified: 0, rejected: 0, needs_changes: 0 } as Record<ExpertReviewStatus, number>
    );
  }, [reports]);

  const loadReports = useCallback(async () => {
    setError(null);

    try {
      const response = await apiRequest<ExpertReport[]>("/expert/reports?limit=25");
      setReports(response.data ?? []);
    } catch (loadError) {
      setReports([]);
      if (loadError instanceof ApiError && loadError.status === 404) {
        setFeatureUnavailable(true);
        setError(null);
        return;
      }

      setError(loadError instanceof Error ? loadError.message : "Unable to load expert review queue");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const openReport = useCallback(async (reportId: string) => {
    setIsOpening(true);
    setError(null);
    setMessage(null);

    try {
      const response = await apiRequest<ExpertReport>(`/expert/reports/${reportId}`);
      const report = response.data ?? null;
      setSelectedReport(report);
      setReviewStatus(report?.expertReviewStatus ?? "pending");
      setRemarks(report?.expertRemarks ?? "");
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : "Unable to open report");
    } finally {
      setIsOpening(false);
    }
  }, []);

  const saveReview = useCallback(async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedReport || isSaving) {
      return;
    }

    setIsSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await apiRequest<ExpertReport>(`/expert/reports/${selectedReport._id}/review`, {
        method: "PATCH",
        body: {
          expertReviewStatus: reviewStatus,
          expertRemarks: remarks,
        },
      });
      const updatedReport = response.data;

      if (updatedReport) {
        setSelectedReport(updatedReport);
        setReports((currentReports) =>
          currentReports.map((report) => report._id === updatedReport._id ? updatedReport : report)
        );
      }

      setMessage("Expert review saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save expert review");
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, remarks, reviewStatus, selectedReport]);

  return (
    <AuthGuard allowedRoles={["expert"]}>
      <SidebarLayout>
        <main className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-50 sm:px-6 lg:px-8">
          <Container>
            <Breadcrumbs items={[{ label: "Expert Review" }]} />

            <div className="mx-auto max-w-7xl space-y-6">
              <section className="rounded-[0.75rem] border border-[color:var(--foreground-muted)]/14 bg-[color:var(--card)] p-6 sm:p-7">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--secondary)]">
                  Expert Workspace
                </p>
                <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <h1 className="text-2xl font-semibold text-[color:var(--foreground)]">Review Queue</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[color:var(--foreground-secondary)]">
                      Verify generated mineral analysis reports and record concise expert remarks.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    {reviewStatusOptions.map((option) => (
                      <div key={option.value} className="rounded-[0.5rem] border border-white/10 bg-white/[0.04] px-3 py-2">
                        <p className="font-semibold text-[color:var(--foreground)]">{reviewCounts[option.value]}</p>
                        <p className="mt-1 text-[color:var(--foreground-secondary)]">{option.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {error ? (
                <p className="rounded-[0.5rem] border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                  {error}
                </p>
              ) : null}

              {featureUnavailable ? (
                <p role="status" className="rounded-[0.5rem] border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                  Expert review is not available because this backend does not provide the required review API.
                </p>
              ) : null}

              <div className={featureUnavailable ? "hidden" : "grid gap-6 xl:grid-cols-[0.95fr_1.05fr]"}>
                <section className="rounded-[0.75rem] border border-[color:var(--foreground-muted)]/14 bg-[color:var(--card)] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold text-[color:var(--foreground)]">Available Reports</h2>
                    <Button type="button" variant="secondary" onClick={() => void loadReports()} disabled={isLoading || featureUnavailable}>
                      Refresh
                    </Button>
                  </div>

                  <div className="mt-5 space-y-3">
                    {isLoading ? (
                      <div className="rounded-[0.625rem] border border-white/10 bg-zinc-950/60 px-4 py-5 text-center text-sm text-[color:var(--foreground-secondary)]">
                        Loading review queue.
                      </div>
                    ) : reports.length === 0 ? (
                      <div className="rounded-[0.625rem] border border-dashed border-white/12 bg-zinc-950/50 px-4 py-8 text-center text-sm text-[color:var(--foreground-secondary)]">
                        No generated reports are available for expert review.
                      </div>
                    ) : (
                      reports.map((report) => {
                        const upload = report.uploadId;
                        const isSelected = selectedReport?._id === report._id;

                        return (
                          <button
                            key={report._id}
                            type="button"
                            onClick={() => void openReport(report._id)}
                            disabled={isOpening}
                            className={`w-full rounded-[0.625rem] border px-4 py-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary)]/30 ${
                              isSelected
                                ? "border-[color:var(--primary)]/45 bg-[color:var(--primary)]/10"
                                : "border-white/10 bg-zinc-950/60 hover:border-white/18 hover:bg-zinc-900/70"
                            }`}
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[color:var(--foreground)]">
                                  {upload?.originalFileName ?? `Report ${report._id.slice(-6)}`}
                                </p>
                                <p className="mt-1 text-xs text-[color:var(--foreground-secondary)]">
                                  Generated {formatDate(report.generatedAt)}
                                </p>
                              </div>
                              <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(report.expertReviewStatus ?? "pending")}`}>
                                {titleCase(report.expertReviewStatus ?? "pending")}
                              </span>
                            </div>
                            <p className="mt-3 line-clamp-2 text-sm leading-6 text-[color:var(--foreground-secondary)]">
                              {getPredictionSummary(report.prediction)}
                            </p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </section>

                <section className="rounded-[0.75rem] border border-[color:var(--foreground-muted)]/14 bg-[color:var(--card)] p-5 sm:p-6">
                  <h2 className="text-xl font-semibold text-[color:var(--foreground)]">Report Review</h2>

                  {!selectedReport ? (
                    <div className="mt-5 rounded-[0.625rem] border border-dashed border-white/12 bg-zinc-950/50 px-4 py-10 text-center text-sm text-[color:var(--foreground-secondary)]">
                      Select a generated report to inspect prediction details and save an expert review.
                    </div>
                  ) : (
                    <div className="mt-5 space-y-5">
                      <div className="rounded-[0.625rem] border border-white/10 bg-zinc-950/60 p-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Report ID</p>
                            <p className="mt-2 break-all text-sm text-[color:var(--foreground)]">{selectedReport._id}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Generated</p>
                            <p className="mt-2 text-sm text-[color:var(--foreground)]">{formatDate(selectedReport.generatedAt)}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Upload</p>
                            <p className="mt-2 text-sm text-[color:var(--foreground)]">{selectedReport.uploadId?.originalFileName ?? "Unavailable"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--foreground-muted)]">Location</p>
                            <p className="mt-2 text-sm text-[color:var(--foreground)]">{getLocationLabel(selectedReport.uploadId?.metadata)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-[0.625rem] border border-white/10 bg-zinc-950/60 p-4">
                        <h3 className="text-sm font-semibold text-[color:var(--foreground)]">Prediction Result</h3>
                        <p className="mt-3 text-sm leading-6 text-[color:var(--foreground-secondary)]">
                          {getPredictionSummary(selectedReport.prediction)}
                        </p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <p className="text-sm text-[color:var(--foreground-secondary)]">
                            Confidence: <span className="text-[color:var(--foreground)]">{typeof selectedReport.uploadId?.confidenceScore === "number" ? `${selectedReport.uploadId.confidenceScore}%` : "Unavailable"}</span>
                          </p>
                          <p className="text-sm text-[color:var(--foreground-secondary)]">
                            Minerals: <span className="text-[color:var(--foreground)]">{selectedReport.uploadId?.detectedMinerals?.length ? selectedReport.uploadId.detectedMinerals.join(", ") : "Unavailable"}</span>
                          </p>
                        </div>
                      </div>

                      <form className="rounded-[0.625rem] border border-white/10 bg-zinc-950/60 p-4" onSubmit={saveReview}>
                        <h3 className="text-sm font-semibold text-[color:var(--foreground)]">Expert Verification</h3>
                        <div className="mt-4 grid gap-4">
                          <div>
                            <label htmlFor="review-status" className="mb-2 block text-sm font-medium text-[color:var(--foreground)]">
                              Review Status
                            </label>
                            <select
                              id="review-status"
                              value={reviewStatus}
                              onChange={(event) => setReviewStatus(event.target.value as ExpertReviewStatus)}
                              className="w-full rounded-[0.5rem] border border-[color:var(--foreground-muted)]/20 bg-[color:var(--background)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--primary)]"
                            >
                              {reviewStatusOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="review-remarks" className="mb-2 block text-sm font-medium text-[color:var(--foreground)]">
                              Remarks
                            </label>
                            <textarea
                              id="review-remarks"
                              value={remarks}
                              onChange={(event) => setRemarks(event.target.value)}
                              rows={5}
                              className="w-full resize-none rounded-[0.5rem] border border-[color:var(--foreground-muted)]/20 bg-[color:var(--background)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none transition focus:border-[color:var(--primary)]"
                              placeholder="Add concise verification notes."
                            />
                          </div>
                        </div>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                          <Button type="submit" disabled={isSaving} className="w-full sm:w-auto">
                            {isSaving ? "Saving" : "Save Review"}
                          </Button>
                          {selectedReport.reviewedAt ? (
                            <p className="text-xs text-[color:var(--foreground-secondary)]">
                              Last reviewed {formatDate(selectedReport.reviewedAt)}
                            </p>
                          ) : null}
                        </div>
                        {message ? <p className="mt-4 text-sm font-medium text-[color:var(--secondary)]">{message}</p> : null}
                      </form>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </Container>
        </main>
      </SidebarLayout>
    </AuthGuard>
  );
}
