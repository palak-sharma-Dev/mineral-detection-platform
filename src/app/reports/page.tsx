"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SidebarLayout } from "@/components/layout/SidebarLayout";
import { Container } from "@/components/ui/Container";
import { apiRequest, downloadApiFile, WORKFLOW_UPDATED_EVENT } from "@/lib/api";

interface ReportLocation {
  latitude: number;
  longitude: number;
}

interface ReportUpload {
  _id: string;
  metadata?: {
    location?: ReportLocation;
  };
}

interface ReportItem {
  _id: string;
  reportStatus: string;
  generatedAt: string;
  prediction?: unknown;
  uploadId?: ReportUpload;
}

function titleCase(value: string) {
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

function getStatusBadgeClass(status?: string) {
  switch (status) {
    case "completed":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-200";
    case "failed":
      return "border-red-400/20 bg-red-500/10 text-red-200";
    default:
      return "border-amber-400/20 bg-amber-400/10 text-amber-200";
  }
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-8 text-center text-sm text-zinc-400">
      <div className="garud-loading-line mx-auto mb-3 h-1 w-24 rounded-full bg-white/10" />
      {label}
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/12 bg-white/[0.025] p-8 text-center text-sm text-zinc-500">
      <span className="garud-empty-mark">G</span>
      <p>{label}</p>
    </div>
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState<string | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadReports = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    }

    try {
      const response = await apiRequest<ReportItem[]>("/reports?limit=10");
      setReports(response.data ?? []);
      setSelectedReport(response.data?.[0] ?? null);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load reports");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports(true);

    const handleWorkflowUpdate = () => {
      void loadReports();
    };

    window.addEventListener(WORKFLOW_UPDATED_EVENT, handleWorkflowUpdate);

    return () => {
      window.removeEventListener(WORKFLOW_UPDATED_EVENT, handleWorkflowUpdate);
    };
  }, [loadReports]);

  const handleDownload = async (reportId: string) => {
    setDownloadError(null);
    setIsDownloading(reportId);

    try {
      await downloadApiFile(`/reports/${reportId}/download`, `report-${reportId}.json`);
    } catch (downloadFailure) {
      setDownloadError(downloadFailure instanceof Error ? downloadFailure.message : "Unable to download report");
    } finally {
      setIsDownloading(null);
    }
  };

  const handleSelectReport = async (reportId: string) => {
    setDetailError(null);
    setIsDetailLoading(true);

    try {
      const response = await apiRequest<ReportItem>(`/reports/${reportId}`);
      setSelectedReport(response.data ?? null);
    } catch (reportError) {
      setDetailError(reportError instanceof Error ? reportError.message : "Unable to load report details");
    } finally {
      setIsDetailLoading(false);
    }
  };

  return (
    <AuthGuard allowedRoles={["customer"]}>
      <SidebarLayout>
        <div className="min-h-screen bg-zinc-950 px-4 py-8 text-zinc-50 sm:px-6 lg:px-8">
          <Container>
            <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/dashboard", label: "Dashboard" }, { label: "Reports" }]} />

            <div className="mx-auto mt-6 max-w-7xl">
              <section className="rounded-3xl border border-white/10 bg-[linear-gradient(135deg,rgba(124,140,255,0.14),rgba(255,255,255,0.04)_42%,rgba(56,215,191,0.08))] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.32)] sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--secondary)]">
                  Analysis Reports
                </p>
                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Generated Mineral Reports
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300">
                  Access generated analysis reports, inspect saved details, and download report files.
                </p>
              </section>

              <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.85fr]">
                <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.22)] sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h2 className="text-xl font-semibold text-white">Available Reports</h2>
                      <p className="mt-2 text-sm text-zinc-500">Latest generated records from your analysis workflow.</p>
                    </div>
                    <span className="w-fit rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-zinc-400">
                      {reports.length} loaded
                    </span>
                  </div>

                  <div className="mt-6">
                    {isLoading ? (
                      <LoadingState label="Loading reports." />
                    ) : error ? (
                      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-200">{error}</div>
                    ) : reports.length === 0 ? (
                      <EmptyState label="No reports available yet." />
                    ) : (
                      <div className="space-y-3">
                        {reports.map((report) => {
                          const isSelected = selectedReport?._id === report._id;

                          return (
                            <div
                              key={report._id}
                              className={`rounded-2xl border p-4 transition ${
                                isSelected
                                  ? "border-[color:var(--primary)]/35 bg-[color:var(--primary)]/10"
                                  : "border-white/10 bg-zinc-950/70 hover:border-white/18 hover:bg-zinc-900/70"
                              }`}
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-white">Mineral Analysis Report</p>
                                  <p className="mt-1 break-all text-xs text-zinc-500">{report._id}</p>
                                  <p className="mt-3 text-xs text-zinc-600">{formatDate(report.generatedAt)}</p>
                                </div>
                                <span className={`w-fit rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(report.reportStatus)}`}>
                                  {titleCase(report.reportStatus)}
                                </span>
                              </div>

                              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                                <button
                                  type="button"
                                  onClick={() => void handleSelectReport(report._id)}
                                  className="inline-flex items-center justify-center rounded-[0.5rem] border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-[color:var(--primary)]/45 hover:bg-white/[0.09]"
                                >
                                  {isSelected ? "Viewing Details" : "Open Details"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDownload(report._id)}
                                  disabled={isDownloading === report._id}
                                  className="inline-flex items-center justify-center rounded-[0.5rem] border border-[color:var(--primary)] bg-[color:var(--primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[color:var(--primary)]/90 disabled:cursor-not-allowed disabled:opacity-70"
                                >
                                  {isDownloading === report._id ? "Downloading" : "Download"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {downloadError ? <p className="mt-4 text-sm font-medium text-[color:var(--error)]">{downloadError}</p> : null}
                </section>

                <section className="rounded-3xl border border-white/10 bg-white/[0.035] p-5 shadow-[0_18px_60px_rgba(0,0,0,0.22)] sm:p-6">
                  <h2 className="text-xl font-semibold text-white">Report Details</h2>
                  <p className="mt-2 text-sm text-zinc-500">Open a report to inspect status, location, and prediction payload.</p>

                  <div className="mt-6">
                    {isDetailLoading ? (
                      <LoadingState label="Loading report details." />
                    ) : detailError ? (
                      <div className="rounded-2xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100">{detailError}</div>
                    ) : selectedReport ? (
                      <div className="space-y-4">
                        <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Report ID</p>
                          <p className="mt-2 break-all text-sm font-semibold text-white">{selectedReport._id}</p>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                          <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Status</p>
                            <span className={`mt-3 inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(selectedReport.reportStatus)}`}>
                              {titleCase(selectedReport.reportStatus)}
                            </span>
                          </div>
                          <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Generated</p>
                            <p className="mt-2 text-sm text-zinc-200">{formatDate(selectedReport.generatedAt)}</p>
                          </div>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">Survey Location</p>
                          {selectedReport.uploadId?.metadata?.location ? (
                            <div className="mt-3 space-y-3">
                              <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
                                  <p className="text-xs text-zinc-500">Latitude</p>
                                  <p className="mt-1 text-sm font-semibold text-zinc-100">
                                    {selectedReport.uploadId.metadata.location.latitude}
                                  </p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
                                  <p className="text-xs text-zinc-500">Longitude</p>
                                  <p className="mt-1 text-sm font-semibold text-zinc-100">
                                    {selectedReport.uploadId.metadata.location.longitude}
                                  </p>
                                </div>
                              </div>

                              <a
                                href={`https://www.google.com/maps?q=${selectedReport.uploadId.metadata.location.latitude},${selectedReport.uploadId.metadata.location.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex rounded-[0.5rem] border border-[color:var(--primary)]/30 bg-[color:var(--primary)]/10 px-3 py-2 text-sm font-semibold text-[color:var(--primary)] transition hover:bg-[color:var(--primary)]/15"
                              >
                                View on Google Maps
                              </a>
                            </div>
                          ) : (
                            <p className="mt-3 text-sm leading-6 text-zinc-500">Survey Location: Not available</p>
                          )}
                        </div>

                        {selectedReport.prediction ? (
                          <pre className="max-h-96 overflow-auto rounded-2xl border border-white/10 bg-black/30 p-4 text-xs leading-6 text-zinc-300">
                            {JSON.stringify(selectedReport.prediction, null, 2)}
                          </pre>
                        ) : (
                          <EmptyState label="No prediction payload attached to this report." />
                        )}
                      </div>
                    ) : isLoading ? (
                      <LoadingState label="Loading report details." />
                    ) : (
                      <EmptyState label="No report selected." />
                    )}
                  </div>
                </section>
              </div>
            </div>
          </Container>
        </div>
      </SidebarLayout>
    </AuthGuard>
  );
}
