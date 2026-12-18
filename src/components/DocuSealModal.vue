<template>
	<NcModal v-if="show" :size="step === 'builder' ? 'full' : 'large'" @close="close">
		<div class="docuseal-modal" :class="{ 'builder-active': step === 'builder' }">
			<!-- ============ STEP: BUILDER ============ -->
			<div v-if="step === 'builder'" class="builder-view">
				<div class="builder-toolbar">
					<NcButton type="tertiary" @click="exitBuilder">
						<template #icon>
							<ArrowLeftIcon :size="20" />
						</template>
						{{ t('docuseal_nc_app', 'Indietro') }}
					</NcButton>
					<h2 class="builder-title">
						{{ t('docuseal_nc_app', 'Configura campi del documento') }}
					</h2>
					<div class="builder-toolbar-spacer" />
				</div>
				<div class="builder-container">
					<DocusealBuilder
						v-if="builderToken"
						:token="builderToken"
						:host="builderHost"
						:language="docuSealLanguage"
						:with-send-button="false"
						:with-sign-yourself-button="false"
						:with-recipients-button="false"
						:with-upload-button="false"
						:with-title="false"
						:with-documents-list="documents.length > 1"
						:autosave="false"
						:save-button-text="t('docuseal_nc_app', 'Salva e continua')"
						:background-color="'#f5f5f5'"
						@save="onBuilderSave"
						@load="onBuilderLoad" />
					<div v-if="loadingBuilder" class="builder-loading">
						<NcLoadingIcon :size="44" />
						<p>{{ t('docuseal_nc_app', 'Caricamento editor...') }}</p>
					</div>
				</div>
			</div>

			<!-- ============ STEP: CONFIG / READY ============ -->
			<div v-else class="config-view">
				<h2>{{ t('docuseal_nc_app', 'Richiedi firma') }}</h2>
				<p class="subtitle">
					{{ t('docuseal_nc_app', 'Documento:') }} <strong>{{ fileName }}</strong>
				</p>

				<div v-if="signMode === 'direct'" class="documents-section">
					<label>{{ t('docuseal_nc_app', 'Documents') }}</label>
					<ul class="document-list">
						<li v-for="(document, index) in documents" :key="document.id" class="document-row">
							<span class="document-name">
								<strong>{{ document.name }}</strong>
								<small v-if="index === 0">{{ t('docuseal_nc_app', 'Primary document') }}</small>
							</span>
							<NcButton v-if="index > 0" type="tertiary" @click="removeDocument(index)">
								{{ t('docuseal_nc_app', 'Remove') }}
							</NcButton>
						</li>
					</ul>
					<NcButton
						v-if="fileMime === 'application/pdf'"
						type="secondary"
						:disabled="documents.length >= 20"
						@click="pickDocuments">
						{{ t('docuseal_nc_app', 'Add documents') }}
					</NcButton>
					<p class="hint">
						{{ t('docuseal_nc_app', 'Add up to 20 PDF files to one signing request. The completed PDF will be saved beside the original document.') }}
					</p>
					<p v-if="documentsError" class="party-error">
						{{ t('docuseal_nc_app', 'Select unique PDF documents, up to 20 files per request.') }}
					</p>
				</div>

				<!-- Signing mode selector -->
				<div class="mode-selector">
					<NcCheckboxRadioSwitch
						:model-value="signMode"
						value="direct"
						name="sign-mode"
						type="radio"
						@update:model-value="onModeChange($event)">
						{{ t('docuseal_nc_app', 'Invio diretto PDF') }}
					</NcCheckboxRadioSwitch>
					<NcCheckboxRadioSwitch
						:model-value="signMode"
						value="template"
						name="sign-mode"
						type="radio"
						@update:model-value="onModeChange($event)">
						{{ t('docuseal_nc_app', 'Usa template DocuSeal') }}
					</NcCheckboxRadioSwitch>
				</div>

				<!-- ===== DIRECT MODE: Field Builder CTA ===== -->
				<div v-if="signMode === 'direct'" class="builder-cta">
					<div v-if="configuredTemplateId" class="builder-configured">
						<div class="configured-badge">
							<CheckIcon :size="20" />
							<span>{{ t('docuseal_nc_app', 'Campi configurati') }}</span>
						</div>
						<NcButton type="secondary" @click="openBuilder">
							<template #icon>
								<PencilIcon :size="20" />
							</template>
							{{ t('docuseal_nc_app', 'Modifica campi') }}
						</NcButton>
					</div>
					<div v-else class="builder-prompt" @click="openBuilder">
						<div class="builder-prompt-icon">
							<DocuSealIcon :size="32" />
						</div>
						<div class="builder-prompt-text">
							<strong>{{ t('docuseal_nc_app', 'Configura campi firma') }}</strong>
							<p>{{ t('docuseal_nc_app', 'Trascina e posiziona firma, data, testo e altri campi sul documento') }}</p>
						</div>
						<div class="builder-prompt-arrow">
							<ArrowRightIcon :size="24" />
						</div>
					</div>
				</div>

				<!-- ===== TEMPLATE MODE: Template Selector ===== -->
				<div v-if="signMode === 'template'" class="template-section">
					<label>{{ t('docuseal_nc_app', 'Seleziona template') }}</label>
					<NcSelect
						v-model="selectedTemplate"
						:options="templates"
						:loading="loadingTemplates"
						:placeholder="t('docuseal_nc_app', 'Cerca template...')"
						label="name"
						track-by="id"
						@open="loadTemplates"
						@update:model-value="onTemplateSelected" />
					<div v-if="selectedTemplate && templateDetail" class="template-preview">
						<div class="preview-header" @click="showPreview = !showPreview">
							<span>{{ showPreview ? '▾' : '▸' }} {{ t('docuseal_nc_app', 'Anteprima template') }}</span>
						</div>
						<div v-if="showPreview" class="preview-content">
							<p><strong>{{ templateDetail.name }}</strong></p>
							<p v-if="templateDetail.folder_name" class="preview-folder">
								{{ t('docuseal_nc_app', 'Cartella:') }} {{ templateDetail.folder_name }}
							</p>
							<div v-if="templateFields.length" class="preview-fields">
								<p class="preview-fields-title">{{ t('docuseal_nc_app', 'Campi del template:') }}</p>
								<ul>
									<li v-for="field in templateFields" :key="field.name">
										{{ field.name }} <span class="field-type">({{ field.type }})</span>
									</li>
								</ul>
							</div>
							<div v-if="templateDetail.schema && templateDetail.schema.length" class="preview-roles">
								<p class="preview-fields-title">{{ t('docuseal_nc_app', 'Ruoli:') }}</p>
								<span v-for="schema in templateDetail.schema" :key="schema.name" class="role-badge">
									{{ schema.name }}
								</span>
							</div>
						</div>
					</div>
				</div>

				<!-- Recipients -->
				<div class="recipients-section">
					<label>{{ t('docuseal_nc_app', 'Destinatari') }}</label>
					<MultiselectWho v-model="recipients" @update:model-value="onRecipientsChanged" />
					<p class="hint">
						{{ t('docuseal_nc_app', 'Cerca utenti Nextcloud o inserisci indirizzi email') }}
					</p>
					<p class="hint">
						{{ t('docuseal_nc_app', 'For external signers, type the full email address and select the email entry.') }}
					</p>

					<div v-if="showPartyAssignments" class="party-assignments">
						<p class="party-help">
							{{ t('docuseal_nc_app', 'Assign each recipient to a different signing party. The party determines which fields they complete.') }}
						</p>
						<div v-if="showEmbedOption && !selfInRecipients" class="party-assignment-row self-party-row">
							<div class="party-recipient">
								<strong>{{ t('docuseal_nc_app', 'You (embedded signer)') }}</strong>
								<small>{{ t('docuseal_nc_app', 'Your Nextcloud account email') }}</small>
							</div>
							<NcSelect
								v-model="currentUserRole"
								:options="partyNames"
								:clearable="false"
								:searchable="false"
								:placeholder="t('docuseal_nc_app', 'Select signing party')"
								:aria-label="t('docuseal_nc_app', 'Your signing party')" />
						</div>
						<div v-for="recipient in recipients" :key="recipientRoleKey(recipient)" class="party-assignment-row">
							<div class="party-recipient">
								<strong>{{ recipient.displayName }}</strong>
								<small>{{ recipient.type === 'user' ? t('docuseal_nc_app', 'Nextcloud user: ') + recipient.id : recipient.email }}</small>
							</div>
							<NcSelect
								:model-value="recipientRoles[recipientRoleKey(recipient)] || ''"
								:options="partyNames"
								:clearable="false"
								:searchable="false"
								:placeholder="t('docuseal_nc_app', 'Select signing party')"
								:aria-label="t('docuseal_nc_app', 'Signing party for ') + recipient.displayName"
								@update:model-value="setRecipientRole(recipient, $event)" />
						</div>
						<p v-if="roleValidationError" class="party-error">
							{{ t('docuseal_nc_app', 'Assign each recipient to a different valid signing party before sending.') }}
						</p>
					</div>
				</div>

				<!-- Options -->
				<div class="options-section">
					<NcCheckboxRadioSwitch :model-value="sendEmail" @update:model-value="sendEmail = $event">
						{{ t('docuseal_nc_app', 'Invia email di notifica ai destinatari') }}
					</NcCheckboxRadioSwitch>
					<NcCheckboxRadioSwitch :model-value="showEmbedOption" @update:model-value="showEmbedOption = $event">
						{{ t('docuseal_nc_app', 'Firma subito dopo l\'invio (se sei tra i firmatari)') }}
					</NcCheckboxRadioSwitch>
					<p v-if="showEmbedOption" class="hint option-hint">
						{{ t('docuseal_nc_app', 'Dopo l\'invio si aprirà la finestra di firma direttamente qui, senza uscire da Nextcloud.') }}
					</p>
				</div>

				<!-- Expiry date -->
				<div class="expiry-section">
					<NcCheckboxRadioSwitch :model-value="hasExpiry" @update:model-value="hasExpiry = $event">
						{{ t('docuseal_nc_app', 'Imposta scadenza') }}
					</NcCheckboxRadioSwitch>
					<div v-if="hasExpiry" class="expiry-field">
						<input
							v-model="expiryDate"
							type="datetime-local"
							:min="minExpiryDate">
					</div>
				</div>

				<!-- Custom message -->
				<div class="message-section">
					<NcCheckboxRadioSwitch :model-value="customMessage" @update:model-value="customMessage = $event">
						{{ t('docuseal_nc_app', 'Messaggio personalizzato') }}
					</NcCheckboxRadioSwitch>
					<div v-if="customMessage" class="message-fields">
						<input
							v-model="subject"
							type="text"
							:placeholder="t('docuseal_nc_app', 'Oggetto email')">
						<textarea
							v-model="message"
							:placeholder="t('docuseal_nc_app', 'Messaggio per i firmatari...')"
							rows="3" />
					</div>
				</div>

				<!-- Actions -->
				<div class="actions">
					<NcButton type="tertiary" @click="close">
						{{ t('docuseal_nc_app', 'Annulla') }}
					</NcButton>
					<NcButton
						type="primary"
						:disabled="!canSubmit || submitting"
						@click="requestSignature">
						<template #icon>
							<NcLoadingIcon v-if="submitting" :size="20" />
						</template>
						{{ submitting ? t('docuseal_nc_app', 'Invio in corso...') : t('docuseal_nc_app', 'Richiedi firma') }}
					</NcButton>
				</div>

				<!-- Embed signing area -->
				<div v-if="embedUrl" class="embed-section">
					<h3>{{ t('docuseal_nc_app', 'Firma il documento') }}</h3>
					<DocusealForm
						v-if="builderHost"
						:src="embedUrl"
						:host="builderHost"
						:language="docuSealLanguage"
						class="embed-form"
						@error="onSigningError" />
				</div>
			</div>
		</div>
	</NcModal>
</template>

<script>
import NcModal from '@nextcloud/vue/components/NcModal'
import NcButton from '@nextcloud/vue/components/NcButton'
import NcSelect from '@nextcloud/vue/components/NcSelect'
import NcCheckboxRadioSwitch from '@nextcloud/vue/components/NcCheckboxRadioSwitch'
import NcLoadingIcon from '@nextcloud/vue/components/NcLoadingIcon'
import { DocusealBuilder, DocusealForm } from '@docuseal/vue'
import { generateUrl } from '@nextcloud/router'
import { translate as t } from '../utils/translate'
import { getDocuSealLanguage } from '../utils/language'
import {
	buildRecipientRoleAssignments,
	createDefaultParties,
	getCurrentUserId,
	recipientRoleKey,
} from '../utils/recipientRoles'
import { showSuccess, showError, getFilePickerBuilder } from '@nextcloud/dialogs'
import axios from '@nextcloud/axios'
import {
	addPickedDocuments,
	additionalDocumentIds,
	validateDocumentSet,
} from '../utils/documents'
import MultiselectWho from './MultiselectWho.vue'
import DocuSealIcon from '../icons/DocuSealIcon.vue'

// Inline MDI icons to avoid extra dependencies
const ArrowLeftIcon = {
	props: { size: { type: Number, default: 24 } },
	template: '<svg :width="size" :height="size" viewBox="0 0 24 24"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>',
}
const ArrowRightIcon = {
	props: { size: { type: Number, default: 24 } },
	template: '<svg :width="size" :height="size" viewBox="0 0 24 24"><path fill="currentColor" d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8-8-8z"/></svg>',
}
const CheckIcon = {
	props: { size: { type: Number, default: 24 } },
	template: '<svg :width="size" :height="size" viewBox="0 0 24 24"><path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>',
}
const PencilIcon = {
	props: { size: { type: Number, default: 24 } },
	template: '<svg :width="size" :height="size" viewBox="0 0 24 24"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
}

export default {
	name: 'DocuSealModal',

	components: {
		NcModal,
		NcButton,
		NcSelect,
		NcCheckboxRadioSwitch,
		NcLoadingIcon,
		DocusealBuilder,
		DocusealForm,
		MultiselectWho,
		DocuSealIcon,
		ArrowLeftIcon,
		ArrowRightIcon,
		CheckIcon,
		PencilIcon,
	},

	emits: ['close'],

	props: {
		fileId: {
			type: Number,
			required: true,
		},
		fileName: {
			type: String,
			required: true,
		},
		fileMime: {
			type: String,
			default: 'application/pdf',
		},
	},

	data() {
		return {
			show: true,
			step: 'config', // 'config' | 'builder' | 'ready'
			signMode: 'direct',
			// Builder
			builderToken: null,
			builderHost: '',
			configuredTemplateId: null,
			loadingBuilder: false,
			documents: [{
				id: this.fileId,
				name: this.fileName,
				mime: this.fileMime,
				path: '',
			}],
			// Template mode
			selectedTemplate: null,
			templateDetail: null,
			templates: [],
			loadingTemplates: false,
			// Recipients & options
			recipients: [],
			recipientRoles: {},
			currentUserRole: '',
			selfInRecipients: false,
			roleValidationError: null,
			sendEmail: true,
			showEmbedOption: false,
			customMessage: false,
			subject: '',
			message: '',
			hasExpiry: false,
			expiryDate: '',
			showPreview: false,
			submitting: false,
			embedUrl: null,
		}
	},

	computed: {
		docuSealLanguage() {
			return getDocuSealLanguage()
		},
		canSubmit() {
			// Embed signing auto-adds current user, so no recipients needed
			if (this.recipients.length === 0 && !this.showEmbedOption) {
				return false
			}
			if (this.signMode === 'template' && !this.selectedTemplate) {
				return false
			}
			return !this.roleValidationError && !this.documentsError
		},
		documentsError() {
			return this.signMode === 'direct' ? validateDocumentSet(this.documents) : null
		},
		activeParties() {
			if (this.signMode === 'template') {
				return this.templateDetail?.submitters || []
			}
			if (this.configuredTemplateId) {
				return this.templateDetail?.submitters || []
			}
			const count = this.recipients.length + (this.showEmbedOption && !this.selfInRecipients ? 1 : 0)
			return createDefaultParties(count)
		},
		partyNames() {
			return this.activeParties.map(party => party.name).filter(Boolean)
		},
		showPartyAssignments() {
			return this.recipients.length > 0 || this.showEmbedOption
		},
		minExpiryDate() {
			const now = new Date()
			now.setHours(now.getHours() + 1)
			return now.toISOString().slice(0, 16)
		},
		templateFields() {
			if (!this.templateDetail?.fields) return []
			return this.templateDetail.fields
		},
	},

	watch: {
		recipients: {
			handler() { this.syncRoleAssignments() },
			deep: true,
		},
		showEmbedOption() { this.syncRoleAssignments() },
		currentUserRole() { this.syncRoleAssignments() },
		activeParties() { this.syncRoleAssignments() },
	},

	methods: {
		t,
		recipientRoleKey,
		invalidateBuilderConfiguration() {
			this.configuredTemplateId = null
			this.builderToken = null
			this.templateDetail = null
			this.recipientRoles = {}
			this.currentUserRole = ''
			this.step = 'config'
			this.syncRoleAssignments()
		},
		async pickDocuments() {
			try {
				const picker = getFilePickerBuilder(t('docuseal_nc_app', 'Select PDF documents'))
					.setMultiSelect(true)
					.setMimeTypeFilter(['application/pdf'])
					.setType(1)
					.build()
				const nodes = await picker.pickNodes()
				const result = addPickedDocuments(this.documents, nodes, this.documents[0])
				if (result.documents.length !== this.documents.length) {
					this.documents = result.documents
					this.invalidateBuilderConfiguration()
				}
				if (result.errors.length > 0) {
					showError(t('docuseal_nc_app', 'Additional documents must be unique PDF files. Up to 20 documents are allowed.'))
				}
			} catch (error) {
				if (error?.name !== 'FilePickerClosed' && !String(error?.message || '').includes('No nodes selected')) {
					showError(t('docuseal_nc_app', 'Could not open the Nextcloud file picker.'))
					console.error('Document picker error:', error)
				}
			}
		},
		removeDocument(index) {
			if (index <= 0 || index >= this.documents.length) return
			this.documents = this.documents.filter((_, currentIndex) => currentIndex !== index)
			this.invalidateBuilderConfiguration()
		},
		setRecipientRole(recipient, role) {
			this.recipientRoles = {
				...this.recipientRoles,
				[recipientRoleKey(recipient)]: role || '',
			}
			this.syncRoleAssignments()
		},
		onRecipientsChanged(recipients) {
			this.recipients = recipients || []
		},
		syncRoleAssignments() {
			const result = buildRecipientRoleAssignments({
				recipients: this.recipients,
				parties: this.activeParties,
				recipientRoles: this.recipientRoles,
				currentUserRole: this.currentUserRole,
				currentUserId: getCurrentUserId(),
				embedSign: this.showEmbedOption,
			})
			this.recipientRoles = result.recipientRoles
			this.selfInRecipients = result.selfInRecipients
			this.roleValidationError = result.error
			if (result.currentUserRole !== this.currentUserRole) {
				this.currentUserRole = result.currentUserRole
			}
		},
		close() {
			this.show = false
			this.$emit('close')
		},

		onModeChange(val) {
			this.signMode = val
			this.selectedTemplate = null
			this.templateDetail = null
			this.recipientRoles = {}
			this.currentUserRole = ''
			this.roleValidationError = null
			// Reset builder state when switching modes
			if (val !== 'direct') {
				this.configuredTemplateId = null
				this.builderToken = null
			}
			this.syncRoleAssignments()
		},

		// ======== BUILDER METHODS ========

		async openBuilder() {
			this.loadingBuilder = true
			this.builderToken = null
			this.step = 'builder'
			try {
				const url = generateUrl('/apps/docuseal_nc_app/builder-token/{fileId}', { fileId: this.fileId })
				const response = await axios.get(url, {
					params: {
						templateId: this.configuredTemplateId || undefined,
						additionalFileIds: additionalDocumentIds(this.documents),
					},
					// PHP requires additionalFileIds[]=id for repeated query values.
					// Axios `indexes: null` emits a scalar for one additional file,
					// which Nextcloud correctly rejects as not being an array.
					paramsSerializer: { indexes: false },
				})
				this.builderToken = response.data.token
				// Extract hostname for the builder component
				const serverUrl = response.data.serverUrl
				this.builderHost = serverUrl.replace(/^https?:\/\//, '')
			} catch (e) {
				const serverError = e.response?.data?.error
				showError(typeof serverError === 'string' && serverError !== ''
					? serverError
					: t('docuseal_nc_app', 'Errore nel caricamento dell\'editor'))
				console.error('Builder token error:', e)
				this.step = this.configuredTemplateId ? 'ready' : 'config'
			}
			this.loadingBuilder = false
		},

		onBuilderLoad(data) {
			this.loadingBuilder = false
		},

		async onBuilderSave(data) {
			const templateId = data?.id || data?.template_id
			if (!templateId) {
				console.warn('Builder save event without template ID:', data)
				return
			}
			this.configuredTemplateId = templateId
			await this.loadTemplateParties(templateId)
			this.step = 'ready'
			showSuccess(t('docuseal_nc_app', 'Configurazione campi salvata!'))
		},

		exitBuilder() {
			this.step = this.configuredTemplateId ? 'ready' : 'config'
		},

		// ======== TEMPLATE METHODS ========

		async loadTemplates() {
			if (this.templates.length > 0) {
				return
			}
			this.loadingTemplates = true
			try {
				const url = generateUrl('/apps/docuseal_nc_app/templates')
				const response = await axios.get(url)
				this.templates = response.data || []
			} catch (e) {
				showError(t('docuseal_nc_app', 'Errore nel caricamento dei template'))
				console.error(e)
			}
			this.loadingTemplates = false
		},

		async loadTemplateParties(templateId) {
			try {
				const url = generateUrl('/apps/docuseal_nc_app/templates/{templateId}', { templateId })
				const response = await axios.get(url)
				this.templateDetail = response.data
			} catch (e) {
				this.templateDetail = null
				this.roleValidationError = 'parties_unavailable'
				showError(t('docuseal_nc_app', 'Could not load signing parties. Please reopen the field editor and try again.'))
				console.error('Error loading signing parties:', e)
			}
		},

		async onTemplateSelected(template) {
			this.recipientRoles = {}
			this.currentUserRole = ''
			if (!template) {
				this.templateDetail = null
				this.syncRoleAssignments()
				return
			}
			await this.loadTemplateParties(template.id)
			if (this.templateDetail) this.showPreview = true
		},

		// ======== SUBMIT ========

		async requestSignature() {
			this.syncRoleAssignments()
			if (this.roleValidationError || this.documentsError) {
				showError(t('docuseal_nc_app', 'Check the selected documents and signing-party assignments before sending.'))
				return
			}
			this.submitting = true
			try {
				const targetUserIds = []
				const targetEmails = []

				this.recipients.forEach(r => {
					if (r.type === 'user' && r.id) {
						targetUserIds.push(r.id)
					} else if (r.email) {
						targetEmails.push(r.email)
					}
				})

				let url, params

				if (this.signMode === 'direct') {
					url = generateUrl('/apps/docuseal_nc_app/sign/direct/{fileId}', { fileId: this.fileId })
					params = {
						targetUserIds,
						targetEmails,
						sendEmail: this.sendEmail,
						embedSign: this.showEmbedOption,
						recipientRoles: this.recipientRoles,
						currentUserRole: this.showEmbedOption ? this.currentUserRole : null,
						additionalFileIds: additionalDocumentIds(this.documents),
					}
					if (this.configuredTemplateId) {
						params.builderTemplateId = this.configuredTemplateId
					}
				} else {
					url = generateUrl('/apps/docuseal_nc_app/sign/template')
					params = {
						templateId: this.selectedTemplate.id,
						fileId: this.fileId,
						targetUserIds,
						targetEmails,
						sendEmail: this.sendEmail,
						embedSign: this.showEmbedOption,
						recipientRoles: this.recipientRoles,
						currentUserRole: this.showEmbedOption ? this.currentUserRole : null,
					}
				}

				if (this.customMessage) {
					if (this.subject) params.subject = this.subject
					if (this.message) params.message = this.message
				}

				if (this.hasExpiry && this.expiryDate) {
					params.expireAt = new Date(this.expiryDate).toISOString()
				}

				const response = await axios.post(url, params)

				if (response.data.success) {
					showSuccess(t('docuseal_nc_app', 'Richiesta di firma inviata con successo! I destinatari riceveranno una notifica.'))

					if (this.showEmbedOption && response.data.requestId) {
						await this.loadEmbedUrl(response.data.requestId)
					} else {
						this.close()
					}
				} else {
					showError(response.data.error || t('docuseal_nc_app', 'Errore nell\'invio della richiesta'))
				}
			} catch (e) {
				const errorMsg = e.response?.data?.error || e.message
				showError(t('docuseal_nc_app', 'Errore: ') + errorMsg)
				console.error(e)
			}
			this.submitting = false
		},

		async loadEmbedUrl(requestId) {
			try {
				const url = generateUrl('/apps/docuseal_nc_app/embed/{requestId}', { requestId })
				const response = await axios.get(url)
				if (response.data.embedSrc && response.data.serverUrl) {
					this.embedUrl = response.data.embedSrc
					this.builderHost = response.data.serverUrl.replace(/^https?:\/\//, '')
				} else {
					showError(t('docuseal_nc_app', 'Nessun URL di firma disponibile per il tuo utente'))
					this.close()
				}
			} catch (e) {
				const errorMsg = e.response?.data?.error || e.message
				showError(t('docuseal_nc_app', 'Impossibile aprire la firma embedded: ') + errorMsg)
				this.close()
			}
		},

		onSigningError(error) {
			console.error('DocuSeal signing form error:', error)
			const detail = error?.detail
			const message = typeof detail === 'string'
				? detail
				: detail?.message || error?.message || ''
			showError(t('docuseal_nc_app', 'Impossibile aprire la firma embedded: ') + message)
		},
	},
}
</script>

<style scoped>
.docuseal-modal {
	padding: 20px;
	min-width: 400px;
}

.docuseal-modal.builder-active {
	padding: 0;
	height: 100%;
	display: flex;
	flex-direction: column;
}

.config-view {
	max-height: 80vh;
	overflow-y: auto;
}

/* ======== BUILDER VIEW ======== */
.builder-view {
	display: flex;
	flex-direction: column;
	height: 90vh;
}

.builder-toolbar {
	display: flex;
	align-items: center;
	gap: 12px;
	padding: 12px 16px;
	border-bottom: 1px solid var(--color-border);
	background: var(--color-main-background);
	flex-shrink: 0;
}

.builder-title {
	margin: 0;
	font-size: 1.1em;
	font-weight: 600;
}

.builder-toolbar-spacer {
	flex: 1;
}

.builder-container {
	flex: 1;
	position: relative;
	overflow: hidden;
}

.builder-container :deep(docuseal-builder) {
	display: block;
	width: 100%;
	height: 100%;
}

.builder-container :deep(iframe) {
	width: 100%;
	height: 100%;
	border: none;
}

.builder-loading {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 16px;
	background: var(--color-main-background);
	z-index: 10;
}

.builder-loading p {
	color: var(--color-text-maxcontrast);
	font-size: 1em;
}

/* ======== BUILDER CTA (Configure Fields Button) ======== */
.builder-cta {
	margin-bottom: 20px;
}

.builder-prompt {
	display: flex;
	align-items: center;
	gap: 16px;
	padding: 16px 20px;
	border: 2px dashed var(--color-primary-element);
	border-radius: var(--border-radius-large);
	cursor: pointer;
	transition: all 0.2s ease;
	background: var(--color-primary-element-light);
}

.builder-prompt:hover {
	background: var(--color-primary-element);
	color: white;
	border-color: var(--color-primary-element);
	transform: translateY(-1px);
	box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.builder-prompt:hover .builder-prompt-text p {
	color: rgba(255, 255, 255, 0.85);
}

.builder-prompt-icon {
	flex-shrink: 0;
	width: 48px;
	height: 48px;
	display: flex;
	align-items: center;
	justify-content: center;
	border-radius: 12px;
	background: var(--color-primary-element);
	color: white;
}

.builder-prompt:hover .builder-prompt-icon {
	background: rgba(255, 255, 255, 0.2);
}

.builder-prompt-text {
	flex: 1;
}

.builder-prompt-text strong {
	display: block;
	font-size: 1.05em;
	margin-bottom: 2px;
}

.builder-prompt-text p {
	margin: 0;
	font-size: 0.88em;
	color: var(--color-text-maxcontrast);
	transition: color 0.2s ease;
}

.builder-prompt-arrow {
	flex-shrink: 0;
	opacity: 0.6;
}

.builder-configured {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 12px 16px;
	border-radius: var(--border-radius-large);
	background: #f0faf0;
	border: 1px solid #4caf50;
}

.configured-badge {
	display: flex;
	align-items: center;
	gap: 8px;
	font-weight: 600;
	color: #1b5e20;
}

.configured-badge svg {
	color: #4caf50;
}

/* ======== FORM SECTIONS ======== */
h2 {
	margin-top: 0;
}

.subtitle {
	color: var(--color-text-maxcontrast);
	margin-bottom: 16px;
}

.documents-section {
	margin-bottom: 16px;
}

.documents-section > label {
	display: block;
	font-weight: bold;
	margin-bottom: 8px;
}

.document-list {
	margin: 0 0 10px;
	padding: 0;
	list-style: none;
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius);
}

.document-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 8px 12px;
	border-bottom: 1px solid var(--color-border);
}

.document-row:last-child {
	border-bottom: 0;
}

.document-name {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.document-name strong {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.document-name small {
	color: var(--color-text-maxcontrast);
}

.mode-selector {
	display: flex;
	gap: 16px;
	margin-bottom: 16px;
	padding: 12px;
	background: var(--color-background-dark);
	border-radius: var(--border-radius);
}

.template-section,
.recipients-section,
.options-section,
.message-section,
.expiry-section {
	margin-bottom: 16px;
}

.template-section label,
.recipients-section label {
	display: block;
	font-weight: bold;
	margin-bottom: 4px;
}

.party-assignments {
	margin-top: 12px;
	padding: 12px;
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius);
}

.party-error {
	margin: 10px 0 0;
	color: var(--color-error);
	font-size: 0.9em;
}

.party-help {
	margin: 0 0 12px;
	color: var(--color-text-maxcontrast);
	font-size: 0.9em;
}

.party-assignment-row {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(180px, 0.8fr);
	gap: 12px;
	align-items: center;
	margin-bottom: 10px;
}

.party-assignment-row:last-child {
	margin-bottom: 0;
}

.party-recipient {
	display: flex;
	flex-direction: column;
	min-width: 0;
}

.party-recipient strong,
.party-recipient small {
	overflow: hidden;
	text-overflow: ellipsis;
}

.party-recipient small {
	color: var(--color-text-maxcontrast);
}

.self-party-row {
	padding-bottom: 10px;
	border-bottom: 1px solid var(--color-border);
}

@media (max-width: 600px) {
	.party-assignment-row {
		grid-template-columns: 1fr;
	}
}

.hint {
	color: var(--color-text-maxcontrast);
	font-size: 0.85em;
	margin-top: 4px;
}

.option-hint {
	margin-left: 36px;
	margin-bottom: 4px;
	font-style: italic;
}

.template-preview {
	margin-top: 8px;
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius);
	overflow: hidden;
}

.preview-header {
	padding: 8px 12px;
	background: var(--color-background-dark);
	cursor: pointer;
	font-weight: 500;
	user-select: none;
}

.preview-header:hover {
	background: var(--color-background-hover);
}

.preview-content {
	padding: 12px;
}

.preview-folder {
	color: var(--color-text-maxcontrast);
	font-size: 0.9em;
}

.preview-fields-title {
	font-weight: 500;
	margin-bottom: 4px;
}

.preview-fields ul {
	margin: 0;
	padding-left: 20px;
}

.preview-fields li {
	font-size: 0.9em;
	margin-bottom: 2px;
}

.field-type {
	color: var(--color-text-maxcontrast);
	font-size: 0.85em;
}

.role-badge {
	display: inline-block;
	padding: 2px 8px;
	margin: 2px 4px 2px 0;
	background: var(--color-primary-element-light);
	border-radius: 10px;
	font-size: 0.85em;
}

.expiry-field {
	margin-top: 8px;
}

.expiry-field input {
	width: 100%;
	max-width: 300px;
}

.message-fields {
	margin-top: 8px;
}

.message-fields input,
.message-fields textarea {
	width: 100%;
	margin-bottom: 8px;
}

.actions {
	display: flex;
	justify-content: flex-end;
	gap: 8px;
	margin-top: 20px;
	padding-top: 16px;
	border-top: 1px solid var(--color-border);
}

.embed-section {
	margin-top: 20px;
	border-top: 1px solid var(--color-border);
	padding-top: 16px;
}

.embed-form {
	display: block;
	width: 100%;
	min-height: 600px;
	border: 1px solid var(--color-border);
	border-radius: var(--border-radius);
}
</style>
