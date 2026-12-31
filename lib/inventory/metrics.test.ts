import { describe, expect, it } from 'vitest'
import { getInventoryGroup, isCurrentInventoryGroup } from './metrics'

describe('inventory metric groups', () => {
  it('classifies only the supported status/location combinations', () => {
    expect(getInventoryGroup('GeneralOffice', 'School')).toBe('schoolStock')
    expect(getInventoryGroup('ForSale', 'School')).toBe('psg')
    expect(getInventoryGroup('ForRepurpose', 'TCC')).toBe('repurposing')
    expect(getInventoryGroup('Disposed', 'Exited')).toBe('waste')
    expect(getInventoryGroup('Sold', 'Exited')).toBeNull()
    expect(getInventoryGroup('ForRepurpose', 'School')).toBeNull()
  })

  it('keeps waste in all-status snapshots but not current stock', () => {
    expect(isCurrentInventoryGroup(getInventoryGroup('ForSale', 'School'))).toBe(true)
    expect(isCurrentInventoryGroup(getInventoryGroup('Disposed', 'Exited'))).toBe(false)
    expect(isCurrentInventoryGroup(null)).toBe(false)
  })
})
