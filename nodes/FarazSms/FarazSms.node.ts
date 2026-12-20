import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

export class FarazSms implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Faraz SMS',
		name: 'farazSms',
		icon: 'file:farazsms.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Send SMS, OTP patterns, and query account balance & lines via the official Faraz SMS API',
		defaults: {
			name: 'Faraz SMS',
		},
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'farazSmsApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Send Pattern / OTP SMS',
						value: 'sendPattern',
						description: 'Send a templated / OTP SMS via POST /ws/v1/sms/pattern',
						action: 'Send a pattern or OTP SMS',
					},
					{
						name: 'Send Simple SMS',
						value: 'sendSimple',
						description: 'Send a plain-text SMS via POST /ws/v1/sms/simple',
						action: 'Send a simple SMS',
					},
					{
						name: 'Get Account Balance',
						value: 'getBalance',
						description: 'Fetch account credit balance via GET /ws/v1/account/balance',
						action: 'Get account balance',
					},
					{
						name: 'Get Accessible Lines',
						value: 'getAccessibleLines',
						description: 'List accessible sender lines via GET /ws/v1/lines/accessible',
						action: 'Get accessible lines',
					},
				],
				default: 'sendPattern',
			},
			{
				displayName: 'Line Number',
				name: 'lineNumber',
				type: 'string',
				default: '',
				description: 'Sender line number (falls back to Default Line Number in credentials)',
				displayOptions: {
					show: {
						operation: ['sendSimple', 'sendPattern'],
					},
				},
			},
			{
				displayName: 'Number Format',
				name: 'numberFormat',
				type: 'options',
				options: [
					{ name: 'English', value: 'english' },
					{ name: 'Persian', value: 'persian' },
				],
				default: 'english',
				displayOptions: {
					show: {
						operation: ['sendSimple', 'sendPattern'],
					},
				},
			},
			// Send Simple fields
			{
				displayName: 'Message Text',
				name: 'text',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				required: true,
				displayOptions: {
					show: {
						operation: ['sendSimple'],
					},
				},
			},
			{
				displayName: 'Recipients',
				name: 'recipients',
				type: 'string',
				default: '',
				required: true,
				placeholder: '09120000000,09350000000',
				description: 'Comma-separated recipient mobile numbers',
				displayOptions: {
					show: {
						operation: ['sendSimple'],
					},
				},
			},
			// Send Pattern fields
			{
				displayName: 'Pattern Code',
				name: 'patternCode',
				type: 'string',
				default: '',
				required: true,
				description: 'Pattern UID created in the Faraz SMS panel',
				displayOptions: {
					show: {
						operation: ['sendPattern'],
					},
				},
			},
			{
				displayName: 'Recipient',
				name: 'recipient',
				type: 'string',
				default: '',
				required: true,
				placeholder: '09120000000',
				displayOptions: {
					show: {
						operation: ['sendPattern'],
					},
				},
			},
			{
				displayName: 'Pattern Attributes',
				name: 'attributes',
				type: 'fixedCollection',
				typeOptions: {
					multipleValues: true,
				},
				default: {},
				placeholder: 'Add Variable',
				options: [
					{
						name: 'attribute',
						displayName: 'Variable',
						values: [
							{
								displayName: 'Key',
								name: 'key',
								type: 'string',
								default: '',
							},
							{
								displayName: 'Value',
								name: 'value',
								type: 'string',
								default: '',
							},
						],
					},
				],
				displayOptions: {
					show: {
						operation: ['sendPattern'],
					},
				},
			},
			{
				displayName: 'Schedule',
				name: 'schedule',
				type: 'string',
				default: '',
				description: 'Optional send schedule timestamp (leave empty to send immediately)',
				displayOptions: {
					show: {
						operation: ['sendSimple', 'sendPattern'],
					},
				},
			},
			// Get Accessible Lines fields
			{
				displayName: 'Search',
				name: 'search',
				type: 'string',
				default: '',
				description: 'Optional search filter for line numbers',
				displayOptions: {
					show: {
						operation: ['getAccessibleLines'],
					},
				},
			},
			{
				displayName: 'Dedicated Filter',
				name: 'dedicatedFilter',
				type: 'options',
				options: [
					{ name: 'All Lines', value: 'all' },
					{ name: 'Dedicated Only', value: 'dedicated' },
					{ name: 'Shared Only', value: 'shared' },
				],
				default: 'all',
				displayOptions: {
					show: {
						operation: ['getAccessibleLines'],
					},
				},
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		const credentials = await this.getCredentials('farazSmsApi');
		const apiKey = String(credentials.apiKey ?? '').trim();
		const baseUrl = String(credentials.baseUrl || 'https://api.iranpayamak.com').replace(/\/+$/, '');
		const defaultLine = String(credentials.defaultLineNumber ?? '').trim();

		if (!apiKey) {
			throw new NodeOperationError(this.getNode(), 'Faraz SMS API Key is required.');
		}

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const headers: IDataObject = {
					'Api-Key': apiKey,
					Accept: 'application/json',
				};

				let options: IHttpRequestOptions;

				if (operation === 'sendSimple') {
					const text = String(this.getNodeParameter('text', i) ?? '');
					const recipientsRaw = String(this.getNodeParameter('recipients', i) ?? '');
					const recipients = recipientsRaw
						.split(',')
						.map((r) => r.trim())
						.filter(Boolean);
					const lineNumber = String(this.getNodeParameter('lineNumber', i, '') || defaultLine).trim();
					const numberFormat = String(this.getNodeParameter('numberFormat', i, 'english'));
					const schedule = String(this.getNodeParameter('schedule', i, '')).trim();

					if (!lineNumber) {
						throw new NodeOperationError(this.getNode(), 'Line Number is required.', { itemIndex: i });
					}
					if (recipients.length === 0) {
						throw new NodeOperationError(this.getNode(), 'At least one recipient is required.', { itemIndex: i });
					}

					const body: IDataObject = {
						text,
						recipients,
						line_number: lineNumber,
						number_format: numberFormat,
					};
					if (schedule) body.schedule = schedule;

					headers['Content-Type'] = 'application/json';
					options = {
						method: 'POST',
						url: `${baseUrl}/ws/v1/sms/simple`,
						headers,
						body,
						json: true,
					};
				} else if (operation === 'sendPattern') {
					const code = String(this.getNodeParameter('patternCode', i) ?? '').trim();
					const recipient = String(this.getNodeParameter('recipient', i) ?? '').trim();
					const lineNumber = String(this.getNodeParameter('lineNumber', i, '') || defaultLine).trim();
					const numberFormat = String(this.getNodeParameter('numberFormat', i, 'english'));
					const schedule = String(this.getNodeParameter('schedule', i, '')).trim();
					const attrCollection = this.getNodeParameter('attributes', i, {}) as {
						attribute?: Array<{ key: string; value: string }>;
					};

					if (!lineNumber) {
						throw new NodeOperationError(this.getNode(), 'Line Number is required.', { itemIndex: i });
					}

					const attributes: Record<string, string> = {};
					for (const pair of attrCollection.attribute ?? []) {
						if (pair.key) attributes[pair.key] = String(pair.value ?? '');
					}

					const body: IDataObject = {
						code,
						recipient,
						attributes,
						line_number: lineNumber,
						number_format: numberFormat,
					};
					if (schedule) body.schedule = schedule;

					headers['Content-Type'] = 'application/json';
					options = {
						method: 'POST',
						url: `${baseUrl}/ws/v1/sms/pattern`,
						headers,
						body,
						json: true,
					};
				} else if (operation === 'getBalance') {
					options = {
						method: 'GET',
						url: `${baseUrl}/ws/v1/account/balance`,
						headers,
						json: true,
					};
				} else if (operation === 'getAccessibleLines') {
					const search = String(this.getNodeParameter('search', i, '')).trim();
					const dedicatedFilter = String(this.getNodeParameter('dedicatedFilter', i, 'all'));
					const qs: IDataObject = {};
					if (search) qs.search = search;
					if (dedicatedFilter === 'dedicated') qs.is_dedicated = '1';
					if (dedicatedFilter === 'shared') qs.is_dedicated = '0';

					options = {
						method: 'GET',
						url: `${baseUrl}/ws/v1/lines/accessible`,
						headers,
						qs,
						json: true,
					};
				} else {
					throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, { itemIndex: i });
				}

				const response = (await this.helpers.httpRequest(options)) as IDataObject;
				if (response && typeof response === 'object' && response.status === 'error') {
					throw new NodeOperationError(
						this.getNode(),
						String(response.message || 'Faraz SMS API returned status "error"'),
						{ itemIndex: i },
					);
				}

				returnData.push({
					json: response,
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: i },
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
