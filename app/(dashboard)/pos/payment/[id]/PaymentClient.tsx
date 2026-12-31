'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  QrCode,
  Layers,
  CheckCircle2,
  Tag,
  Percent,
  ChevronRight,
  Users,
  Scissors,
} from 'lucide-react'
import { TopBar } from '@/components/layout/TopBar'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { ReceiptPrint, type ReceiptData } from '@/app/(dashboard)/pos/order/[id]/ReceiptPrint'

// ─── Types ───────────────────────────────────────────────────────────────────

type PosOrder = {
  id: string
  table_name: string | null
  covers: number
  opened_at: string
  server_name: string | null
  discount_amount: number | null
  discount_label: string | null
}

type OrderItem = {
  id: string
  item_name: string
  category: string | null
  quantity: number
  unit_price: number
  discount: number
}

type Discount = {
  id: string
  name: string
  type: string
  value: number
  requires_approval: boolean
}

type PayMethod = 'cash' | 'credit_card' | 'qr_payment' | 'mixed'

interface Props {
  order: PosOrder
  items: OrderItem[]
  discounts: Discount[]
  userId: string
  userName: string
  isAdmin: boolean
  config: Record<string, string>
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function pct(n: number) {
  return n % 1 === 0 ? `${n}%` : `${n.toFixed(1)}%`
}

type SplitPayer = { amount: string; method: 'cash' | 'credit_card' | 'qr_payment' }

// ─── Component ───────────────────────────────────────────────────────────────

export function PaymentClient({
  order,
  items,
  discounts,
  userId,
  userName,
  isAdmin,
  config,
}: Props) {
  const router = useRouter()
  const { toast } = useToast()

  // Config-driven defaults
  const [serviceChargeOn, setServiceChargeOn] = useState(
    config.service_charge_enabled === 'true'
  )
  const [taxOn, setTaxOn] = useState(config.tax_enabled === 'true')
  const serviceChargePct = parseFloat(config.service_charge_pct ?? '10')
  const taxPct = parseFloat(config.tax_pct ?? '0')

  const [selectedDiscount, setSelectedDiscount] = useState<Discount | null>(null)
  const [approvalModal, setApprovalModal] = useState<{ open: boolean; discount: Discount | null }>({
    open: false,
    discount: null,
  })
  const [approvalPin, setApprovalPin] = useState('')
  const [payMethod, setPayMethod] = useState<PayMethod>('cash')
  const [cardType, setCardType] = useState<'credit_card' | 'visa' | 'mastercard'>('credit_card')
  const [cashEntered, setCashEntered] = useState('')
  const [mixedPayments, setMixedPayments] = useState({ cash: '', card: '', qr: '' })
  const [tipAmount, setTipAmount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null)

  // ─── Split bill ─────────────────────────────────────────────────────────────
  const [splitMode, setSplitMode] = useState(false)
  const [splitCount, setSplitCount] = useState(Math.max(2, order.covers || 2))
  const [splitPayers, setSplitPayers] = useState<SplitPayer[]>([])

  // ─── Calculations ───────────────────────────────────────────────────────────

  const subtotal = items.reduce(
    (sum, item) => sum + item.quantity * item.unit_price - (item.discount ?? 0),
    0
  )

  const discountAmount = selectedDiscount
    ? selectedDiscount.type === 'percent'
      ? subtotal * (selectedDiscount.value / 100)
      : selectedDiscount.value
    : 0

  const afterDiscount = subtotal - discountAmount
  const serviceChargeAmount = serviceChargeOn ? afterDiscount * (serviceChargePct / 100) : 0
  const taxAmount = taxOn ? (afterDiscount + serviceChargeAmount) * (taxPct / 100) : 0

  // Member reward discount already persisted to pos_orders by the redeem_reward RPC.
  // Keep separate from selectedDiscount — do NOT send to close-order as clientDiscountAmount.
  const memberRewardDiscount = order.discount_amount ?? 0
  const total = afterDiscount - memberRewardDiscount + serviceChargeAmount + taxAmount + tipAmount

  const cashValue = parseFloat(cashEntered || '0')
  const change = payMethod === 'cash' ? cashValue - total : 0

  // Re-distribute split amounts whenever total or count changes
  useEffect(() => {
    if (!splitMode) return
    const base = Math.floor((total / splitCount) * 100) / 100
    const remainder = Math.round((total - base * splitCount) * 100) / 100
    setSplitPayers(Array.from({ length: splitCount }, (_, i) => ({
      amount: (i === splitCount - 1 ? base + remainder : base).toFixed(2),
      method: 'cash' as const,
    })))
  }, [splitMode, splitCount, total])

  // ─── Discount selection ─────────────────────────────────────────────────────

  function handleDiscountChip(discount: Discount) {
    if (selectedDiscount?.id === discount.id) {
      setSelectedDiscount(null)
      return
    }
    if (discount.requires_approval && !isAdmin) {
      setApprovalModal({ open: true, discount })
      setApprovalPin('')
      return
    }
    setSelectedDiscount(discount)
  }

  const [approvalLoading, setApprovalLoading] = useState(false)

  async function handleApprovalSubmit() {
    if (approvalPin.trim().length < 4) {
      toast('Enter a 4-digit manager PIN', 'error')
      return
    }
    setApprovalLoading(true)
    const res = await fetch('/api/pos/verify-manager-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: approvalPin.trim() }),
    })
    setApprovalLoading(false)
    if (!res.ok) {
      toast('Invalid manager PIN', 'error')
      setApprovalPin('')
      return
    }
    if (approvalModal.discount) setSelectedDiscount(approvalModal.discount)
    setApprovalModal({ open: false, discount: null })
    setApprovalPin('')
  }

  // ─── Payment submission ─────────────────────────────────────────────────────

  async function handlePay() {
    if (total <= 0) {
      toast('Nothing to charge', 'error')
      return
    }

    // Build payments array
    let payments: { method: string; amount: number }[] = []

    if (splitMode) {
      const splitSum = splitPayers.reduce((s: number, p: SplitPayer) => s + (parseFloat(p.amount) || 0), 0)
      if (Math.abs(splitSum - total) > 0.01) {
        toast(`Split amounts must sum to RM ${fmt(total)}`, 'error')
        return
      }
      payments = splitPayers
        .filter((p: SplitPayer) => parseFloat(p.amount) > 0)
        .map((p: SplitPayer) => ({ method: p.method, amount: parseFloat(p.amount) }))
    } else if (payMethod === 'cash') {
      // Validate cash entry
      if (isNaN(cashValue) || cashValue < total) {
        toast('Cash entered is less than the total', 'error')
        return
      }
      payments = [{ method: 'cash', amount: total }]
    } else if (payMethod === 'credit_card') {
      payments = [{ method: cardType, amount: total }]
    } else if (payMethod === 'qr_payment') {
      payments = [{ method: 'qr_payment', amount: total }]
    } else {
      // mixed
      const cash = parseFloat(mixedPayments.cash || '0')
      const card = parseFloat(mixedPayments.card || '0')
      const qr = parseFloat(mixedPayments.qr || '0')
      const mixedTotal = cash + card + qr
      if (Math.abs(mixedTotal - total) > 0.01) {
        toast(`Mixed payments must sum to RM ${fmt(total)}`, 'error')
        return
      }
      if (cash > 0) payments.push({ method: 'cash', amount: cash })
      if (card > 0) payments.push({ method: 'credit_card', amount: card })
      if (qr > 0) payments.push({ method: 'qr_payment', amount: qr })
    }

    setLoading(true)
    try {
      const res = await fetch('/api/pos/close-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          payments,
          discountAmount,
          discountLabel: selectedDiscount?.name ?? null,
          serviceChargeOn,
          serviceCharge: serviceChargeAmount + tipAmount,
          taxAmount,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed to close order')
      toast('Payment collected', 'success')

      // Use server-returned authoritative totals for the receipt.
      // The server recomputes these from DB values; never trust only the client-side figures.
      const receipt: ReceiptData = {
        orderId: order.id,
        tableName: order.table_name,
        serverName: order.server_name,
        covers: order.covers,
        openedAt: order.opened_at,
        closedAt: new Date().toISOString(),
        items: items.map(i => ({ ...i, voided_at: null })),
        subtotal: data.subtotal ?? subtotal,
        discountAmount: data.discountAmount ?? discountAmount,
        discountLabel: selectedDiscount?.name ?? order.discount_label ?? null,
        serviceCharge: data.serviceCharge ?? (serviceChargeAmount + tipAmount),
        taxAmount: data.taxAmount ?? taxAmount,
        total: data.total ?? total,
        payments,
        footerNote: config.receipt_footer_note ?? 'Thank you for visiting Arkib!',
      }
      setReceiptData(receipt)
      setShowReceipt(true)
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Something went wrong', 'error')
    } finally {
      setLoading(false)
    }
  }

  // ─── Grouped items for the summary ─────────────────────────────────────────

  const categories = [...new Set(items.map(i => i.category ?? 'Other'))]

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
    {showReceipt && receiptData && (
      <ReceiptPrint
        data={receiptData}
        onClose={() => router.push('/pos')}
      />
    )}
    <div className="min-h-screen bg-[#0A0A0B] p-4 sm:p-6">
      <TopBar
        title="Collect Payment"
        subtitle={`${order.table_name ?? 'Walk-in'} · ${order.covers} cover${order.covers !== 1 ? 's' : ''} · ${order.server_name ?? userName}`}
        actions={
          <button
            onClick={() => router.push(`/pos/order/${order.id}`)}
            className="flex items-center gap-1.5 text-sm text-[#9896A4] hover:text-[#F0EEF6] transition-colors px-3 py-1.5 rounded-lg hover:bg-[#141417] border border-transparent hover:border-[#2A2A30]"
          >
            <ArrowLeft size={14} />
            Back to order
          </button>
        }
      />

      {/* Two-column layout on md+ */}
      <div className="flex flex-col md:flex-row gap-4 items-start">

        {/* ── LEFT: Order summary ─────────────────────────────────────────── */}
        <div className="w-full md:w-[340px] shrink-0 flex flex-col gap-3">
          <div className="bg-[#141417] border border-[#2A2A30] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#2A2A30] flex items-center justify-between">
              <span className="text-[#F0EEF6] font-semibold text-sm">Order Items</span>
              <span className="text-[#5A5865] text-xs">{items.length} item{items.length !== 1 ? 's' : ''}</span>
            </div>

            <div className="divide-y divide-[#1A1A1E] max-h-[420px] overflow-y-auto">
              {categories.map(cat => {
                const catItems = items.filter(i => (i.category ?? 'Other') === cat)
                return (
                  <div key={cat}>
                    <div className="px-4 py-1.5 bg-[#111113]">
                      <span className="text-[#5A5865] text-[10px] font-semibold uppercase tracking-widest">
                        {cat}
                      </span>
                    </div>
                    {catItems.map(item => {
                      const lineTotal = item.quantity * item.unit_price - (item.discount ?? 0)
                      return (
                        <div key={item.id} className="px-4 py-2.5 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="mt-0.5 text-[#5A5865] text-xs font-medium w-5 text-right shrink-0 tabular-nums">
                              {item.quantity}×
                            </span>
                            <div className="min-w-0">
                              <p className="text-[#F0EEF6] text-sm leading-snug truncate">{item.item_name}</p>
                              {item.discount > 0 && (
                                <p className="text-[#5A5865] text-xs line-through tabular-nums">
                                  RM {fmt(item.quantity * item.unit_price)}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-[#F0EEF6] text-sm tabular-nums shrink-0 font-medium">
                            RM {fmt(lineTotal)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )
              })}

              {items.length === 0 && (
                <div className="px-4 py-8 text-center text-[#5A5865] text-sm">
                  No items on this order.
                </div>
              )}
            </div>

            <div className="px-4 py-3 border-t border-[#2A2A30] flex items-center justify-between bg-[#111113]">
              <span className="text-[#9896A4] text-sm">Subtotal</span>
              <span className="text-[#F0EEF6] font-semibold tabular-nums">RM {fmt(subtotal)}</span>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Payment panel ────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">

          {/* Discounts */}
          {discounts.length > 0 && (
            <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Tag size={13} className="text-[#9896A4]" />
                <span className="text-[#9896A4] text-xs font-semibold uppercase tracking-widest">Discount</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {discounts.map(d => {
                  const active = selectedDiscount?.id === d.id
                  return (
                    <button
                      key={d.id}
                      onClick={() => handleDiscountChip(d)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                        active
                          ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-[#A78BFA]'
                          : 'bg-[#1A1A1E] border-[#2A2A30] text-[#9896A4] hover:text-[#F0EEF6] hover:border-[#3A3A42]'
                      }`}
                    >
                      {d.type === 'percent' ? <Percent size={12} /> : <Tag size={12} />}
                      {d.name}
                      <span className="text-xs opacity-70">
                        {d.type === 'percent' ? `${d.value}%` : `RM ${fmt(d.value)}`}
                      </span>
                      {d.requires_approval && (
                        <span className="text-[10px] opacity-50 ml-0.5">🔒</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Charges */}
          <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Percent size={13} className="text-[#9896A4]" />
              <span className="text-[#9896A4] text-xs font-semibold uppercase tracking-widest">Charges</span>
            </div>
            <div className="flex flex-col gap-2">
              <label className="flex items-center justify-between cursor-pointer select-none group">
                <div>
                  <span className="text-[#F0EEF6] text-sm">Service Charge</span>
                  <span className="text-[#5A5865] text-xs ml-2">{pct(serviceChargePct)}</span>
                </div>
                {isAdmin ? (
                  <button
                    type="button"
                    onClick={() => setServiceChargeOn(v => !v)}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      serviceChargeOn ? 'bg-[#8B5CF6]' : 'bg-[#2A2A30]'
                    }`}
                    aria-checked={serviceChargeOn}
                    role="switch"
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        serviceChargeOn ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                ) : (
                  <span className={`text-xs font-medium ${serviceChargeOn ? 'text-[#8B5CF6]' : 'text-[#5A5865]'}`}>
                    {serviceChargeOn ? 'On' : 'Off'}
                  </span>
                )}
              </label>

              {taxPct > 0 && (
                <label className="flex items-center justify-between cursor-pointer select-none">
                  <div>
                    <span className="text-[#F0EEF6] text-sm">Tax</span>
                    <span className="text-[#5A5865] text-xs ml-2">{pct(taxPct)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTaxOn(v => !v)}
                    className={`relative w-10 h-5 rounded-full transition-colors ${
                      taxOn ? 'bg-[#8B5CF6]' : 'bg-[#2A2A30]'
                    }`}
                    aria-checked={taxOn}
                    role="switch"
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        taxOn ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </label>
              )}
            </div>
          </div>

          {/* Tip */}
          <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#9896A4] text-xs font-semibold uppercase tracking-widest">Tip (optional)</span>
              {tipAmount > 0 && (
                <button onClick={() => setTipAmount(0)} className="text-[#5A5865] text-xs hover:text-[#9896A4]">Clear</button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {[1, 2, 5, 10, 20, 50].map(amt => (
                <button
                  key={amt}
                  onClick={() => setTipAmount(tipAmount === amt ? 0 : amt)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                    tipAmount === amt
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : 'bg-[#1A1A1E] border-[#2A2A30] text-[#9896A4] hover:text-[#F0EEF6] hover:border-[#3A3A42]'
                  }`}
                >
                  RM {amt}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={0}
              step={1}
              placeholder="Custom amount"
              value={tipAmount > 0 && ![1,2,5,10,20,50].includes(tipAmount) ? tipAmount : ''}
              onChange={e => setTipAmount(parseFloat(e.target.value) || 0)}
              className="w-full bg-[#0E0E11] border border-[#2A2A30] rounded-lg px-3 py-2 text-[#F0EEF6] text-sm focus:outline-none focus:border-[#6C63FF]/60"
            />
          </div>

          {/* Totals breakdown */}
          <div className="bg-[#141417] border border-[#2A2A30] rounded-xl overflow-hidden">
            <div className="px-4 py-3 flex flex-col gap-1.5">
              <TotalRow label="Subtotal" value={`RM ${fmt(subtotal)}`} />
              {discountAmount > 0 && selectedDiscount && (
                <TotalRow
                  label={`Discount — ${selectedDiscount.name}`}
                  value={`− RM ${fmt(discountAmount)}`}
                  muted
                  accent="text-emerald-400"
                />
              )}
              {memberRewardDiscount > 0 && (
                <TotalRow
                  label={order.discount_label ?? 'Member Reward'}
                  value={`− RM ${fmt(memberRewardDiscount)}`}
                  muted
                  accent="text-violet-400"
                />
              )}
              {serviceChargeOn && (
                <TotalRow
                  label={`Service Charge (${pct(serviceChargePct)})`}
                  value={`+ RM ${fmt(serviceChargeAmount)}`}
                  muted
                />
              )}
              {taxOn && taxPct > 0 && (
                <TotalRow
                  label={`Tax (${pct(taxPct)})`}
                  value={`+ RM ${fmt(taxAmount)}`}
                  muted
                />
              )}
              {tipAmount > 0 && (
                <TotalRow
                  label="Tip"
                  value={`+ RM ${fmt(tipAmount)}`}
                  muted
                  accent="text-emerald-400"
                />
              )}
            </div>
            <div className="px-4 py-3.5 bg-[#111113] border-t border-[#2A2A30] flex items-center justify-between">
              <span className="text-[#F0EEF6] font-bold text-base">Total</span>
              <span className="text-[#F0EEF6] font-bold text-2xl tabular-nums tracking-tight">
                RM {fmt(total)}
              </span>
            </div>
          </div>

          {/* Split Bill */}
          <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Scissors size={13} className="text-[#9896A4]" />
                <span className="text-[#9896A4] text-xs font-semibold uppercase tracking-widest">Split Bill</span>
              </div>
              <button
                type="button"
                onClick={() => setSplitMode(v => !v)}
                className={`relative w-10 h-5 rounded-full transition-colors ${splitMode ? 'bg-[#8B5CF6]' : 'bg-[#2A2A30]'}`}
                aria-checked={splitMode}
                role="switch"
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${splitMode ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>

            {splitMode && (
              <div className="space-y-3 mt-1">
                {/* Count selector */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Users size={13} className="text-[#5A5865]" />
                    <span className="text-[#9896A4] text-sm">Number of people</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSplitCount(c => Math.max(2, c - 1))}
                      className="w-7 h-7 rounded-lg bg-[#1A1A1E] border border-[#2A2A30] flex items-center justify-center text-[#9896A4] hover:text-[#F0EEF6] hover:border-[#3A3A42] transition-colors font-bold"
                    >−</button>
                    <span className="text-[#F0EEF6] font-semibold w-6 text-center tabular-nums">{splitCount}</span>
                    <button
                      onClick={() => setSplitCount(c => Math.min(20, c + 1))}
                      className="w-7 h-7 rounded-lg bg-[#1A1A1E] border border-[#2A2A30] flex items-center justify-center text-[#9896A4] hover:text-[#F0EEF6] hover:border-[#3A3A42] transition-colors font-bold"
                    >+</button>
                  </div>
                </div>

                {/* Per-payer rows */}
                {splitPayers.map((payer, i) => (
                  <div key={i} className="bg-[#1A1A1E] border border-[#2A2A30] rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#9896A4] text-xs font-semibold">Person {i + 1}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#5A5865] text-xs">RM</span>
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          value={payer.amount}
                          onChange={e => setSplitPayers(prev => prev.map((p, j) => j === i ? { ...p, amount: e.target.value } : p))}
                          className="w-24 bg-[#0E0E11] border border-[#2A2A30] rounded-lg px-2 py-1 text-[#F0EEF6] text-sm tabular-nums text-right focus:outline-none focus:border-[#7B5EA7]"
                        />
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {(['cash', 'credit_card', 'qr_payment'] as const).map(m => (
                        <button
                          key={m}
                          onClick={() => setSplitPayers(prev => prev.map((p, j) => j === i ? { ...p, method: m } : p))}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            payer.method === m
                              ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/50 text-[#A78BFA]'
                              : 'bg-[#141417] border-[#2A2A30] text-[#5A5865] hover:text-[#9896A4] hover:border-[#3A3A42]'
                          }`}
                        >
                          {m === 'cash' ? 'Cash' : m === 'credit_card' ? 'Card' : 'QR'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Running total indicator */}
                {(() => {
                  const sum = splitPayers.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0)
                  const diff = sum - total
                  if (Math.abs(diff) < 0.005) {
                    return (
                      <div className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border bg-emerald-500/10 border-emerald-500/20 text-emerald-400">
                        <span>Ready to collect</span>
                        <span className="tabular-nums">RM {fmt(sum)}</span>
                      </div>
                    )
                  }
                  return (
                    <div className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border ${diff > 0 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
                      <span>{diff > 0 ? 'Over by' : 'Short by'}</span>
                      <span className="tabular-nums">RM {fmt(Math.abs(diff))}</span>
                    </div>
                  )
                })()}
              </div>
            )}
          </div>

          {/* Payment method + sub-sections — hidden in split mode */}
          {!splitMode && (<>
          <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard size={13} className="text-[#9896A4]" />
              <span className="text-[#9896A4] text-xs font-semibold uppercase tracking-widest">Payment Method</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { key: 'cash', label: 'Cash', Icon: Banknote },
                  { key: 'credit_card', label: 'Card', Icon: CreditCard },
                  { key: 'qr_payment', label: 'QR', Icon: QrCode },
                  { key: 'mixed', label: 'Mixed', Icon: Layers },
                ] as const
              ).map(({ key, label, Icon }) => (
                <button
                  key={key}
                  onClick={() => setPayMethod(key)}
                  className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border text-sm font-medium transition-all ${
                    payMethod === key
                      ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/50 text-[#A78BFA]'
                      : 'bg-[#1A1A1E] border-[#2A2A30] text-[#9896A4] hover:text-[#F0EEF6] hover:border-[#3A3A42]'
                  }`}
                >
                  <Icon size={18} />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Card type sub-selector */}
          {payMethod === 'credit_card' && (
            <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4">
              <span className="text-[#9896A4] text-xs font-semibold uppercase tracking-widest block mb-3">Card Network</span>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: 'credit_card', label: 'Unspecified' },
                  { key: 'visa', label: 'Visa' },
                  { key: 'mastercard', label: 'Mastercard' },
                ] as const).map(({ key, label }) => (
                  <button
                    key={key}
                    onClick={() => setCardType(key)}
                    className={`py-2 rounded-xl border text-xs font-medium transition-all ${
                      cardType === key
                        ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/50 text-[#A78BFA]'
                        : 'bg-[#1A1A1E] border-[#2A2A30] text-[#9896A4] hover:text-[#F0EEF6] hover:border-[#3A3A42]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cash input */}
          {payMethod === 'cash' && (
            <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4 flex flex-col gap-3">
              <div>
                <label className="label">Cash Tendered (RM)</label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  placeholder={fmt(total)}
                  value={cashEntered}
                  onChange={e => setCashEntered(e.target.value)}
                  className="input text-lg font-semibold"
                />
              </div>
              {cashEntered !== '' && (
                <div className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium border ${
                  change >= 0
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                    : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                }`}>
                  <span>{change >= 0 ? 'Change' : 'Shortfall'}</span>
                  <span className="tabular-nums font-semibold">
                    RM {fmt(Math.abs(change))}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Mixed inputs */}
          {payMethod === 'mixed' && (
            <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-4 flex flex-col gap-3">
              <p className="text-[#5A5865] text-xs">Split the total across methods. Must sum to RM {fmt(total)}.</p>
              {(
                [
                  { key: 'cash', label: 'Cash (RM)' },
                  { key: 'card', label: 'Card (RM)' },
                  { key: 'qr', label: 'QR (RM)' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="label">{label}</label>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0.00"
                    value={mixedPayments[key]}
                    onChange={e => setMixedPayments(prev => ({ ...prev, [key]: e.target.value }))}
                    className="input tabular-nums"
                  />
                </div>
              ))}
              {/* Running sum indicator */}
              {(() => {
                const sum =
                  parseFloat(mixedPayments.cash || '0') +
                  parseFloat(mixedPayments.card || '0') +
                  parseFloat(mixedPayments.qr || '0')
                const diff = sum - total
                if (Math.abs(diff) < 0.001) return null
                return (
                  <div className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border ${
                    diff > 0
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                      : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                  }`}>
                    <span>{diff > 0 ? 'Over by' : 'Short by'}</span>
                    <span className="tabular-nums">RM {fmt(Math.abs(diff))}</span>
                  </div>
                )
              })()}
            </div>
          )}

          {/* QR placeholder */}
          {payMethod === 'qr_payment' && (
            <div className="bg-[#141417] border border-[#2A2A30] rounded-xl p-6 flex flex-col items-center gap-3">
              <div className="w-40 h-40 bg-[#1A1A1E] border-2 border-dashed border-[#3A3A42] rounded-xl flex flex-col items-center justify-center gap-2 text-[#5A5865]">
                <QrCode size={48} strokeWidth={1} />
                <span className="text-xs text-center leading-snug px-2">QR code appears here</span>
              </div>
              <p className="text-[#9896A4] text-sm font-medium">Scan DuitNow QR</p>
              <p className="text-[#5A5865] text-xs text-center">
                Present the code to the customer. Tap Collect Payment once confirmed.
              </p>
            </div>
          )}
          </>)}

          {/* Collect button */}
          <button
            onClick={handlePay}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-xl bg-[#8B5CF6] hover:bg-[#6D28D9] active:scale-[0.98] text-white font-semibold text-base transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <CheckCircle2 size={18} />
            )}
            {loading ? 'Processing…' : splitMode ? `Collect Split — RM ${fmt(total)}` : `Collect RM ${fmt(total)}`}
          </button>

          {/* Back link */}
          <button
            onClick={() => router.push(`/pos/order/${order.id}`)}
            className="flex items-center justify-center gap-1.5 text-sm text-[#5A5865] hover:text-[#9896A4] transition-colors py-1"
          >
            <ArrowLeft size={13} />
            Back to order
          </button>
        </div>
      </div>

      {/* Manager approval modal */}
      <Modal
        isOpen={approvalModal.open}
        onClose={() => setApprovalModal({ open: false, discount: null })}
        title="Manager Approval Required"
        size="sm"
      >
        <div className="flex flex-col gap-4">
          <p className="text-[#9896A4] text-sm leading-relaxed">
            <span className="text-[#F0EEF6] font-medium">{approvalModal.discount?.name}</span>{' '}
            requires manager approval. Enter a manager PIN to apply this discount.
          </p>
          <div>
            <label className="label">Manager PIN</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••"
              value={approvalPin}
              onChange={e => setApprovalPin(e.target.value)}
              className="input text-center text-xl tracking-[0.5em]"
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setApprovalModal({ open: false, discount: null })}
              className="flex-1 px-4 py-2 rounded-lg bg-[#1A1A1E] border border-[#2A2A30] text-[#9896A4] text-sm hover:text-[#F0EEF6] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApprovalSubmit}
              disabled={approvalLoading}
              className="flex-1 btn-primary text-sm py-2 flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <ChevronRight size={14} />
              {approvalLoading ? 'Verifying…' : 'Apply Discount'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </>
  )
}

// ─── Small helper component ───────────────────────────────────────────────────

function TotalRow({
  label,
  value,
  muted = false,
  accent,
}: {
  label: string
  value: string
  muted?: boolean
  accent?: string
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={`text-sm ${muted ? 'text-[#5A5865]' : 'text-[#9896A4]'}`}>{label}</span>
      <span className={`text-sm tabular-nums font-medium ${accent ?? (muted ? 'text-[#9896A4]' : 'text-[#F0EEF6]')}`}>
        {value}
      </span>
    </div>
  )
}
