import { ApiError } from '../api/apiError';

// Button text while a purchase is being saved (VP-07): upload percentage while
// photos are sending, then "Saving…" while the server stores them.
export function savingLabel(progress: number | null): string {
  if (progress === null || progress >= 1) {
    return 'Saving…';
  }
  return `Uploading photos… ${Math.round(Math.max(0, progress) * 100)}%`;
}

// What to tell the dealer when saving fails (VP-17): "check your connection"
// only when the request never reached the server; otherwise the server's
// own reason, so a real problem is not mistaken for a network issue.
export function saveErrorMessage(error: unknown, what: string): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Your session has expired. Please log out and log in again.';
    }
    if (error.status === 404) {
      return `Could not save ${what}: the server does not support this yet. Please update the app or try again later.`;
    }
    return `Could not save ${what}: ${error.message}`;
  }
  return `Could not save ${what}. Please check your internet connection and try again.`;
}
