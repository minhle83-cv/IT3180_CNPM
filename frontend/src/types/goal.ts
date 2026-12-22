import type { Goal } from './common'

// Kiểu riêng của module mục tiêu, khớp docs/api.md mục 9.
export type GoalInput = { name: string; targetAmount: number; deadline: string }
export type DepositInput = { amount: number; depositDate: string }
export type Deposit = { id: number; amount: number; depositDate: string }
export type GoalDetail = Goal & { deposits: Deposit[] }
export type DepositResult = { goal: Goal; justCompleted: boolean }
