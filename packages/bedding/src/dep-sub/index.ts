import { EventBus } from './base-publish-subscription'

export const main = () => {
  testBase()
}

const testBase = () => {
  const eventBus = new EventBus()

  const handleClick = (e: any) => {
    console.log('1: ', e)
  }

  eventBus.on('click', handleClick)

  eventBus.on('click', (e) => {
    console.log('2: ', e)
  })

  // eventBus.emit('click', { target: { name: 'div' } })
  eventBus.emit('click', 'isomer')

  eventBus.off('click', handleClick)

  eventBus.emit('click', 'isomer twice')
}
