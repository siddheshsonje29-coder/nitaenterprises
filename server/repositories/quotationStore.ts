import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { CONFIG } from '../config.js'
import {
  CounterModel,
  QuotationModel,
  QuotationRequestModel,
  UserModel,
} from '../models/mongooseModels.js'
import type {
  AdminUserRecord,
  CustomerDetails,
  DashboardStats,
  QuotationLineItem,
  QuotationRecord,
  QuotationRequestRecord,
  QuotationRequestStatus,
  SentLogEntry,
  ServiceId,
  UploadedAttachment,
} from '../types.js'

export function normalizeMobile(input: string): string {
  const digits = input.replace(/\D/g, '')
  return digits.length > 10 ? digits.slice(-10) : digits
}

export function roundCurrency(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100
}

export interface UpsertQuotationInput {
  requestId: string
  serviceDescription: string
  items: { name: string; description?: string; quantity: number; unitPrice: number }[]
  labourCharges: number
  transportationCharges: number
  additionalCharges: number
  discount: number
  taxLabel?: string
  taxPercent?: number
  advancePayment?: number
  validityDate: string
  terms: string
  notes: string
}

class QuotationStore {
  private mode: 'mongo' | 'sqlite' = 'sqlite'
  private sqlite: DatabaseSync | null = null
  private initialized = false

  async init(): Promise<'mongo' | 'sqlite'> {
    if (this.initialized) return this.mode

    if (CONFIG.mongoUri) {
      await mongoose.connect(CONFIG.mongoUri)
      this.mode = 'mongo'
    } else {
      fs.mkdirSync(CONFIG.dataDir, { recursive: true })
      const dbPath = path.join(CONFIG.dataDir, 'nita_enterprises.db')
      this.sqlite = new DatabaseSync(dbPath)
      this.initSqliteSchema()
      this.mode = 'sqlite'
    }

    await this.seedAdminUser()
    this.initialized = true
    return this.mode
  }

  getStorageMode(): 'mongo' | 'sqlite' {
    return this.mode
  }

  getSqliteDb(): DatabaseSync | null {
    return this.sqlite
  }

  async close(): Promise<void> {
    if (this.mode === 'mongo') {
      await mongoose.disconnect()
    } else if (this.sqlite) {
      this.sqlite.close()
      this.sqlite = null
    }
    this.initialized = false
  }

  private initSqliteSchema() {
    if (!this.sqlite) return
    this.sqlite.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS counters (
        key TEXT PRIMARY KEY,
        seq INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS quotation_requests (
        request_id TEXT PRIMARY KEY,
        service_id TEXT NOT NULL,
        service_title TEXT NOT NULL,
        requirements_json TEXT NOT NULL,
        customer_json TEXT NOT NULL,
        customer_mobile_norm TEXT NOT NULL,
        attachments_json TEXT NOT NULL,
        status TEXT NOT NULL,
        status_history_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_req_mobile ON quotation_requests(customer_mobile_norm);
      CREATE INDEX IF NOT EXISTS idx_req_status ON quotation_requests(status);

      CREATE TABLE IF NOT EXISTS quotations (
        quotation_number TEXT PRIMARY KEY,
        request_id TEXT NOT NULL UNIQUE,
        customer_details_json TEXT NOT NULL,
        service_description TEXT NOT NULL,
        items_json TEXT NOT NULL,
        labour_charges REAL NOT NULL DEFAULT 0,
        transportation_charges REAL NOT NULL DEFAULT 0,
        additional_charges REAL NOT NULL DEFAULT 0,
        subtotal REAL NOT NULL,
        discount REAL NOT NULL DEFAULT 0,
        tax_label TEXT NOT NULL DEFAULT '',
        tax_percent REAL NOT NULL DEFAULT 0,
        tax_amount REAL NOT NULL DEFAULT 0,
        final_total REAL NOT NULL,
        advance_payment REAL NOT NULL DEFAULT 0,
        remaining_amount REAL NOT NULL DEFAULT 0,
        issue_date TEXT NOT NULL,
        validity_date TEXT NOT NULL,
        terms TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        pdf_access_token TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        sent_logs_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_qtn_token ON quotations(pdf_access_token);
    `)
  }

  private async seedAdminUser() {
    const email = CONFIG.adminEmail
    const existing = await this.findAdminByEmail(email)
    if (existing) return

    const passwordHash = await bcrypt.hash(CONFIG.adminPassword, 12)
    const now = new Date().toISOString()

    if (this.mode === 'mongo') {
      await UserModel.create({
        name: CONFIG.adminName,
        email,
        passwordHash,
        role: 'admin',
      })
    } else if (this.sqlite) {
      this.sqlite
        .prepare(
          `INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)`,
        )
        .run(crypto.randomUUID(), CONFIG.adminName, email, passwordHash, now)
    }
  }

  async findAdminByEmail(email: string): Promise<AdminUserRecord | null> {
    const cleanEmail = email.toLowerCase().trim()
    if (this.mode === 'mongo') {
      const doc = await UserModel.findOne({ email: cleanEmail }).lean()
      if (!doc) return null
      return {
        id: String(doc._id),
        name: String(doc.name),
        email: String(doc.email),
        passwordHash: String(doc.passwordHash),
        role: 'admin',
        createdAt: new Date(doc.createdAt as string | Date).toISOString(),
      }
    }

    if (!this.sqlite) return null
    const row = this.sqlite
      .prepare(`SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?`)
      .get(cleanEmail) as
      | {
          id: string
          name: string
          email: string
          password_hash: string
          role: 'admin'
          created_at: string
        }
      | undefined
    if (!row) return null
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at,
    }
  }

  private async nextSequence(prefix: 'NITA' | 'QTN'): Promise<string> {
    const year = new Date().getFullYear()
    const key = `${prefix}-${year}`

    if (this.mode === 'mongo') {
      const doc = await CounterModel.findOneAndUpdate(
        { key },
        { $inc: { seq: 1 } },
        { upsert: true, new: true },
      ).lean()
      const num = Number(doc?.seq || 1)
      return `${key}-${String(num).padStart(4, '0')}`
    }

    if (!this.sqlite) throw new Error('SQLite store not initialized')
    this.sqlite.exec('BEGIN IMMEDIATE')
    try {
      const existing = this.sqlite
        .prepare(`SELECT seq FROM counters WHERE key = ?`)
        .get(key) as { seq: number } | undefined
      const next = (existing?.seq || 0) + 1
      if (existing) {
        this.sqlite.prepare(`UPDATE counters SET seq = ? WHERE key = ?`).run(next, key)
      } else {
        this.sqlite.prepare(`INSERT INTO counters (key, seq) VALUES (?, ?)`).run(key, next)
      }
      this.sqlite.exec('COMMIT')
      return `${key}-${String(next).padStart(4, '0')}`
    } catch (err) {
      this.sqlite.exec('ROLLBACK')
      throw err
    }
  }

  async createQuotationRequest(input: {
    serviceId: ServiceId
    serviceTitle: string
    requirements: Record<string, string | string[] | boolean>
    customer: CustomerDetails
    attachments: UploadedAttachment[]
  }): Promise<QuotationRequestRecord> {
    const requestId = await this.nextSequence('NITA')
    const now = new Date().toISOString()
    const statusHistory = [
      {
        status: 'new' as const,
        note: 'Quotation request submitted by customer.',
        at: now,
      },
    ]

    if (this.mode === 'mongo') {
      const doc = await QuotationRequestModel.create({
        requestId,
        serviceId: input.serviceId,
        serviceTitle: input.serviceTitle,
        requirements: input.requirements,
        customer: input.customer,
        attachments: input.attachments,
        status: 'new',
        statusHistory,
      })
      return this.mapMongoRequest(doc.toObject())
    }

    if (!this.sqlite) throw new Error('SQLite store not initialized')
    this.sqlite
      .prepare(
        `INSERT INTO quotation_requests (
          request_id, service_id, service_title, requirements_json, customer_json,
          customer_mobile_norm, attachments_json, status, status_history_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        requestId,
        input.serviceId,
        input.serviceTitle,
        JSON.stringify(input.requirements),
        JSON.stringify(input.customer),
        normalizeMobile(input.customer.mobile),
        JSON.stringify(input.attachments),
        'new',
        JSON.stringify(statusHistory),
        now,
        now,
      )

    const saved = await this.getQuotationRequestById(requestId)
    if (!saved) throw new Error('Failed to verify saved quotation request')
    return saved
  }

  async listQuotationRequests(params: {
    search?: string
    status?: string
    serviceId?: string
    sortBy?: 'createdAt' | 'preferredDate' | 'status' | 'requestId'
    sortDir?: 'asc' | 'desc'
  }): Promise<QuotationRequestRecord[]> {
    let rows: QuotationRequestRecord[] = []

    if (this.mode === 'mongo') {
      const docs = await QuotationRequestModel.find().sort({ createdAt: -1 }).lean()
      rows = docs.map((d) => this.mapMongoRequest(d))
    } else if (this.sqlite) {
      const raw = this.sqlite
        .prepare(`SELECT * FROM quotation_requests ORDER BY created_at DESC`)
        .all() as Record<string, unknown>[]
      rows = raw.map((r) => this.mapSqliteRequest(r))
    }

    const search = (params.search || '').trim().toLowerCase()
    const status = (params.status || '').trim()
    const serviceId = (params.serviceId || '').trim()

    let filtered = rows.filter((r) => {
      if (status && status !== 'all' && r.status !== status) return false
      if (serviceId && serviceId !== 'all' && r.serviceId !== serviceId) return false
      if (search) {
        const hay = [
          r.requestId,
          r.customer.fullName,
          r.customer.mobile,
          r.customer.email || '',
          r.serviceTitle,
          r.customer.address,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(search)) return false
      }
      return true
    })

    const sortBy = params.sortBy || 'createdAt'
    const dir = params.sortDir === 'asc' ? 1 : -1
    filtered = filtered.sort((a, b) => {
      const valA =
        sortBy === 'preferredDate'
          ? a.customer.preferredDate || ''
          : sortBy === 'status'
            ? a.status
            : sortBy === 'requestId'
              ? a.requestId
              : a.createdAt
      const valB =
        sortBy === 'preferredDate'
          ? b.customer.preferredDate || ''
          : sortBy === 'status'
            ? b.status
            : sortBy === 'requestId'
              ? b.requestId
              : b.createdAt
      return valA.localeCompare(valB) * dir
    })

    return filtered
  }

  async getQuotationRequestById(
    requestId: string,
  ): Promise<QuotationRequestRecord | null> {
    if (this.mode === 'mongo') {
      const doc = await QuotationRequestModel.findOne({ requestId }).lean()
      return doc ? this.mapMongoRequest(doc) : null
    }
    if (!this.sqlite) return null
    const row = this.sqlite
      .prepare(`SELECT * FROM quotation_requests WHERE request_id = ?`)
      .get(requestId) as Record<string, unknown> | undefined
    return row ? this.mapSqliteRequest(row) : null
  }

  async updateRequestStatus(
    requestId: string,
    status: QuotationRequestStatus,
    note: string,
  ): Promise<QuotationRequestRecord | null> {
    const existing = await this.getQuotationRequestById(requestId)
    if (!existing) return null

    const now = new Date().toISOString()
    const nextHistory = [
      ...existing.statusHistory,
      { status, note, at: now },
    ]

    if (this.mode === 'mongo') {
      const doc = await QuotationRequestModel.findOneAndUpdate(
        { requestId },
        { status, statusHistory: nextHistory },
        { new: true },
      ).lean()
      return doc ? this.mapMongoRequest(doc) : null
    }

    if (!this.sqlite) return null
    this.sqlite
      .prepare(
        `UPDATE quotation_requests SET status = ?, status_history_json = ?, updated_at = ? WHERE request_id = ?`,
      )
      .run(status, JSON.stringify(nextHistory), now, requestId)

    const linkedQuote = await this.getQuotationByRequestId(requestId)
    if (
      linkedQuote &&
      (status === 'accepted' || status === 'rejected' || status === 'expired')
    ) {
      this.sqlite
        .prepare(`UPDATE quotations SET status = ?, updated_at = ? WHERE request_id = ?`)
        .run(status, now, requestId)
    }

    return this.getQuotationRequestById(requestId)
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const all = await this.listQuotationRequests({})
    const stats: DashboardStats = {
      total: all.length,
      new: 0,
      under_review: 0,
      quotation_prepared: 0,
      quotation_sent: 0,
      accepted: 0,
      rejected: 0,
      expired: 0,
    }
    for (const r of all) {
      if (r.status in stats) {
        stats[r.status] += 1
      }
    }
    return stats
  }

  async upsertQuotation(input: UpsertQuotationInput): Promise<QuotationRecord> {
    const reqRecord = await this.getQuotationRequestById(input.requestId)
    if (!reqRecord) {
      throw new Error('Linked quotation request not found')
    }

    const items: QuotationLineItem[] = input.items.map((item) => {
      const qty = Math.max(0, Number(item.quantity) || 0)
      const unitPrice = Math.max(0, roundCurrency(item.unitPrice))
      return {
        name: item.name.trim(),
        description: (item.description || '').trim(),
        quantity: qty,
        unitPrice,
        lineTotal: roundCurrency(qty * unitPrice),
      }
    })

    const itemsSum = items.reduce((sum, i) => sum + i.lineTotal, 0)
    const labourCharges = Math.max(0, roundCurrency(input.labourCharges))
    const transportationCharges = Math.max(
      0,
      roundCurrency(input.transportationCharges),
    )
    const additionalCharges = Math.max(0, roundCurrency(input.additionalCharges))

    // Exact formula from specification:
    // Subtotal = Sum of item quantities * unit prices + applicable charges
    const subtotal = roundCurrency(
      itemsSum + labourCharges + transportationCharges + additionalCharges,
    )

    const discount = Math.min(subtotal, Math.max(0, roundCurrency(input.discount)))
    const taxPercent = Math.max(0, Number(input.taxPercent || 0))
    const taxableBase = Math.max(0, subtotal - discount)
    const taxAmount =
      taxPercent > 0 ? roundCurrency((taxableBase * taxPercent) / 100) : 0

    // Final Total = Subtotal - Discount + Applicable Taxes
    const finalTotal = roundCurrency(taxableBase + taxAmount)
    const advancePayment = Math.min(
      finalTotal,
      Math.max(0, roundCurrency(input.advancePayment || 0)),
    )
    const remainingAmount = roundCurrency(Math.max(0, finalTotal - advancePayment))

    const existing = await this.getQuotationByRequestId(input.requestId)
    const now = new Date().toISOString()
    const issueDate = existing?.issueDate || now.slice(0, 10)
    const quotationNumber = existing?.quotationNumber || (await this.nextSequence('QTN'))
    const pdfAccessToken =
      existing?.pdfAccessToken || crypto.randomBytes(24).toString('hex')
    const quoteStatus =
      existing && (existing.status === 'sent' || existing.status === 'accepted')
        ? existing.status
        : 'prepared'

    if (this.mode === 'mongo') {
      const doc = await QuotationModel.findOneAndUpdate(
        { requestId: input.requestId },
        {
          quotationNumber,
          requestId: input.requestId,
          customerDetails: reqRecord.customer,
          serviceDescription: input.serviceDescription.trim(),
          items,
          labourCharges,
          transportationCharges,
          additionalCharges,
          subtotal,
          discount,
          taxLabel: (input.taxLabel || '').trim(),
          taxPercent,
          taxAmount,
          finalTotal,
          advancePayment,
          remainingAmount,
          issueDate,
          validityDate: input.validityDate,
          terms: input.terms.trim(),
          notes: input.notes.trim(),
          pdfAccessToken,
          status: quoteStatus,
          sentLogs: existing?.sentLogs || [],
        },
        { upsert: true, new: true },
      ).lean()

      if (reqRecord.status === 'new' || reqRecord.status === 'under_review') {
        await this.updateRequestStatus(
          input.requestId,
          'quotation_prepared',
          `Quotation ${quotationNumber} prepared.`,
        )
      }
      return this.mapMongoQuotation(doc!)
    }

    if (!this.sqlite) throw new Error('SQLite store not initialized')
    if (existing) {
      this.sqlite
        .prepare(
          `UPDATE quotations SET
            customer_details_json = ?, service_description = ?, items_json = ?,
            labour_charges = ?, transportation_charges = ?, additional_charges = ?,
            subtotal = ?, discount = ?, tax_label = ?, tax_percent = ?, tax_amount = ?,
            final_total = ?, advance_payment = ?, remaining_amount = ?,
            validity_date = ?, terms = ?, notes = ?, status = ?, updated_at = ?
          WHERE request_id = ?`,
        )
        .run(
          JSON.stringify(reqRecord.customer),
          input.serviceDescription.trim(),
          JSON.stringify(items),
          labourCharges,
          transportationCharges,
          additionalCharges,
          subtotal,
          discount,
          (input.taxLabel || '').trim(),
          taxPercent,
          taxAmount,
          finalTotal,
          advancePayment,
          remainingAmount,
          input.validityDate,
          input.terms.trim(),
          input.notes.trim(),
          quoteStatus,
          now,
          input.requestId,
        )
    } else {
      this.sqlite
        .prepare(
          `INSERT INTO quotations (
            quotation_number, request_id, customer_details_json, service_description,
            items_json, labour_charges, transportation_charges, additional_charges,
            subtotal, discount, tax_label, tax_percent, tax_amount, final_total,
            advance_payment, remaining_amount, issue_date, validity_date, terms,
            notes, pdf_access_token, status, sent_logs_json, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          quotationNumber,
          input.requestId,
          JSON.stringify(reqRecord.customer),
          input.serviceDescription.trim(),
          JSON.stringify(items),
          labourCharges,
          transportationCharges,
          additionalCharges,
          subtotal,
          discount,
          (input.taxLabel || '').trim(),
          taxPercent,
          taxAmount,
          finalTotal,
          advancePayment,
          remainingAmount,
          issueDate,
          input.validityDate,
          input.terms.trim(),
          input.notes.trim(),
          pdfAccessToken,
          quoteStatus,
          JSON.stringify([]),
          now,
          now,
        )
    }

    if (reqRecord.status === 'new' || reqRecord.status === 'under_review') {
      await this.updateRequestStatus(
        input.requestId,
        'quotation_prepared',
        `Quotation ${quotationNumber} prepared.`,
      )
    }

    const saved = await this.getQuotationByRequestId(input.requestId)
    if (!saved) throw new Error('Failed to save quotation')
    return saved
  }

  async getQuotationByRequestId(requestId: string): Promise<QuotationRecord | null> {
    if (this.mode === 'mongo') {
      const doc = await QuotationModel.findOne({ requestId }).lean()
      return doc ? this.mapMongoQuotation(doc) : null
    }
    if (!this.sqlite) return null
    const row = this.sqlite
      .prepare(`SELECT * FROM quotations WHERE request_id = ?`)
      .get(requestId) as Record<string, unknown> | undefined
    return row ? this.mapSqliteQuotation(row) : null
  }

  async getQuotationByNumber(quotationNumber: string): Promise<QuotationRecord | null> {
    if (this.mode === 'mongo') {
      const doc = await QuotationModel.findOne({ quotationNumber }).lean()
      return doc ? this.mapMongoQuotation(doc) : null
    }
    if (!this.sqlite) return null
    const row = this.sqlite
      .prepare(`SELECT * FROM quotations WHERE quotation_number = ?`)
      .get(quotationNumber) as Record<string, unknown> | undefined
    return row ? this.mapSqliteQuotation(row) : null
  }

  async getQuotationByPdfToken(token: string): Promise<QuotationRecord | null> {
    if (!token) return null
    if (this.mode === 'mongo') {
      const doc = await QuotationModel.findOne({ pdfAccessToken: token }).lean()
      return doc ? this.mapMongoQuotation(doc) : null
    }
    if (!this.sqlite) return null
    const row = this.sqlite
      .prepare(`SELECT * FROM quotations WHERE pdf_access_token = ?`)
      .get(token) as Record<string, unknown> | undefined
    return row ? this.mapSqliteQuotation(row) : null
  }

  async recordQuotationSent(
    requestId: string,
    entry: Omit<SentLogEntry, 'at'>,
    markAsSent: boolean,
  ): Promise<QuotationRecord | null> {
    const quote = await this.getQuotationByRequestId(requestId)
    if (!quote) return null

    const now = new Date().toISOString()
    const nextLogs: SentLogEntry[] = [...quote.sentLogs, { ...entry, at: now }]
    const nextQuoteStatus = markAsSent && quote.status === 'prepared' ? 'sent' : quote.status

    if (this.mode === 'mongo') {
      await QuotationModel.findOneAndUpdate(
        { requestId },
        { sentLogs: nextLogs, status: nextQuoteStatus },
      )
    } else if (this.sqlite) {
      this.sqlite
        .prepare(
          `UPDATE quotations SET sent_logs_json = ?, status = ?, updated_at = ? WHERE request_id = ?`,
        )
        .run(JSON.stringify(nextLogs), nextQuoteStatus, now, requestId)
    }

    if (markAsSent) {
      const reqRecord = await this.getQuotationRequestById(requestId)
      if (
        reqRecord &&
        (reqRecord.status === 'new' ||
          reqRecord.status === 'under_review' ||
          reqRecord.status === 'quotation_prepared')
      ) {
        await this.updateRequestStatus(
          requestId,
          'quotation_sent',
          `Quotation ${quote.quotationNumber} shared via ${entry.channel}.`,
        )
      }
    }

    return this.getQuotationByRequestId(requestId)
  }

  async trackCustomerQuotation(idOrNumber: string, mobileInput: string) {
    const cleanId = idOrNumber.trim().toUpperCase()
    const normMobile = normalizeMobile(mobileInput)
    if (!cleanId || normMobile.length < 10) return null

    let reqRecord = await this.getQuotationRequestById(cleanId)
    let quoteRecord: QuotationRecord | null = null

    if (reqRecord) {
      quoteRecord = await this.getQuotationByRequestId(reqRecord.requestId)
    } else {
      quoteRecord = await this.getQuotationByNumber(cleanId)
      if (quoteRecord) {
        reqRecord = await this.getQuotationRequestById(quoteRecord.requestId)
      }
    }

    if (!reqRecord) return null

    const primaryNorm = normalizeMobile(reqRecord.customer.mobile)
    const waNorm = reqRecord.customer.whatsapp
      ? normalizeMobile(reqRecord.customer.whatsapp)
      : ''

    if (primaryNorm !== normMobile && waNorm !== normMobile) {
      return null
    }

    return {
      request: {
        requestId: reqRecord.requestId,
        serviceTitle: reqRecord.serviceTitle,
        customerName: reqRecord.customer.fullName,
        preferredDate: reqRecord.customer.preferredDate || '',
        status: reqRecord.status,
        statusHistory: reqRecord.statusHistory,
        createdAt: reqRecord.createdAt,
      },
      quotation: quoteRecord
        ? {
            quotationNumber: quoteRecord.quotationNumber,
            serviceDescription: quoteRecord.serviceDescription,
            items: quoteRecord.items,
            labourCharges: quoteRecord.labourCharges,
            transportationCharges: quoteRecord.transportationCharges,
            additionalCharges: quoteRecord.additionalCharges,
            subtotal: quoteRecord.subtotal,
            discount: quoteRecord.discount,
            taxLabel: quoteRecord.taxLabel,
            taxPercent: quoteRecord.taxPercent,
            taxAmount: quoteRecord.taxAmount,
            finalTotal: quoteRecord.finalTotal,
            advancePayment: quoteRecord.advancePayment,
            remainingAmount: quoteRecord.remainingAmount,
            issueDate: quoteRecord.issueDate,
            validityDate: quoteRecord.validityDate,
            terms: quoteRecord.terms,
            notes: quoteRecord.notes,
            status: quoteRecord.status,
            pdfDownloadUrl: `/api/quotations/pdf/${quoteRecord.pdfAccessToken}`,
          }
        : null,
    }
  }

  private mapMongoRequest(doc: Record<string, unknown>): QuotationRequestRecord {
    return {
      requestId: String(doc.requestId),
      serviceId: doc.serviceId as ServiceId,
      serviceTitle: String(doc.serviceTitle),
      requirements: (doc.requirements || {}) as Record<string, string | string[] | boolean>,
      customer: doc.customer as CustomerDetails,
      attachments: (doc.attachments || []) as UploadedAttachment[],
      status: doc.status as QuotationRequestStatus,
      statusHistory: (doc.statusHistory || []) as QuotationRequestRecord['statusHistory'],
      createdAt: new Date(doc.createdAt as string | Date).toISOString(),
      updatedAt: new Date(doc.updatedAt as string | Date).toISOString(),
    }
  }

  private mapSqliteRequest(row: Record<string, unknown>): QuotationRequestRecord {
    return {
      requestId: String(row.request_id),
      serviceId: row.service_id as ServiceId,
      serviceTitle: String(row.service_title),
      requirements: JSON.parse(String(row.requirements_json)),
      customer: JSON.parse(String(row.customer_json)),
      attachments: JSON.parse(String(row.attachments_json)),
      status: row.status as QuotationRequestStatus,
      statusHistory: JSON.parse(String(row.status_history_json)),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }
  }

  private mapMongoQuotation(doc: Record<string, unknown>): QuotationRecord {
    return {
      quotationNumber: String(doc.quotationNumber),
      requestId: String(doc.requestId),
      customerDetails: doc.customerDetails as CustomerDetails,
      serviceDescription: String(doc.serviceDescription),
      items: (doc.items || []) as QuotationLineItem[],
      labourCharges: Number(doc.labourCharges || 0),
      transportationCharges: Number(doc.transportationCharges || 0),
      additionalCharges: Number(doc.additionalCharges || 0),
      subtotal: Number(doc.subtotal || 0),
      discount: Number(doc.discount || 0),
      taxLabel: String(doc.taxLabel || ''),
      taxPercent: Number(doc.taxPercent || 0),
      taxAmount: Number(doc.taxAmount || 0),
      finalTotal: Number(doc.finalTotal || 0),
      advancePayment: Number(doc.advancePayment || 0),
      remainingAmount: Number(doc.remainingAmount || 0),
      issueDate: String(doc.issueDate),
      validityDate: String(doc.validityDate),
      terms: String(doc.terms || ''),
      notes: String(doc.notes || ''),
      pdfAccessToken: String(doc.pdfAccessToken),
      status: doc.status as QuotationRecord['status'],
      sentLogs: (doc.sentLogs || []) as SentLogEntry[],
      createdAt: new Date(doc.createdAt as string | Date).toISOString(),
      updatedAt: new Date(doc.updatedAt as string | Date).toISOString(),
    }
  }

  private mapSqliteQuotation(row: Record<string, unknown>): QuotationRecord {
    return {
      quotationNumber: String(row.quotation_number),
      requestId: String(row.request_id),
      customerDetails: JSON.parse(String(row.customer_details_json)),
      serviceDescription: String(row.service_description),
      items: JSON.parse(String(row.items_json)),
      labourCharges: Number(row.labour_charges || 0),
      transportationCharges: Number(row.transportation_charges || 0),
      additionalCharges: Number(row.additional_charges || 0),
      subtotal: Number(row.subtotal || 0),
      discount: Number(row.discount || 0),
      taxLabel: String(row.tax_label || ''),
      taxPercent: Number(row.tax_percent || 0),
      taxAmount: Number(row.tax_amount || 0),
      finalTotal: Number(row.final_total || 0),
      advancePayment: Number(row.advance_payment || 0),
      remainingAmount: Number(row.remaining_amount || 0),
      issueDate: String(row.issue_date),
      validityDate: String(row.validity_date),
      terms: String(row.terms || ''),
      notes: String(row.notes || ''),
      pdfAccessToken: String(row.pdf_access_token),
      status: row.status as QuotationRecord['status'],
      sentLogs: JSON.parse(String(row.sent_logs_json)),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }
  }
}

export const quotationStore = new QuotationStore()
