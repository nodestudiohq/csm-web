// app/layout.tsx
import { Bricolage_Grotesque, IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';
import { Toaster } from 'sonner';
import TranslateGuard from '@/components/public/TranslateGuard';
import Script from 'next/script';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', weight: ['500', '600', '800'] });
const body = IBM_Plex_Sans({ subsets: ['latin'], variable: '--font-body', weight: ['400', '500', '600'] });
const mono = IBM_Plex_Mono({ subsets: ['latin'], variable: '--font-mono', weight: ['400', '500'] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable} ${mono.variable}`}>
            <body className="cm-bg cm-fg antialiased [font-family:var(--font-body)]">
                <TranslateGuard />
                <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                    <Toaster />
                    <TooltipProvider>{children}</TooltipProvider>
                </ThemeProvider>
                {/* GTranslate wrapper element */}
                <div className="gtranslate_wrapper" />

                {/* Load GTranslate safely after Next.js finishes hydrating */}
                <Script id="gtranslate-settings" strategy="afterInteractive">
                    {`
            window.gtranslateSettings = {
              default_language: "en",
              languages: ["en","ja"],
              wrapper_selector: ".gtranslate_wrapper"
            };
          `}
                </Script>
                <Script src="https://gtranslate.net" strategy="afterInteractive" />
            </body>
        </html>
    );
}
