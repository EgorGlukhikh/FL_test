import { NextResponse } from 'next/server';
import { proxyToBackend } from '../../../../lib/backend';

export async function GET() {
  try {
    const upstream = await proxyToBackend('/api/personCheckRequest/regions');

    if (!upstream.ok) {
      return NextResponse.json(
        { error: 'Не удалось получить регионы', details: upstream.body },
        { status: upstream.status || 502 }
      );
    }

    return NextResponse.json(upstream.body, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Сервис регионов недоступен' },
      { status: 500 }
    );
  }
}
