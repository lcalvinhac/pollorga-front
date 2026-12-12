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
        // `timeout` borne le démarrage de Chromium ; `protocolTimeout` borne chaque appel CDP
        // (180 s par défaut), pour qu'un Chromium bloqué ne retienne pas une requête.
        timeout: STEP_TIMEOUT_MS,
        protocolTimeout: STEP_TIMEOUT_MS,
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

// Chromium est réutilisé d'une requête à l'autre tant que l'instance (serverless) reste chaude.
// On met en cache la promesse de lancement, et non le navigateur seul : deux requêtes
// simultanées attendent ainsi le même lancement au lieu d'ouvrir deux Chromium.
let browserPromise: Promise<puppeteerType.Browser> | undefined;

function startBrowser(): Promise<puppeteerType.Browser> {
    const launching = launchBrowser().then((browser) => {
        browser.once("disconnected", () => {
            // Encore en cache : arrêt inattendu (crash, mémoire), pas un `discardBrowser`.
            if (browserPromise === launching) {
                browserPromise = undefined;
                console.warn("generate-pdf: Chromium déconnecté");
            }
        });
        return browser;
    });
    // Un lancement raté ne doit pas rester en cache : la requête suivante relance.
    // On logge ici, car si le délai global expire d'abord, la requête ne voit que le timeout.
    launching.catch((error: unknown) => {
        console.error("generate-pdf: échec du lancement de Chromium", error instanceof Error ? error.name : "unknown");
        if (browserPromise === launching) browserPromise = undefined;
    });
    browserPromise = launching;
    return launching;
}

async function getBrowser(): Promise<puppeteerType.Browser> {
    const current = browserPromise ?? startBrowser();
    const browser = await current;
    if (browser.connected) return browser;
    // Chromium s'est arrêté sans que l'événement "disconnected" ait encore vidé le cache.
    if (browserPromise === current) {
        browserPromise = undefined;
        console.warn("generate-pdf: Chromium déconnecté");
    }
    return browserPromise ?? startBrowser();
}

// Écarte du cache un navigateur dans un état inconnu et tue son processus : la requête
// suivante en lancera un neuf. Un `close()` poli passerait par CDP et pourrait attendre
// un Chromium bloqué. Les rendus en cours sur ce navigateur échouent aussi (500) : un
// Chromium qui ne sait plus ouvrir ou fermer un onglet ne les aurait pas menés à bien.
function discardBrowser(browser: puppeteerType.Browser): void {
    const current = browserPromise;
    void current?.then((cached) => {
        if (cached === browser && browserPromise === current) browserPromise = undefined;
    }, () => undefined);
    const chromiumProcess = browser.process();
    if (chromiumProcess) {
        chromiumProcess.kill("SIGKILL");
    } else {
        void browser.close().catch(() => undefined);
    }
}

async function renderPdf(page: puppeteerType.Page, htmlContent: string): Promise<Uint8Array> {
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

    // Un onglet par requête, sur le Chromium partagé. Le démarrage de Chromium a son propre
    // délai (STEP_TIMEOUT_MS) : un démarrage bloqué finit par échouer et vider le cache.
    // L'extraction de @sparticuz/chromium (démarrage à froid) n'est bornée que par
    // RENDER_TIMEOUT_MS.
    const browserReady = getBrowser();
    const pagePromise = browserReady.then((browser) => browser.newPage());
    try {
        const pdfBuffer = await withTimeout(
            pagePromise.then((page) => renderPdf(page, htmlContent)),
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
        // On ferme l'onglet, jamais le navigateur partagé. Si l'onglet ne s'ouvre ou ne se
        // ferme pas (délai ou erreur), l'état de Chromium est inconnu : on l'écarte pour que
        // la requête suivante en relance un neuf. Échec du lancement : déjà loggé.
        const browser = await browserReady.catch(() => undefined);
        if (browser) {
            try {
                await withTimeout(pagePromise.then((page) => page.close()), STEP_TIMEOUT_MS);
            } catch (error) {
                console.error("generate-pdf: onglet non ouvert ou non fermé", error instanceof Error ? error.name : "unknown");
                discardBrowser(browser);
            }
        }
    }
}
