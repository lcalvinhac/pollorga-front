import { EmailTemplate } from "../../../components/email-template";
import { Resend } from 'resend';
import { NextRequest, NextResponse } from "next/server";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const { date, email, message, pdfUrl } = await req.json();

        const { data, error } = await resend.emails.send({
      from: 'Louis Pollart <facturation@pollorga.org>',
      to: [email],
      subject: `Votre facture - ${date}`,
      react: EmailTemplate({ date, message, pdfUrl })
    });

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: error }, { status: 500 });
  }
}