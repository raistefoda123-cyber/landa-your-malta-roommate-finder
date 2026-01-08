
import { supabase } from '@/integrations/supabase/client';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const getProjectRef = (url: string): string => {
  try {
    const hostname = new URL(url).hostname;
    return hostname.split('.')[0] ?? 'unknown';
  } catch {
    return 'unknown';
  }
};

const getErrorMessage = (payload: unknown, fallback: string): string => {
  if (isRecord(payload)) {
    const error = payload.error;
    if (typeof error === 'string' && error.length > 0) return error;
    const message = payload.message;
    if (typeof message === 'string' && message.length > 0) return message;
  }
  return fallback;
};



export async function callFunction<T>(name: string, body: unknown): Promise<T> {
  if (!SUPABASE_URL || !SUPABASE_URL.trim()) {
    throw new Error('Missing VITE_SUPABASE_URL. Check your .env configuration.');
  }
  if (!SUPABASE_KEY || !SUPABASE_KEY.trim()) {
    throw new Error('Missing VITE_SUPABASE_PUBLISHABLE_KEY. Check your .env configuration.');
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    console.error(`[functionsClient] session error for ${name}`, sessionError);
    throw new Error(`Session error: ${sessionError.message}`);
  }

  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error('You must be logged in to perform this action.');
  }

  console.debug('[functionsClient] function call', {
    name,
    hasApiKey: Boolean(SUPABASE_KEY),
    hasAccessToken: Boolean(accessToken),
    projectRef: getProjectRef(SUPABASE_URL),
  });

  const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}` , {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body ?? {}),
  });

  const raw = await response.text();
  let payload: unknown = null;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch (parseError) {
    console.error(`[functionsClient] Failed to parse response from ${name}`, parseError, raw);
  }

  if (!response.ok) {
    console.error(`[functionsClient] ${name} failed`, {
      status: response.status,
      payload,
    });
    const errorMessage = getErrorMessage(payload, raw || `Request failed (${response.status})`);
    throw new Error(errorMessage);
  }

  return payload as T;
}
