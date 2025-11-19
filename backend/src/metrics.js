const httpStats = new Map();
const cacheStats = {
  hits: 0,
  misses: 0,
  namespaces: {}
};

const dbStats = {
  count: 0,
  totalMs: 0,
  maxMs: 0
};

function normalizePath(pathname = "/") {
  const [path] = pathname.split("?");
  return path.replace(/\/\d+/g, "/:id");
}

function updateAverage(bundle, durationMs) {
  bundle.count += 1;
  bundle.totalMs += durationMs;
  bundle.maxMs = Math.max(bundle.maxMs, durationMs);
}

export function recordHttpMetric(method, path, status, durationMs) {
  const key = `${method.toUpperCase()} ${normalizePath(path)}`;
  if (!httpStats.has(key)) {
    httpStats.set(key, { count: 0, errors: 0, totalMs: 0, maxMs: 0 });
  }
  const entry = httpStats.get(key);
  entry.count += 1;
  entry.totalMs += durationMs;
  entry.maxMs = Math.max(entry.maxMs, durationMs);
  if (status >= 400) {
    entry.errors += 1;
  }
}

export function recordCacheHit(namespace) {
  cacheStats.hits += 1;
  cacheStats.namespaces[namespace] ??= { hits: 0, misses: 0 };
  cacheStats.namespaces[namespace].hits += 1;
}

export function recordCacheMiss(namespace) {
  cacheStats.misses += 1;
  cacheStats.namespaces[namespace] ??= { hits: 0, misses: 0 };
  cacheStats.namespaces[namespace].misses += 1;
}

export function recordDbQuery(durationMs) {
  updateAverage(dbStats, durationMs);
}

export function getMetricsSnapshot() {
  const http = {};
  for (const [key, stat] of httpStats.entries()) {
    http[key] = {
      count: stat.count,
      errors: stat.errors,
      avgMs: stat.count ? stat.totalMs / stat.count : 0,
      maxMs: stat.maxMs
    };
  }

  return {
    http,
    cache: {
      hits: cacheStats.hits,
      misses: cacheStats.misses,
      namespaces: cacheStats.namespaces
    },
    db: {
      count: dbStats.count,
      avgMs: dbStats.count ? dbStats.totalMs / dbStats.count : 0,
      maxMs: dbStats.maxMs
    },
    timestamp: new Date().toISOString()
  };
}

