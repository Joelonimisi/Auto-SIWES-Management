"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Field,
  FormError,
  FormNotice,
  dangerButtonClasses,
  inputClasses,
  primaryButtonClasses,
  secondaryButtonClasses,
} from "@/components/form-fields";
import { RequireRole } from "@/components/require-role";
import { studentNavItems } from "@/components/student-nav";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import {
  deleteDocument,
  getDocumentSignedUrl,
  listMyDocuments,
  uploadDocument,
  type DocumentRecord,
} from "@/lib/student";
import { DOCUMENT_TYPE_LABELS, type DocumentType } from "@/lib/types";

const DOCUMENT_TYPES = Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[];

export default function DocumentsPage() {
  return (
    <RequireRole roles={["student", "admin"]}>
      <DocumentVault />
    </RequireRole>
  );
}

function DocumentVault() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [docType, setDocType] = useState<DocumentType>("cv");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { documents: rows, error: loadError } = await listMyDocuments(supabase, profile.id);
    setDocuments(rows);
    setError(loadError);
    setLoading(false);
  }, [supabase, profile]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase || !profile) return;
      const { documents: rows, error: loadError } = await listMyDocuments(supabase, profile.id);
      if (cancelled) return;
      setDocuments(rows);
      setError(loadError);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  async function handleUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !profile) return;
    setError(null);
    setNotice(null);
    if (!file) {
      setError("Choose a file to upload first.");
      return;
    }
    setUploading(true);
    const { error: uploadError } = await uploadDocument(supabase, profile.id, docType, file);
    setUploading(false);
    if (uploadError) {
      setError(uploadError);
      return;
    }
    setNotice(`${DOCUMENT_TYPE_LABELS[docType]} uploaded to your private vault.`);
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    await load();
  }

  async function handleDownload(document: DocumentRecord) {
    if (!supabase) return;
    setBusyId(document.id);
    setError(null);
    const { url, error: urlError } = await getDocumentSignedUrl(supabase, document.storage_path);
    setBusyId(null);
    if (urlError || !url) {
      setError(urlError ?? "Could not create a download link.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function handleDelete(document: DocumentRecord) {
    if (!supabase) return;
    if (!window.confirm(`Delete "${document.file_name}" from your vault?`)) return;
    setBusyId(document.id);
    setError(null);
    setNotice(null);
    const { error: deleteError } = await deleteDocument(supabase, document);
    setBusyId(null);
    if (deleteError) {
      setError(deleteError);
      return;
    }
    setNotice("Document deleted.");
    await load();
  }

  const hasCv = documents.some((d) => d.doc_type === "cv");
  const hasLetter = documents.some((d) => d.doc_type === "placement_letter");

  return (
    <DashboardShell
      title="Document vault"
      description="Upload once, reuse for every application. Documents are private — only organisations you apply to can open the files you attach, through short-lived links."
      navItems={studentNavItems("documents")}
    >
      <div className="space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      {!loading && (!hasCv || !hasLetter) && (
        <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
          {!hasCv
            ? "You need a CV in your vault before you can apply."
            : "Your CV is ready. Add your school placement / introduction letter when your school issues it — organisations usually ask for it."}
        </p>
      )}

      <form
        onSubmit={(event) => void handleUpload(event)}
        className="mt-6 max-w-2xl rounded-xl border border-neutral-200 bg-white p-6"
      >
        <h2 className="text-base font-semibold text-neutral-900">Upload a document</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Field label="Document type" htmlFor="doc-type">
            <select
              id="doc-type"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              className={inputClasses}
            >
              {DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {DOCUMENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="File" htmlFor="doc-file" hint="PDF or image (PNG/JPG/WebP), maximum 5 MB.">
            <input
              id="doc-file"
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border file:border-neutral-300 file:bg-white file:px-4 file:py-2 file:text-sm file:font-semibold file:text-neutral-800 hover:file:bg-neutral-50"
            />
          </Field>
        </div>
        <button type="submit" disabled={uploading || !file} className={`${primaryButtonClasses} mt-6`}>
          {uploading ? "Uploading…" : "Upload document"}
        </button>
      </form>

      <h2 className="mt-10 text-lg font-semibold text-neutral-900">Your documents</h2>
      {loading ? (
        <p role="status" className="mt-4 text-sm text-neutral-500">
          Loading documents…
        </p>
      ) : documents.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
          <p className="text-sm leading-6 text-neutral-600">
            No documents yet. Start with your CV — it is required to apply.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {documents.map((document) => (
            <li
              key={document.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-5"
            >
              <div className="min-w-0">
                <p className="font-medium text-neutral-900">
                  {DOCUMENT_TYPE_LABELS[document.doc_type]}
                  {document.attached && (
                    <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                      Attached to an application
                    </span>
                  )}
                </p>
                <p className="mt-0.5 truncate text-sm text-neutral-600">{document.file_name}</p>
                <p className="text-xs text-neutral-500">
                  Uploaded {formatDate(document.uploaded_at.slice(0, 10))}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busyId === document.id}
                  onClick={() => void handleDownload(document)}
                  className={secondaryButtonClasses}
                >
                  Open
                </button>
                <button
                  type="button"
                  disabled={busyId === document.id || document.attached}
                  title={
                    document.attached
                      ? "Attached to an application — upload a replacement instead of deleting"
                      : undefined
                  }
                  onClick={() => void handleDelete(document)}
                  className={dangerButtonClasses}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashboardShell>
  );
}
