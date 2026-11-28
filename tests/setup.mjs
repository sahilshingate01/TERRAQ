import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { resolve as resolvePath, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');

registerHooks({
  resolve(specifier, context, nextResolve) {
    let target = specifier;
    if (target.startsWith('@/')) {
      target = resolvePath(projectRoot, 'src', target.slice(2));
    } else if (target.startsWith('.') && context.parentURL?.startsWith('file://')) {
      target = resolvePath(dirname(fileURLToPath(context.parentURL)), target);
    } else {
      return nextResolve(specifier, context);
    }

    for (const candidate of [target, `${target}.ts`, `${target}.tsx`, resolvePath(target, 'index.ts')]) {
      if (existsSync(candidate)) {
        return nextResolve(pathToFileURL(candidate).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
