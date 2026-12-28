import fs from 'node:fs'
import path from 'node:path'

const file = path.resolve('dist/index.d.ts')
if (!fs.existsSync(file)) {
  console.error('dist/index.d.ts not found, run `pnpm build` first')
  process.exit(1)
}
const text = fs.readFileSync(file, 'utf8')
const bytes = Buffer.byteLength(text)

function extractNamespaces(source) {
  const blocks = []
  const re = /declare namespace __VLS_PrettifyGlobal(?:\$\d+)? \{/g
  let match
  while ((match = re.exec(source))) {
    const start = match.index
    let i = source.indexOf('{', start)
    let depth = 0
    let end = i
    for (; i < source.length; i++) {
      if (source[i] === '{') depth++
      else if (source[i] === '}') {
        depth--
        if (depth === 0) {
          end = i + 1
          break
        }
      }
    }
    blocks.push(source.slice(start, end))
    re.lastIndex = end
  }
  return blocks
}

const blocks = extractNamespaces(text)
const groups = new Map()
for (const block of blocks) {
  const key = block.replace(/\$\d+/g, '')
  const group = groups.get(key) ?? { count: 0, totalBytes: 0, normalizedBytes: Buffer.byteLength(key), firstLine: '' }
  const blockBytes = Buffer.byteLength(block)
  group.count++
  group.totalBytes += blockBytes
  if (!group.firstLine) group.firstLine = block.split('\n')[0]
  groups.set(key, group)
}

const totalHelperBytes = [...groups.values()].reduce((sum, group) => sum + group.totalBytes, 0)
const uniqueHelperBytes = [...groups.values()].reduce((sum, group) => sum + group.normalizedBytes, 0)

console.log('')
console.log(`dist/index.d.ts: ${bytes} bytes`)
console.log(`__VLS_PrettifyGlobal namespaces: ${blocks.length}`)
console.log(`unique namespaces after normalizing $N: ${groups.size}`)
console.log(`helper namespace bytes: ${totalHelperBytes} (keep one per variant: ${uniqueHelperBytes}, redundant: ${totalHelperBytes - uniqueHelperBytes})`)
for (const group of groups.values()) {
  console.log(`  ${group.count}x copy (${group.normalizedBytes} B normalized each, ${group.totalBytes} B total): ${group.firstLine}`)
}
if (blocks.length > groups.size) {
  console.log('=> duplicated helper namespaces detected')
} else {
  console.log('=> no duplicated helper namespaces')
}
