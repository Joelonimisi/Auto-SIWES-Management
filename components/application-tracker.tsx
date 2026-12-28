import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_TRACKER_STEPS,
  type ApplicationStatus,
} from "@/lib/types";
import type { ApplicationEventRecord } from "@/lib/student";

export function TrackerProgress({ status }: { status: ApplicationStatus }) {
  if (status === "rejected" || status === "withdrawn") {
    return (
      <p className="mt-4 text-sm font-medium text-neutral-600">
        This application is {APPLICATION_STATUS_LABELS[status].toLowerCase()}.
      </p>
    );
  }
  const currentIndex = APPLICATION_TRACKER_STEPS.indexOf(status);
  return (
    <ol
      className="mt-5 flex"
      aria-label={`Status: ${APPLICATION_STATUS_LABELS[status]}`}
    >
      {APPLICATION_TRACKER_STEPS.map((step, index) => {
        const reached = index <= currentIndex;
        return (
          <li key={step} className="flex flex-1 flex-col items-center last:flex-none">
            <div className="flex w-full items-center">
              <span
                aria-hidden="true"
                className={`h-1 flex-1 rounded ${index === 0 ? "invisible" : reached ? "bg-emerald-700" : "bg-neutral-200"}`}
              />
              <span
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 rounded-full ring-2 ring-white ${
                  reached ? "bg-emerald-700" : "bg-neutral-300"
                }`}
              />
              <span
                aria-hidden="true"
                className={`h-1 flex-1 rounded ${index === APPLICATION_TRACKER_STEPS.length - 1 ? "invisible" : index < currentIndex ? "bg-emerald-700" : "bg-neutral-200"}`}
              />
            </div>
            <span
              className={`mt-2 hidden text-center text-[11px] font-medium sm:block ${
                reached ? "text-emerald-900" : "text-neutral-400"
              }`}
            >
              {APPLICATION_STATUS_LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function ApplicationTimeline({ events }: { events: ApplicationEventRecord[] }) {
  if (events.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No timeline events yet — status changes will appear here.
      </p>
    );
  }
  return (
    <ol className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="flex gap-3 text-sm">
          <span
            aria-hidden="true"
            className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-700"
          />
          <div className="min-w-0">
            <p className="font-medium text-neutral-900">
              {event.from_status
                ? `${APPLICATION_STATUS_LABELS[event.from_status]} → ${APPLICATION_STATUS_LABELS[event.to_status]}`
                : APPLICATION_STATUS_LABELS[event.to_status]}
              <span className="ml-2 font-normal text-neutral-500">
                {new Date(event.created_at).toLocaleString("en-NG", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </p>
            {event.note && <p className="mt-0.5 leading-6 text-neutral-600">{event.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
