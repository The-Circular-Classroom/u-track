export type InventoryGroup = 'schoolStock' | 'psg' | 'repurposing' | 'waste'

export function getInventoryGroup(status: string, storedAt: string): InventoryGroup | null {
  if (status === 'GeneralOffice' && storedAt === 'School') return 'schoolStock'
  if (status === 'ForSale' && storedAt === 'School') return 'psg'
  if (status === 'ForRepurpose' && storedAt === 'TCC') return 'repurposing'
  if (status === 'Disposed' && storedAt === 'Exited') return 'waste'
  return null
}

export function isCurrentInventoryGroup(group: InventoryGroup | null): boolean {
  return group !== null && group !== 'waste'
}
