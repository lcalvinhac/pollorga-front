import { NextResponse } from "next/server";
import puppeteer from "puppeteer";

export async function POST(req: Request) {
    try {
        const { htmlContent, fileName } = await req.json();

        if (!htmlContent || !fileName) {
            return NextResponse.json({ error: "Invalid input" }, { status: 400 });
        }

        const browser = await puppeteer.launch();
        const page = await browser.newPage();

        // Set the HTML content
        await page.setContent(htmlContent, { waitUntil: "networkidle0" });

        // Generate the PDF
        const pdfBuffer = await page.pdf({
            format: "A4",
            printBackground: true,
        });

        await browser.close();

        // Return the PDF as a base64 string
        return NextResponse.json({ pdf: Buffer.from(pdfBuffer).toString("base64") });
    } catch (error) {
        console.error("Error generating PDF:", error);
        return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
    }
}
