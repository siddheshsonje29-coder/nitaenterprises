export function numberToIndianRupeesWords(amount: number): string {
  const safe = Math.max(0, Number(amount) || 0)
  const rupees = Math.floor(safe)
  const paise = Math.round((safe - rupees) * 100)

  if (rupees === 0 && paise === 0) {
    return 'Rupees Zero Only'
  }

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ]
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ]

  function twoDigits(n: number): string {
    if (n === 0) return ''
    if (n < 20) return ones[n]
    const t = Math.floor(n / 10)
    const o = n % 10
    return o ? `${tens[t]} ${ones[o]}` : tens[t]
  }

  function convertInteger(n: number): string {
    if (n === 0) return ''
    const parts: string[] = []
    const crore = Math.floor(n / 10000000)
    const lakh = Math.floor((n % 10000000) / 100000)
    const thousand = Math.floor((n % 100000) / 1000)
    const hundred = Math.floor((n % 1000) / 100)
    const rest = n % 100

    if (crore > 0) parts.push(`${convertInteger(crore)} Crore`)
    if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`)
    if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`)
    if (hundred > 0) parts.push(`${ones[hundred]} Hundred`)
    if (rest > 0) parts.push(twoDigits(rest))
    return parts.join(' ').trim()
  }

  const rupeeWords = rupees > 0 ? `Rupees ${convertInteger(rupees)}` : ''
  const paiseWords = paise > 0 ? `and ${twoDigits(paise)} Paise` : ''
  return `${[rupeeWords, paiseWords].filter(Boolean).join(' ')} Only`
}
