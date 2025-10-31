import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { global_config } from '../config/global.js';
import { MarketAPI } from './market.js';

function getFetchOptions() {
    const proxy = global_config?.local_proxy;
    if (proxy) {
        return { agent: new HttpsProxyAgent(proxy), headers: { 'Accept': 'application/json' } };
    }
    return { headers: { 'Accept': 'application/json' } };
}

function toBinanceSymbol(symbol) {
    return `${symbol.toUpperCase()}USDT`;
}

function toOkxUnderlying(symbol) {
    return `${symbol.toUpperCase()}-USDT`;
}

export class DerivativesAPI {
    /**
     * Binance Futures Open Interest (sumOpenInterest)
     * Uses /futures/data/openInterestHist with period=5m, limit=1
     */
    static async getOpenInterestBinanceHist(symbol) {
        try {
            const sym = toBinanceSymbol(symbol);
            const url = new URL('https://fapi.binance.com/futures/data/openInterestHist');
            url.searchParams.set('symbol', sym);
            url.searchParams.set('period', '5m');
            url.searchParams.set('limit', '1');
            const res = await fetch(url.toString(), getFetchOptions());
            if (!res.ok) throw new Error(`Binance OI HTTP ${res.status}`);
            const data = await res.json();
            if (!Array.isArray(data) || data.length === 0) return null;
            const item = data[data.length - 1];
            const oi = parseFloat(item?.sumOpenInterest || item?.openInterest || '0');
            return isFinite(oi) ? oi : null;
        } catch (e) {
            return null;
        }
    }

    /**
     * Binance Futures current Open Interest (base asset units)
     * GET /fapi/v1/openInterest?symbol=BTCUSDT
     */
    static async getOpenInterestBinanceCurrent(symbol) {
        try {
            const sym = toBinanceSymbol(symbol);
            const url = new URL('https://fapi.binance.com/fapi/v1/openInterest');
            url.searchParams.set('symbol', sym);
            const res = await fetch(url.toString(), getFetchOptions());
            if (!res.ok) throw new Error(`Binance current OI HTTP ${res.status}`);
            const data = await res.json();
            const oi = parseFloat(data?.openInterest || '0');
            return isFinite(oi) ? oi : null; // units: base asset (e.g., BTC)
        } catch (e) {
            return null;
        }
    }

    /**
     * OKX Open Interest (sum of SWAP oi for USDT-margined underlyings)
     * GET /api/v5/public/open-interest?instType=SWAP&uly=BTC-USDT
     */
    static async getOpenInterestOkx(symbol) {
        try {
            const uly = toOkxUnderlying(symbol);
            const url = new URL('https://www.okx.com/api/v5/public/open-interest');
            url.searchParams.set('instType', 'SWAP');
            url.searchParams.set('uly', uly);
            const res = await fetch(url.toString(), getFetchOptions());
            if (!res.ok) throw new Error(`OKX OI HTTP ${res.status}`);
            const json = await res.json();
            const list = json?.data || [];
            if (!Array.isArray(list) || list.length === 0) return null;
            // Prefer coin-denominated open interest if available (oiCcy), fallback to oi (contracts)
            let coinTotal = 0;
            for (const d of list) {
                const v = parseFloat(d?.oiCcy || '0');
                if (isFinite(v)) coinTotal += v;
            }
            if (coinTotal === 0) {
                // Fallback: sum oi (contracts) – without ctVal we cannot precisely convert; leave as 0
                coinTotal = 0;
            }
            return isFinite(coinTotal) ? coinTotal : null; // units: base coin (e.g., BTC)
        } catch (e) {
            return null;
        }
    }

    /**
     * Aggregated Open Interest from multiple venues
     * Returns per-venue and total values
     */
    static async getAggregatedOpenInterest(symbol) {
        // Fetch venue OI in base coin units
        const [binanceCur, binanceHist, okx] = await Promise.all([
            DerivativesAPI.getOpenInterestBinanceCurrent(symbol),
            DerivativesAPI.getOpenInterestBinanceHist(symbol),
            DerivativesAPI.getOpenInterestOkx(symbol)
        ]);
        // Choose best Binance value (prefer current)
        const binanceCoin = binanceCur != null ? binanceCur : binanceHist;

        // Convert to USDT notionals using current spot price
        const price = await MarketAPI.getCurrentPrice(symbol);
        const toUsdt = (coinAmount) => (coinAmount != null && price != null) ? coinAmount * price : null;

        const venuesCoin = {
            ...(binanceCoin != null ? { Binance: binanceCoin } : {}),
            ...(okx != null ? { OKX: okx } : {})
        };
        const venues = {};
        Object.keys(venuesCoin).forEach(k => {
            const usdt = toUsdt(venuesCoin[k]);
            if (usdt != null) venues[k] = usdt;
        });
        const total = Object.values(venues).reduce((s, v) => s + (v || 0), 0);
        return { symbol: symbol.toUpperCase(), price, venuesCoin, venues, total };
    }
}


