import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { CONFIG } from '../config.js'
import { createServerApp } from '../index.js'
import { quotationStore } from '../repositories/quotationStore.js'

async function run() {
  const testDataDir = path.resolve(process.cwd(), 'server/data/test_billing_e2e')
  fs.rmSync(testDataDir, { recursive: true, force: true })
  fs.mkdirSync(testDataDir, { recursive: true })
  ;(CONFIG as { dataDir: string }).dataDir = testDataDir

  const { app } = await createServerApp()
  const server = app.listen(0, '127.0.0.1')
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address() as { port: number }
  const baseUrl = `http://127.0.0.1:${address.port}`

  try {
    // 1. Billing routes must require admin auth
    const unauth = await fetch(`${baseUrl}/api/admin/billing/stats`)
    assert.equal(unauth.status, 401)

    // Login as admin
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: CONFIG.adminEmail,
        password: CONFIG.adminPassword,
      }),
    })
    assert.equal(loginRes.status, 200)
    const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0]

    // 2. Verify default business settings & seeded catalogue
    const settingsRes = await fetch(`${baseUrl}/api/admin/settings`, {
      headers: { Cookie: cookie },
    })
    assert.equal(settingsRes.status, 200)
    const settingsJson = (await settingsRes.json()) as {
      settings: { businessName: string; owner: string }
    }
    assert.equal(settingsJson.settings.businessName, 'Nita Enterprises')
    assert.equal(settingsJson.settings.owner, 'Chandrakant Sonje')

    const catRes = await fetch(`${baseUrl}/api/admin/catalogue`, {
      headers: { Cookie: cookie },
    })
    assert.equal(catRes.status, 200)
    const catJson = (await catRes.json()) as { items: unknown[] }
    assert.ok(catJson.items.length >= 11)

    // 3. Create direct bill without any quotation (with decimal qty, % discount, optional tax, transport, additional, initial payment)
    const createRes = await fetch(`${baseUrl}/api/admin/billing`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        customerDetails: {
          name: 'Meera Joshi',
          mobile: '9820012345',
          email: 'meera@example.com',
          billingAddress: 'Syndicate, Kalyan West',
          serviceLocation: 'Gurukrupa Hall',
        },
        billDate: '2026-12-02',
        dueDate: '2026-12-10',
        orderReference: 'ORD-55',
        items: [
          {
            itemName: 'Sound System Rental',
            description: 'Main event speakers + mixer',
            quantity: 2,
            unit: 'Day',
            rate: 4000,
          },
          {
            itemName: 'House Wiring',
            description: 'Stage temporary power line',
            quantity: 1.5,
            unit: 'Job',
            rate: 2000,
          },
        ],
        discountType: 'percent',
        discountValue: 10,
        taxLabel: 'GST',
        taxPercent: 18,
        transportationCharges: 500,
        additionalCharges: 200,
        notes: 'Setup ready on time',
        terms: 'Subject to Kalyan jurisdiction',
        status: 'draft',
        initialPayment: {
          amount: 3000,
          paymentMethod: 'Cash',
          paymentDate: '2026-12-02',
          transactionReference: 'CASH-01',
        },
      }),
    })
    assert.equal(createRes.status, 201)
    const created = (await createRes.json()) as {
      bill: {
        billNumber: string
        subtotal: number
        discountAmount: number
        taxDetails: { taxAmount: number }
        grandTotal: number
        amountPaid: number
        balanceDue: number
        paymentStatus: string
        pdfAccessToken: string
      }
    }
    const b1 = created.bill
    assert.match(b1.billNumber, /^BILL-\d{4}-0001$/)
    assert.equal(b1.subtotal, 11000)
    assert.equal(b1.discountAmount, 1100)
    assert.equal(b1.taxDetails.taxAmount, 1782)
    assert.equal(b1.grandTotal, 12382)
    assert.equal(b1.amountPaid, 3000)
    assert.equal(b1.balanceDue, 9382)
    assert.equal(b1.paymentStatus, 'partially_paid')
    console.log(`Created bill ${b1.billNumber} Grand Total ₹${b1.grandTotal}`)

    // 4. Record remaining payment -> status automatically becomes 'paid'
    const payRes = await fetch(
      `${baseUrl}/api/admin/billing/${b1.billNumber}/payments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          amount: 9382,
          paymentMethod: 'UPI',
          paymentDate: '2026-12-02',
          transactionReference: 'UPI-998877',
        }),
      },
    )
    assert.equal(payRes.status, 201)
    const payJson = (await payRes.json()) as {
      bill: { amountPaid: number; balanceDue: number; paymentStatus: string }
      payments: unknown[]
      auditLogs: unknown[]
    }
    assert.equal(payJson.bill.amountPaid, 12382)
    assert.equal(payJson.bill.balanceDue, 0)
    assert.equal(payJson.bill.paymentStatus, 'paid')
    assert.equal(payJson.payments.length, 2)
    assert.ok(payJson.auditLogs.length >= 2)

    // 5. Finalize bill -> direct financial edit must be blocked with 409
    const finRes = await fetch(
      `${baseUrl}/api/admin/billing/${b1.billNumber}/finalize`,
      { method: 'POST', headers: { Cookie: cookie } },
    )
    assert.equal(finRes.status, 200)

    const editFinalizedRes = await fetch(
      `${baseUrl}/api/admin/billing/${b1.billNumber}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          customerDetails: {
            name: 'Meera Joshi',
            mobile: '9820012345',
            billingAddress: 'Syndicate, Kalyan West',
          },
          billDate: '2026-12-02',
          items: [{ itemName: 'Tamper', quantity: 1, unit: 'Job', rate: 100 }],
        }),
      },
    )
    assert.equal(editFinalizedRes.status, 409)

    // 6. Create revised draft -> sequential BILL-YYYY-0002 (never duplicates) & cancel it
    const revRes = await fetch(
      `${baseUrl}/api/admin/billing/${b1.billNumber}/revise`,
      { method: 'POST', headers: { Cookie: cookie } },
    )
    assert.equal(revRes.status, 201)
    const revJson = (await revRes.json()) as { bill: { billNumber: string; status: string } }
    assert.match(revJson.bill.billNumber, /^BILL-\d{4}-0002$/)
    assert.equal(revJson.bill.status, 'draft')

    const cancelRes = await fetch(
      `${baseUrl}/api/admin/billing/${revJson.bill.billNumber}/cancel`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ reason: 'Test void preservation' }),
      },
    )
    assert.equal(cancelRes.status, 200)
    const cancelJson = (await cancelRes.json()) as { bill: { status: string } }
    assert.equal(cancelJson.bill.status, 'cancelled')

    // 7. Original, Duplicate Copy, and Public Token PDFs all render valid PDFs
    for (const url of [
      `${baseUrl}/api/admin/billing/${b1.billNumber}/pdf`,
      `${baseUrl}/api/admin/billing/${b1.billNumber}/pdf?copy=duplicate`,
      `${baseUrl}/api/billing/pdf/${b1.pdfAccessToken}`,
    ]) {
      const pdfRes = await fetch(url, { headers: { Cookie: cookie } })
      assert.equal(pdfRes.status, 200)
      assert.equal(pdfRes.headers.get('content-type'), 'application/pdf')
      const buf = Buffer.from(await pdfRes.arrayBuffer())
      assert.equal(buf.subarray(0, 5).toString('utf8'), '%PDF-')
    }

    // 8. WhatsApp share message format matches specification
    const waRes = await fetch(
      `${baseUrl}/api/admin/billing/${b1.billNumber}/share-whatsapp`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({}),
      },
    )
    assert.equal(waRes.status, 200)
    const waJson = (await waRes.json()) as { whatsappUrl: string; message: string }
    assert.ok(waJson.whatsappUrl.startsWith('https://wa.me/919820012345'))
    assert.ok(waJson.message.includes('Hello Meera Joshi,'))
    assert.ok(waJson.message.includes(`Your bill number is ${b1.billNumber}.`))
    assert.ok(waJson.message.includes('Total Amount: ₹12,382.00'))
    assert.ok(waJson.message.includes('Amount Paid: ₹12,382.00'))
    assert.ok(waJson.message.includes('Balance Due: ₹0.00'))

    // 9. Stats check (cancelled bill preserved in total count, excluded from billed revenue)
    const statsRes = await fetch(`${baseUrl}/api/admin/billing/stats`, {
      headers: { Cookie: cookie },
    })
    const statsJson = (await statsRes.json()) as {
      stats: {
        totalBills: number
        paidBills: number
        totalBilledAmount: number
        amountReceived: number
        outstandingAmount: number
      }
    }
    assert.equal(statsJson.stats.totalBills, 2)
    assert.equal(statsJson.stats.paidBills, 1)
    assert.equal(statsJson.stats.totalBilledAmount, 12382)
    assert.equal(statsJson.stats.amountReceived, 12382)
    assert.equal(statsJson.stats.outstandingAmount, 0)

    console.log('ALL END-TO-END BILLING TESTS PASSED!')
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await quotationStore.close()
    fs.rmSync(testDataDir, { recursive: true, force: true })
  }
}

run().catch((err) => {
  console.error('Billing E2E test failed:', err)
  process.exit(1)
})
