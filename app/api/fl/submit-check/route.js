import { NextResponse } from 'next/server';
import { proxyToBackend } from '../../../../lib/backend';

export async function PUT(request) {
  try {
    const payload = await request.json();
    const upstream = await proxyToBackend('/api/personCheckRequest/paidPersonCheckRequest', {
      method: 'PUT',
      body: payload
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: upstream.body?.error || 'Ошибка отправки проверки', details: upstream.body },
        { status: upstream.status || 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message: 'Заявка принята и отправлена в обработку',
        upstreamStatus: upstream.status
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Ошибка проксирования paidPersonCheckRequest' },
      { status: 500 }
    );
  }
}
