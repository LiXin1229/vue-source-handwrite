import { describe, expect, test } from 'vitest'
import { getSequence } from '../src/getSequence'

describe('renderer: getSequence', () => {
  test('getSequence', () => {
    expect(getSequence([1, 3, 5, 2, 7])).toEqual([0, 1, 2, 4])

    // 旧 [A, B, C, D, E]
    // 新 [B, A ,C, E, D] -> [2, 1, 3, 5, 4]
    // 最长递增子序列 [1, 3, 4] 在新序列的下标 -> [1, 2, 4]
    expect(getSequence([2, 1, 3, 5, 4])).toEqual([1, 2, 4])

    // 旧 [A, B, C, D]
    // 新 [A, B, F, C, D] -> [1, 2, 0, 3, 4]
    // 最长递增子序列 [1, 2, 3, 4] 在新序列的下标 -> [0, 1, 3, 4]
    expect(getSequence([1, 2, 0, 3, 4])).toEqual([0, 1, 3, 4])

    expect(getSequence([3, 1, 2, 0])).toEqual([1, 2])
    expect(getSequence([1, 2, 3, 4])).toEqual([0, 1, 2, 3])
    expect(getSequence([0, 5, 0])).toEqual([0, 1])
    expect(getSequence([2, 0, 3, 0, 4])).toEqual([0, 2, 4])
    expect(getSequence([5, 0, 4, 0, 3])).toEqual([4])
  })

  test('binarySearch', () => {
    const nums = [1, 3, 4, 5]
    function binarySearch(target: number) {
      let left = 0
      let right = nums.length - 1
      let mid: number
      while (left <= right) {
        mid = (left + right) >> 1
        if (target <= nums[mid]) {
          right = mid - 1
        } else {
          left = mid + 1
        }
      }
      return left
    }
    expect(binarySearch(1)).toBe(0)
    expect(binarySearch(2)).toBe(1)
    expect(binarySearch(3)).toBe(1)
    expect(binarySearch(4)).toBe(2)
    expect(binarySearch(5)).toBe(3)
  })
})
