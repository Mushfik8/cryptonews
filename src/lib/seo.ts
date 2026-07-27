import { Metadata } from 'next'

interface SeoProps {
  title: string
  description: string
  image?: string
  url?: string
  type?: 'website' | 'article'
  publishedTime?: string
  authors?: string[]
}

const defaultImage = 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?auto=format&fit=crop&w=1200&q=80'

export function constructMetadata({
  title,
  description,
  image = defaultImage,
  url,
  type = 'website',
  publishedTime,
  authors,
}: SeoProps): Metadata {
  return {
    title: {
      default: title,
      template: `%s | ${process.env.NEXT_PUBLIC_SITE_NAME || 'CryptoPulse'}`,
    },
    description,
    openGraph: {
      title,
      description,
      url: url || process.env.NEXT_PUBLIC_SITE_URL,
      siteName: process.env.NEXT_PUBLIC_SITE_NAME || 'CryptoPulse',
      images: [{ url: image }],
      type,
      ...(publishedTime && { publishedTime }),
      ...(authors && { authors }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
      creator: '@cryptopulse',
    },
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  }
}

export function generateNewsArticleJsonLd(article: any) {
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    image: [article.featuredImage || defaultImage],
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: [{
      '@type': 'Person',
      name: article.originalAuthor || article.author?.name || 'CryptoPulse Staff',
    }],
    publisher: {
      '@type': 'Organization',
      name: process.env.NEXT_PUBLIC_SITE_NAME || 'CryptoPulse',
      logo: {
        '@type': 'ImageObject',
        url: `${process.env.NEXT_PUBLIC_SITE_URL}/logo.png`,
      },
    },
    description: article.excerpt,
  }
}
