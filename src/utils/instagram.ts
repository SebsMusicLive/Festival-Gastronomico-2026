export function getInstagramEmbedUrl(url?: string): string | null {
    if (!url) return null;
    try {
        const parsed = new URL(url.trim());
        if (!parsed.hostname.includes('instagram.com')) return null;

        // Limpia parámetros de seguimiento (?igsh=...) y asegura /embed/
        const cleanPath = parsed.pathname.replace(/\/+$/, '');
        if (cleanPath.endsWith('/embed')) {
            return `https://www.instagram.com${cleanPath}/`;
        }
        return `https://www.instagram.com${cleanPath}/embed/`;
    } catch {
        return null;
    }
}