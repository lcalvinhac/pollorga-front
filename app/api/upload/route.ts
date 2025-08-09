import { put } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const filename = formData.get('filename') as string;

    if (!file || !filename) {
      return NextResponse.json( { error: 'File and filename are required' }, { status: 400 });
    }

    const { url } = await put(filename, file, {
      access: 'public',
      token: process.env.BLOB_READ_WRITE_TOKEN
    });

    return NextResponse.json({ url });
  } catch (error) {
    console.log("Error uploading file:", error);
    return NextResponse.json({ error: error }, { status: 500 });
  }
}
