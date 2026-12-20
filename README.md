# n8n-nodes-farazsms

Official **n8n** community node for the **Faraz SMS** web service API (`https://api.iranpayamak.com`).

- Authenticates using the case-sensitive `Api-Key` HTTP header (no username/password).
- Official API documentation: [https://docs.farazsms.com](https://docs.farazsms.com)

## Operations Supported

- **Send Pattern / OTP SMS** (`POST /ws/v1/sms/pattern`)
- **Send Simple SMS** (`POST /ws/v1/sms/simple`)
- **Get Account Balance** (`GET /ws/v1/account/balance`)
- **Get Accessible Lines** (`GET /ws/v1/lines/accessible`)

## Installation in n8n

1. Go to **Settings → Community Nodes** in your n8n instance.
2. Select **Install** and enter `n8n-nodes-farazsms`.
3. Add a **Faraz SMS API** credential with your panel API key and optional default sender line.

## Development

```bash
npm install
npm run build
npm test
```

## License

MIT
