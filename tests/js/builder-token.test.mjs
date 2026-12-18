import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import axios from 'axios'

test('builder token query uses PHP array syntax for one additional document', () => {
const config = {
url: '/apps/docuseal_nc_app/builder-token/1001',
params: { templateId: undefined, additionalFileIds: [1002] },
paramsSerializer: { indexes: false },
}
const uri = axios.getUri(config)
assert.match(uri, /additionalFileIds%5B%5D=1002/)
assert.doesNotMatch(uri, /additionalFileIds=1002/)
})

test('builder token query preserves multiple additional document IDs', () => {
const config = {
url: '/apps/docuseal_nc_app/builder-token/1001',
params: { templateId: undefined, additionalFileIds: [1002, 1003] },
paramsSerializer: { indexes: false },
}
const uri = axios.getUri(config)
assert.match(uri, /additionalFileIds%5B%5D=1002/)
assert.match(uri, /additionalFileIds%5B%5D=1003/)
})

test('modal uses the PHP-compatible serializer, not the scalar-producing null option', () => {
const source = readFileSync('src/components/DocuSealModal.vue', 'utf8')
assert.match(source, /paramsSerializer: \{ indexes: false \}/)
assert.doesNotMatch(source, /paramsSerializer: \{ indexes: null \}/)
})
