// Patch the global environment to include WebSocket from undici
import { type Environment, builtinEnvironments } from 'vitest/environments'
import { WebSocket } from 'undici'

export default <Environment>{
  name: 'happy-dom-polyfill',
  transformMode: 'ssr',
  async setup(global, options) {
    const { teardown } = await builtinEnvironments["happy-dom"].setup(global, options)

    if (typeof global.WebSocket === 'undefined') {
      console.log('Global WebSocket not defined, using undici.WebSocket.')

      Object.defineProperty(global, 'WebSocket', {
        value: WebSocket,
        enumerable: true,
        configurable: true,
        writable: true,
      })
    } else {
        console.log('Global WebSocket is already defined, skipping polyfill.')
    }

    return {
      teardown,
    }
  },
};
