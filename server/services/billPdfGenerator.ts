import fs from 'node:fs'
import path from 'node:path'
import PDFDocument from 'pdfkit'
import { CONFIG } from '../config.js'
import type { BillRecord, BusinessSettingsRecord } from '../billingTypes.js'
import { numberToIndianRupeesWords } from './numberToWords.js'
import { formatINR } from './pdfGenerator.js'

export interface BillPdfOptions {
  isDuplicateCopy?: boolean
}

export async function generateBillPdfBuffer(
  bill: BillRecord,
  settings: BusinessSettingsRecord,
  options: BillPdfOptions = {},
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 36,
      info: {
        Title: `${bill.billNumber} - ${settings.businessName}`,
        Author: settings.businessName,
        Subject: `Cash-Memo / Bill for ${bill.customerDetailsSnapshot.name}`,
      },
    })

    const chunks: Buffer[] = []
    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    const regularFontPath = path.join(CONFIG.fontsDir, 'segoeui.ttf')
    const boldFontPath = path.join(CONFIG.fontsDir, 'segoeuib.ttf')
    const hasCustomFont =
      fs.existsSync(regularFontPath) && fs.existsSync(boldFontPath)
    if (hasCustomFont) {
      doc.registerFont('Body', regularFontPath)
      doc.registerFont('BodyBold', boldFontPath)
    }
    const fontRegular = hasCustomFont ? 'Body' : 'Helvetica'
    const fontBold = hasCustomFont ? 'BodyBold' : 'Helvetica-Bold'

    const pageW = doc.page.width
    const pageH = doc.page.height
    const margin = 36
    const contentW = pageW - margin * 2

    // Column geometry matching reference Cash-Memo:
    // No. | DESCRIPTION | QTY. | RATE | AMOUNT
    const colNoW = 36
    const colQtyW = 54
    const colRateW = 82
    const colAmtW = 92
    const colDescW = contentW - colNoW - colQtyW - colRateW - colAmtW

    const xNo = margin
    const xDesc = xNo + colNoW
    const xQty = xDesc + colDescW
    const xRate = xQty + colQtyW
    const xAmt = xRate + colRateW
    const xRight = margin + contentW

    const drawHeader = (isContinuation = false) => {
      // Subtle warm print-friendly border framing
      doc
        .rect(0, 0, pageW, 6)
        .fill('#08090D')
      doc
        .rect(0, 6, pageW, 2.5)
        .fill('#B87932')

      // Stamp for Duplicate Copy or Cancelled VOID
      if (bill.status === 'cancelled') {
        doc
          .save()
          .roundedRect(xRight - 115, 16, 115, 20, 3)
          .fill('#DC2626')
          .fillColor('#FFFFFF')
          .font(fontBold)
          .fontSize(9)
          .text('VOID / CANCELLED', xRight - 115, 21, { width: 115, align: 'center' })
          .restore()
      } else if (options.isDuplicateCopy) {
        doc
          .save()
          .roundedRect(xRight - 115, 16, 115, 20, 3)
          .lineWidth(1)
          .strokeColor('#B87932')
          .stroke()
          .fillColor('#B87932')
          .font(fontBold)
          .fontSize(8.5)
          .text('DUPLICATE COPY', xRight - 115, 21, { width: 115, align: 'center' })
          .restore()
      }

      // Circular Logo (top-left)
      if (fs.existsSync(CONFIG.logoPath)) {
        doc.save()
        doc.circle(margin + 28, 48, 28).clip()
        doc.image(CONFIG.logoPath, margin, 20, { width: 56, height: 56 })
        doc.restore()
        doc
          .circle(margin + 28, 48, 28.5)
          .lineWidth(1.2)
          .strokeColor('#B87932')
          .stroke()
      }

      // Exact Reference Header Structure: CASH-MEMO centered on top
      doc
        .fillColor('#111827')
        .font(fontBold)
        .fontSize(9.5)
        .text('CASH-MEMO', margin, 18, { width: contentW, align: 'center' })

      // Bold Two-Line Business Title matching reference
      const titleLine1 = `${settings.businessName.toUpperCase()} LIGHTING`
      const titleLine2 = '& SOUND SYSTEM'
      doc
        .fillColor('#08090D')
        .font(fontBold)
        .fontSize(17)
        .text(titleLine1, margin + 52, 30, { width: contentW - 104, align: 'center' })
        .text(titleLine2, margin + 52, 50, { width: contentW - 104, align: 'center' })

      // Centered Address & Contact below title
      doc
        .fillColor('#374151')
        .font(fontRegular)
        .fontSize(8.2)
        .text(settings.address, margin + 40, 72, {
          width: contentW - 80,
          align: 'center',
        })
        .text(
          `Ph: ${settings.phones.join(' / ')}  |  Email: ${settings.email}`,
          margin + 40,
          84,
          { width: contentW - 80, align: 'center' },
        )

      if (isContinuation) {
        doc
          .fillColor('#111827')
          .font(fontBold)
          .fontSize(9)
          .text(
            `Cash-Memo / Bill No.: ${bill.billNumber} (Continued)    Date: ${bill.billDate}`,
            margin,
            106,
          )
        return 126
      }

      // Cash-Memo No. & Date Row (matching reference)
      let y = 104
      doc
        .moveTo(margin, y)
        .lineTo(xRight, y)
        .lineWidth(0.8)
        .strokeColor('#111827')
        .stroke()

      y += 7
      doc
        .fillColor('#111827')
        .font(fontBold)
        .fontSize(9.5)
        .text('Cash-Memo / Bill No.:', margin, y)
      doc
        .fontSize(12.5)
        .fillColor('#08090D')
        .text(bill.billNumber, margin + 115, y - 2)

      doc
        .font(fontBold)
        .fontSize(9)
        .fillColor('#111827')
        .text(`Date: ${bill.billDate}`, xRight - 190, y, {
          width: 190,
          align: 'right',
        })

      y += 20

      // Secondary Meta Row (Due Date / Order Ref / Payment Status)
      const metaLeft = [
        bill.orderReference ? `Order / Ref: ${bill.orderReference}` : '',
        bill.dueDate ? `Due Date: ${bill.dueDate}` : '',
      ]
        .filter(Boolean)
        .join('   |   ')

      const payStatusLabel =
        bill.paymentStatus === 'paid'
          ? 'PAID'
          : bill.paymentStatus === 'partially_paid'
            ? 'PARTIALLY PAID'
            : 'UNPAID'

      doc
        .fillColor('#4B5563')
        .font(fontRegular)
        .fontSize(8.2)
        .text(metaLeft || ' ', margin, y)
        .font(fontBold)
        .fillColor(
          bill.paymentStatus === 'paid'
            ? '#059669'
            : bill.paymentStatus === 'partially_paid'
              ? '#B87932'
              : '#DC2626',
        )
        .text(`Status: ${payStatusLabel}`, xRight - 160, y, {
          width: 160,
          align: 'right',
        })

      y += 15

      // Customer Details Box
      const cust = bill.customerDetailsSnapshot
      doc
        .rect(margin, y, contentW, 46)
        .lineWidth(0.8)
        .strokeColor('#111827')
        .stroke()

      doc
        .fillColor('#111827')
        .font(fontBold)
        .fontSize(8.5)
        .text('To / Customer:', margin + 8, y + 6)
        .font(fontBold)
        .fontSize(9.5)
        .text(cust.name, margin + 78, y + 5, { width: 230 })

      doc
        .font(fontBold)
        .fontSize(8.5)
        .text(`Mobile: ${cust.mobile}`, xRight - 175, y + 6, {
          width: 167,
          align: 'right',
        })

      doc
        .fillColor('#374151')
        .font(fontRegular)
        .fontSize(8.2)
        .text(
          `Billing Address: ${cust.billingAddress}${
            cust.serviceLocation ? `  |  Site: ${cust.serviceLocation}` : ''
          }`,
          margin + 8,
          y + 22,
          { width: contentW - 16 },
        )

      return y + 54
    }

    const drawTableHeader = (y: number) => {
      doc
        .rect(margin, y, contentW, 24)
        .fillAndStroke('#F6F2E4', '#111827')

      doc.fillColor('#111827').font(fontBold).fontSize(9)
      doc.text('No.', xNo, y + 7, { width: colNoW, align: 'center' })
      doc.text('DESCRIPTION', xDesc + 8, y + 7, { width: colDescW - 16 })
      doc.text('QTY.', xQty, y + 7, { width: colQtyW, align: 'center' })
      doc.text('RATE', xRate, y + 7, { width: colRateW - 6, align: 'right' })
      doc.text('AMOUNT', xAmt, y + 7, { width: colAmtW - 6, align: 'right' })

      // Column vertical dividers inside header
      ;[xDesc, xQty, xRate, xAmt].forEach((x) => {
        doc
          .moveTo(x, y)
          .lineTo(x, y + 24)
          .lineWidth(0.9)
          .strokeColor('#111827')
          .stroke()
      })

      return y + 24
    }

    const drawVerticalGridLines = (topY: number, bottomY: number) => {
      doc
        .rect(margin, topY, contentW, bottomY - topY)
        .lineWidth(1.1)
        .strokeColor('#111827')
        .stroke()
      ;[xDesc, xQty, xRate, xAmt].forEach((x) => {
        doc
          .moveTo(x, topY)
          .lineTo(x, bottomY)
          .lineWidth(0.85)
          .strokeColor('#111827')
          .stroke()
      })
    }

    let y = drawHeader(false)
    let tableBodyStartY = drawTableHeader(y)
    y = tableBodyStartY

    const pageMaxTableBottom = pageH - 210

    bill.items.forEach((item, index) => {
      const descText = item.description
        ? `${item.itemName}\n${item.description}`
        : item.itemName
      doc.font(fontRegular).fontSize(8.8)
      const textHeight = doc.heightOfString(descText, { width: colDescW - 16 })
      const rowHeight = Math.max(22, textHeight + 10)

      if (y + rowHeight > pageMaxTableBottom) {
        drawVerticalGridLines(tableBodyStartY, y)
        doc.addPage()
        y = drawHeader(true)
        tableBodyStartY = drawTableHeader(y)
        y = tableBodyStartY
      }

      doc
        .fillColor('#111827')
        .font(fontRegular)
        .fontSize(8.8)
        .text(String(index + 1), xNo, y + 6, { width: colNoW, align: 'center' })

      doc
        .font(fontBold)
        .fontSize(9)
        .text(item.itemName, xDesc + 8, y + 5, { width: colDescW - 16 })

      if (item.description) {
        doc
          .fillColor('#4B5563')
          .font(fontRegular)
          .fontSize(7.8)
          .text(item.description, xDesc + 8, y + 17, { width: colDescW - 16 })
      }

      doc
        .fillColor('#111827')
        .font(fontRegular)
        .fontSize(8.8)
        .text(`${item.quantity} ${item.unit}`, xQty, y + 6, {
          width: colQtyW,
          align: 'center',
        })
        .text(formatINR(item.rate), xRate, y + 6, {
          width: colRateW - 6,
          align: 'right',
        })
        .font(fontBold)
        .text(formatINR(item.amount), xAmt, y + 6, {
          width: colAmtW - 6,
          align: 'right',
        })

      y += rowHeight
      doc
        .moveTo(margin, y)
        .lineTo(xRight, y)
        .lineWidth(0.35)
        .strokeColor('#D1D5DB')
        .stroke()
    })

    // Ensure classic full-height Cash-Memo open grid padding down to totals bar
    const summaryRows: { label: string; value: string; bold?: boolean }[] = [
      { label: 'Subtotal', value: formatINR(bill.subtotal) },
    ]
    if (bill.discountAmount > 0) {
      const discTag =
        bill.discountType === 'percent'
          ? `Discount (${bill.discountValue}%)`
          : 'Discount'
      summaryRows.push({
        label: discTag,
        value: `- ${formatINR(bill.discountAmount)}`,
      })
    }
    if (bill.taxDetails.taxAmount > 0) {
      summaryRows.push({
        label: `${bill.taxDetails.taxLabel || 'Tax'} (${bill.taxDetails.taxPercent}%)`,
        value: formatINR(bill.taxDetails.taxAmount),
      })
    }
    if (bill.transportationCharges > 0) {
      summaryRows.push({
        label: 'Transportation Charges',
        value: formatINR(bill.transportationCharges),
      })
    }
    if (bill.additionalCharges > 0) {
      summaryRows.push({
        label: 'Additional Charges',
        value: formatINR(bill.additionalCharges),
      })
    }
    summaryRows.push({
      label: 'GRAND TOTAL',
      value: formatINR(bill.grandTotal),
      bold: true,
    })
    summaryRows.push({
      label: 'Amount Paid',
      value: formatINR(bill.amountPaid),
    })
    summaryRows.push({
      label: 'Balance Due',
      value: formatINR(bill.balanceDue),
      bold: true,
    })

    const summaryHeight = summaryRows.length * 17 + 10
    const footerHeight = 110
    const targetTotalsTop = pageH - margin - footerHeight - summaryHeight

    if (y > targetTotalsTop) {
      drawVerticalGridLines(tableBodyStartY, y)
      doc.addPage()
      y = drawHeader(true)
      tableBodyStartY = drawTableHeader(y)
      y = tableBodyStartY
    }

    const finalGridBottom = Math.max(y + 18, pageH - margin - footerHeight - summaryHeight)
    drawVerticalGridLines(tableBodyStartY, finalGridBottom)

    // Bottom Total Section Box attached seamlessly below grid (matching reference bottom bar)
    doc
      .rect(margin, finalGridBottom, contentW, summaryHeight)
      .lineWidth(1.1)
      .strokeColor('#111827')
      .stroke()

    let sy = finalGridBottom + 5
    summaryRows.forEach((row) => {
      if (row.label === 'GRAND TOTAL') {
        doc.rect(xRate - 45, sy - 2, colRateW + colAmtW + 45, 18).fill('#F6F2E4')
      }
      doc
        .fillColor('#111827')
        .font(row.bold ? fontBold : fontRegular)
        .fontSize(row.bold ? 9.5 : 8.5)
        .text(row.label, xDesc + 8, sy + 1, {
          width: colDescW + colQtyW + colRateW - 14,
          align: 'right',
        })
        .text(row.value, xAmt, sy + 1, {
          width: colAmtW - 6,
          align: 'right',
        })
      sy += 17
    })

    // Exact Reference Footer: "In words Rs. ____" + "FOR NITA ENTERPRISES LIGHTING & SOUND SYSTEM" + "PROPRIETOR"
    let fy = finalGridBottom + summaryHeight + 12

    const amountWords = numberToIndianRupeesWords(bill.grandTotal)
    doc
      .fillColor('#111827')
      .font(fontBold)
      .fontSize(8.8)
      .text('In words Rs.', margin, fy)
      .font(fontRegular)
      .text(amountWords, margin + 62, fy, { width: contentW - 65 })

    doc
      .moveTo(margin + 60, fy + 13)
      .lineTo(xRight, fy + 13)
      .lineWidth(0.7)
      .strokeColor('#111827')
      .stroke()

    fy += 20

    if (bill.notes || bill.terms) {
      const noteText = [
        bill.notes ? `Notes: ${bill.notes}` : '',
        bill.terms ? `Terms: ${bill.terms}` : '',
      ]
        .filter(Boolean)
        .join('  |  ')
      doc
        .fillColor('#4B5563')
        .font(fontRegular)
        .fontSize(7.6)
        .text(noteText, margin, fy, { width: 295 })
    }

    doc
      .fillColor('#111827')
      .font(fontBold)
      .fontSize(9.5)
      .text(
        `FOR ${settings.businessName.toUpperCase()} LIGHTING & SOUND SYSTEM`,
        xRight - 270,
        fy + 4,
        { width: 270, align: 'right' },
      )

    doc
      .fillColor('#111827')
      .font(fontBold)
      .fontSize(9.5)
      .text('PROPRIETOR', xRight - 140, fy + 46, { width: 140, align: 'center' })
      .font(fontRegular)
      .fontSize(7.8)
      .fillColor('#4B5563')
      .text(settings.owner, xRight - 140, fy + 59, { width: 140, align: 'center' })

    doc.end()
  })
}
