import { Link } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { Seo, getSiteUrl } from '@/components/Seo';
import { getAllPosts } from '@/lib/blog';
import { Badge } from '@/components/ui/badge';

export default function BlogIndex() {
  const posts = getAllPosts();
  const origin = getSiteUrl().replace(/\/$/, '');

  return (
    <Layout>
      <Seo
        title="Blog - Landa Malta"
        description="Guides and tips for renting rooms and finding flatmates in Malta."
        canonicalUrl={`${origin}/blog`}
      />
      <div className="landa-container py-12">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold mb-3">Landa Blog</h1>
          <p className="text-muted-foreground mb-8">
            Guides and tips for renting rooms and finding flatmates in Malta.
          </p>
        </div>

        <div className="grid gap-6">
          {posts.map((post) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              className="landa-card p-6 hover:border-border transition-colors"
            >
              <div className="flex flex-col gap-3">
                <h2 className="text-2xl font-semibold text-foreground">{post.title}</h2>
                {post.description && (
                  <p className="text-muted-foreground">{post.description}</p>
                )}
                {post.tags && post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
