import Parser from 'rss-parser';
import * as cheerio from 'cheerio';
import sanitizeHtml from 'sanitize-html';
import { Readability } from '@mozilla/readability';
import { JSDOM } from 'jsdom';

type CustomFeed = {
  title: string;
  description: string;
  link: string;
  image?: { url: string };
};

type CustomItem = {
  title: string;
  link: string;
  pubDate: string;
  creator?: string;
  content?: string;
  contentSnippet?: string;
  'content:encoded'?: string;
  'media:content'?: any;
  'media:thumbnail'?: any;
  categories?: string[];
  enclosure?: { url: string; type: string };
};

const parser = new Parser<CustomFeed, CustomItem>({
  customFields: {
    item: ['creator', 'content:encoded', 'media:content', 'media:thumbnail'],
  },
  timeout: 10000, // 10s timeout
});

export interface ParsedArticle {
  title: string;
  url: string;
  publishedAt: Date;
  author?: string;
  content?: string;
  summary?: string;
  imageUrl?: string;
}

export async function fetchAndParseFeed(url: string): Promise<ParsedArticle[]> {
  try {
    const feed = await parser.parseURL(url);
    const articles: ParsedArticle[] = [];

    for (const item of feed.items) {
      if (!item.title || !item.link) continue;

      // Determine content
      const rawContent = item['content:encoded'] || item.content || item.contentSnippet || '';
      
      // Clean HTML
      const cleanContent = sanitizeHtml(rawContent, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
      });
      
      const $ = cheerio.load(rawContent);

      // Extract image
      let imageUrl = item.enclosure?.url;
      if (!imageUrl && item['media:content'] && item['media:content']['$'] && item['media:content']['$'].url) {
        imageUrl = item['media:content']['$'].url;
      }
      if (!imageUrl && item['media:thumbnail'] && item['media:thumbnail']['$'] && item['media:thumbnail']['$'].url) {
        imageUrl = item['media:thumbnail']['$'].url;
      }
      if (!imageUrl) {
        // Look for the first image in the content
        imageUrl = $('img').first().attr('src');
      }

      // Generate a plain text summary
      const plainText = $.text().trim();
      let summary = plainText.length > 200 ? plainText.substring(0, 197) + '...' : plainText;
      let finalContent = cleanContent;

      // Scrape the original URL for the full article content
      try {
        const response = await fetch(item.link);
        if (response.ok) {
          const html = await response.text();
          const doc = new JSDOM(html, { url: item.link });
          const reader = new Readability(doc.window.document);
          const article = reader.parse();
          
          if (article && article.content) {
            // Strip out everything except basic text formatting and images
            const scrapedContent = sanitizeHtml(article.content, {
              allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'h3', 'figure', 'figcaption']),
            });
            // Only use the scraped content if it actually extracted something substantial
            if (scrapedContent.length > cleanContent.length || plainText.includes('Read more')) {
              finalContent = scrapedContent;
              if (article.excerpt) {
                summary = article.excerpt;
              }
            }
          }
        }
      } catch (err) {
        console.error(`Failed to scrape full content for ${item.link}`, err);
      }

      articles.push({
        title: item.title,
        url: item.link,
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        author: item.creator,
        content: finalContent,
        summary: summary,
        imageUrl: imageUrl,
      });
    }

    return articles;
  } catch (error) {
    console.error(`Error parsing feed ${url}:`, error);
    throw error;
  }
}
