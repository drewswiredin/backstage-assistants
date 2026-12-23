import {
  AuthenticationError,
  InputError,
  isError,
  NotAllowedError,
  NotFoundError,
  ServiceUnavailableError,
} from '@backstage/errors';

/** How long to wait for TechDocs to build a site before asking for a retry. */
const SYNC_TIMEOUT_MS = 30_000;

/** A TechDocs page: the entity that owns the site, and its path in the site. */
export interface TechDocsPage {
  /** `<namespace>/<kind>/<name>`, URL-encoded. */
  entityPath: string;
  /** The HTML file within the site, URL-encoded. */
  filePath: string;
}

/**
 * Parses a model-supplied TechDocs location, as search returns it
 * (`/docs/<namespace>/<kind>/<name>/<page>/#<section>`). The query and fragment
 * are dropped: the whole page is read. Only a path under `/docs` without `..`
 * segments is accepted, so the model can only ever read a documentation page,
 * never a URL of its own choosing. Throws {@link InputError} otherwise.
 */
export function parseTechDocsLocation(location: string): TechDocsPage {
  let segments: string[];
  try {
    segments = location
      .replace(/[?#].*$/s, '')
      .split('/')
      .map(decodeURIComponent);
  } catch {
    throw new InputError(`location is not a valid path; got '${location}'`);
  }
  if (segments.some(s => s === '.' || s === '..' || /[/\\]/.test(s))) {
    throw new InputError(
      `location must not contain relative segments; got '${location}'`,
    );
  }
  const [root, docs, ...rest] = segments;
  const [namespace, kind, name, ...page] = rest.filter(Boolean);
  if (root !== '' || docs !== 'docs' || !name) {
    throw new InputError(
      `location must be a path like /docs/<namespace>/<kind>/<name>/<page>; got '${location}'`,
    );
  }
  if (!page.at(-1)?.endsWith('.html')) {
    page.push('index.html');
  }
  const encode = (parts: string[]) => parts.map(encodeURIComponent).join('/');
  return {
    entityPath: encode([namespace, kind, name]),
    filePath: encode(page),
  };
}

/** The message of a Backstage error body, without its stack, or the raw body. */
function errorReason(body: string): string {
  try {
    return JSON.parse(body).error.message ?? body;
  } catch {
    return body;
  }
}

/**
 * A failed Backstage backend response as a typed error. The MCP actions backend
 * passes the message of a typed error to the client; a plain `Error` becomes an
 * opaque internal error (HTTP 500, -32603).
 */
export async function upstreamError(
  summary: string,
  response: Response,
): Promise<Error> {
  const message = `${summary} (${response.status} ${
    response.statusText
  }): ${errorReason(await response.text())}`;
  switch (response.status) {
    case 400:
      return new InputError(message);
    case 401:
      return new AuthenticationError(message);
    case 403:
      return new NotAllowedError(message);
    case 404:
      return new NotFoundError(message);
    default:
      return new ServiceUnavailableError(message);
  }
}

/**
 * Asks TechDocs to build the entity's site if it is missing or stale, as
 * opening it in the browser does, and waits for the outcome. The endpoint
 * answers with an event stream that ends with a `finish` or `error` event.
 */
async function syncTechDocs(
  baseUrl: string,
  entityPath: string,
  headers: Record<string, string>,
): Promise<void> {
  let events: string;
  try {
    const response = await fetch(`${baseUrl}/sync/${entityPath}`, {
      headers,
      signal: AbortSignal.timeout(SYNC_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw await upstreamError(
        `Failed to build the TechDocs of ${entityPath}`,
        response,
      );
    }
    events = await response.text();
  } catch (error) {
    // The build carries on in the TechDocs backend after the disconnect.
    if (isError(error) && error.name === 'TimeoutError') {
      throw new ServiceUnavailableError(
        `The TechDocs of ${entityPath} are still being built; try again in a minute`,
      );
    }
    throw error;
  }
  const failure = events.match(/^event: error\ndata: (.*)$/m);
  if (failure) {
    throw new ServiceUnavailableError(
      `TechDocs could not build the docs of ${entityPath}: ${failure[1]}`,
    );
  }
}

/**
 * Fetches the HTML of a TechDocs page. A site that isn't built yet answers 404,
 * so on the first 404 the site is synced and the page fetched once more.
 */
export async function fetchTechDocsPage(
  baseUrl: string,
  { entityPath, filePath }: TechDocsPage,
  token: string,
): Promise<string> {
  const headers = { Authorization: `Bearer ${token}` };
  const url = `${baseUrl}/static/docs/${entityPath}/${filePath}`;

  let response = await fetch(url, { headers });
  if (response.status === 404) {
    await syncTechDocs(baseUrl, entityPath, headers);
    response = await fetch(url, { headers });
  }
  if (response.status === 404) {
    throw new NotFoundError(
      `No TechDocs page '${filePath}' for ${entityPath}; search for the page and use the location of a result`,
    );
  }
  if (!response.ok) {
    throw await upstreamError('Failed to read TechDocs page', response);
  }
  return response.text();
}
