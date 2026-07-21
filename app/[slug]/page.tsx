import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import type { JSONContent } from '@tiptap/core'
import { createClient } from '@/lib/supabase/server'
import { articleJSONToSafeHTML } from '@/lib/tiptap-extensions'
import ViewTracker from './ViewTracker'

export const revalidate = 60 // ISR — re-check for edits/republishes every 60s

async function getPublishedArticle(slug: string) {
  const supabase = await createClient()
  const { data: article } = await supabase
    .from('articles')
    .select('id, title, content, published_at, author:users!articles_author_id_fkey(email)')
    .eq('slug', slug)
    .eq('status', 'published')
    .single()
  return article
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const article = await getPublishedArticle(slug)
  if (!article) return { title: 'Article not found' }
  return { title: article.title, openGraph: { title: article.title, type: 'article' } }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const article = await getPublishedArticle(slug)
  if (!article) notFound()

  const html = articleJSONToSafeHTML(article.content as JSONContent)
  const authorEmail = (article.author as unknown as { email: string } | null)?.email

  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <ViewTracker articleId={article.id} />

      <h1 className="font-display text-3xl leading-tight text-ink-950 sm:text-4xl">{article.title}</h1>
      <div className="mt-3 flex items-center gap-2 text-sm text-ink-500">
        <span>{authorEmail ?? 'Staff Writer'}</span>
        {article.published_at && (
          <>
            <span>·</span>
            <time dateTime={article.published_at}>
              {new Date(article.published_at).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </time>
          </>
        )}
      </div>

      <div
        className="prose prose-stone prose-lg mt-8 max-w-none font-display"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  )
}
