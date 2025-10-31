import { MarketAPI } from '../api/market.js';
import { TechnicalAPI } from '../api/technical.js';
import { CoinSymbol } from './symbols.js';

/**
 * Coin 类 - 币种信息代理
 * 整合市场数据和技术指标，提供简洁的接口
 */
export class Coin {
    /**
     * @param {string|CoinSymbol} symbol - 币种代号
     * @throws {Error} 如果币种不支持
     */
    constructor(symbol) {
        const symbolUpper = symbol.toUpperCase();
        
        if (!CoinSymbol.isValid(symbolUpper)) {
            throw new Error(
                `不支持的币种: ${symbol}. ` +
                `支持的币种: ${CoinSymbol.getAll().join(', ')}`
            );
        }
        
        this.symbol = symbolUpper;
        this._cache = {
            ticker24h: null,
            klines: null,
            lastUpdateTime: null
        };
    }

    /**
     * 获取24小时统计信息（含最高最低价）
     * @returns {Promise<object>}
     */
    async get24hStats() {
        try {
            const ticker = await MarketAPI.get24hTicker(this.symbol);
            this._cache.ticker24h = ticker;
            this._cache.lastUpdateTime = Date.now();
            return ticker;
        } catch (error) {
            throw new Error(`获取 ${this.symbol} 24h统计失败: ${error.message}`);
        }
    }

    /**
     * 获取当前价格
     * @returns {Promise<number>}
     */
    async getCurrentPrice() {
        try {
            return await MarketAPI.getCurrentPrice(this.symbol);
        } catch (error) {
            throw new Error(`获取 ${this.symbol} 当前价格失败: ${error.message}`);
        }
    }

    /**
     * 获取K线数据
     * @param {string} interval - 时间间隔 ('1m', '5m', '15m', '1h', '4h', '1d', '1w')
     * @param {number} limit - 返回数量 (默认100)
     * @returns {Promise<Array>}
     */
    async getKlines(interval = '1h', limit = 100) {
        try {
            const klines = await MarketAPI.getKlines(this.symbol, interval, limit);
            this._cache.klines = klines;
            return klines;
        } catch (error) {
            throw new Error(`获取 ${this.symbol} K线数据失败: ${error.message}`);
        }
    }

    /**
     * 获取订单簿
     * @param {number} limit - 深度数量
     * @returns {Promise<object>}
     */
    async getOrderBook(limit = 100) {
        try {
            return await MarketAPI.getOrderBook(this.symbol, limit);
        } catch (error) {
            throw new Error(`获取 ${this.symbol} 订单簿失败: ${error.message}`);
        }
    }

    /**
     * 计算 MACD 指标
     * @param {number} fastPeriod - 快线周期
     * @param {number} slowPeriod - 慢线周期
     * @param {number} signalPeriod - 信号线周期
     * @param {string} interval - K线间隔
     * @returns {Promise<object>}
     */
    async getMACD(fastPeriod = 12, slowPeriod = 26, signalPeriod = 9, interval = '1h') {
        try {
            const klines = await this.getKlines(interval, 100);
            if (klines.length < slowPeriod) {
                throw new Error('K线数据不足');
            }
            
            const closes = klines.map(k => k.close);
            return TechnicalAPI.calculateMACD(closes, fastPeriod, slowPeriod, signalPeriod);
        } catch (error) {
            throw new Error(`计算 ${this.symbol} MACD失败: ${error.message}`);
        }
    }

    /**
     * 计算 RSI 指标
     * @param {number} period - 周期
     * @param {string} interval - K线间隔
     * @returns {Promise<number>}
     */
    async getRSI(period = 14, interval = '1h') {
        try {
            const klines = await this.getKlines(interval, period + 10);
            const closes = klines.map(k => k.close);
            return TechnicalAPI.calculateRSI(closes, period);
        } catch (error) {
            throw new Error(`计算 ${this.symbol} RSI失败: ${error.message}`);
        }
    }

    /**
     * 计算布林带
     * @param {number} period - 周期
     * @param {number} stdDev - 标准差倍数
     * @param {string} interval - K线间隔
     * @returns {Promise<object>}
     */
    async getBollingerBands(period = 20, stdDev = 2, interval = '1h') {
        try {
            const klines = await this.getKlines(interval, period + 10);
            const closes = klines.map(k => k.close);
            return TechnicalAPI.calculateBollingerBands(closes, period, stdDev);
        } catch (error) {
            throw new Error(`计算 ${this.symbol} 布林带失败: ${error.message}`);
        }
    }

    /**
     * 计算移动平均线
     * @param {number} period - 周期
     * @param {string} type - 类型 ('sma' 或 'ema')
     * @param {string} interval - K线间隔
     * @returns {Promise<number>}
     */
    async getMovingAverage(period, type = 'sma', interval = '1h') {
        try {
            const klines = await this.getKlines(interval, period + 10);
            const closes = klines.map(k => k.close);
            
            if (type.toLowerCase() === 'ema') {
                const ema = TechnicalAPI.calculateEMA(closes, period);
                return ema ? ema[ema.length - 1] : null;
            } else {
                return TechnicalAPI.calculateSMA(closes, period);
            }
        } catch (error) {
            throw new Error(`计算 ${this.symbol} 移动平均线失败: ${error.message}`);
        }
    }

    /**
     * 获取完整的市场概览
     * @param {boolean} includeTechnical - 是否包含技术指标
     * @returns {Promise<object>}
     */
    async getMarketOverview(includeTechnical = false) {
        try {
            const [ticker24h, currentPrice, klines] = await Promise.all([
                this.get24hStats(),
                this.getCurrentPrice(),
                this.getKlines('1h', 100)
            ]);

            const overview = {
                symbol: this.symbol,
                currentPrice,
                ...ticker24h,
                klines: klines.slice(-10) // 只返回最近10根K线
            };

            if (includeTechnical) {
                try {
                    const [macd, rsi, bb] = await Promise.all([
                        this.getMACD(),
                        this.getRSI(),
                        this.getBollingerBands()
                    ]);

                    overview.technical = {
                        macd,
                        rsi,
                        bollingerBands: bb
                    };
                } catch (error) {
                    console.warn(`技术指标计算失败: ${error.message}`);
                }
            }

            return overview;
        } catch (error) {
            throw new Error(`获取 ${this.symbol} 市场概览失败: ${error.message}`);
        }
    }

    /**
     * 清除缓存
     */
    clearCache() {
        this._cache = {
            ticker24h: null,
            klines: null,
            lastUpdateTime: null
        };
    }
}