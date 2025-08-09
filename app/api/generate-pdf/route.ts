import { NextRequest, NextResponse } from "next/server";
import type * as puppeteerType from "puppeteer-core";

export async function POST(req: NextRequest) {
    const { htmlContent, fileName } = await req.json();

    if (!htmlContent || !fileName) {
        return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    let browser;
    let page;
    // Ensure Puppeteer is installed and available
    try {
        let puppeteer: typeof puppeteerType,
        launchOptions: puppeteerType.LaunchOptions = {
            headless: true,
        };

        if (!!process.env.VERCEL) {
            const chromium = (await import("@sparticuz/chromium")).default;
            puppeteer = await import ("puppeteer-core");
            launchOptions = {
                ...launchOptions,
                args: chromium.args,
                executablePath: await chromium.executablePath(),
            };
        } else {
            puppeteer = await import("puppeteer") as unknown as typeof import("puppeteer-core");
        }
        browser = await puppeteer.launch(launchOptions);
        page = await browser.newPage();
    } catch (error) {
        return NextResponse.json({ error: error }, { status: 500 });
    }

    // Set the content of the page to the provided HTML and download as PDF
    try {
        await page.setContent(htmlContent, { waitUntil: "networkidle0" });
        const pdfBuffer = await page.pdf({
            format: "A4",
            printBackground: true,
        });

        return NextResponse.json({ pdf: Buffer.from(pdfBuffer).toString("base64") });

    } catch (error) {
        return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}
