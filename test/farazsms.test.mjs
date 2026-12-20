import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { FarazSms } = require('../dist/nodes/FarazSms/FarazSms.node.js');
const { FarazSmsApi } = require('../dist/credentials/FarazSmsApi.credentials.js');

function makeContext(params, response) {
  const calls = [];
  return {
    calls,
    ctx: {
      getInputData: () => [{ json: {} }],
      getCredentials: async () => ({
        apiKey: 'secret-n8n-key',
        baseUrl: 'https://api.iranpayamak.com',
        defaultLineNumber: '3000505',
      }),
      getNodeParameter: (name, _i, fallback) => (name in params ? params[name] : fallback),
      getNode: () => ({ name: 'Faraz SMS' }),
      continueOnFail: () => false,
      helpers: {
        httpRequest: async (opts) => {
          calls.push(opts);
          return response;
        },
      },
    },
  };
}

test('credentials use case-sensitive Api-Key header', () => {
  const creds = new FarazSmsApi();
  assert.equal(creds.name, 'farazSmsApi');
  assert.equal(creds.authenticate.properties.headers['Api-Key'], '={{$credentials.apiKey}}');
});

test('sendPattern posts to /ws/v1/sms/pattern with Api-Key', async () => {
  const node = new FarazSms();
  const { ctx, calls } = makeContext(
    {
      operation: 'sendPattern',
      patternCode: 'OTP01',
      recipient: '09120000000',
      attributes: { attribute: [{ key: 'code', value: '482910' }] },
      numberFormat: 'english',
    },
    { status: 'success', data: { id: 101 } },
  );

  const [out] = await node.execute.call(ctx);
  assert.equal(out.length, 1);
  assert.equal(out[0].json.status, 'success');
  assert.equal(calls[0].url, 'https://api.iranpayamak.com/ws/v1/sms/pattern');
  assert.equal(calls[0].headers['Api-Key'], 'secret-n8n-key');
  assert.deepEqual(calls[0].body.attributes, { code: '482910' });
  assert.equal(calls[0].body.line_number, '3000505');
});

test('sendSimple posts to /ws/v1/sms/simple', async () => {
  const node = new FarazSms();
  const { ctx, calls } = makeContext(
    {
      operation: 'sendSimple',
      text: 'Hello n8n',
      recipients: '09120000000, 09350000000',
      numberFormat: 'persian',
    },
    { status: 'success', data: { id: 202 } },
  );

  const [out] = await node.execute.call(ctx);
  assert.equal(out[0].json.data.id, 202);
  assert.equal(calls[0].url, 'https://api.iranpayamak.com/ws/v1/sms/simple');
  assert.deepEqual(calls[0].body.recipients, ['09120000000', '09350000000']);
  assert.equal(calls[0].body.number_format, 'persian');
});

test('getBalance and getAccessibleLines call expected endpoints', async () => {
  const node = new FarazSms();

  const bal = makeContext({ operation: 'getBalance' }, { status: 'success', data: { balanceAmount: 500000 } });
  const [balOut] = await node.execute.call(bal.ctx);
  assert.equal(bal.calls[0].url, 'https://api.iranpayamak.com/ws/v1/account/balance');
  assert.equal(balOut[0].json.data.balanceAmount, 500000);

  const lines = makeContext(
    { operation: 'getAccessibleLines', search: '3000', dedicatedFilter: 'dedicated' },
    { status: 'success', data: [{ number: '3000505' }] },
  );
  await node.execute.call(lines.ctx);
  assert.equal(lines.calls[0].url, 'https://api.iranpayamak.com/ws/v1/lines/accessible');
  assert.deepEqual(lines.calls[0].qs, { search: '3000', is_dedicated: '1' });
});
