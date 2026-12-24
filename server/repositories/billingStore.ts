import crypto from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { BUSINESS_CONSTANTS } from '../config.js'
import { CounterModel } from '../models/mongooseModels.js'
import {
  AuditLogModel,
  BillModel,
  BusinessSettingsModel,
  CustomerModel,
  PaymentModel,
  ProductServiceModel,
} from '../models/billingModels.js'
import type {
  AuditLogRecord,
  BillCustomerSnapshot,
  BillLifecycleStatus,
  BillLineItem,
  BillPaymentStatus,
  BillRecord,
  BillingStats,
  BusinessSettingsRecord,
  CustomerRecord,
  ItemUnit,
  PaymentMethod,
  PaymentRecord,
  ProductServiceRecord,
} from '../billingTypes.js'
import {
  normalizeMobile,
  quotationStore,
  roundCurrency,
} from './quotationStore.js'

const DEFAULT_CATALOGUE_SEED: {
  itemName: string
  description: string
  defaultUnit: ItemUnit
}[] = [
  { itemName: 'Sound System Rental', description: 'Complete event sound system setup', defaultUnit: 'Day' },
  { itemName: 'Speaker Rental', description: 'PA speaker unit rental', defaultUnit: 'Piece' },
  { itemName: 'Microphone Rental', description: 'Wired / wireless microphone unit', defaultUnit: 'Piece' },
  { itemName: 'Projector Rental', description: 'Projector unit for event or presentation', defaultUnit: 'Day' },
  { itemName: 'Screen Rental', description: 'Projection screen rental', defaultUnit: 'Piece' },
  { itemName: 'Stage Lighting', description: 'Stage & ambient lighting arrangement', defaultUnit: 'Set' },
  { itemName: 'Electrical Repair', description: 'Electrical fault troubleshooting & repair', defaultUnit: 'Job' },
  { itemName: 'House Wiring', description: 'Residential wiring / rewiring service', defaultUnit: 'Job' },
  { itemName: 'Battery Servicing', description: 'Backup battery inspection & servicing', defaultUnit: 'Job' },
  { itemName: 'Inverter Installation', description: 'Home / shop inverter setup & wiring', defaultUnit: 'Job' },
  { itemName: 'Battery Installation', description: 'New backup battery installation', defaultUnit: 'Piece' },
]

export interface BillFormInput {
  customerId?: string
  customerDetails: BillCustomerSnapshot
  billDate: string
  dueDate?: string
  orderReference?: string
  items: {
    itemName: string
    description?: string
    quantity: number
    unit: ItemUnit
    rate: number
  }[]
  discountType: 'fixed' | 'percent'
  discountValue: number
  taxLabel?: string
  taxPercent?: number
  transportationCharges?: number
  additionalCharges?: number
  notes?: string
  terms?: string
  status?: 'draft' | 'finalized'
  initialPayment?: {
    amount: number
    paymentMethod: PaymentMethod
    paymentDate: string
    transactionReference?: string
  } | null
}

class BillingStore {
  private initialized = false

  async init(): Promise<void> {
    if (this.initialized) return
    await quotationStore.init()
    if (quotationStore.getStorageMode() === 'sqlite') {
      const db = quotationStore.getSqliteDb()
      if (db) this.initSqliteSchema(db)
    }
    await this.seedDefaults()
    this.initialized = true
  }

  private get mode(): 'mongo' | 'sqlite' {
    return quotationStore.getStorageMode()
  }

  private get db(): DatabaseSync {
    const db = quotationStore.getSqliteDb()
    if (!db) throw new Error('SQLite connection unavailable')
    return db
  }

  private initSqliteSchema(db: DatabaseSync) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS business_settings (
        key TEXT PRIMARY KEY,
        business_name TEXT NOT NULL,
        business_subtitle TEXT NOT NULL,
        owner TEXT NOT NULL,
        phones_json TEXT NOT NULL,
        email TEXT NOT NULL,
        address TEXT NOT NULL,
        default_terms TEXT NOT NULL DEFAULT '',
        default_tax_label TEXT NOT NULL DEFAULT '',
        default_tax_percent REAL NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS customers (
        customer_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mobile TEXT NOT NULL,
        mobile_norm TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        billing_address TEXT NOT NULL,
        service_location TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_cust_mobile ON customers(mobile_norm);

      CREATE TABLE IF NOT EXISTS products_services (
        id TEXT PRIMARY KEY,
        item_name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        default_unit TEXT NOT NULL DEFAULT 'Piece',
        optional_default_rate REAL,
        active_status INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bills (
        bill_number TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        customer_snapshot_json TEXT NOT NULL,
        bill_date TEXT NOT NULL,
        due_date TEXT NOT NULL DEFAULT '',
        order_reference TEXT NOT NULL DEFAULT '',
        items_json TEXT NOT NULL,
        subtotal REAL NOT NULL,
        discount_type TEXT NOT NULL DEFAULT 'fixed',
        discount_value REAL NOT NULL DEFAULT 0,
        discount_amount REAL NOT NULL DEFAULT 0,
        tax_details_json TEXT NOT NULL,
        transportation_charges REAL NOT NULL DEFAULT 0,
        additional_charges REAL NOT NULL DEFAULT 0,
        grand_total REAL NOT NULL,
        amount_paid REAL NOT NULL DEFAULT 0,
        balance_due REAL NOT NULL,
        payment_status TEXT NOT NULL,
        notes TEXT NOT NULL DEFAULT '',
        terms TEXT NOT NULL DEFAULT '',
        pdf_access_token TEXT NOT NULL UNIQUE,
        created_by TEXT NOT NULL,
        status TEXT NOT NULL,
        cancelled_at TEXT NOT NULL DEFAULT '',
        cancelled_reason TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_bill_date ON bills(bill_date);
      CREATE INDEX IF NOT EXISTS idx_bill_payment_status ON bills(payment_status);
      CREATE INDEX IF NOT EXISTS idx_bill_status ON bills(status);
      CREATE INDEX IF NOT EXISTS idx_bill_token ON bills(pdf_access_token);

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        bill_id TEXT NOT NULL,
        amount REAL NOT NULL,
        payment_method TEXT NOT NULL,
        payment_date TEXT NOT NULL,
        transaction_reference TEXT NOT NULL DEFAULT '',
        recorded_by TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_pay_bill ON payments(bill_id);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        bill_id TEXT NOT NULL,
        action TEXT NOT NULL,
        previous_values_json TEXT,
        new_values_json TEXT,
        admin_id TEXT NOT NULL,
        timestamp TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_bill ON audit_logs(bill_id);
    `)
  }

  private async seedDefaults() {
    const now = new Date().toISOString()

    // Seed business settings once
    if (this.mode === 'mongo') {
      const existingSettings = await BusinessSettingsModel.findOne({ key: 'default' }).lean()
      if (!existingSettings) {
        await BusinessSettingsModel.create({
          key: 'default',
          businessName: BUSINESS_CONSTANTS.name,
          businessSubtitle: BUSINESS_CONSTANTS.subtitle,
          owner: BUSINESS_CONSTANTS.owner,
          phones: [...BUSINESS_CONSTANTS.phones],
          email: BUSINESS_CONSTANTS.email,
          address: BUSINESS_CONSTANTS.address,
          defaultTerms: '',
          defaultTaxLabel: '',
          defaultTaxPercent: 0,
        })
      }
      const catCount = await ProductServiceModel.countDocuments()
      if (catCount === 0) {
        await ProductServiceModel.insertMany(
          DEFAULT_CATALOGUE_SEED.map((item) => ({
            ...item,
            optionalDefaultRate: null,
            activeStatus: true,
          })),
        )
      }
    } else {
      const existingSettings = this.db
        .prepare(`SELECT key FROM business_settings WHERE key = 'default'`)
        .get()
      if (!existingSettings) {
        this.db
          .prepare(
            `INSERT INTO business_settings (
              key, business_name, business_subtitle, owner, phones_json,
              email, address, default_terms, default_tax_label, default_tax_percent, updated_at
            ) VALUES ('default', ?, ?, ?, ?, ?, ?, '', '', 0, ?)`,
          )
          .run(
            BUSINESS_CONSTANTS.name,
            BUSINESS_CONSTANTS.subtitle,
            BUSINESS_CONSTANTS.owner,
            JSON.stringify(BUSINESS_CONSTANTS.phones),
            BUSINESS_CONSTANTS.email,
            BUSINESS_CONSTANTS.address,
            now,
          )
      }

      const catCount = this.db
        .prepare(`SELECT COUNT(*) as cnt FROM products_services`)
        .get() as { cnt: number }
      if (catCount.cnt === 0) {
        const stmt = this.db.prepare(
          `INSERT INTO products_services (id, item_name, description, default_unit, optional_default_rate, active_status, created_at, updated_at)
           VALUES (?, ?, ?, ?, NULL, 1, ?, ?)`,
        )
        for (const item of DEFAULT_CATALOGUE_SEED) {
          stmt.run(
            crypto.randomUUID(),
            item.itemName,
            item.description,
            item.defaultUnit,
            now,
            now,
          )
        }
      }
    }
  }

  private async nextSequence(prefix: 'BILL' | 'CUST'): Promise<string> {
    const key =
      prefix === 'BILL' ? `BILL-${new Date().getFullYear()}` : 'CUST'

    if (this.mode === 'mongo') {
      const doc = await CounterModel.findOneAndUpdate(
        { key },
        { $inc: { seq: 1 } },
        { upsert: true, new: true },
      ).lean()
      const num = Number(doc?.seq || 1)
      return `${key}-${String(num).padStart(4, '0')}`
    }

    this.db.exec('BEGIN IMMEDIATE')
    try {
      const row = this.db
        .prepare(`SELECT seq FROM counters WHERE key = ?`)
        .get(key) as { seq: number } | undefined
      const next = (row?.seq || 0) + 1
      if (row) {
        this.db.prepare(`UPDATE counters SET seq = ? WHERE key = ?`).run(next, key)
      } else {
        this.db.prepare(`INSERT INTO counters (key, seq) VALUES (?, ?)`).run(key, next)
      }
      this.db.exec('COMMIT')
      return `${key}-${String(next).padStart(4, '0')}`
    } catch (err) {
      this.db.exec('ROLLBACK')
      throw err
    }
  }

  // ---- Business Settings ----
  async getBusinessSettings(): Promise<BusinessSettingsRecord> {
    await this.init()
    if (this.mode === 'mongo') {
      const doc = (await BusinessSettingsModel.findOne({ key: 'default' }).lean()) as Record<string, unknown>
      return {
        key: 'default',
        businessName: String(doc.businessName),
        businessSubtitle: String(doc.businessSubtitle),
        owner: String(doc.owner),
        phones: (doc.phones || []) as string[],
        email: String(doc.email),
        address: String(doc.address),
        defaultTerms: String(doc.defaultTerms || ''),
        defaultTaxLabel: String(doc.defaultTaxLabel || ''),
        defaultTaxPercent: Number(doc.defaultTaxPercent || 0),
        updatedAt: new Date(doc.updatedAt as string | Date).toISOString(),
      }
    }

    const row = this.db
      .prepare(`SELECT * FROM business_settings WHERE key = 'default'`)
      .get() as Record<string, unknown>
    return {
      key: 'default',
      businessName: String(row.business_name),
      businessSubtitle: String(row.business_subtitle),
      owner: String(row.owner),
      phones: JSON.parse(String(row.phones_json)),
      email: String(row.email),
      address: String(row.address),
      defaultTerms: String(row.default_terms || ''),
      defaultTaxLabel: String(row.default_tax_label || ''),
      defaultTaxPercent: Number(row.default_tax_percent || 0),
      updatedAt: String(row.updated_at),
    }
  }

  async updateBusinessSettings(input: {
    businessName: string
    businessSubtitle: string
    owner: string
    phones: string[]
    email: string
    address: string
    defaultTerms: string
    defaultTaxLabel: string
    defaultTaxPercent: number
  }): Promise<BusinessSettingsRecord> {
    await this.init()
    const now = new Date().toISOString()
    const cleanPhones = input.phones.map((p) => p.trim()).filter(Boolean)
    const taxPercent = Math.max(0, Number(input.defaultTaxPercent || 0))

    if (this.mode === 'mongo') {
      await BusinessSettingsModel.findOneAndUpdate(
        { key: 'default' },
        {
          businessName: input.businessName.trim(),
          businessSubtitle: input.businessSubtitle.trim(),
          owner: input.owner.trim(),
          phones: cleanPhones,
          email: input.email.trim(),
          address: input.address.trim(),
          defaultTerms: input.defaultTerms.trim(),
          defaultTaxLabel: input.defaultTaxLabel.trim(),
          defaultTaxPercent: taxPercent,
        },
        { upsert: true },
      )
    } else {
      this.db
        .prepare(
          `UPDATE business_settings SET
            business_name = ?, business_subtitle = ?, owner = ?, phones_json = ?,
            email = ?, address = ?, default_terms = ?, default_tax_label = ?,
            default_tax_percent = ?, updated_at = ?
          WHERE key = 'default'`,
        )
        .run(
          input.businessName.trim(),
          input.businessSubtitle.trim(),
          input.owner.trim(),
          JSON.stringify(cleanPhones),
          input.email.trim(),
          input.address.trim(),
          input.defaultTerms.trim(),
          input.defaultTaxLabel.trim(),
          taxPercent,
          now,
        )
    }

    return this.getBusinessSettings()
  }

  // ---- Customers ----
  async listCustomers(search?: string): Promise<CustomerRecord[]> {
    await this.init()
    let rows: CustomerRecord[] = []
    if (this.mode === 'mongo') {
      const docs = await CustomerModel.find().sort({ createdAt: -1 }).lean()
      rows = docs.map((d) => this.mapMongoCustomer(d))
    } else {
      const raw = this.db
        .prepare(`SELECT * FROM customers ORDER BY created_at DESC`)
        .all() as Record<string, unknown>[]
      rows = raw.map((r) => this.mapSqliteCustomer(r))
    }
    const q = (search || '').trim().toLowerCase()
    if (!q) return rows
    return rows.filter((c) =>
      [c.customerId, c.name, c.mobile, c.email, c.billingAddress]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }

  async createOrFindCustomer(input: BillCustomerSnapshot, explicitCustomerId?: string): Promise<CustomerRecord> {
    await this.init()
    if (explicitCustomerId) {
      const existing = await this.getCustomerById(explicitCustomerId)
      if (existing) return existing
    }

    const norm = normalizeMobile(input.mobile)
    const all = await this.listCustomers()
    const byMobile = all.find((c) => normalizeMobile(c.mobile) === norm)
    if (byMobile) {
      return this.updateCustomer(byMobile.customerId, input)
    }

    const customerId = await this.nextSequence('CUST')
    const now = new Date().toISOString()

    if (this.mode === 'mongo') {
      const doc = await CustomerModel.create({
        customerId,
        name: input.name.trim(),
        mobile: input.mobile.trim(),
        email: input.email.trim(),
        billingAddress: input.billingAddress.trim(),
        serviceLocation: input.serviceLocation.trim(),
      })
      return this.mapMongoCustomer(doc.toObject())
    }

    this.db
      .prepare(
        `INSERT INTO customers (
          customer_id, name, mobile, mobile_norm, email, billing_address,
          service_location, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        customerId,
        input.name.trim(),
        input.mobile.trim(),
        norm,
        input.email.trim(),
        input.billingAddress.trim(),
        input.serviceLocation.trim(),
        now,
        now,
      )

    const saved = await this.getCustomerById(customerId)
    if (!saved) throw new Error('Failed to create customer')
    return saved
  }

  async getCustomerById(customerId: string): Promise<CustomerRecord | null> {
    await this.init()
    if (this.mode === 'mongo') {
      const doc = await CustomerModel.findOne({ customerId }).lean()
      return doc ? this.mapMongoCustomer(doc) : null
    }
    const row = this.db
      .prepare(`SELECT * FROM customers WHERE customer_id = ?`)
      .get(customerId) as Record<string, unknown> | undefined
    return row ? this.mapSqliteCustomer(row) : null
  }

  async updateCustomer(
    customerId: string,
    input: Partial<BillCustomerSnapshot>,
  ): Promise<CustomerRecord> {
    await this.init()
    const existing = await this.getCustomerById(customerId)
    if (!existing) throw new Error('Customer not found')

    const next = {
      name: (input.name ?? existing.name).trim(),
      mobile: (input.mobile ?? existing.mobile).trim(),
      email: (input.email ?? existing.email).trim(),
      billingAddress: (input.billingAddress ?? existing.billingAddress).trim(),
      serviceLocation: (input.serviceLocation ?? existing.serviceLocation).trim(),
    }
    const now = new Date().toISOString()

    if (this.mode === 'mongo') {
      const doc = await CustomerModel.findOneAndUpdate(
        { customerId },
        next,
        { new: true },
      ).lean()
      return this.mapMongoCustomer(doc!)
    }

    this.db
      .prepare(
        `UPDATE customers SET name = ?, mobile = ?, mobile_norm = ?, email = ?, billing_address = ?, service_location = ?, updated_at = ? WHERE customer_id = ?`,
      )
      .run(
        next.name,
        next.mobile,
        normalizeMobile(next.mobile),
        next.email,
        next.billingAddress,
        next.serviceLocation,
        now,
        customerId,
      )

    const updated = await this.getCustomerById(customerId)
    if (!updated) throw new Error('Failed to update customer')
    return updated
  }

  // ---- Catalogue (Products / Services) ----
  async listCatalogue(includeInactive = false): Promise<ProductServiceRecord[]> {
    await this.init()
    if (this.mode === 'mongo') {
      const filter = includeInactive ? {} : { activeStatus: true }
      const docs = await ProductServiceModel.find(filter).sort({ itemName: 1 }).lean()
      return docs.map((d) => ({
        id: String(d._id),
        itemName: String(d.itemName),
        description: String(d.description || ''),
        defaultUnit: d.defaultUnit as ItemUnit,
        optionalDefaultRate:
          d.optionalDefaultRate === null || d.optionalDefaultRate === undefined
            ? null
            : Number(d.optionalDefaultRate),
        activeStatus: Boolean(d.activeStatus),
        createdAt: new Date(d.createdAt as string | Date).toISOString(),
        updatedAt: new Date(d.updatedAt as string | Date).toISOString(),
      }))
    }

    const sql = includeInactive
      ? `SELECT * FROM products_services ORDER BY item_name ASC`
      : `SELECT * FROM products_services WHERE active_status = 1 ORDER BY item_name ASC`
    const rows = this.db.prepare(sql).all() as Record<string, unknown>[]
    return rows.map((r) => ({
      id: String(r.id),
      itemName: String(r.item_name),
      description: String(r.description || ''),
      defaultUnit: r.default_unit as ItemUnit,
      optionalDefaultRate:
        r.optional_default_rate === null || r.optional_default_rate === undefined
          ? null
          : Number(r.optional_default_rate),
      activeStatus: Boolean(r.active_status),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }))
  }

  async createCatalogueItem(input: {
    itemName: string
    description?: string
    defaultUnit: ItemUnit
    optionalDefaultRate?: number | null
  }): Promise<ProductServiceRecord> {
    await this.init()
    const now = new Date().toISOString()
    const rate =
      input.optionalDefaultRate !== null &&
      input.optionalDefaultRate !== undefined &&
      input.optionalDefaultRate >= 0
        ? roundCurrency(input.optionalDefaultRate)
        : null

    if (this.mode === 'mongo') {
      const doc = await ProductServiceModel.create({
        itemName: input.itemName.trim(),
        description: (input.description || '').trim(),
        defaultUnit: input.defaultUnit,
        optionalDefaultRate: rate,
        activeStatus: true,
      })
      return {
        id: String(doc._id),
        itemName: doc.itemName,
        description: doc.description || '',
        defaultUnit: doc.defaultUnit as ItemUnit,
        optionalDefaultRate: doc.optionalDefaultRate ?? null,
        activeStatus: true,
        createdAt: now,
        updatedAt: now,
      }
    }

    const id = crypto.randomUUID()
    this.db
      .prepare(
        `INSERT INTO products_services (id, item_name, description, default_unit, optional_default_rate, active_status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      )
      .run(
        id,
        input.itemName.trim(),
        (input.description || '').trim(),
        input.defaultUnit,
        rate,
        now,
        now,
      )
    return {
      id,
      itemName: input.itemName.trim(),
      description: (input.description || '').trim(),
      defaultUnit: input.defaultUnit,
      optionalDefaultRate: rate,
      activeStatus: true,
      createdAt: now,
      updatedAt: now,
    }
  }

  async deleteCatalogueItem(id: string): Promise<void> {
    await this.init()
    if (this.mode === 'mongo') {
      await ProductServiceModel.deleteOne({ _id: id })
    } else {
      this.db.prepare(`DELETE FROM products_services WHERE id = ?`).run(id)
    }
  }

  // ---- Bill Calculations & Lifecycle ----
  private computeBillAmounts(input: BillFormInput, existingPaid = 0) {
    const items: BillLineItem[] = input.items.map((item) => {
      const quantity = Number(item.quantity)
      const rate = roundCurrency(item.rate)
      if (!item.itemName.trim()) {
        throw new Error('Every line item requires an item or service name.')
      }
      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error(`Quantity must be greater than zero for "${item.itemName}".`)
      }
      if (!Number.isFinite(rate) || rate < 0) {
        throw new Error(`Unit rate cannot be negative for "${item.itemName}".`)
      }
      return {
        itemName: item.itemName.trim(),
        description: (item.description || '').trim(),
        quantity,
        unit: item.unit || 'Piece',
        rate,
        amount: roundCurrency(quantity * rate),
      }
    })

    const subtotal = roundCurrency(items.reduce((s, i) => s + i.amount, 0))
    const discountType = input.discountType === 'percent' ? 'percent' : 'fixed'
    const rawDiscountVal = Math.max(0, Number(input.discountValue || 0))
    const discountAmount = Math.min(
      subtotal,
      discountType === 'percent'
        ? roundCurrency((subtotal * Math.min(100, rawDiscountVal)) / 100)
        : roundCurrency(rawDiscountVal),
    )

    const taxableBase = roundCurrency(Math.max(0, subtotal - discountAmount))
    const taxPercent = Math.max(0, Number(input.taxPercent || 0))
    const taxLabel = (input.taxLabel || '').trim()
    const taxAmount =
      taxPercent > 0 ? roundCurrency((taxableBase * taxPercent) / 100) : 0

    const transportationCharges = Math.max(
      0,
      roundCurrency(input.transportationCharges || 0),
    )
    const additionalCharges = Math.max(
      0,
      roundCurrency(input.additionalCharges || 0),
    )

    const grandTotal = roundCurrency(
      taxableBase + taxAmount + transportationCharges + additionalCharges,
    )

    const amountPaid = roundCurrency(existingPaid)
    const balanceDue = roundCurrency(Math.max(0, grandTotal - amountPaid))
    const paymentStatus: BillPaymentStatus =
      amountPaid <= 0
        ? 'unpaid'
        : balanceDue <= 0
          ? 'paid'
          : 'partially_paid'

    return {
      items,
      subtotal,
      discountType,
      discountValue: rawDiscountVal,
      discountAmount,
      taxDetails: { taxLabel, taxPercent, taxAmount },
      transportationCharges,
      additionalCharges,
      grandTotal,
      amountPaid,
      balanceDue,
      paymentStatus,
    }
  }

  async createBill(input: BillFormInput, adminEmail: string): Promise<BillRecord> {
    await this.init()
    const customer = await this.createOrFindCustomer(
      input.customerDetails,
      input.customerId,
    )
    const billNumber = await this.nextSequence('BILL')
    const pdfAccessToken = crypto.randomBytes(24).toString('hex')
    const now = new Date().toISOString()

    const initialPayAmt =
      input.initialPayment && Number(input.initialPayment.amount) > 0
        ? roundCurrency(input.initialPayment.amount)
        : 0

    const calc = this.computeBillAmounts(input, 0)
    if (initialPayAmt > calc.grandTotal) {
      throw new Error('Initial payment cannot exceed the Grand Total.')
    }

    const lifecycleStatus: BillLifecycleStatus =
      input.status === 'finalized' ? 'finalized' : 'draft'

    if (this.mode === 'mongo') {
      await BillModel.create({
        billNumber,
        customerId: customer.customerId,
        customerDetailsSnapshot: input.customerDetails,
        billDate: input.billDate,
        dueDate: (input.dueDate || '').trim(),
        orderReference: (input.orderReference || '').trim(),
        items: calc.items,
        subtotal: calc.subtotal,
        discountType: calc.discountType,
        discountValue: calc.discountValue,
        discountAmount: calc.discountAmount,
        taxDetails: calc.taxDetails,
        transportationCharges: calc.transportationCharges,
        additionalCharges: calc.additionalCharges,
        grandTotal: calc.grandTotal,
        amountPaid: 0,
        balanceDue: calc.grandTotal,
        paymentStatus: 'unpaid',
        notes: (input.notes || '').trim(),
        terms: (input.terms || '').trim(),
        pdfAccessToken,
        createdBy: adminEmail,
        status: lifecycleStatus,
      })
    } else {
      this.db
        .prepare(
          `INSERT INTO bills (
            bill_number, customer_id, customer_snapshot_json, bill_date, due_date,
            order_reference, items_json, subtotal, discount_type, discount_value,
            discount_amount, tax_details_json, transportation_charges, additional_charges,
            grand_total, amount_paid, balance_due, payment_status, notes, terms,
            pdf_access_token, created_by, status, cancelled_at, cancelled_reason,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 'unpaid', ?, ?, ?, ?, ?, '', '', ?, ?)`,
        )
        .run(
          billNumber,
          customer.customerId,
          JSON.stringify(input.customerDetails),
          input.billDate,
          (input.dueDate || '').trim(),
          (input.orderReference || '').trim(),
          JSON.stringify(calc.items),
          calc.subtotal,
          calc.discountType,
          calc.discountValue,
          calc.discountAmount,
          JSON.stringify(calc.taxDetails),
          calc.transportationCharges,
          calc.additionalCharges,
          calc.grandTotal,
          calc.grandTotal,
          (input.notes || '').trim(),
          (input.terms || '').trim(),
          pdfAccessToken,
          adminEmail,
          lifecycleStatus,
          now,
          now,
        )
    }

    await this.writeAuditLog({
      billId: billNumber,
      action: 'created',
      previousValues: null,
      newValues: {
        status: lifecycleStatus,
        grandTotal: calc.grandTotal,
        itemsCount: calc.items.length,
      },
      adminId: adminEmail,
    })

    if (initialPayAmt > 0 && input.initialPayment) {
      await this.recordPayment(
        billNumber,
        {
          amount: initialPayAmt,
          paymentMethod: input.initialPayment.paymentMethod,
          paymentDate: input.initialPayment.paymentDate || input.billDate,
          transactionReference: input.initialPayment.transactionReference || '',
        },
        adminEmail,
      )
    }

    const saved = await this.getBillByNumber(billNumber)
    if (!saved) throw new Error('Failed to verify saved bill')
    return saved
  }

  async updateDraftBill(
    billNumber: string,
    input: BillFormInput,
    adminEmail: string,
  ): Promise<BillRecord> {
    await this.init()
    const existing = await this.getBillByNumber(billNumber)
    if (!existing) throw new Error('Bill not found.')
    if (existing.status === 'cancelled') {
      throw new Error('Cancelled bills cannot be modified.')
    }
    if (existing.status === 'finalized') {
      throw new Error(
        'Finalized bills cannot be edited directly. Use "Create Revised Draft" or record payments instead.',
      )
    }

    const customer = await this.createOrFindCustomer(
      input.customerDetails,
      input.customerId || existing.customerId,
    )
    const calc = this.computeBillAmounts(input, existing.amountPaid)
    if (existing.amountPaid > calc.grandTotal) {
      throw new Error('Grand Total cannot be less than Amount Already Paid.')
    }

    const nextStatus: BillLifecycleStatus =
      input.status === 'finalized' ? 'finalized' : 'draft'
    const now = new Date().toISOString()

    if (this.mode === 'mongo') {
      await BillModel.findOneAndUpdate(
        { billNumber },
        {
          customerId: customer.customerId,
          customerDetailsSnapshot: input.customerDetails,
          billDate: input.billDate,
          dueDate: (input.dueDate || '').trim(),
          orderReference: (input.orderReference || '').trim(),
          items: calc.items,
          subtotal: calc.subtotal,
          discountType: calc.discountType,
          discountValue: calc.discountValue,
          discountAmount: calc.discountAmount,
          taxDetails: calc.taxDetails,
          transportationCharges: calc.transportationCharges,
          additionalCharges: calc.additionalCharges,
          grandTotal: calc.grandTotal,
          balanceDue: calc.balanceDue,
          paymentStatus: calc.paymentStatus,
          notes: (input.notes || '').trim(),
          terms: (input.terms || '').trim(),
          status: nextStatus,
        },
      )
    } else {
      this.db
        .prepare(
          `UPDATE bills SET
            customer_id = ?, customer_snapshot_json = ?, bill_date = ?, due_date = ?,
            order_reference = ?, items_json = ?, subtotal = ?, discount_type = ?,
            discount_value = ?, discount_amount = ?, tax_details_json = ?,
            transportation_charges = ?, additional_charges = ?, grand_total = ?,
            balance_due = ?, payment_status = ?, notes = ?, terms = ?, status = ?,
            updated_at = ?
          WHERE bill_number = ?`,
        )
        .run(
          customer.customerId,
          JSON.stringify(input.customerDetails),
          input.billDate,
          (input.dueDate || '').trim(),
          (input.orderReference || '').trim(),
          JSON.stringify(calc.items),
          calc.subtotal,
          calc.discountType,
          calc.discountValue,
          calc.discountAmount,
          JSON.stringify(calc.taxDetails),
          calc.transportationCharges,
          calc.additionalCharges,
          calc.grandTotal,
          calc.balanceDue,
          calc.paymentStatus,
          (input.notes || '').trim(),
          (input.terms || '').trim(),
          nextStatus,
          now,
          billNumber,
        )
    }

    await this.writeAuditLog({
      billId: billNumber,
      action: nextStatus === 'finalized' ? 'finalized' : 'updated',
      previousValues: {
        subtotal: existing.subtotal,
        grandTotal: existing.grandTotal,
        status: existing.status,
      },
      newValues: {
        subtotal: calc.subtotal,
        grandTotal: calc.grandTotal,
        status: nextStatus,
      },
      adminId: adminEmail,
    })

    const updated = await this.getBillByNumber(billNumber)
    if (!updated) throw new Error('Failed to read updated bill')
    return updated
  }

  async finalizeBill(billNumber: string, adminEmail: string): Promise<BillRecord> {
    await this.init()
    const existing = await this.getBillByNumber(billNumber)
    if (!existing) throw new Error('Bill not found.')
    if (existing.status === 'cancelled') throw new Error('Cancelled bill cannot be finalized.')
    if (existing.status === 'finalized') return existing

    const now = new Date().toISOString()
    if (this.mode === 'mongo') {
      await BillModel.findOneAndUpdate({ billNumber }, { status: 'finalized' })
    } else {
      this.db
        .prepare(`UPDATE bills SET status = 'finalized', updated_at = ? WHERE bill_number = ?`)
        .run(now, billNumber)
    }

    await this.writeAuditLog({
      billId: billNumber,
      action: 'finalized',
      previousValues: { status: existing.status },
      newValues: { status: 'finalized' },
      adminId: adminEmail,
    })

    return (await this.getBillByNumber(billNumber))!
  }

  async createRevisedDraftFromBill(
    sourceBillNumber: string,
    adminEmail: string,
  ): Promise<BillRecord> {
    await this.init()
    const source = await this.getBillByNumber(sourceBillNumber)
    if (!source) throw new Error('Source bill not found.')

    const created = await this.createBill(
      {
        customerId: source.customerId,
        customerDetails: source.customerDetailsSnapshot,
        billDate: new Date().toISOString().slice(0, 10),
        dueDate: source.dueDate,
        orderReference: source.orderReference
          ? `${source.orderReference} (Rev of ${source.billNumber})`
          : `Revision of ${source.billNumber}`,
        items: source.items,
        discountType: source.discountType,
        discountValue: source.discountValue,
        taxLabel: source.taxDetails.taxLabel,
        taxPercent: source.taxDetails.taxPercent,
        transportationCharges: source.transportationCharges,
        additionalCharges: source.additionalCharges,
        notes: source.notes,
        terms: source.terms,
        status: 'draft',
      },
      adminEmail,
    )

    await this.writeAuditLog({
      billId: sourceBillNumber,
      action: 'revised_copy_created',
      previousValues: null,
      newValues: { revisedBillNumber: created.billNumber },
      adminId: adminEmail,
    })

    return created
  }

  async cancelBill(
    billNumber: string,
    reason: string,
    adminEmail: string,
  ): Promise<BillRecord> {
    await this.init()
    const existing = await this.getBillByNumber(billNumber)
    if (!existing) throw new Error('Bill not found.')
    if (existing.status === 'cancelled') return existing

    const now = new Date().toISOString()
    const cleanReason = reason.trim() || 'Cancelled by admin'

    if (this.mode === 'mongo') {
      await BillModel.findOneAndUpdate(
        { billNumber },
        {
          status: 'cancelled',
          cancelledAt: now,
          cancelledReason: cleanReason,
        },
      )
    } else {
      this.db
        .prepare(
          `UPDATE bills SET status = 'cancelled', cancelled_at = ?, cancelled_reason = ?, updated_at = ? WHERE bill_number = ?`,
        )
        .run(now, cleanReason, now, billNumber)
    }

    await this.writeAuditLog({
      billId: billNumber,
      action: 'cancelled',
      previousValues: { status: existing.status },
      newValues: { status: 'cancelled', reason: cleanReason },
      adminId: adminEmail,
    })

    return (await this.getBillByNumber(billNumber))!
  }

  async recordPayment(
    billNumber: string,
    input: {
      amount: number
      paymentMethod: PaymentMethod
      paymentDate: string
      transactionReference?: string
    },
    adminEmail: string,
  ): Promise<{ bill: BillRecord; payment: PaymentRecord }> {
    await this.init()
    const bill = await this.getBillByNumber(billNumber)
    if (!bill) throw new Error('Bill not found.')
    if (bill.status === 'cancelled') {
      throw new Error('Cannot record payments on a cancelled bill.')
    }

    const amount = roundCurrency(input.amount)
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Payment amount must be greater than zero.')
    }
    if (amount > bill.balanceDue + 0.001) {
      throw new Error(
        `Payment amount (₹${amount}) exceeds Balance Due (₹${bill.balanceDue}).`,
      )
    }

    const now = new Date().toISOString()
    let paymentRecord: PaymentRecord

    if (this.mode === 'mongo') {
      const doc = await PaymentModel.create({
        billId: billNumber,
        amount,
        paymentMethod: input.paymentMethod,
        paymentDate: input.paymentDate,
        transactionReference: (input.transactionReference || '').trim(),
        recordedBy: adminEmail,
      })
      paymentRecord = {
        id: String(doc._id),
        billId: billNumber,
        amount,
        paymentMethod: input.paymentMethod,
        paymentDate: input.paymentDate,
        transactionReference: (input.transactionReference || '').trim(),
        recordedBy: adminEmail,
        createdAt: now,
      }
    } else {
      const id = crypto.randomUUID()
      this.db
        .prepare(
          `INSERT INTO payments (id, bill_id, amount, payment_method, payment_date, transaction_reference, recorded_by, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          billNumber,
          amount,
          input.paymentMethod,
          input.paymentDate,
          (input.transactionReference || '').trim(),
          adminEmail,
          now,
        )
      paymentRecord = {
        id,
        billId: billNumber,
        amount,
        paymentMethod: input.paymentMethod,
        paymentDate: input.paymentDate,
        transactionReference: (input.transactionReference || '').trim(),
        recordedBy: adminEmail,
        createdAt: now,
      }
    }

    // Recompute exact totals from all persisted payments
    const payments = await this.listPaymentsForBill(billNumber)
    const totalPaid = roundCurrency(payments.reduce((s, p) => s + p.amount, 0))
    const balanceDue = roundCurrency(Math.max(0, bill.grandTotal - totalPaid))
    const paymentStatus: BillPaymentStatus =
      totalPaid <= 0
        ? 'unpaid'
        : balanceDue <= 0
          ? 'paid'
          : 'partially_paid'

    if (this.mode === 'mongo') {
      await BillModel.findOneAndUpdate(
        { billNumber },
        {
          amountPaid: totalPaid,
          balanceDue,
          paymentStatus,
        },
      )
    } else {
      this.db
        .prepare(
          `UPDATE bills SET amount_paid = ?, balance_due = ?, payment_status = ?, updated_at = ? WHERE bill_number = ?`,
        )
        .run(totalPaid, balanceDue, paymentStatus, now, billNumber)
    }

    await this.writeAuditLog({
      billId: billNumber,
      action: 'payment_recorded',
      previousValues: {
        amountPaid: bill.amountPaid,
        balanceDue: bill.balanceDue,
        paymentStatus: bill.paymentStatus,
      },
      newValues: {
        paymentAmount: amount,
        paymentMethod: input.paymentMethod,
        amountPaid: totalPaid,
        balanceDue,
        paymentStatus,
      },
      adminId: adminEmail,
    })

    const updatedBill = (await this.getBillByNumber(billNumber))!
    return { bill: updatedBill, payment: paymentRecord }
  }

  async listPaymentsForBill(billNumber: string): Promise<PaymentRecord[]> {
    await this.init()
    if (this.mode === 'mongo') {
      const docs = await PaymentModel.find({ billId: billNumber })
        .sort({ createdAt: -1 })
        .lean()
      return docs.map((d) => ({
        id: String(d._id),
        billId: String(d.billId),
        amount: Number(d.amount),
        paymentMethod: d.paymentMethod as PaymentMethod,
        paymentDate: String(d.paymentDate),
        transactionReference: String(d.transactionReference || ''),
        recordedBy: String(d.recordedBy),
        createdAt: new Date(d.createdAt as string | Date).toISOString(),
      }))
    }

    const rows = this.db
      .prepare(`SELECT * FROM payments WHERE bill_id = ? ORDER BY created_at DESC`)
      .all(billNumber) as Record<string, unknown>[]
    return rows.map((r) => ({
      id: String(r.id),
      billId: String(r.bill_id),
      amount: Number(r.amount),
      paymentMethod: r.payment_method as PaymentMethod,
      paymentDate: String(r.payment_date),
      transactionReference: String(r.transaction_reference || ''),
      recordedBy: String(r.recorded_by),
      createdAt: String(r.created_at),
    }))
  }

  async listAuditLogsForBill(billNumber: string): Promise<AuditLogRecord[]> {
    await this.init()
    if (this.mode === 'mongo') {
      const docs = await AuditLogModel.find({ billId: billNumber })
        .sort({ timestamp: -1 })
        .lean()
      return docs.map((d) => ({
        id: String(d._id),
        billId: String(d.billId),
        action: d.action as AuditLogRecord['action'],
        previousValues: (d.previousValues || null) as Record<string, unknown> | null,
        newValues: (d.newValues || null) as Record<string, unknown> | null,
        adminId: String(d.adminId),
        timestamp: String(d.timestamp),
      }))
    }

    const rows = this.db
      .prepare(`SELECT * FROM audit_logs WHERE bill_id = ? ORDER BY timestamp DESC`)
      .all(billNumber) as Record<string, unknown>[]
    return rows.map((r) => ({
      id: String(r.id),
      billId: String(r.bill_id),
      action: r.action as AuditLogRecord['action'],
      previousValues: r.previous_values_json
        ? JSON.parse(String(r.previous_values_json))
        : null,
      newValues: r.new_values_json
        ? JSON.parse(String(r.new_values_json))
        : null,
      adminId: String(r.admin_id),
      timestamp: String(r.timestamp),
    }))
  }

  async writeAuditLog(input: Omit<AuditLogRecord, 'id' | 'timestamp'>) {
    await this.init()
    const timestamp = new Date().toISOString()
    if (this.mode === 'mongo') {
      await AuditLogModel.create({
        ...input,
        timestamp,
      })
      return
    }

    this.db
      .prepare(
        `INSERT INTO audit_logs (id, bill_id, action, previous_values_json, new_values_json, admin_id, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        crypto.randomUUID(),
        input.billId,
        input.action,
        input.previousValues ? JSON.stringify(input.previousValues) : null,
        input.newValues ? JSON.stringify(input.newValues) : null,
        input.adminId,
        timestamp,
      )
  }

  async listBills(params: {
    search?: string
    paymentStatus?: string
    status?: string
    fromDate?: string
    toDate?: string
  }): Promise<BillRecord[]> {
    await this.init()
    let rows: BillRecord[] = []
    if (this.mode === 'mongo') {
      const docs = await BillModel.find().sort({ createdAt: -1 }).lean()
      rows = docs.map((d) => this.mapMongoBill(d))
    } else {
      const raw = this.db
        .prepare(`SELECT * FROM bills ORDER BY created_at DESC`)
        .all() as Record<string, unknown>[]
      rows = raw.map((r) => this.mapSqliteBill(r))
    }

    const search = (params.search || '').trim().toLowerCase()
    const payStatus = (params.paymentStatus || '').trim()
    const billStatus = (params.status || '').trim()
    const fromDate = (params.fromDate || '').trim()
    const toDate = (params.toDate || '').trim()

    return rows.filter((b) => {
      if (payStatus && payStatus !== 'all' && b.paymentStatus !== payStatus) return false
      if (billStatus && billStatus !== 'all' && b.status !== billStatus) return false
      if (fromDate && b.billDate < fromDate) return false
      if (toDate && b.billDate > toDate) return false
      if (search) {
        const hay = [
          b.billNumber,
          b.customerDetailsSnapshot.name,
          b.customerDetailsSnapshot.mobile,
          b.orderReference,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(search)) return false
      }
      return true
    })
  }

  async getBillByNumber(billNumber: string): Promise<BillRecord | null> {
    await this.init()
    if (this.mode === 'mongo') {
      const doc = await BillModel.findOne({ billNumber }).lean()
      return doc ? this.mapMongoBill(doc) : null
    }
    const row = this.db
      .prepare(`SELECT * FROM bills WHERE bill_number = ?`)
      .get(billNumber) as Record<string, unknown> | undefined
    return row ? this.mapSqliteBill(row) : null
  }

  async getBillByPdfToken(token: string): Promise<BillRecord | null> {
    await this.init()
    if (!token) return null
    if (this.mode === 'mongo') {
      const doc = await BillModel.findOne({ pdfAccessToken: token }).lean()
      return doc ? this.mapMongoBill(doc) : null
    }
    const row = this.db
      .prepare(`SELECT * FROM bills WHERE pdf_access_token = ?`)
      .get(token) as Record<string, unknown> | undefined
    return row ? this.mapSqliteBill(row) : null
  }

  async getBillingStats(): Promise<BillingStats> {
    const bills = await this.listBills({})
    const today = new Date().toISOString().slice(0, 10)
    const activeBills = bills.filter((b) => b.status !== 'cancelled')

    const stats: BillingStats = {
      totalBills: bills.length,
      todaysBills: bills.filter((b) => b.billDate === today).length,
      totalBilledAmount: roundCurrency(
        activeBills.reduce((s, b) => s + b.grandTotal, 0),
      ),
      amountReceived: roundCurrency(
        activeBills.reduce((s, b) => s + b.amountPaid, 0),
      ),
      outstandingAmount: roundCurrency(
        activeBills.reduce((s, b) => s + b.balanceDue, 0),
      ),
      paidBills: activeBills.filter((b) => b.paymentStatus === 'paid').length,
      partiallyPaidBills: activeBills.filter(
        (b) => b.paymentStatus === 'partially_paid',
      ).length,
      unpaidBills: activeBills.filter((b) => b.paymentStatus === 'unpaid').length,
    }
    return stats
  }

  private mapMongoCustomer(doc: Record<string, unknown>): CustomerRecord {
    return {
      customerId: String(doc.customerId),
      name: String(doc.name),
      mobile: String(doc.mobile),
      email: String(doc.email || ''),
      billingAddress: String(doc.billingAddress),
      serviceLocation: String(doc.serviceLocation || ''),
      createdAt: new Date(doc.createdAt as string | Date).toISOString(),
      updatedAt: new Date(doc.updatedAt as string | Date).toISOString(),
    }
  }

  private mapSqliteCustomer(row: Record<string, unknown>): CustomerRecord {
    return {
      customerId: String(row.customer_id),
      name: String(row.name),
      mobile: String(row.mobile),
      email: String(row.email || ''),
      billingAddress: String(row.billing_address),
      serviceLocation: String(row.service_location || ''),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }
  }

  private mapMongoBill(doc: Record<string, unknown>): BillRecord {
    return {
      billNumber: String(doc.billNumber),
      customerId: String(doc.customerId),
      customerDetailsSnapshot: doc.customerDetailsSnapshot as BillCustomerSnapshot,
      billDate: String(doc.billDate),
      dueDate: String(doc.dueDate || ''),
      orderReference: String(doc.orderReference || ''),
      items: (doc.items || []) as BillLineItem[],
      subtotal: Number(doc.subtotal || 0),
      discountType: (doc.discountType as 'fixed' | 'percent') || 'fixed',
      discountValue: Number(doc.discountValue || 0),
      discountAmount: Number(doc.discountAmount || 0),
      taxDetails: doc.taxDetails as BillRecord['taxDetails'],
      transportationCharges: Number(doc.transportationCharges || 0),
      additionalCharges: Number(doc.additionalCharges || 0),
      grandTotal: Number(doc.grandTotal || 0),
      amountPaid: Number(doc.amountPaid || 0),
      balanceDue: Number(doc.balanceDue || 0),
      paymentStatus: doc.paymentStatus as BillPaymentStatus,
      notes: String(doc.notes || ''),
      terms: String(doc.terms || ''),
      pdfAccessToken: String(doc.pdfAccessToken),
      createdBy: String(doc.createdBy),
      status: doc.status as BillLifecycleStatus,
      cancelledAt: String(doc.cancelledAt || ''),
      cancelledReason: String(doc.cancelledReason || ''),
      createdAt: new Date(doc.createdAt as string | Date).toISOString(),
      updatedAt: new Date(doc.updatedAt as string | Date).toISOString(),
    }
  }

  private mapSqliteBill(row: Record<string, unknown>): BillRecord {
    return {
      billNumber: String(row.bill_number),
      customerId: String(row.customer_id),
      customerDetailsSnapshot: JSON.parse(String(row.customer_snapshot_json)),
      billDate: String(row.bill_date),
      dueDate: String(row.due_date || ''),
      orderReference: String(row.order_reference || ''),
      items: JSON.parse(String(row.items_json)),
      subtotal: Number(row.subtotal || 0),
      discountType: (row.discount_type as 'fixed' | 'percent') || 'fixed',
      discountValue: Number(row.discount_value || 0),
      discountAmount: Number(row.discount_amount || 0),
      taxDetails: JSON.parse(String(row.tax_details_json)),
      transportationCharges: Number(row.transportation_charges || 0),
      additionalCharges: Number(row.additional_charges || 0),
      grandTotal: Number(row.grand_total || 0),
      amountPaid: Number(row.amount_paid || 0),
      balanceDue: Number(row.balance_due || 0),
      paymentStatus: row.payment_status as BillPaymentStatus,
      notes: String(row.notes || ''),
      terms: String(row.terms || ''),
      pdfAccessToken: String(row.pdf_access_token),
      createdBy: String(row.created_by),
      status: row.status as BillLifecycleStatus,
      cancelledAt: String(row.cancelled_at || ''),
      cancelledReason: String(row.cancelled_reason || ''),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }
  }
}

export const billingStore = new BillingStore()
