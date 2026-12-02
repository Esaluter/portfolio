// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { directoryIndexMiddleware } from '../scripts/directory-index.mjs';

const staticRoot = fileURLToPath(new URL('../public/', import.meta.url));
const root = fileURLToPath(new URL('../', import.meta.url));
const middleware = directoryIndexMiddleware('/portfolio/', staticRoot, root);

function handle(url, method = 'GET') {
  const request = { url, method };
  const response = { writeHead: vi.fn(), end: vi.fn() };
  const next = vi.fn();
  middleware(request, response, next);
  return { request, response, next };
}

describe('directory indexes under the portfolio base path', () => {
  it('resolves canonical and nested public apps without changing their visible URL or query', () => {
    for (const directory of ['cinema', 'legacy/cinema', 'old-portfolio']) {
      const path = `/portfolio/${directory}/`;
      const result = handle(path + '?lang=ru&returnFrom=cinema');
      expect(result.request.url).toBe(path + 'index.html?lang=ru&returnFrom=cinema');
      expect(result.next).toHaveBeenCalledOnce();
      expect(result.response.writeHead).not.toHaveBeenCalled();
    }
  });

  it('redirects public and source directories without a trailing slash to keep relative resources working', () => {
    for (const directory of ['cinema', 'legacy/snake', 'open-world']) {
      const result = handle(`/portfolio/${directory}?lang=en`, 'HEAD');
      expect(result.response.writeHead).toHaveBeenCalledWith(308, { Location: `/portfolio/${directory}/?lang=en` });
      expect(result.response.end).toHaveBeenCalledOnce();
      expect(result.next).not.toHaveBeenCalled();
    }
  });

  it('leaves the catalog, the Vite world entry, files, unknown directories, and other requests to Vite', () => {
    for (const url of ['/portfolio/', '/portfolio/open-world/', '/portfolio/missing/', '/portfolio/cinema/index.html',
      '/portfolio/cinema/js/app.js', '/portfolio/../cinema/', '/cinema/']) {
      const result = handle(url);
      expect(result.request.url).toBe(url);
      expect(result.next).toHaveBeenCalledOnce();
    }
    expect(handle('/portfolio/cinema/', 'POST').request.url).toBe('/portfolio/cinema/');
  });
});
