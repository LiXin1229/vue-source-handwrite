import { isArray } from '@myvue/shared'

export type SchedulerJob = () => any
export type SchedulerJobs = SchedulerJob | SchedulerJob[]

const pendingPostFlushCbs: SchedulerJob[] = [] // 后置任务队列
const queue: SchedulerJob[] = [] // 主任务队列

// 当前正在执行的刷新 Promise，用于 nextTick 关联微任务
let currentFlushPromise: Promise<void> | null = null

export function nextTick(fn?: () => any) {
  const p = currentFlushPromise ?? Promise.resolve()
  return fn ? p.then(fn) : p
}

// 将 job 加入主任务队列
export function queueJob(job: SchedulerJob) {
  if (!queue.includes(job)) {
    queue.push(job)
  }

  queueFlush()
}

// 将回调加入后置任务队列
export function queuePostFlushCb(cb: SchedulerJobs) {
  if (!isArray(cb)) {
    pendingPostFlushCbs.push(cb)
  } else {
    pendingPostFlushCbs.push(...cb)
  }

  queueFlush()
}

// 将 flushJobs 放入微任务队列
function queueFlush() {
  currentFlushPromise = Promise.resolve().then(flushJobs)
}

// 执行 主任务队列 + 后置回调队列
function flushJobs() {
  try {
    for (let i = 0; i < queue.length; i++) {
      const job = queue[i]
      job()
    }
  } finally {
    queue.length = 0
    flushPostFlushCbs()
  }
}

// 执行 后置刷新回调队列
function flushPostFlushCbs() {
  for (let i = 0; i < pendingPostFlushCbs.length; i++) {
    const job = pendingPostFlushCbs[i]
    job()
  }
}
