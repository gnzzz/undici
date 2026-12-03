'use strict'

const { test } = require('node:test')
const { spawnSync } = require('node:child_process')
const { tspl } = require('@matteo.collina/tspl')

// A FastTimer callback that throws must not stop the tick: the timers behind
// it and every later one would never fire, so no headers or body timeout
// would ever expire again in a process that survives the throw.
test('a throwing FastTimer callback does not stop the other timers', (t) => {
  t = tspl(t, { plan: 2 })

  const script = `
    const timers = require(${JSON.stringify(require.resolve('../lib/util/timers'))})
    const seen = []
    process.on('uncaughtException', (err) => seen.push(err.message))
    timers.setTimeout(() => { throw new Error('boom') }, 1100)
    timers.setTimeout(() => {
      seen.push('second')
      console.log(JSON.stringify(seen))
      process.exit(0)
    }, 2100)
    setTimeout(() => {
      console.log(JSON.stringify(seen))
      process.exit(1)
    }, 6000)
  `
  const { status, stdout } = spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' })

  t.strictEqual(status, 0, 'the second timer fired')
  t.deepStrictEqual(JSON.parse(stdout), ['boom', 'second'])
})
