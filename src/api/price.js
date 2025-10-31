import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { global_config } from '../config/global.js';
import { getCoinMappings } from '../core/symbols.js';

// 支持的币种映射表（从 symbols 自动生成）
export const COIN_MAPPINGS = getCoinMappings();

export class PriceAPI {
    static baseUrl = 'https://api.binance.us/api/v3/ticker/price';
    static proxyUrl = global_config.local_proxy;

    /**
     * 验证并格式化币种名称
     * @param {string} coin - 币种代号，例如 'BTC', 'SOL'
     * @returns {string} 格式化后的交易对
     */
    static formatSymbol(coin) {
        const upperCoin = coin.toUpperCase();
        if (COIN_MAPPINGS[upperCoin]) {
            return COIN_MAPPINGS[upperCoin];
        }
        // 如果不在映射表中，尝试直接添加USDT后缀
        return upperCoin + 'USDT';
    }

    /**
     * 获取单个币种的价格
     * @param {string} coin - 币种代号
     * @returns {Promise<{symbol: string, price: number}>}
     */
    static async fetchPrice(coin) {
        const symbol = this.formatSymbol(coin);
        const url = `${this.baseUrl}?symbol=${symbol}`;
        
        try {
            const agent = new HttpsProxyAgent(this.proxyUrl);
            const response = await fetch(url, {
                agent: agent
            });

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const data = await response.json();
            return {
                symbol: coin.toUpperCase(),
                price: parseFloat(data.price)
            };
        } catch (error) {
            throw new Error(`获取 ${coin} 价格失败: ${error.message}`);
        }
    }

    /**
     * 批量获取多个币种的价格
     * @param {string[]} coins - 币种代号数组
     * @returns {Promise<Array<{symbol: string, price: number}>>}
     */
    static async fetchPrices(coins) {
        try {
            const promises = coins.map(coin => this.fetchPrice(coin));
            const results = await Promise.allSettled(promises);
            
            // 处理结果
            return results.map((result, index) => {
                if (result.status === 'fulfilled') {
                    return result.value;
                } else {
                    return {
                        symbol: coins[index].toUpperCase(),
                        price: null,
                        error: result.reason.message
                    };
                }
            });
        } catch (error) {
            throw new Error(`批量获取价格失败: ${error.message}`);
        }
    }
}