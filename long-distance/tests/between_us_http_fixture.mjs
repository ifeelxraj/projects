import { createServer } from 'node:http';

export async function serving(handler, run) {
  const srv = createServer(handler);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    await run(`http://127.0.0.1:${srv.address().port}`);
  } finally {
    srv.closeAllConnections();
    await new Promise((r) => srv.close(r));
  }
}
