export interface BlogFrontmatter {
  title: string;
  description: string;
  date: string;
  cover?: string;
  tags?: string[];
  locationSlug?: string;
}

export interface BlogPostSummary extends BlogFrontmatter {
  slug: string;
}

export interface BlogPost extends BlogPostSummary {
  content: string;
}

const getPostFiles = () => {
  return import.meta.glob('../../content/blog/*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
  }) as Record<string, string>;
};

const extractSlug = (path: string) => {
  const parts = path.split('/');
  const file = parts[parts.length - 1] || '';
  return file.replace(/\.md$/i, '');
};

const trimQuotes = (value: string) => {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
};

const parseTags = (value: string): string[] => {
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner
      .split(',')
      .map((item) => trimQuotes(item))
      .filter(Boolean);
  }
  return [trimQuotes(trimmed)];
};

const normalizeMarkdown = (raw: string) => {
  return raw.replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').replace(/\\t/g, '  ');
};

const parseFrontmatter = (raw: string): { data: Partial<BlogFrontmatter>; content: string } => {
  if (!raw.startsWith('---')) {
    return { data: {}, content: raw.trimStart() };
  }

  const endIndex = raw.indexOf('\n---', 3);
  if (endIndex === -1) {
    return { data: {}, content: raw.trimStart() };
  }

  const fmBlock = raw.slice(3, endIndex).trim();
  const content = raw.slice(endIndex + 4).replace(/^\s+/, '');
  const data: Partial<BlogFrontmatter> = {};

  const lines = fmBlock.split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }
    const match = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!match) {
      i += 1;
      continue;
    }
    const key = match[1];
    const value = match[2];

    if (key === 'tags') {
      if (value) {
        data.tags = parseTags(value);
        i += 1;
        continue;
      }
      const tags: string[] = [];
      i += 1;
      while (i < lines.length) {
        const tagLine = lines[i].trim();
        if (!tagLine.startsWith('-')) break;
        const tagValue = tagLine.replace(/^-/, '').trim();
        if (tagValue) tags.push(trimQuotes(tagValue));
        i += 1;
      }
      data.tags = tags;
      continue;
    }

    const normalizedValue = trimQuotes(value);
    if (key === 'title') data.title = normalizedValue;
    if (key === 'description') data.description = normalizedValue;
    if (key === 'date') data.date = normalizedValue;
    if (key === 'cover') data.cover = normalizedValue;
    if (key === 'locationSlug') data.locationSlug = normalizedValue;
    i += 1;
  }

  return { data, content };
};

export const getAllPosts = (): BlogPostSummary[] => {
  const files = getPostFiles();
  const posts = Object.entries(files).map(([path, raw]) => {
    const normalized = normalizeMarkdown(raw);
    const { data } = parseFrontmatter(normalized);
    const slug = extractSlug(path);
    return {
      slug,
      title: data.title || slug,
      description: data.description || '',
      date: data.date || '',
      cover: data.cover,
      tags: data.tags || [],
      locationSlug: data.locationSlug,
    } satisfies BlogPostSummary;
  });

  return posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const getPostBySlug = (slug: string): BlogPost | null => {
  const files = getPostFiles();
  const entry = Object.entries(files).find(([path]) => extractSlug(path) === slug);
  if (!entry) return null;

  const [path, raw] = entry;
  const normalized = normalizeMarkdown(raw);
  const { data, content } = parseFrontmatter(normalized);
  return {
    slug: extractSlug(path),
    title: data.title || slug,
    description: data.description || '',
    date: data.date || '',
    cover: data.cover,
    tags: data.tags || [],
    locationSlug: data.locationSlug,
    content,
  };
};
