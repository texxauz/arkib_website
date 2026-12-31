export const revalidate = 3600

import { createClient as createAdminClient } from '@supabase/supabase-js'
import { WrapClient } from './WrapClient'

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
    { data: paymentRows },
    { data: memberRows },
  ] = await Promise.all([
    supabase.from('daily_sales').select('date, transaction_count').gte('date', from).lte('date', to),
    supabase.from('cocktail_sales').select('cocktail_name, quantity, category').gte('date', from).lte('date', to),
    supabase.from('pos_orders').select('covers, closed_at').eq('status', 'closed').gte('closed_at', `${from}T00:00:00`).lte('closed_at', `${to}T23:59:59`),
    supabase.from('pos_payments').select('method, pos_orders!inner(closed_at)').gte('pos_orders.closed_at', `${from}T00:00:00`).lte('pos_orders.closed_at', `${to}T23:59:59`),
    supabase.from('members').select('id, created_at').lte('created_at', `${to}T23:59:59`),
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

  // Top category
  const catCounts: Record<string, number> = {}
  for (const r of cocktailRows ?? []) {
    if (r.category) catCounts[r.category] = (catCounts[r.category] ?? 0) + (r.quantity ?? 0)
  }
  const topCatEntry = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]
  const topCategory = topCatEntry ? topCatEntry[0] : null

  // Total covers (guests)
  const totalCovers = (ordersRows ?? []).reduce((s, r) => s + (r.covers ?? 0), 0)

  // Total transactions
  const totalTransactions = (salesRows ?? []).reduce((s, r) => s + (r.transaction_count ?? 0), 0)

  // Busiest day
  const busiestDay = [...(salesRows ?? [])].sort((a, b) => (b.transaction_count ?? 0) - (a.transaction_count ?? 0))[0]
  const busiestDayLabel = busiestDay
    ? new Date(busiestDay.date + 'T00:00:00').toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long' })
    : null

  // Payment method breakdown
  const methodCounts: Record<string, number> = {}
  for (const r of paymentRows ?? []) {
    methodCounts[r.method] = (methodCounts[r.method] ?? 0) + 1
  }
  const totalPayments = Object.values(methodCounts).reduce((s, v) => s + v, 0)
  const cashPct = totalPayments > 0 ? Math.round(((methodCounts['cash'] ?? 0) / totalPayments) * 100) : 0
  const cardPct = totalPayments > 0 ? Math.round((((methodCounts['credit_card'] ?? 0) + (methodCounts['debit_card'] ?? 0)) / totalPayments) * 100) : 0
  const qrPct = totalPayments > 0 ? Math.round(((methodCounts['qr_payment'] ?? 0) / totalPayments) * 100) : 0
  const topMethod = cashPct >= cardPct && cashPct >= qrPct ? 'Cash' : cardPct >= qrPct ? 'Card' : 'QR'

  // Members
  const totalMembers = (memberRows ?? []).length
  const newMembersThisYear = (memberRows ?? []).filter(m => m.created_at?.startsWith(year)).length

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
    topCategory: topCategory ? (categoryLabels[topCategory] ?? topCategory) : null,
    totalCovers,
    totalTransactions,
    busiestDayLabel,
    busiestDayTransactions: busiestDay?.transaction_count ?? 0,
    cashPct,
    cardPct,
    qrPct,
    topMethod,
    totalMembers,
    newMembersThisYear,
  }
}

export default async function WrapPage() {
  const data = await fetchWrapData()
  return <WrapClient data={data} />
}
