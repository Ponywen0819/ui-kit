import { readFileSync } from 'node:fs'

export const STYLES_DIR = 'src/styles'

export function readStyle(name: string): string {
  return readFileSync(`${STYLES_DIR}/${name}`, 'utf8')
}
