import nitaLogoUrl from '@/assets/nita-logo.jpg'
import {
  numberToIndianRupeesWords,
  type BillCustomerSnapshot,
  type BillLifecycleStatus,
  type BillLineItem,
  type BillPaymentStatus,
  type BusinessSettingsRecord,
} from '@/services/billingApi'
import { formatINR } from '@/services/quotationApi'

export interface CashMemoPreviewProps {
  billNumber: string
  billDate: string
  dueDate?: string
  orderReference?: string
  customer: BillCustomerSnapshot
  items: BillLineItem[]
  subtotal: number
  discountType: 'fixed' | 'percent'
  discountValue: number
  discountAmount: number
  taxLabel?: string
  taxPercent?: number
  taxAmount: number
  transportationCharges: number
  additionalCharges: number
  grandTotal: number
  amountPaid: number
  balanceDue: number
  paymentStatus: BillPaymentStatus
  status: BillLifecycleStatus
  notes?: string
  terms?: string
  settings: BusinessSettingsRecord
  isDuplicateCopy?: boolean
}

export function CashMemoPreview({
  billNumber,
  billDate,
  dueDate,
  orderReference,
  customer,
  items,
  subtotal,
  discountType,
  discountValue,
  discountAmount,
  taxLabel,
  taxPercent = 0,
  taxAmount,
  transportationCharges,
  additionalCharges,
  grandTotal,
  amountPaid,
  balanceDue,
  paymentStatus,
  status,
  notes,
  terms,
  settings,
  isDuplicateCopy = false,
}: CashMemoPreviewProps) {
  const statusText =
    paymentStatus === 'paid'
      ? 'PAID'
      : paymentStatus === 'partially_paid'
        ? 'PARTIALLY PAID'
        : 'UNPAID'

  const minRows = Math.max(items.length, 6)
  const emptyFillerCount = Math.max(0, minRows - items.length)

  return (
    <div className="overflow-hidden rounded-xl border border-[#B87932]/50 bg-[#FCF9EC] text-gray-900 shadow-2xl print:rounded-none print:border-0 print:shadow-none">
      {/* Top Dark & Gold Strip */}
      <div className="h-1.5 w-full bg-[#08090D]" />
      <div className="h-1 w-full bg-[#B87932]" />

      <div className="p-4 sm:p-7 print:p-4">
        {/* Stamp Row */}
        <div className="relative flex items-start justify-between">
          <img
            src={nitaLogoUrl}
            alt="Nita Enterprises logo"
            className="h-14 w-14 rounded-full border-2 border-[#B87932] object-cover sm:h-16 sm:w-16"
          />

          <div className="flex-1 px-2 text-center">
            <p className="text-[11px] font-bold tracking-[0.22em] text-gray-800 uppercase">
              CASH-MEMO
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold leading-tight tracking-wide text-gray-950 uppercase sm:text-2xl">
              {settings.businessName.toUpperCase()} LIGHTING
              <span className="block">&amp; SOUND SYSTEM</span>
            </h2>
            <p className="mt-1 text-[11px] leading-snug text-gray-700">
              {settings.address}
            </p>
            <p className="text-[10.5px] font-medium text-gray-700">
              Ph: {settings.phones.join(' / ')} | Email: {settings.email}
            </p>
          </div>

          <div className="w-16 text-right sm:w-28">
            {status === 'cancelled' ? (
              <span className="inline-block rounded bg-red-600 px-2 py-1 text-[10px] font-bold tracking-wider text-white">
                VOID / CANCELLED
              </span>
            ) : isDuplicateCopy ? (
              <span className="inline-block rounded border border-[#B87932] px-2 py-1 text-[10px] font-bold tracking-wider text-[#8C581A]">
                DUPLICATE COPY
              </span>
            ) : status === 'draft' ? (
              <span className="inline-block rounded border border-gray-500 px-2 py-0.5 text-[10px] font-bold text-gray-700">
                DRAFT
              </span>
            ) : null}
          </div>
        </div>

        {/* Cash-Memo No. & Date Row */}
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-gray-900 pt-2.5 text-xs sm:text-sm">
          <div className="flex items-baseline gap-2">
            <span className="font-bold text-gray-900">Cash-Memo / Bill No.:</span>
            <span className="font-mono text-base font-extrabold text-gray-950">
              {billNumber || 'AUTO'}
            </span>
          </div>
          <div className="text-right font-semibold text-gray-900">
            Date: <span className="font-bold">{billDate || '—'}</span>
          </div>
        </div>

        {/* Order Ref / Due Date / Payment Status */}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-700">
          <div className="flex flex-wrap gap-3">
            {orderReference && <span>Order / Ref: {orderReference}</span>}
            {dueDate && <span>Due Date: {dueDate}</span>}
          </div>
          <span
            className={`font-bold ${
              paymentStatus === 'paid'
                ? 'text-emerald-700'
                : paymentStatus === 'partially_paid'
                  ? 'text-amber-700'
                  : 'text-red-700'
            }`}
          >
            Status: {statusText}
          </span>
        </div>

        {/* Customer Box */}
        <div className="mt-2.5 border border-gray-900 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p>
              <span className="font-bold">To / Customer:</span>{' '}
              <span className="text-sm font-bold text-gray-950">
                {customer.name || '—'}
              </span>
            </p>
            <p>
              <span className="font-bold">Mobile:</span> {customer.mobile || '—'}
            </p>
          </div>
          <p className="mt-0.5 text-[11px] text-gray-800">
            <span className="font-semibold">Billing Address:</span>{' '}
            {customer.billingAddress || '—'}
            {customer.serviceLocation
              ? ` | Site: ${customer.serviceLocation}`
              : ''}
          </p>
        </div>

        {/* Signature Bordered Cash-Memo Item Table */}
        <div className="mt-3 border border-gray-900">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-gray-900 bg-[#F3ECD6] text-gray-950">
                <th className="w-10 border-r border-gray-900 py-1.5 text-center font-bold">
                  No.
                </th>
                <th className="border-r border-gray-900 px-2.5 py-1.5 text-left font-bold">
                  DESCRIPTION
                </th>
                <th className="w-20 border-r border-gray-900 py-1.5 text-center font-bold">
                  QTY.
                </th>
                <th className="w-24 border-r border-gray-900 px-2 py-1.5 text-right font-bold">
                  RATE
                </th>
                <th className="w-28 px-2 py-1.5 text-right font-bold">
                  AMOUNT
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr
                  key={idx}
                  className="border-b border-gray-300 align-top"
                >
                  <td className="border-r border-gray-900 py-1.5 text-center font-medium">
                    {idx + 1}
                  </td>
                  <td className="border-r border-gray-900 px-2.5 py-1.5">
                    <span className="font-bold text-gray-950">
                      {item.itemName || 'Item'}
                    </span>
                    {item.description && (
                      <span className="block text-[10.5px] text-gray-700">
                        {item.description}
                      </span>
                    )}
                  </td>
                  <td className="border-r border-gray-900 py-1.5 text-center">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="border-r border-gray-900 px-2 py-1.5 text-right">
                    {formatINR(item.rate)}
                  </td>
                  <td className="px-2 py-1.5 text-right font-bold text-gray-950">
                    {formatINR(item.amount)}
                  </td>
                </tr>
              ))}

              {/* Classic open vertical lines matching physical Cash-Memo pad */}
              {Array.from({ length: emptyFillerCount }).map((_, idx) => (
                <tr key={`pad-${idx}`} className="h-6">
                  <td className="border-r border-gray-900">&nbsp;</td>
                  <td className="border-r border-gray-900">&nbsp;</td>
                  <td className="border-r border-gray-900">&nbsp;</td>
                  <td className="border-r border-gray-900">&nbsp;</td>
                  <td>&nbsp;</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Bottom Totals Section Inside Bordered Box */}
          <div className="border-t border-gray-900 bg-[#FAF5E4] px-3 py-2 text-xs">
            <div className="ml-auto max-w-xs space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold">{formatINR(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-800">
                  <span>
                    Discount
                    {discountType === 'percent' ? ` (${discountValue}%)` : ''}
                  </span>
                  <span className="font-semibold">
                    - {formatINR(discountAmount)}
                  </span>
                </div>
              )}
              {taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>
                    {taxLabel || 'Tax'} ({taxPercent}%)
                  </span>
                  <span className="font-semibold">{formatINR(taxAmount)}</span>
                </div>
              )}
              {transportationCharges > 0 && (
                <div className="flex justify-between">
                  <span>Transportation Charges</span>
                  <span className="font-semibold">
                    {formatINR(transportationCharges)}
                  </span>
                </div>
              )}
              {additionalCharges > 0 && (
                <div className="flex justify-between">
                  <span>Additional Charges</span>
                  <span className="font-semibold">
                    {formatINR(additionalCharges)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-gray-900 pt-1 text-sm font-extrabold text-gray-950">
                <span>GRAND TOTAL</span>
                <span>{formatINR(grandTotal)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Amount Paid</span>
                <span className="font-semibold">{formatINR(amountPaid)}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-gray-950">
                <span>Balance Due</span>
                <span>{formatINR(balanceDue)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Exact Reference Footer */}
        <div className="mt-3 text-xs">
          <div className="flex items-baseline gap-2 border-b border-gray-800 pb-1">
            <span className="shrink-0 font-bold text-gray-900">In words Rs.</span>
            <span className="font-medium text-gray-950">
              {numberToIndianRupeesWords(grandTotal)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xs space-y-1 text-[10.5px] text-gray-700">
              {notes && (
                <p>
                  <strong className="text-gray-900">Notes:</strong> {notes}
                </p>
              )}
              {terms && (
                <p>
                  <strong className="text-gray-900">Terms:</strong> {terms}
                </p>
              )}
            </div>

            <div className="ml-auto text-right">
              <p className="text-[11px] font-bold tracking-wide text-gray-950 uppercase">
                FOR {settings.businessName.toUpperCase()} LIGHTING &amp; SOUND SYSTEM
              </p>
              <div className="mt-8 border-t border-gray-800 pt-1 text-center">
                <p className="text-[11px] font-bold text-gray-950">PROPRIETOR</p>
                <p className="text-[10px] text-gray-700">{settings.owner}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
