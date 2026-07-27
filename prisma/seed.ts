import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // 1. Admin User
  const adminPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@123456', 10)
  const admin = await prisma.user.upsert({
    where: { email: process.env.ADMIN_EMAIL || 'admin@cryptopulse.com' },
    update: {},
    create: {
      email: process.env.ADMIN_EMAIL || 'admin@cryptopulse.com',
      name: 'Admin User',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  })
  console.log(`Created admin user: ${admin.email}`)

  // 2. Categories
  const categories = [
    { name: 'Bitcoin', slug: 'bitcoin', description: 'Bitcoin news and analysis' },
    { name: 'Ethereum', slug: 'ethereum', description: 'Ethereum and Layer 2 news' },
    { name: 'DeFi', slug: 'defi', description: 'Decentralized Finance' },
    { name: 'NFTs', slug: 'nfts', description: 'Non-Fungible Tokens and Web3 culture' },
    { name: 'AI & Web3', slug: 'ai', description: 'Intersection of AI and crypto' },
    { name: 'Regulation', slug: 'regulation', description: 'Policy and legal updates' },
    { name: 'Markets', slug: 'markets', description: 'Market movements and trading' },
    { name: 'Altcoins', slug: 'altcoins', description: 'Other cryptocurrencies' },
  ]

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    })
  }
  console.log('Created categories')

  // 3. RSS Sources — All 27 requested feeds
  const rssSources = [
    { name: 'Bitcoin.com', url: 'https://news.bitcoin.com/feed/', categoryName: 'Bitcoin' },
    { name: 'AP News', url: 'https://rsshub.app/apnews/topics/business', categoryName: 'Markets' },
    { name: 'Hackernoon', url: 'https://hackernoon.com/feed', categoryName: 'AI & Web3' },
    { name: 'Invezz', url: 'https://invezz.com/feed/', categoryName: 'Markets' },
    { name: 'Crypto.news', url: 'https://crypto.news/feed/', categoryName: 'Markets' },
    { name: 'Benzinga', url: 'https://www.benzinga.com/feed', categoryName: 'Markets' },
    { name: 'NewsBTC', url: 'https://www.newsbtc.com/feed/', categoryName: 'Markets' },
    { name: 'Bitcoinist', url: 'https://bitcoinist.com/feed/', categoryName: 'Bitcoin' },
    { name: 'Mpost', url: 'https://mpost.io/feed/', categoryName: 'NFTs' },
    { name: 'Cryptowisser', url: 'https://www.cryptowisser.com/feed/', categoryName: 'Altcoins' },
    { name: 'Analytics Insight', url: 'https://www.analyticsinsight.net/feed/', categoryName: 'AI & Web3' },
    { name: 'CaptainAltcoin', url: 'https://captainaltcoin.com/feed/', categoryName: 'Altcoins' },
    { name: 'CoinJournal', url: 'https://coinjournal.net/news/feed/', categoryName: 'Markets' },
    { name: 'CoinCu', url: 'https://coincu.com/feed/', categoryName: 'Markets' },
    { name: 'CoinEdition', url: 'https://coinedition.com/feed/', categoryName: 'Markets' },
    { name: 'TechBullion', url: 'https://techbullion.com/feed/', categoryName: 'Markets' },
    { name: 'TheNewsCrypto', url: 'https://thenewscrypto.com/feed/', categoryName: 'Markets' },
    { name: 'BeInCrypto', url: 'https://beincrypto.com/feed/', categoryName: 'Markets' },
    { name: 'U.Today', url: 'https://u.today/rss', categoryName: 'Markets' },
    { name: 'Business Insider', url: 'https://markets.businessinsider.com/rss/news', categoryName: 'Markets' },
    { name: 'Digital Journal', url: 'https://www.digitaljournal.com/feed', categoryName: 'Markets' },
    { name: 'Street Insider', url: 'https://www.streetinsider.com/feed/rss.xml', categoryName: 'Markets' },
    { name: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', categoryName: 'Markets' },
    { name: 'CryptoSlate', url: 'https://cryptoslate.com/feed/', categoryName: 'Markets' },
    { name: 'The Block', url: 'https://www.theblock.co/rss.xml', categoryName: 'Markets' },
    { name: 'CoinMarketCap', url: 'https://coinmarketcap.com/headlines/feed/', categoryName: 'Markets' },
    { name: 'Binance', url: 'https://www.binance.com/en/feed/rss', categoryName: 'Markets' },
  ]

  for (const source of rssSources) {
    // Find category by name
    const category = await prisma.category.findFirst({
      where: { name: source.categoryName },
    })

    await prisma.rssSource.upsert({
      where: { url: source.url },
      update: { name: source.name, categoryName: source.categoryName, categoryId: category?.id },
      create: {
        name: source.name,
        url: source.url,
        categoryId: category?.id,
        categoryName: source.categoryName,
        status: 'HEALTHY',
        enabled: true,
      },
    })
  }
  console.log(`Created ${rssSources.length} RSS sources`)

  console.log('Seeding finished.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
