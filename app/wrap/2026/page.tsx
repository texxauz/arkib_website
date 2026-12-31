export const revalidate = 3600

import type { Metadata } from 'next'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { WrapClient } from './WrapClient'

export const metadata: Metadata = {
  title: 'Arkib 2026 Wrapped',
  other: {
    // Makes Safari hide its UI when launched from home screen
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': 'Arkib Wrapped',
    'mobile-web-app-capable': 'yes',
  },
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

async function fetchWrapData() {
  const supabase = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )

  const year = '2026'
  const from = `${year}-01-01`
  const to = `${year}-12-31`

  const [
    { data: salesRows },
    { data: cocktailRows },
    { data: ordersRows },
  ] = await Promise.all([
    supabase.from('daily_sales').select('date, transaction_count').gte('date', from).lte('date', to),
    supabase.from('cocktail_sales').select('cocktail_name, quantity, category').gte('date', from).lte('date', to),
    supabase.from('pos_orders').select('covers, closed_at').eq('status', 'closed').gte('closed_at', `${from}T00:00:00`).lte('closed_at', `${to}T23:59:59`),
  ])

  // Total drinks poured
  const totalDrinks = (cocktailRows ?? []).reduce((s, r) => s + (r.quantity ?? 0), 0)

  // Top cocktail
  const cocktailCounts: Record<string, number> = {}
  for (const r of cocktailRows ?? []) {
    cocktailCounts[r.cocktail_name] = (cocktailCounts[r.cocktail_name] ?? 0) + (r.quantity ?? 0)
  }
  const topCocktailEntry = Object.entries(cocktailCounts).sort((a, b) => b[1] - a[1])[0]
  const topCocktail = topCocktailEntry ? { name: topCocktailEntry[0], count: topCocktailEntry[1] } : null

  // Unique cocktails
  const uniqueCocktails = Object.keys(cocktailCounts).length

  // Top category
  const catCounts: Record<string, number> = {}
  for (const r of cocktailRows ?? []) {
    if (r.category) catCounts[r.category] = (catCounts[r.category] ?? 0) + (r.quantity ?? 0)
  }
  const topCatEntry = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]
  const topCategory = topCatEntry ? topCatEntry[0] : null

  // Total covers (guests) + average party size
  const ordersWithCovers = (ordersRows ?? []).filter(r => (r.covers ?? 0) > 0)
  const totalCovers = (ordersRows ?? []).reduce((s, r) => s + (r.covers ?? 0), 0)
  const avgPartySize = ordersWithCovers.length > 0
    ? Math.round((ordersWithCovers.reduce((s, r) => s + (r.covers ?? 0), 0) / ordersWithCovers.length) * 10) / 10
    : 0

  // Total transactions
  const totalTransactions = (salesRows ?? []).reduce((s, r) => s + (r.transaction_count ?? 0), 0)

  // Busiest single day (date)
  const busiestDay = [...(salesRows ?? [])].sort((a, b) => (b.transaction_count ?? 0) - (a.transaction_count ?? 0))[0]
  const busiestDayLabel = busiestDay
    ? new Date(busiestDay.date + 'T00:00:00').toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' })
    : null

  // Most popular day of week
  const dowCounts: Record<number, number> = {}
  for (const s of salesRows ?? []) {
    const dow = new Date(s.date + 'T00:00:00').getDay()
    dowCounts[dow] = (dowCounts[dow] ?? 0) + (s.transaction_count ?? 0)
  }
  const topDowEntry = Object.entries(dowCounts).sort((a, b) => Number(b[1]) - Number(a[1]))[0]
  const topDayOfWeek = topDowEntry ? DAY_NAMES[Number(topDowEntry[0])] : null
  const topDayOfWeekPct = totalTransactions > 0 && topDowEntry
    ? Math.round((Number(topDowEntry[1]) / totalTransactions) * 100)
    : 0

  const categoryLabels: Record<string, string> = {
    house_cocktail: 'House Cocktails',
    classic: 'Classic Cocktails',
    beer: 'Beer',
    wine: 'Wine',
    whisky: 'Whisky',
    food: 'Food',
    mocktail: 'Mocktails',
    other: 'Others',
  }

  return {
    totalDrinks,
    topCocktail,
    uniqueCocktails,
    topCategory: topCategory ? (categoryLabels[topCategory] ?? topCategory) : null,
    totalCovers,
    avgPartySize,
    totalTransactions,
    busiestDayLabel,
    busiestDayTransactions: busiestDay?.transaction_count ?? 0,
    topDayOfWeek,
    topDayOfWeekPct,
  }
}

export default async function WrapPage() {
  const data = await fetchWrapData()
  return <WrapClient data={data} />
}
