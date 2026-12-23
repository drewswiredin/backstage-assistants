import { registerCoreActions, type CoreActionsDeps } from './actions';
import { parseTechDocsLocation } from './techDocs';

const BASE = 'http://localhost/api/techdocs';
const PAGE = `${BASE}/static/docs/default/component/svc/guide/index.html`;
const SYNC = `${BASE}/sync/default/component/svc`;
const HTML =
  '<div class="md-content"><a class="md-content__button" href="/edit">Edit</a><h1>Guide<a class="headerlink" href="#g">¶</a></h1><p>Hello</p></div>';
const FINISHED = 'event: finish\ndata: {"updated":true}\n\n';

const fetchMock = jest.spyOn(global, 'fetch');
afterEach(() => fetchMock.mockReset());
afterAll(() => fetchMock.mockRestore());

function respond(...responses: Array<[status: number, body: string]>) {
  for (const [status, body] of responses) {
    fetchMock.mockResolvedValueOnce(new Response(body, { status }));
  }
}

function run(name: string, input: object) {
  const actions = new Map<string, any>();
  registerCoreActions({
    actionsRegistry: { register: (a: any) => actions.set(a.name, a) },
    discovery: {
      getBaseUrl: async (id: string) => `http://localhost/api/${id}`,
    },
    auth: { getPluginRequestToken: async () => ({ token: 'user-token' }) },
  } as unknown as CoreActionsDeps);
  return actions.get(name).action({ input, credentials: {} });
}

const read = (location = '/docs/default/component/svc/guide/') =>
  run('read-techdocs', { location });
const urls = () => fetchMock.mock.calls.map(([url]) => url);

describe('parseTechDocsLocation', () => {
  it.each([
    ['/docs/default/component/svc', 'index.html'],
    ['/docs/default/component/svc/', 'index.html'],
    ['/docs/default/component/svc/index.html', 'index.html'],
    ['/docs/default/component/svc/guide', 'guide/index.html'],
    ['/docs/default/component/svc/guide/#install', 'guide/index.html'],
    ['/docs/default/component/svc/guide/?x=1', 'guide/index.html'],
    ['/docs/default/component/svc/guide.html#install', 'guide.html'],
    ['/docs/default/component/svc/a b/', 'a%20b/index.html'],
    ['/docs/default/component/svc/a%20b/', 'a%20b/index.html'],
  ])('parses %s', (location, filePath) => {
    expect(parseTechDocsLocation(location)).toEqual({
      entityPath: 'default/component/svc',
      filePath,
    });
  });

  it.each([
    '',
    'docs/default/component/svc',
    'http://evil.local/docs/default/component/svc',
    '//evil.local/docs/default/component/svc',
    '/catalog/default/component/svc',
    '/docs/default/component',
    '/docs/../../api/catalog/x',
    '/docs/default/component/svc/%2e%2e/%2e%2e/other',
    '/docs/default/component/svc/..%2f..%2fother',
    '/docs/default/component/svc/..\\other',
    '/docs/default/component/svc/%zz',
  ])('rejects %p', location => {
    expect(() => parseTechDocsLocation(location)).toThrow(
      expect.objectContaining({ name: 'InputError' }),
    );
  });
});

describe('read-techdocs', () => {
  it('returns the page as Markdown, without page chrome or a sync', async () => {
    respond([200, HTML]);
    const { output } = await read();
    expect(output.content).toMatch(/^Guide\n=+\n\nHello$/);
    expect(urls()).toEqual([PAGE]);
  });

  it('builds missing docs as the caller, then reads the page', async () => {
    respond([404, ''], [200, FINISHED], [200, HTML]);
    expect((await read()).output.content).toContain('Hello');
    expect(urls()).toEqual([PAGE, SYNC, PAGE]);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.headers).toEqual({ Authorization: 'Bearer user-token' });
    }
  });

  it('reports a page that is still missing after the sync', async () => {
    respond([404, ''], [200, FINISHED], [404, '']);
    await expect(read()).rejects.toMatchObject({
      name: 'NotFoundError',
      message: expect.stringContaining('guide/index.html'),
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('reports an entity that does not exist', async () => {
    respond([404, ''], [404, 'Entity metadata UID missing']);
    await expect(read()).rejects.toMatchObject({ name: 'NotFoundError' });
  });

  it('reports why a build failed', async () => {
    respond(
      [404, ''],
      [200, 'event: log\ndata: "x"\n\nevent: error\ndata: "no mkdocs.yml"\n\n'],
    );
    await expect(read()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
      message: expect.stringContaining('no mkdocs.yml'),
    });
  });

  it('asks for a retry when the build outlasts the wait', async () => {
    respond([404, '']);
    fetchMock.mockRejectedValueOnce(new DOMException('', 'TimeoutError'));
    await expect(read()).rejects.toMatchObject({
      name: 'ServiceUnavailableError',
      message: expect.stringContaining('still being built'),
    });
  });

  it('reports a page without readable content', async () => {
    respond([200, '<html></html>']);
    await expect(read()).rejects.toMatchObject({ name: 'NotFoundError' });
  });
});

describe('upstream failures', () => {
  it.each([
    [400, 'InputError'],
    [401, 'AuthenticationError'],
    [403, 'NotAllowedError'],
    [500, 'ServiceUnavailableError'],
  ])('reports status %d as %s, with the reason', async (status, name) => {
    for (const [action, input] of [
      ['read-techdocs', { location: '/docs/default/component/svc' }],
      ['search-techdocs', { query: 'x', pageLimit: 5 }],
      ['search-catalog', { query: 'x', pageLimit: 5 }],
    ] as const) {
      respond([status, 'the reason']);
      await expect(run(action, input)).rejects.toMatchObject({
        name,
        message: expect.stringContaining('the reason'),
      });
    }
  });

  it("passes on a Backstage error's message without its stack", async () => {
    const error = { name: 'X', message: 'Missing index', stack: 'at secret' };
    respond([400, JSON.stringify({ error })]);
    await expect(
      run('search-techdocs', { query: 'x', pageLimit: 5 }),
    ).rejects.toMatchObject({
      message: expect.stringMatching(
        /^TechDocs search failed.*: Missing index$/,
      ),
    });
  });
});
