// Freeze the V8 references in this historical comparison after shipping its winners.
import { execFileSync } from 'node:child_process'

export function original(module) {
  return execFileSync('git', ['show', 'b4a6c7c:src/arcade/low-tide/' + module + '.ts'], {
    cwd: import.meta.dirname,
    encoding: 'utf8',
  })
}
