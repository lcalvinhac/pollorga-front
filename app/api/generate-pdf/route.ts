import { auth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type * as puppeteerType from "puppeteer-core";

// Une facture fait quelques dizaines de Ko : au-delà, on refuse.
const MAX_HTML_BYTES = 512 * 1024;
// Délai maximal pour lancer Chromium, charger le HTML et produire le PDF.
const RENDER_TIMEOUT_MS = 20_000;
const STEP_TIMEOUT_MS = 10_000;

class RenderTimeoutError extends Error {
    constructor() {
        super("Render timeout");
        this.name = "RenderTimeoutError";
    }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new RenderTimeoutError()), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function launchBrowser(): Promise<puppeteerType.Browser> {
    let puppeteer: typeof puppeteerType;
    let launchOptions: puppeteerType.LaunchOptions = {
        headless: true,
        timeout: STEP_TIMEOUT_MS,
    };

    if (!!process.env.VERCEL) {
        const chromium = (await import("@sparticuz/chromium")).default;
        puppeteer = await import("puppeteer-core");
        launchOptions = {
            ...launchOptions,
            args: chromium.args,
            executablePath: await chromium.executablePath(),
        };
    } else {
        // Hors Vercel (next dev, next start) : `puppeteer` (devDependency) utilise le Chrome
        // qu'il télécharge à l'installation, hors node_modules. Ce Chrome n'est pas inclus
        // dans une fonction Vercel, d'où la branche @sparticuz/chromium ci-dessus.
        puppeteer = await import("puppeteer") as unknown as typeof puppeteerType;
    }
    return puppeteer.launch(launchOptions);
}

async function renderPdf(browser: puppeteerType.Browser, htmlContent: string): Promise<Uint8Array> {
    const page = await browser.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    // Le HTML n'a besoin d'aucun script.
    await page.setJavaScriptEnabled(false);

    // Bloque toute requête sortante (SSRF) : le HTML de la facture est autonome.
    // Seules les URL data: (ressources embarquées) sont autorisées.
    await page.setRequestInterception(true);
    page.on("request", (request) => {
        if (request.isInterceptResolutionHandled()) return;
        if (request.url().startsWith("data:")) {
            void request.continue();
        } else {
            void request.abort("blockedbyclient");
        }
    });

    await page.setContent(htmlContent, { waitUntil: "load", timeout: STEP_TIMEOUT_MS });
    return page.pdf({
        format: "A4",
        printBackground: true,
        timeout: STEP_TIMEOUT_MS,
    });
}

export async function POST(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const declaredLength = Number(req.headers.get("content-length") ?? "0");
    if (declaredLength > MAX_HTML_BYTES * 2) {
        return NextResponse.json({ error: "Contenu trop volumineux" }, { status: 413 });
    }

    let htmlContent: unknown;
    try {
        ({ htmlContent } = (await req.json()) as { htmlContent?: unknown });
    } catch {
        return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
    }

    if (typeof htmlContent !== "string" || htmlContent.length === 0) {
        return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
    }
    if (Buffer.byteLength(htmlContent, "utf8") > MAX_HTML_BYTES) {
        return NextResponse.json({ error: "Contenu trop volumineux" }, { status: 413 });
    }

    // Le lancement a son propre délai (STEP_TIMEOUT_MS) : on peut donc toujours
    // l'attendre dans le finally pour fermer Chromium, même après un timeout global.
    const browserPromise = launchBrowser();
    try {
        const pdfBuffer = await withTimeout(
            browserPromise.then((browser) => renderPdf(browser, htmlContent)),
            RENDER_TIMEOUT_MS,
        );

        return NextResponse.json({ pdf: Buffer.from(pdfBuffer).toString("base64") });
    } catch (error) {
        // Ne jamais logger le HTML ni le PDF : seulement le type d'erreur.
        console.error("generate-pdf: échec du rendu", error instanceof Error ? error.name : "unknown");
        if (error instanceof RenderTimeoutError) {
            return NextResponse.json({ error: "La génération du PDF a pris trop de temps" }, { status: 504 });
        }
        return NextResponse.json({ error: "Impossible de générer le PDF" }, { status: 500 });
    } finally {
        const browser = await browserPromise.catch(() => undefined);
        await browser?.close().catch(() => undefined);
    }
}
