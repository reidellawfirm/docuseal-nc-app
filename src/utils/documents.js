export const MAX_SIGNING_DOCUMENTS = 20
export const SIGNING_MIME_TYPES = [
	'application/pdf',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	'application/msword',
	'image/png',
	'image/jpeg',
]

export function normalizePickedDocument(node) {
	const fileId = Number(node?.fileid)
	const name = String(node?.basename || node?.displayname || '').trim()
	const mime = String(node?.mime || '')
	if (!Number.isSafeInteger(fileId) || fileId <= 0 || !name) return null
	return {
		id: fileId,
		name,
		mime,
		path: String(node?.path || ''),
	}
}

export function addPickedDocuments(current, picked, primary) {
	const documents = [...current]
	const seen = new Set(documents.map(document => document.id))
	const errors = []
	for (const node of picked) {
		const document = normalizePickedDocument(node)
		if (!document) {
			errors.push('invalid_file')
			continue
		}
		if (seen.has(document.id)) continue
		if (!SIGNING_MIME_TYPES.includes(document.mime)) {
			errors.push('unsupported_type')
			continue
		}
		if (document.mime !== 'application/pdf') {
			errors.push('pdf_only')
			continue
		}
		if (primary?.mime !== 'application/pdf') {
			errors.push('primary_pdf_required')
			continue
		}
		if (documents.length >= MAX_SIGNING_DOCUMENTS) {
			errors.push('too_many')
			break
		}
		documents.push(document)
		seen.add(document.id)
	}
	return { documents, errors: [...new Set(errors)] }
}

export function additionalDocumentIds(documents) {
	return documents.slice(1).map(document => document.id)
}

export function validateDocumentSet(documents) {
	if (!Array.isArray(documents) || documents.length === 0) return 'no_documents'
	if (documents.length > MAX_SIGNING_DOCUMENTS) return 'too_many'
	if (new Set(documents.map(document => document.id)).size !== documents.length) {
		return 'duplicate_document'
	}
	if (documents.length > 1 && documents.some(document => document.mime !== 'application/pdf')) {
		return 'pdf_only'
	}
	return null
}
