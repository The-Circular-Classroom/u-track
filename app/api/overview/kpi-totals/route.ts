import { NextRequest, NextResponse } from 'next/server'
import { requireRole } from '@/lib/auth/roles'
import { prisma } from '@/lib/prisma/client'
import { getInventoryGroup } from '@/lib/inventory/metrics'

export async function GET(request: NextRequest) {
  const role = request.headers.get('x-user-role')
  if (!requireRole(role, 'Admin')) {
    return NextResponse.json(
      { error: 'forbidden', message: 'Admin access required' },
      { status: 403 }
    )
  }

  try {
    const balances = await prisma.inventoryBalance.findMany({
      where: {
        quantity: { gt: 0 },
        itemStatus: { in: ['GeneralOffice', 'ForSale', 'ForRepurpose', 'Disposed'] }
      },
      select: {
        quantity: true,
        itemStatus: true,
        storedAt: true,
        itemType: {
          select: {
            category: {
              select: { weightKg: true }
            }
          }
        }
      }
    })

    const totals = {
      totalPieces: 0,
      schoolStock: 0,
      psg: 0,
      repurposing: 0,
      waste: 0,
      totalWeightKg: 0,
    }

    for (const balance of balances) {
      const qty = balance.quantity ?? 0
      const categoryWeight = Number(balance.itemType?.category?.weightKg || 0)
      const weightKg = categoryWeight * qty
      const group = getInventoryGroup(balance.itemStatus, balance.storedAt)
      if (!group) continue

      totals.totalPieces += qty
      totals.totalWeightKg += weightKg

      totals[group] += qty
    }

    totals.totalWeightKg = Number(totals.totalWeightKg.toFixed(3))

    return NextResponse.json({
      success: true,
      message: 'Network KPI totals retrieved successfully',
      data: totals,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: 'database_error', message: error?.message || 'Failed to fetch KPI totals' },
      { status: 500 }
    )
  }
}
