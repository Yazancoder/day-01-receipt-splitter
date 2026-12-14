export interface ReceiptItem {
  id: string
  name: string
  quantity: number
  unitPrice: number
  assignedTo: string[]
}

export interface ReceiptData {
  merchantName: string
  currency: string
  items: ReceiptItem[]
  tax: number
  serviceCharge: number
  tip: number
}

export interface Person {
  id: string
  name: string
}

export type ExtrasSplitMode = "proportional" | "equal"

export interface PersonBreakdown {
  person: Person
  itemsSubtotal: number
  taxShare: number
  serviceChargeShare: number
  tipShare: number
  total: number
  assignedItems: Array<{
    name: string
    shareAmount: number
    splitCount: number
  }>
}

export interface SplitSummary {
  breakdowns: PersonBreakdown[]
  itemsSubtotal: number
  assignedSubtotal: number
  unassignedSubtotal: number
  unassignedItemCount: number
  tax: number
  serviceCharge: number
  tip: number
  grandTotal: number
}

export const DEFAULT_PEOPLE: Person[] = [
  { id: "person-you", name: "You" },
  { id: "person-1", name: "Friend 1" },
]

export const DEMO_RECEIPT: ReceiptData = {
  merchantName: "Bistro Verde",
  currency: "$",
  items: [
    {
      id: "demo-1",
      name: "Truffle Parmesan Fries",
      quantity: 1,
      unitPrice: 12.0,
      assignedTo: ["person-you", "person-1"],
    },
    {
      id: "demo-2",
      name: "Spicy Rigatoni Vodka",
      quantity: 1,
      unitPrice: 22.5,
      assignedTo: ["person-you"],
    },
    {
      id: "demo-3",
      name: "Margherita Wood-Fired Pizza",
      quantity: 1,
      unitPrice: 19.0,
      assignedTo: ["person-1"],
    },
    {
      id: "demo-4",
      name: "Yuzu Matcha Spritz",
      quantity: 2,
      unitPrice: 8.5,
      assignedTo: ["person-you", "person-1"],
    },
    {
      id: "demo-5",
      name: "Tiramisu",
      quantity: 1,
      unitPrice: 11.0,
      assignedTo: ["person-you", "person-1"],
    },
  ],
  tax: 7.43,
  serviceCharge: 4.0,
  tip: 14.0,
}

export function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function formatMoney(amount: number, currency = "$"): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return `${currency}${safe.toFixed(2)}`
}

export function calculateSplit(
  receipt: ReceiptData,
  people: Person[],
  extrasSplitMode: ExtrasSplitMode
): SplitSummary {
  const personMap = new Map<string, PersonBreakdown>()
  for (const person of people) {
    personMap.set(person.id, {
      person,
      itemsSubtotal: 0,
      taxShare: 0,
      serviceChargeShare: 0,
      tipShare: 0,
      total: 0,
      assignedItems: [],
    })
  }

  let itemsSubtotal = 0
  let assignedSubtotal = 0
  let unassignedSubtotal = 0
  let unassignedItemCount = 0

  for (const item of receipt.items) {
    const lineTotal = roundCents(item.quantity * item.unitPrice)
    itemsSubtotal = roundCents(itemsSubtotal + lineTotal)

    const validAssignees = item.assignedTo.filter((id) => personMap.has(id))
    if (validAssignees.length === 0) {
      unassignedSubtotal = roundCents(unassignedSubtotal + lineTotal)
      unassignedItemCount += 1
      continue
    }

    assignedSubtotal = roundCents(assignedSubtotal + lineTotal)
    const share = lineTotal / validAssignees.length
    for (const personId of validAssignees) {
      const entry = personMap.get(personId)!
      entry.itemsSubtotal += share
      entry.assignedItems.push({
        name: item.quantity > 1 ? `${item.name} (×${item.quantity})` : item.name,
        shareAmount: share,
        splitCount: validAssignees.length,
      })
    }
  }

  const count = people.length
  const useProportional =
    extrasSplitMode === "proportional" && assignedSubtotal > 0

  const breakdowns = people.map((person) => {
    const entry = personMap.get(person.id)!
    const ratio = useProportional
      ? entry.itemsSubtotal / assignedSubtotal
      : count > 0
        ? 1 / count
        : 0

    const taxShare = roundCents(receipt.tax * ratio)
    const serviceChargeShare = roundCents(receipt.serviceCharge * ratio)
    const tipShare = roundCents(receipt.tip * ratio)
    const itemsRounded = roundCents(entry.itemsSubtotal)
    const total = roundCents(
      itemsRounded + taxShare + serviceChargeShare + tipShare
    )

    return {
      ...entry,
      itemsSubtotal: itemsRounded,
      taxShare,
      serviceChargeShare,
      tipShare,
      total,
    }
  })

  const grandTotal = roundCents(
    itemsSubtotal + receipt.tax + receipt.serviceCharge + receipt.tip
  )

  return {
    breakdowns,
    itemsSubtotal,
    assignedSubtotal,
    unassignedSubtotal,
    unassignedItemCount,
    tax: roundCents(receipt.tax),
    serviceCharge: roundCents(receipt.serviceCharge),
    tip: roundCents(receipt.tip),
    grandTotal,
  }
}

export function formatWhatsAppSummary(
  receipt: ReceiptData,
  summary: SplitSummary,
  extrasSplitMode: ExtrasSplitMode
): string {
  const c = receipt.currency || "$"
  const title = receipt.merchantName?.trim()
    ? `*${receipt.merchantName.trim()} — Bill Split*`
    : "*Receipt Bill Split*"

  const lines: string[] = [title, ""]

  for (const b of summary.breakdowns) {
    lines.push(`• *${b.person.name}*: *${formatMoney(b.total, c)}*`)
    if (b.assignedItems.length > 0) {
      const extras = roundCents(
        b.taxShare + b.serviceChargeShare + b.tipShare
      )
      const detailParts = [`Items ${formatMoney(b.itemsSubtotal, c)}`]
      if (extras > 0) {
        detailParts.push(`Tax/Tip ${formatMoney(extras, c)}`)
      }
      lines.push(`  _${detailParts.join(" + ")}_`)
    } else {
      lines.push(`  _No items assigned_`)
    }
  }

  lines.push("")
  lines.push(`Total Bill: *${formatMoney(summary.grandTotal, c)}*`)
  lines.push(
    `_Tax & tip split ${extrasSplitMode === "proportional" ? "proportionally" : "equally"}_`
  )

  if (summary.unassignedItemCount > 0) {
    lines.push(
      `⚠️ _Unassigned items: ${formatMoney(summary.unassignedSubtotal, c)}_`
    )
  }

  return lines.join("\n")
}
