
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
    return new NextResponse(null, {
        status: 204,
        headers: corsHeaders,
    });
}

export async function GET() {
    const healthData = {
        status: 'healthy',
        timestamp: Date.now(),
        version: '2.0.0',
        service: 'JFX Journal EA Bridge',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
    };

    return NextResponse.json(healthData, {
        status: 200,
        headers: corsHeaders,
    });
}
