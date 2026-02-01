import { Component, h, nodeOps, queueJob, render } from '@myvue/runtime-dom'
import { describe, expect, test, vi } from 'vitest'

describe('scheduler', () => {
  describe('queueJob', () => {
    test('basic usage', async () => {
      const calls: string[] = []
      const job1 = () => {
        calls.push('job1')
      }
      const job2 = () => {
        calls.push('job2')
      }
      queueJob(job1)
      queueJob(job2)
      expect(calls).toEqual([])
      await Promise.resolve()
      expect(calls).toEqual(['job1', 'job2'])
    })

    test.skip("should insert jobs in ascending order of job's id when flushing", async () => {
      const calls: string[] = []
      const job1 = () => {
        calls.push('job1')

        queueJob(job2)
        queueJob(job3)
      }

      const job2 = () => {
        calls.push('job2')
        queueJob(job4)
        queueJob(job5)
      }
      job2.id = 10

      const job3 = () => {
        calls.push('job3')
      }
      job3.id = 1

      const job4 = () => {
        calls.push('job4')
      }

      const job5 = () => {
        calls.push('job5')
      }

      queueJob(job1)

      expect(calls).toEqual([])
      await Promise.resolve()
      expect(calls).toEqual(['job1', 'job3', 'job2', 'job4', 'job5'])
    })
  })
})
