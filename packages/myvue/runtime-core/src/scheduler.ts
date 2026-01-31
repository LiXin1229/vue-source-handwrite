export type SchedulerJob = () => void

const queue: SchedulerJob[] = []
let isFlushing = false

export function queueJob(job: SchedulerJob) {
  if (!queue.includes(job)) {
    queue.push(job)
  }

  if (!isFlushing) {
    isFlushing = true
    Promise.resolve().then(flushJobs)
  }
}

function flushJobs() {
  queue.forEach((job) => job())
  queue.length = 0
  isFlushing = false
}
