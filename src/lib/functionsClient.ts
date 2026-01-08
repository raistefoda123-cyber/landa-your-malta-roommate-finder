import { supabase } from '@/integrations/supabase/client';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export async function callFunction<T>(name: string, body: unknown): Promise<T> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    console.error(`[functionsClient] session error for ${name}`, sessionError);
    throw new Error(`Session error: ${sessionError.message}`);
  }

  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error('You must be logged in to perform this action.');
  }

  const response = await fetch(`${SUPABASE_URL}/functions/v1/${name}` , {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body ?? {}),
  });

  const raw = await response.text();
  let payload: any = null;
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
    const errorMessage = payload?.error || raw || `Request failed (${response.status})`;
    throw new Error(errorMessage);
  }

  return payload as T;
}
