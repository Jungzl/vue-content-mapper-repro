import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { API } = require('typescript/async')

const files = ['src/GenericList.vue', 'src/GenericSelect.vue']
const tsconfig = path.resolve('tsconfig.json')
const api = new API({ cwd: process.cwd(), runExternalCode: true })

try {
  const snapshot = await api.createSnapshot({ openProjects: [tsconfig] })
  const project = snapshot.getConfiguredProject(tsconfig)
  if (!project) throw new Error('No configured project found')
  for (const name of files) {
    const resolved = path.resolve(name)
    const output = await project.program.getDeclarationEmit([resolved])
    let text
    let outputName
    for (const [fileName, file] of output.outputFiles) {
      if (fileName.endsWith('.map')) continue
      if (file.sourceFileName && path.resolve(file.sourceFileName) !== resolved) continue
      text = file.text
      outputName = path.basename(fileName)
    }
    if (!text) throw new Error(`No declaration output for ${name}`)
    const namespaces = text.match(/declare namespace __VLS_PrettifyGlobal(?:\$\d+)? \{/g) ?? []
    console.log(`${name} -> ${outputName}: ${Buffer.byteLength(text)} bytes, ${namespaces.length} __VLS_PrettifyGlobal namespace(s)`)
  }
} finally {
  await api.close()
}
