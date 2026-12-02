import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function directoryIndexMiddleware(base, staticRoot, sourceRoot = staticRoot) {
  return (request, response, next) => {
    if (!request.url || !['GET', 'HEAD'].includes(request.method)) return next();
    const queryStart = request.url.indexOf('?');
    const pathname = queryStart < 0 ? request.url : request.url.slice(0, queryStart);
    const query = queryStart < 0 ? '' : request.url.slice(queryStart);
    if (!pathname.startsWith(base)) return next();

    const directory = pathname.slice(base.length).replace(/\/$/, '');
    if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i.test(directory)) return next();
    const staticIndex = staticRoot && existsSync(join(staticRoot, directory, 'index.html'));

    if (!pathname.endsWith('/')) {
      if (!staticIndex && !existsSync(join(sourceRoot, directory, 'index.html'))) return next();
      response.writeHead(308, { Location: pathname + '/' + query });
      response.end();
      return;
    }

    // Vite dev serves public assets only when the requested filename exists in public.
    if (staticIndex) request.url = pathname + 'index.html' + query;
    return next();
  };
}

export function directoryIndex() {
  return {
    name: 'portfolio-directory-index',
    configureServer({ config, middlewares }) {
      middlewares.use(directoryIndexMiddleware(config.base, config.publicDir, config.root));
    },
    configurePreviewServer({ config, middlewares }) {
      const dist = resolve(config.root, config.build.outDir);
      middlewares.use(directoryIndexMiddleware(config.base, dist));
    },
  };
}
