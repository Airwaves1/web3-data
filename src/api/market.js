import { BaseAPI } from './base.js';

/**
 * 市场数据 API 类 - 获取市场相关数据
 */
export class MarketAPI extends BaseAPI {
    
    /**
     * 获取 24小时价格变动统计
     * @param {string} coin - 币种代号
     * @returns {Promise<object>} 24小时统计数据
     */
    static async get24hTicker(coin) {
        const symbol = this.formatSymbol(coin);
        const data = await this.request('/ticker/24hr', { symbol });
        
        return {
            symbol: coin.toUpperCase(),
            price: parseFloat(data.lastPrice),
            priceChange: parseFloat(data.priceChange),
            priceChangePercent: parseFloat(data.priceChangePercent),
            highPrice: parseFloat(data.highPrice),
            lowPrice: parseFloat(data.lowPrice),
            volume: parseFloat(data.volume),
            quoteVolume: parseFloat(data.quoteVolume),
            count: data.count,
            openPrice: parseFloat(data.openPrice)
        };
    }

    /**
     * 获取当前价格
     * @param {string} coin - 币种代号
     * @returns {Promise<number>} 当前价格
     */
    static async getCurrentPrice(coin) {
        const symbol = this.formatSymbol(coin);
        const data = await this.request('/ticker/price', { symbol });
        return parseFloat(data.price);
    }

    /**
     * 获取 K 线数据
     * @param {string} coin - 币种代号
     * @param {string} interval - K线间隔 (1m, 5m, 15m, 1h, 4h, 1d, 1w)
     * @param {number} limit - 返回的数量 (1-1000)
     * @returns {Promise<Array>} K线数据数组
     */
    static async getKlines(coin, interval = '1h', limit = 100) {
        const symbol = this.formatSymbol(coin);
        const data = await this.request('/klines', {
            symbol,
            interval,
            limit
        });

        return data.map(kline => ({
            openTime: kline[0],
            open: parseFloat(kline[1]),
            high: parseFloat(kline[2]),
            low: parseFloat(kline[3]),
            close: parseFloat(kline[4]),
            volume: parseFloat(kline[5]),
            closeTime: kline[6],
            quoteVolume: parseFloat(kline[7]),
            trades: kline[8],
            takerBuyBase: parseFloat(kline[9]),
            takerBuyQuote: parseFloat(kline[10])
        }));
    }

    /**
     * 获取订单簿
     * @param {string} coin - 币种代号
     * @param {number} limit - 深度数量 (5, 10, 20, 50, 100, 500, 1000)
     * @returns {Promise<object>} 订单簿数据
     */
    static async getOrderBook(coin, limit = 100) {
        const symbol = this.formatSymbol(coin);
        const data = await this.request('/depth', { symbol, limit });

        return {
            lastUpdateId: data.lastUpdateId,
            bids: data.bids.map(([price, quantity]) => ({
                price: parseFloat(price),
                quantity: parseFloat(quantity)
            })),
            asks: data.asks.map(([price, quantity]) => ({
                price: parseFloat(price),
                quantity: parseFloat(quantity)
            }))
        };
    }
}

