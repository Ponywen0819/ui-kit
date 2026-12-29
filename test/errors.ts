import { onTestFinished, vi } from 'vitest'

export function Boom({ message }: { message: string }): never {
  throw new Error(message)
}

export function silenceReactErrorLog() {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  onTestFinished(() => log.mockRestore())
}
