import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { global_config } from '../config/global.js';

export class NewsAPI {
    static getFetchOptions() {
        const proxy = global_config?.local_proxy;
        if (proxy) {
            return { agent: new HttpsProxyAgent(proxy), headers: { 'Accept': 'application/json' } };
        }
        return { headers: { 'Accept': 'application/json' } };
    }
static async getTopHeadlines(limit = 5) {
    return await NewsAPI.fetchFromPublicRss(limit);
}
}

// RSS 简易抓取（无需 xml 解析库，粗略解析）
NewsAPI.RSS_SOURCES = [
    'https://www.coindesk.com/arc/outboundfeeds/rss/',
    'https://cointelegraph.com/rss'
];

NewsAPI.parseRssItems = function(xml, limit) {
    const items = [];
    const itemRegex = /<item[\s\S]*?<\/item>/g;
    const titleRegex = /<title>([\s\S]*?)<\/title>/i;
    const linkRegex = /<link>([\s\S]*?)<\/link>/i;
    const pubDateRegex = /<pubDate>([\s\S]*?)<\/pubDate>/i;
    const matches = xml.match(itemRegex) || [];
    for (const raw of matches.slice(0, limit * 3)) {
        const title = (raw.match(titleRegex)?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').trim();
        const url = (raw.match(linkRegex)?.[1] || '').trim();
        const published_at = (raw.match(pubDateRegex)?.[1] || '').trim();
        if (title && url) {
            items.push({ title, url, source: 'RSS', published_at });
        }
        if (items.length >= limit) break;
    }
    return items;
};

NewsAPI.fetchFromPublicRss = async function(limit = 5) {
    try {
        const opts = NewsAPI.getFetchOptions();
        for (const url of NewsAPI.RSS_SOURCES) {
            try {
                const res = await fetch(url, opts);
                if (!res.ok) continue;
                const xml = await res.text();
                const items = NewsAPI.parseRssItems(xml, limit);
                if (items.length) return items;
            } catch (_) { /* ignore single source error */ }
        }
        return [];
    } catch (_) {
        return [];
    }
};


