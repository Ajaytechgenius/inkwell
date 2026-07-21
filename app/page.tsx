import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 60

export default async function HomePage() {
  const supabase = await createClient()
  const { data: articles } = await supabase
    .from('articles')
    .select('id, title, slug, published_at, author:users!articles_author_id_fkey(email)')
    .eq('status', 'published')
    .order('published_at', { ascending: false })

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="mb-10">
        <h1 className="font-display text-4xl text-ink-950">Latest stories</h1>
        <p className="mt-2 text-ink-500">Every read pays the writer.</p>
      </div>

      <div className="divide-y divide-line">
        {articles?.length ? (
          articles.map((article) => {
            const authorEmail = (article.author as unknown as { email: string } | null)?.email
            return (
              <Link
                key={article.id}
                href={`/${article.slug}`}
                className="-mx-4 block rounded-lg px-4 py-6 transition hover:bg-surface"
              >
                <h2 className="font-display text-xl text-ink-950">{article.title}</h2>
                <p className="mt-1 text-sm text-ink-500">
                  {authorEmail ?? 'Staff Writer'}
                  {article.published_at && ` · ${new Date(article.published_at).toLocaleDateString()}`}
                </p>
              </Link>
            )
          })
        ) : (
          <p className="py-12 text-center text-sm text-ink-500">No published articles yet.</p>
        )}
      </div>
    </div>
  )
}
