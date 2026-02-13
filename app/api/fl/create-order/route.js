import { NextResponse } from 'next/server';
import { proxyToBackend } from '../../../../lib/backend';

export async function POST(request) {
  try {
    const payload = await request.json();
    const upstream = await proxyToBackend('/api/personCheckRequest/createPersonCheckOrder', {
      method: 'POST',
      body: payload
    });

    if (!upstream.ok) {
      return NextResponse.json(
        {
          error: upstream.body?.type || upstream.body?.error || 'Ошибка создания заказа',
          details: upstream.body
        },
        { status: upstream.status || 502 }
      );
    }

    return NextResponse.json(upstream.body, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Ошибка проксирования create-order' },
      { status: 500 }
    );
  }
}
