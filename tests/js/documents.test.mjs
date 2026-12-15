import test from 'node:test'
import assert from 'node:assert/strict'
import {
addPickedDocuments,
additionalDocumentIds,
MAX_SIGNING_DOCUMENTS,
normalizePickedDocument,
validateDocumentSet,
} from '../../src/utils/documents.js'

const primary = { id: 1, name: 'agreement.pdf', mime: 'application/pdf', path: '/agreement.pdf' }
const pdf = (id, name = `document-${id}.pdf`) => ({ fileid: id, basename: name, mime: 'application/pdf', path: `/${name}` })

test('normalizes a Nextcloud file node without trusting its path for authorization', () => {
assert.deepEqual(normalizePickedDocument(pdf(2)), {
id: 2, name: 'document-2.pdf', mime: 'application/pdf', path: '/document-2.pdf',
})
assert.equal(normalizePickedDocument({ basename: 'missing-id.pdf', mime: 'application/pdf' }), null)
})

test('adds additional PDFs in selection order and preserves the primary document', () => {
const result = addPickedDocuments([primary], [pdf(2), pdf(3)], primary)
assert.deepEqual(result.errors, [])
assert.deepEqual(result.documents.map(document => document.id), [1, 2, 3])
assert.deepEqual(additionalDocumentIds(result.documents), [2, 3])
})

test('deduplicates the original and repeatedly picked documents', () => {
const result = addPickedDocuments([primary], [pdf(1), pdf(2), pdf(2)], primary)
assert.deepEqual(result.documents.map(document => document.id), [1, 2])
assert.equal(validateDocumentSet(result.documents), null)
})

test('rejects non-PDF and invalid picks for a multi-document request', () => {
const result = addPickedDocuments([primary], [
{ fileid: 4, basename: 'notes.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
{ basename: 'invalid.pdf', mime: 'application/pdf' },
], primary)
assert.deepEqual(result.errors.sort(), ['invalid_file', 'pdf_only'])
assert.deepEqual(result.documents, [primary])
})

test('multi-document requests require a PDF primary document', () => {
const docxPrimary = { id: 1, name: 'agreement.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
const result = addPickedDocuments([docxPrimary], [pdf(2)], docxPrimary)
assert.deepEqual(result.errors, ['primary_pdf_required'])
assert.equal(validateDocumentSet([docxPrimary, normalizePickedDocument(pdf(2))]), 'pdf_only')
assert.equal(validateDocumentSet([docxPrimary]), null, 'existing single-document DOCX flow remains valid')
})

test('enforces the document limit without dropping existing selections', () => {
const documents = Array.from({ length: MAX_SIGNING_DOCUMENTS }, (_, index) => normalizePickedDocument(pdf(index + 1)))
const result = addPickedDocuments(documents, [pdf(MAX_SIGNING_DOCUMENTS + 1)], primary)
assert.deepEqual(result.errors, ['too_many'])
assert.equal(result.documents.length, MAX_SIGNING_DOCUMENTS)
assert.equal(validateDocumentSet([...documents, normalizePickedDocument(pdf(99))]), 'too_many')
})

test('rejects duplicate IDs and empty sets at submission validation', () => {
assert.equal(validateDocumentSet([]), 'no_documents')
assert.equal(validateDocumentSet([primary, primary]), 'duplicate_document')
})
