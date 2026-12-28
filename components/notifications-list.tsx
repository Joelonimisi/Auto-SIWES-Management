"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FormError, FormNotice, secondaryButtonClasses } from "@/components/form-fields";
import { useAuth } from "@/lib/auth";
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationRecord,
} from "@/lib/student";

export function NotificationsList() {
  const { supabase, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const { notifications: rows, error: loadError } = await listMyNotifications(
      supabase,
      profile.id,
    );
    setNotifications(rows);
    setError(loadError);
    setLoading(false);
  }, [supabase, profile]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase || !profile) return;
      const { notifications: rows, error: loadError } = await listMyNotifications(
        supabase,
        profile.id,
      );
      if (cancelled) return;
      setNotifications(rows);
      setError(loadError);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  const unread = notifications.filter((n) => !n.read_at).length;

  async function markOne(id: string) {
    if (!supabase) return;
    const { error: markError } = await markNotificationRead(supabase, id);
    if (markError) {
      setError(markError);
      return;
    }
    setNotifications((rows) =>
      rows.map((row) =>
        row.id === id ? { ...row, read_at: new Date().toISOString() } : row,
      ),
    );
  }

  async function markAll() {
    if (!supabase || !profile) return;
    setBusy(true);
    const { error: markError } = await markAllNotificationsRead(supabase, profile.id);
    setBusy(false);
    if (markError) {
      setError(markError);
      return;
    }
    setNotice("All notifications marked as read.");
    await load();
  }

  if (loading) {
    return (
      <p role="status" className="text-sm text-neutral-500">
        Loading notifications…
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-600">
          {unread > 0 ? `${unread} unread` : "You are all caught up."}
        </p>
        {unread > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void markAll()}
            className={secondaryButtonClasses}
          >
            Mark all as read
          </button>
        )}
      </div>
      <div className="mt-4 space-y-3">
        <FormError message={error} />
        <FormNotice message={notice} />
      </div>

      {notifications.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center">
          <p className="text-sm leading-6 text-neutral-600">
            No notifications yet. Application updates will appear here.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {notifications.map((notification) => {
            const title = notification.payload.title ?? "Notification";
            const message = notification.payload.message ?? "";
            const href = notification.payload.href;
            const isUnread = !notification.read_at;
            return (
              <li
                key={notification.id}
                className={`rounded-xl border bg-white p-5 ${
                  isUnread ? "border-emerald-300" : "border-neutral-200"
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-semibold text-neutral-900">
                    {isUnread && (
                      <span
                        aria-label="Unread"
                        className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-700 align-middle"
                      />
                    )}
                    {title}
                  </h2>
                  <time className="text-xs text-neutral-500">
                    {new Date(notification.created_at).toLocaleString("en-NG", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
                {message && (
                  <p className="mt-1 text-sm leading-6 text-neutral-600">{message}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {href && (
                    <Link
                      href={href}
                      onClick={() => void markOne(notification.id)}
                      className="font-semibold text-emerald-800 hover:text-emerald-900"
                    >
                      View →
                    </Link>
                  )}
                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => void markOne(notification.id)}
                      className="font-semibold text-neutral-600 hover:text-neutral-900"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
