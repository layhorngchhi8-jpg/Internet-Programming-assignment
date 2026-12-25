// The e2e tests start the real app, with a printer that is fast and never jams
process.env.NODE_ENV = 'test';
process.env.PAGE_MS = '5';
process.env.JAM_RATE = '0';
process.env.RETRY_MS = '5';
