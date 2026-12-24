import fs from 'node:fs'
import path from 'node:path'
import PDFDocument from 'pdfkit'
import { BUSINESS_CONSTANTS, CONFIG } from '../config.js'
import type { QuotationRecord } from '../types.js'

export function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export async function generateQuotationPdfBuffer(
  quotation: QuotationRecord,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      info: {
        Title: `${quotation.quotationNumber} - ${BUSINESS_CONSTANTS.name}`,
        Author: BUSINESS_CONSTANTS.name,
        Subject: `Quotation for ${quotation.customerDetails.fullName}`,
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

    const pageWidth = doc.page.width
    const margin = 40
    const contentWidth = pageWidth - margin * 2

    // Header Banner (Deep Black + Gold Accent)
    doc.rect(0, 0, pageWidth, 126).fill('#08090D')
    doc.rect(0, 126, pageWidth, 4).fill('#F5B82E')

    // Circular Logo
    if (fs.existsSync(CONFIG.logoPath)) {
      doc.save()
      doc.circle(margin + 36, 63, 36).clip()
      doc.image(CONFIG.logoPath, margin, 27, { width: 72, height: 72 })
      doc.restore()
      doc
        .circle(margin + 36, 63, 37)
        .lineWidth(1.5)
        .strokeColor('#F5B82E')
        .stroke()
    }

    // Business Info
    const headerTextX = margin + 88
    doc
      .fillColor('#FFFFFF')
      .font(fontBold)
      .fontSize(18)
      .text(BUSINESS_CONSTANTS.name.toUpperCase(), headerTextX, 24)

    doc
      .fillColor('#F5B82E')
      .font(fontBold)
      .fontSize(9.5)
      .text(BUSINESS_CONSTANTS.subtitle.toUpperCase(), headerTextX, 46)

    doc
      .fillColor('#B8BAC2')
      .font(fontRegular)
      .fontSize(8.5)
      .text(
        `Owner: ${BUSINESS_CONSTANTS.owner}  |  Phone: ${BUSINESS_CONSTANTS.phones.join(' / ')}`,
        headerTextX,
        62,
      )
      .text(`Email: ${BUSINESS_CONSTANTS.email}`, headerTextX, 75)
      .text(BUSINESS_CONSTANTS.address, headerTextX, 88, { width: 320 })

    // Quotation Title Badge (Top Right)
    doc
      .fillColor('#F5B82E')
      .font(fontBold)
      .fontSize(15)
      .text('QUOTATION', pageWidth - margin - 140, 26, {
        width: 140,
        align: 'right',
      })
    doc
      .fillColor('#FFFFFF')
      .font(fontBold)
      .fontSize(9.5)
      .text(quotation.quotationNumber, pageWidth - margin - 140, 48, {
        width: 140,
        align: 'right',
      })
    doc
      .fillColor('#B8BAC2')
      .font(fontRegular)
      .fontSize(8.5)
      .text(`Req ID: ${quotation.requestId}`, pageWidth - margin - 140, 64, {
        width: 140,
        align: 'right',
      })
      .text(`Issue: ${quotation.issueDate}`, pageWidth - margin - 140, 77, {
        width: 140,
        align: 'right',
      })
      .text(`Valid Till: ${quotation.validityDate}`, pageWidth - margin - 140, 90, {
        width: 140,
        align: 'right',
      })

    let y = 148

    // Customer & Service Info Boxes
    doc
      .roundedRect(margin, y, contentWidth, 88, 6)
      .fillAndStroke('#F9FAFB', '#E5E7EB')

    doc
      .fillColor('#B87932')
      .font(fontBold)
      .fontSize(8.5)
      .text('QUOTATION PREPARED FOR', margin + 14, y + 10)

    doc
      .fillColor('#111827')
      .font(fontBold)
      .fontSize(11)
      .text(quotation.customerDetails.fullName, margin + 14, y + 24)

    doc
      .fillColor('#374151')
      .font(fontRegular)
      .fontSize(9)
      .text(
        `Mobile: ${quotation.customerDetails.mobile}${
          quotation.customerDetails.whatsapp
            ? `  |  WhatsApp: ${quotation.customerDetails.whatsapp}`
            : ''
        }`,
        margin + 14,
        y + 40,
      )
      .text(
        `Address: ${quotation.customerDetails.address}`,
        margin + 14,
        y + 54,
        { width: contentWidth * 0.55 },
      )

    // Service Summary Right Side
    const rightBoxX = margin + contentWidth * 0.6
    doc
      .fillColor('#B87932')
      .font(fontBold)
      .fontSize(8.5)
      .text('SERVICE SUMMARY', rightBoxX, y + 10)

    doc
      .fillColor('#111827')
      .font(fontBold)
      .fontSize(9.5)
      .text(quotation.serviceDescription, rightBoxX, y + 25, {
        width: contentWidth * 0.36,
      })

    if (quotation.customerDetails.preferredDate) {
      doc
        .fillColor('#374151')
        .font(fontRegular)
        .fontSize(8.5)
        .text(
          `Preferred Date: ${quotation.customerDetails.preferredDate}`,
          rightBoxX,
          y + 56,
        )
    }

    y += 104

    // Table Header
    doc.rect(margin, y, contentWidth, 26).fill('#12141A')
    doc.fillColor('#F5B82E').font(fontBold).fontSize(8.5)

    const colNo = margin + 10
    const colItem = margin + 36
    const colQty = margin + 305
    const colRate = margin + 360
    const colAmt = margin + 435

    doc.text('#', colNo, y + 8)
    doc.text('EQUIPMENT / SERVICE / MATERIAL', colItem, y + 8)
    doc.text('QTY', colQty, y + 8, { width: 45, align: 'right' })
    doc.text('UNIT PRICE', colRate, y + 8, { width: 70, align: 'right' })
    doc.text('AMOUNT', colAmt, y + 8, { width: 70, align: 'right' })

    y += 26

    // Item Rows
    quotation.items.forEach((item, index) => {
      if (y > 680) {
        doc.addPage()
        y = 44
      }
      const rowHeight = item.description ? 32 : 24
      if (index % 2 === 1) {
        doc.rect(margin, y, contentWidth, rowHeight).fill('#F9FAFB')
      }
      doc
        .fillColor('#111827')
        .font(fontRegular)
        .fontSize(9)
        .text(String(index + 1), colNo, y + 7)
        .font(fontBold)
        .text(item.name, colItem, y + 7, { width: 260 })

      if (item.description) {
        doc
          .fillColor('#6B7280')
          .font(fontRegular)
          .fontSize(7.8)
          .text(item.description, colItem, y + 19, { width: 260 })
      }

      doc
        .fillColor('#111827')
        .font(fontRegular)
        .fontSize(9)
        .text(String(item.quantity), colQty, y + 7, { width: 45, align: 'right' })
        .text(formatINR(item.unitPrice), colRate, y + 7, { width: 70, align: 'right' })
        .font(fontBold)
        .text(formatINR(item.lineTotal), colAmt, y + 7, { width: 70, align: 'right' })

      y += rowHeight
      doc
        .moveTo(margin, y)
        .lineTo(margin + contentWidth, y)
        .lineWidth(0.5)
        .strokeColor('#E5E7EB')
        .stroke()
    })

    // Additional Charges Rows (only if > 0)
    const chargeRows: { label: string; amount: number }[] = [
      { label: 'Labour Charges', amount: quotation.labourCharges },
      { label: 'Transportation Charges', amount: quotation.transportationCharges },
      { label: 'Additional Charges', amount: quotation.additionalCharges },
    ].filter((c) => c.amount > 0)

    chargeRows.forEach((charge) => {
      doc
        .fillColor('#374151')
        .font(fontRegular)
        .fontSize(9)
        .text(charge.label, colItem, y + 6)
        .font(fontBold)
        .fillColor('#111827')
        .text(formatINR(charge.amount), colAmt, y + 6, { width: 70, align: 'right' })
      y += 22
      doc
        .moveTo(margin, y)
        .lineTo(margin + contentWidth, y)
        .lineWidth(0.5)
        .strokeColor('#E5E7EB')
        .stroke()
    })

    y += 14

    if (y > 620) {
      doc.addPage()
      y = 44
    }

    // Totals Summary Box (Right Aligned)
    const totalsX = margin + contentWidth - 225
    const totalsW = 225

    const summaryLines: { label: string; value: string; bold?: boolean; highlight?: boolean }[] = [
      { label: 'Subtotal', value: formatINR(quotation.subtotal) },
    ]
    if (quotation.discount > 0) {
      summaryLines.push({
        label: 'Discount',
        value: `- ${formatINR(quotation.discount)}`,
      })
    }
    if (quotation.taxAmount > 0) {
      const label = quotation.taxLabel
        ? `${quotation.taxLabel} (${quotation.taxPercent}%)`
        : `Tax (${quotation.taxPercent}%)`
      summaryLines.push({ label, value: formatINR(quotation.taxAmount) })
    }

    summaryLines.forEach((line) => {
      doc
        .fillColor('#374151')
        .font(fontRegular)
        .fontSize(9.5)
        .text(line.label, totalsX, y, { width: 120 })
        .fillColor('#111827')
        .font(fontBold)
        .text(line.value, totalsX + 120, y, { width: totalsW - 120, align: 'right' })
      y += 18
    })

    // Final Payable Highlight Bar
    y += 4
    doc.roundedRect(totalsX - 8, y, totalsW + 8, 30, 5).fill('#08090D')
    doc
      .fillColor('#F5B82E')
      .font(fontBold)
      .fontSize(10.5)
      .text('FINAL PAYABLE', totalsX + 4, y + 8, { width: 110 })
      .fillColor('#FFFFFF')
      .fontSize(11.5)
      .text(formatINR(quotation.finalTotal), totalsX + 110, y + 7, {
        width: totalsW - 114,
        align: 'right',
      })

    y += 38

    if (quotation.advancePayment > 0) {
      doc
        .fillColor('#374151')
        .font(fontRegular)
        .fontSize(9)
        .text('Advance Payment', totalsX, y, { width: 120 })
        .font(fontBold)
        .text(formatINR(quotation.advancePayment), totalsX + 120, y, {
          width: totalsW - 120,
          align: 'right',
        })
      y += 16
      doc
        .fillColor('#B87932')
        .font(fontBold)
        .fontSize(9.5)
        .text('Remaining Balance', totalsX, y, { width: 120 })
        .text(formatINR(quotation.remainingAmount), totalsX + 120, y, {
          width: totalsW - 120,
          align: 'right',
        })
      y += 20
    }

    // Terms & Notes (Left side or below)
    const footerStartY = Math.max(y + 10, 585)
    if (footerStartY > 710) {
      doc.addPage()
    }
    const blockY = footerStartY > 710 ? 48 : footerStartY

    if (quotation.terms || quotation.notes) {
      doc
        .fillColor('#B87932')
        .font(fontBold)
        .fontSize(8.5)
        .text('TERMS & CONDITIONS / NOTES', margin, blockY)

      let textY = blockY + 14
      if (quotation.terms) {
        doc
          .fillColor('#374151')
          .font(fontRegular)
          .fontSize(8.3)
          .text(quotation.terms, margin, textY, { width: 310 })
        textY += doc.heightOfString(quotation.terms, { width: 310 }) + 8
      }
      if (quotation.notes) {
        doc
          .fillColor('#4B5563')
          .font(fontRegular)
          .fontSize(8.3)
          .text(`Note: ${quotation.notes}`, margin, textY, { width: 310 })
      }
    }

    // Authorized Signature Block
    const sigX = margin + contentWidth - 175
    doc
      .moveTo(sigX, blockY + 62)
      .lineTo(margin + contentWidth, blockY + 62)
      .lineWidth(0.8)
      .strokeColor('#B87932')
      .stroke()

    doc
      .fillColor('#111827')
      .font(fontBold)
      .fontSize(9)
      .text(`For ${BUSINESS_CONSTANTS.name}`, sigX, blockY + 67, {
        width: 175,
        align: 'center',
      })
      .fillColor('#6B7280')
      .font(fontRegular)
      .fontSize(8)
      .text(`${BUSINESS_CONSTANTS.owner} (Authorized Signatory)`, sigX, blockY + 80, {
        width: 175,
        align: 'center',
      })

    doc.end()
  })
}
