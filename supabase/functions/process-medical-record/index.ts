import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const allowedTypes = new Set(['annual_evaluation', 'blood_work', 'lipid_profile']);
const allowedMimeTypes = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const maxFileBytes = 10 * 1024 * 1024;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

function toBase64(bytes: Uint8Array) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function parseStructuredJson(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  try {
    return JSON.parse(withoutFence);
  } catch {
    // Be tolerant if the provider adds a short preface around the JSON object.
    const firstBrace = withoutFence.indexOf('{');
    const lastBrace = withoutFence.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(withoutFence.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('No complete JSON object was returned.');
  }
}

async function fetchGeminiWithRetry(url: string, init: RequestInit, maxAttempts = 3) {
  let response: Response | undefined;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    response = await fetch(url, init);
    if (response.ok || response.status !== 503 || attempt === maxAttempts - 1) return response;
    // Gemini 503s are transient service overloads. Retry a few times with
    // bounded exponential backoff; never retry validation/auth failures.
    await new Promise(resolve => setTimeout(resolve, 800 * (2 ** attempt)));
  }
  return response!;
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return jsonResponse({ error: 'Use POST to analyze a report.' }, 405);

  try {
    const authorization = request.headers.get('Authorization');
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!authorization || !bearerToken) return jsonResponse({ error: 'Sign in before uploading a report.' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const publishableKeyMap = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
    const publishableKey = Deno.env.get('SUPABASE_ANON_KEY') ||
      (publishableKeyMap ? JSON.parse(publishableKeyMap).default : null);
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    const modelName = Deno.env.get('GEMINI_MODEL') || 'gemini-3.8-flash';
    if (!supabaseUrl || !publishableKey) return jsonResponse({ error: 'Supabase function configuration is incomplete.' }, 500);
    if (!geminiApiKey) return jsonResponse({ error: 'Samarth.ai report processing is not configured yet. Please contact the administrator.' }, 503);

    const userSupabase = createClient(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } }
    });
    const { data: { user }, error: authError } = await userSupabase.auth.getUser(bearerToken);
    if (authError || !user) return jsonResponse({ error: 'Your sign-in session is invalid or expired.' }, 401);

    const { data: access, error: accessError } = await userSupabase
      .from('approved_users')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();
    if (accessError || access?.role !== 'personnel') {
      return jsonResponse({ error: 'Medical report analysis is only available to Personnel accounts.' }, 403);
    }

    const form = await request.formData();
    const file = form.get('file');
    const recordType = String(form.get('type') || '');
    const testDate = String(form.get('testDate') || '');
    if (!(file instanceof File)) return jsonResponse({ error: 'Choose a PDF, JPG, or PNG report.' }, 400);
    if (!allowedTypes.has(recordType)) return jsonResponse({ error: 'Choose a supported report type.' }, 400);
    if (!isIsoDate(testDate)) return jsonResponse({ error: 'Enter a valid date of test.' }, 400);
    if (file.size < 1 || file.size > maxFileBytes) return jsonResponse({ error: 'The report must be between 1 byte and 10 MB.' }, 413);

    const extension = file.name.toLowerCase().split('.').pop();
    const inferredMime = extension === 'pdf' ? 'application/pdf' :
      ['jpg', 'jpeg'].includes(extension || '') ? 'image/jpeg' : extension === 'png' ? 'image/png' : '';
    const mimeType = file.type || inferredMime;
    if (!allowedMimeTypes.has(mimeType) || (inferredMime && inferredMime !== mimeType)) {
      return jsonResponse({ error: 'The file type must be PDF, JPG, or PNG.' }, 415);
    }

    // The source document is held only in request memory and forwarded to Gemini.
    // It is never written to Supabase Storage or to the database.
    const fileBytes = new Uint8Array(await file.arrayBuffer());
    const prompt = `This is a synthetic report for a software test. Extract only facts explicitly visible in the supplied document. Do not invent values, and do not make a medical diagnosis.

Analyze the document and return the following, matching the supplied JSON schema:
1. Readability: If the file is unreadable, set readable to false and set prediction to exactly: "Could not read this report reliably; no result generated."
2. Report date: Return the date visible in the report as YYYY-MM-DD, or an empty string if absent.
3. Key findings and biomarkers: Extract all notable out-of-range lab values (for example cortisol, WBC, blood sugar/glucose, HbA1c, electrolytes, or magnesium) with measured values and reference ranges exactly as shown. Only call a value out-of-range when the report marks it that way or it is outside a reference range printed in that same report. Put each value in observations with its name, value, unit, reference_range, and source_page.
4. Mental-health and stress indicators:
   - If a formal screening questionnaire (for example PSS-10, GAD-7, or PHQ-9) with a score is present, set mental_health_screening_found to true and include the questionnaire name and score.
   - If no formal questionnaire is present, set mental_health_screening_found to false. Still extract any explicitly documented stress-related notes or physiological markers, such as elevated cortisol, sleep deficiency, fatigue, or mental exhaustion. Do not infer these from unrelated values. Put each documented item in observations; for a note, use its wording as the value and leave unit and reference_range empty.
5. Prediction / summary: Write a concise, clear 2–3 sentence demo-only summary of overall status based strictly on the visible lab values, out-of-range markers, and clinical notes. Do not diagnose. Only set prediction to exactly "No stress screening result found in this report." if the document contains neither a screening questionnaire nor any explicit stress-, sleep-, or fatigue-related indicators.

Context provided by user:
- Report type selected: ${recordType}
- User-entered test date: ${testDate}`;

    const geminiResponse = await fetchGeminiWithRetry(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': geminiApiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: toBase64(fileBytes) } }
          ] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: 'OBJECT',
              properties: {
                readable: { type: 'BOOLEAN' },
                report_title: { type: 'STRING' },
                report_date: { type: 'STRING' },
                observations: {
                  type: 'ARRAY',
                  items: { type: 'OBJECT', properties: {
                    name: { type: 'STRING' },
                    value: { type: 'STRING' },
                    unit: { type: 'STRING' },
                    reference_range: { type: 'STRING' },
                    source_page: { type: 'STRING' }
                  }, required: ['name', 'value', 'unit', 'reference_range', 'source_page'] }
                },
                mental_health_screening_found: { type: 'BOOLEAN' },
                screening_name: { type: 'STRING' },
                screening_score: { type: 'STRING' },
                prediction: { type: 'STRING' }
              },
              required: ['readable', 'report_title', 'report_date', 'observations', 'mental_health_screening_found', 'screening_name', 'screening_score', 'prediction']
            },
            temperature: 0.1,
            maxOutputTokens: 4096
          }
        })
      }
    );

    if (!geminiResponse.ok) {
      // Do not log the document, prompt payload, or provider response body.
      const error = geminiResponse.status === 503
        ? 'Samarth.ai is temporarily unavailable (503) after retrying. Please wait a little and try again.'
        : `Samarth.ai could not process this report (service status ${geminiResponse.status}). Please try again later or contact the administrator.`;
      return jsonResponse({ error }, 502);
    }
    const geminiPayload = await geminiResponse.json();
    const candidate = geminiPayload?.candidates?.[0];
    const generatedText = candidate?.content?.parts?.map((part: { text?: string }) => part.text || '').join('').trim();
    if (!generatedText) return jsonResponse({ error: 'Samarth.ai could not extract report details. Try a clearer synthetic report.' }, 502);

    let extracted: Record<string, unknown>;
    try {
      extracted = parseStructuredJson(generatedText);
    } catch {
      const error = candidate?.finishReason === 'MAX_TOKENS'
        ? 'Samarth.ai response was incomplete. Try a shorter synthetic report or a smaller file.'
        : 'Samarth.ai could not format the extracted details. Please retry with a clear synthetic report.';
      return jsonResponse({ error }, 502);
    }
    if (typeof extracted.prediction !== 'string' || !Array.isArray(extracted.observations)) {
      return jsonResponse({ error: 'Samarth.ai returned an incomplete report summary. Please retry with a clear synthetic report.' }, 502);
    }

    const processingStatus = extracted.readable === false
      ? 'needs_clearer_file'
      : extracted.mental_health_screening_found === true ? 'screening_data_found' : 'no_screening_found';
    const recordToSave = {
      user_id: user.id,
      record_type: recordType,
      test_date: testDate,
      extracted_data: extracted,
      prediction: extracted.prediction.slice(0, 1000),
      processing_status: processingStatus,
      model_name: modelName
    };

    const { data: record, error: insertError } = await userSupabase
      .from('medical_records')
      .insert(recordToSave)
      .select('id, record_type, test_date, extracted_data, prediction, processing_status, model_name, created_at')
      .single();
    if (insertError) {
      console.error('Medical result database insert failed:', insertError.code || 'unknown');
      return jsonResponse({ error: 'Samarth.ai processed the report, but the summary could not be saved to your database. Please contact the administrator.' }, 500);
    }

    return jsonResponse({ record });
  } catch (error) {
    console.error('Medical report processing failed:', error instanceof Error ? error.message : 'unknown');
    return jsonResponse({ error: error instanceof Error ? error.message : 'Medical report processing failed.' }, 500);
  }
});
