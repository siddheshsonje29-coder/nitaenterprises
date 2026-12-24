import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { CONFIG } from '../config.js'
import { createServerApp } from '../index.js'
import { quotationStore } from '../repositories/quotationStore.js'

async function run() {
  // Isolate test database file so production data stays clean
  const testDataDir = path.resolve(process.cwd(), 'server/data/test_e2e')
  fs.rmSync(testDataDir, { recursive: true, force: true })
  fs.mkdirSync(testDataDir, { recursive: true })
  ;(CONFIG as { dataDir: string }).dataDir = testDataDir

  const { app, storageMode } = await createServerApp()
  console.log(`Initialized test server (${storageMode})`)

  const server = app.listen(0, '127.0.0.1')
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address() as { port: number }
  const baseUrl = `http://127.0.0.1:${address.port}`

  try {
    // 1. Admin endpoints must reject unauthenticated requests
    const unauthStats = await fetch(`${baseUrl}/api/admin/stats`)
    assert.equal(unauthStats.status, 401, 'Admin stats must require auth')

    // 2. Reject invalid / unconfirmed request submission
    const badSubmit = await fetch(`${baseUrl}/api/quotations/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceId: 'sound-rental',
        confirmed: false,
        customer: { fullName: 'Test', mobile: '999', address: 'Kalyan' },
      }),
    })
    assert.equal(badSubmit.status, 400, 'Unconfirmed request must fail')

    // 3. Submit valid quotation request
    const validSubmit = await fetch(`${baseUrl}/api/quotations/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceId: 'sound-rental',
        confirmed: true,
        requirements: {
          eventType: 'Wedding Reception',
          venueType: 'Indoor',
          expectedAudience: '200 guests',
          location: 'Syndicate, Kalyan West',
        },
        customer: {
          fullName: 'Aarav Kulkarni',
          mobile: '9876543210',
          whatsapp: '9876543210',
          email: '',
          address: 'Syndicate, Kalyan (West)',
          preferredDate: '2026-12-20',
          message: 'Evening event setup',
        },
      }),
    })
    assert.equal(validSubmit.status, 201, 'Valid request must save with 201')
    const submitJson = (await validSubmit.json()) as {
      requestId: string
      status: string
    }
    assert.match(submitJson.requestId, /^NITA-\d{4}-\d{4}$/)
    assert.equal(submitJson.status, 'new')
    console.log(`Created request: ${submitJson.requestId}`)

    // 4. Reject wrong admin password
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: CONFIG.adminEmail,
        password: 'wrong-password',
      }),
    })
    assert.equal(badLogin.status, 401)

    // 5. Admin login succeeds and issues HttpOnly cookie
    const goodLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: CONFIG.adminEmail,
        password: CONFIG.adminPassword,
      }),
    })
    assert.equal(goodLogin.status, 200)
    const setCookie = goodLogin.headers.get('set-cookie') || ''
    const cookieHeader = setCookie.split(';')[0]
    assert.ok(cookieHeader.includes('nita_admin_token='))

    // 6. Admin reads stats & request detail
    const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: cookieHeader },
    })
    assert.equal(statsRes.status, 200)
    const statsJson = (await statsRes.json()) as {
      stats: { total: number; new: number }
    }
    assert.equal(statsJson.stats.total, 1)
    assert.equal(statsJson.stats.new, 1)

    // 7. Admin saves itemized quotation & checks exact formula:
    // Items = (2 * 3500) + (1 * 1500) = 8500
    // + Labour 1000 + Transport 500 + Additional 0 = Subtotal 10000
    // - Discount 500 = 9500
    // + Tax 0% = Final Total 9500
    const editorRes = await fetch(
      `${baseUrl}/api/admin/quotations/${submitJson.requestId}/editor`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
        },
        body: JSON.stringify({
          serviceDescription: 'Wedding Reception Sound System Package',
          items: [
            { name: 'Main PA Speakers', quantity: 2, unitPrice: 3500 },
            { name: 'Wireless Microphones Set', quantity: 1, unitPrice: 1500 },
          ],
          labourCharges: 1000,
          transportationCharges: 500,
          additionalCharges: 0,
          discount: 500,
          taxLabel: '',
          taxPercent: 0,
          advancePayment: 2500,
          validityDate: '2026-12-25',
          terms: 'Setup 2 hours before event.',
          notes: 'Confirm stage power point.',
        }),
      },
    )
    assert.equal(editorRes.status, 200)
    const editorJson = (await editorRes.json()) as {
      quotation: {
        quotationNumber: string
        subtotal: number
        finalTotal: number
        remainingAmount: number
        pdfAccessToken: string
      }
      request: { status: string }
    }
    assert.equal(editorJson.quotation.subtotal, 10000)
    assert.equal(editorJson.quotation.finalTotal, 9500)
    assert.equal(editorJson.quotation.remainingAmount, 7000)
    assert.equal(editorJson.request.status, 'quotation_prepared')
    console.log(
      `Prepared quotation: ${editorJson.quotation.quotationNumber} (Total ₹${editorJson.quotation.finalTotal})`,
    )

    // 8. Admin downloads generated PDF
    const adminPdfRes = await fetch(
      `${baseUrl}/api/admin/quotations/${submitJson.requestId}/pdf`,
      { headers: { Cookie: cookieHeader } },
    )
    assert.equal(adminPdfRes.status, 200)
    assert.equal(adminPdfRes.headers.get('content-type'), 'application/pdf')
    const pdfBuf = Buffer.from(await adminPdfRes.arrayBuffer())
    assert.equal(pdfBuf.subarray(0, 5).toString('utf8'), '%PDF-')
    assert.ok(pdfBuf.length > 5000, 'PDF should contain logo and styled content')

    // 9. Admin generates WhatsApp quotation link with PDF link
    const waRes = await fetch(
      `${baseUrl}/api/admin/quotations/${submitJson.requestId}/send-whatsapp`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: cookieHeader,
        },
        body: JSON.stringify({ markAsSent: true }),
      },
    )
    assert.equal(waRes.status, 200)
    const waJson = (await waRes.json()) as {
      whatsappUrl: string
      pdfUrl: string
      message: string
      request: { status: string }
    }
    assert.ok(waJson.whatsappUrl.startsWith('https://wa.me/919876543210'))
    assert.ok(waJson.message.includes(editorJson.quotation.quotationNumber))
    assert.ok(waJson.message.includes('9,500.00'))
    assert.equal(waJson.request.status, 'quotation_sent')

    // 10. Public secure PDF token download works & invalid token returns 404
    const publicPdfRes = await fetch(
      `${baseUrl}/api/quotations/pdf/${editorJson.quotation.pdfAccessToken}`,
    )
    assert.equal(publicPdfRes.status, 200)
    const badPdfRes = await fetch(`${baseUrl}/api/quotations/pdf/invalid-token`)
    assert.equal(badPdfRes.status, 404)

    // 11. Customer tracking rejects wrong mobile & allows matching mobile
    const wrongTrack = await fetch(`${baseUrl}/api/quotations/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: submitJson.requestId, mobile: '9999999999' }),
    })
    assert.equal(wrongTrack.status, 404)

    const goodTrack = await fetch(`${baseUrl}/api/quotations/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: submitJson.requestId, mobile: '9876543210' }),
    })
    assert.equal(goodTrack.status, 200)
    const trackJson = (await goodTrack.json()) as {
      request: { status: string }
      quotation: { quotationNumber: string; finalTotal: number } | null
    }
    assert.equal(trackJson.request.status, 'quotation_sent')
    assert.equal(trackJson.quotation?.finalTotal, 9500)

    // 12. Customer accepts quotation
    const acceptRes = await fetch(`${baseUrl}/api/quotations/track/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: submitJson.requestId,
        mobile: '9876543210',
        decision: 'accepted',
      }),
    })
    assert.equal(acceptRes.status, 200)
    const acceptJson = (await acceptRes.json()) as { status: string }
    assert.equal(acceptJson.status, 'accepted')

    console.log('ALL END-TO-END QUOTATION TESTS PASSED!')
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
    await quotationStore.close()
    fs.rmSync(testDataDir, { recursive: true, force: true })
  }
}

run().catch((err) => {
  console.error('E2E test failed:', err)
  process.exit(1)
})
