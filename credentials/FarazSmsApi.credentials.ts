import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class FarazSmsApi implements ICredentialType {
	name = 'farazSmsApi';

	displayName = 'Faraz SMS API';

	documentationUrl = 'https://docs.farazsms.com';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'API key created in the Faraz SMS panel (sent as the case-sensitive Api-Key header)',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.iranpayamak.com',
			required: true,
			description: 'Official Faraz SMS web service base URL',
		},
		{
			displayName: 'Default Line Number',
			name: 'defaultLineNumber',
			type: 'string',
			default: '',
			description: 'Optional default sender line number used when a node operation leaves Line Number empty',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'Api-Key': '={{$credentials.apiKey}}',
				Accept: 'application/json',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/ws/v1/account/balance',
			method: 'GET',
		},
	};
}
