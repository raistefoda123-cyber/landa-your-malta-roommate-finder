import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { Layout } from '@/components/layout/Layout';
import { Seo, getSiteUrl } from '@/components/Seo';
import { Button } from '@/components/ui/button';
import { getPostBySlug } from '@/lib/blog';
import { locationRegistry } from '@/lib/locationRegistry';

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? getPostBySlug(slug) : null;
  const origin = getSiteUrl().replace(/\/$/, '');

  if (!post) {
    return (
      <Layout>
        <Seo
          title="Blog Post - Landa Malta"
          description="Read guides and tips for renting rooms and finding flatmates in Malta."
          canonicalUrl={`${origin}/blog`}
        />
        <div className="landa-container py-12">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold mb-3">Post not found</h1>
            <p className="text-muted-foreground mb-6">
              We couldn&apos;t find that article. Browse the latest posts instead.
            </p>
            <Link to="/blog">
              <Button className="landa-btn-primary">Back to Blog</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const resolveUrl = (value: string) => {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }
    return `${origin}${value.startsWith('/') ? '' : '/'}${value}`;
  };

  const canonicalUrl = `${origin}/blog/${post.slug}`;
  const description = post.description || `Read ${post.title} on Landa Malta.`;
  const imageUrl = post.cover ? resolveUrl(post.cover) : `${origin}/og.png`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description,
    datePublished: post.date,
    author: {
      '@type': 'Organization',
      name: 'Landa Malta',
    },
    image: [imageUrl],
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    url: canonicalUrl,
  };

  const hasLocation = Boolean(post.locationSlug);
  const roomsLink = hasLocation ? `/rooms/${post.locationSlug}` : '/rooms';
  const flatmatesLink = hasLocation ? `/flatmates/${post.locationSlug}` : '/flatmates';
  const locationLabel = hasLocation
    ? locationRegistry.find((entry) => entry.slug === post.locationSlug)?.name
      || post.locationSlug?.replace(/-/g, ' ')
    : 'Malta';

  return (
    <Layout>
      <Seo
        title={`${post.title} - Landa Malta`}
        description={description}
        canonicalUrl={canonicalUrl}
        ogImage={imageUrl}
        jsonLd={jsonLd}
      />
      <div className="landa-container py-12">
        <article className="max-w-3xl">
          <h1 className="text-4xl font-bold mb-4">{post.title}</h1>
          {post.description && (
            <p className="text-muted-foreground mb-8">{post.description}</p>
          )}

          <div className="prose prose-neutral dark:prose-invert max-w-none prose-h2:mt-8 prose-h2:mb-3 prose-h3:mt-6 prose-h3:mb-2 prose-p:my-4 prose-li:my-1 prose-ul:my-4 prose-ol:my-4 prose-a:text-landa-teal prose-a:font-medium">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
              {post.content}
            </ReactMarkdown>
          </div>

          <div className="mt-10 landa-card p-6">
            <h2 className="text-xl font-semibold mb-3">Ready to take the next step?</h2>
            <p className="text-muted-foreground mb-4">
              {hasLocation
                ? `Explore listings in ${locationLabel} or reach out to potential flatmates.`
                : 'Browse current listings and connect directly with other renters.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to={roomsLink} className="w-full sm:w-auto">
                <Button className="landa-btn-primary w-full sm:w-auto">
                  Browse rooms
                </Button>
              </Link>
              <Link to={flatmatesLink} className="w-full sm:w-auto">
                <Button variant="outline" className="w-full sm:w-auto">
                  Find flatmates
                </Button>
              </Link>
            </div>
          </div>
        </article>
      </div>
    </Layout>
  );
}
