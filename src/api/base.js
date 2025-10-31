import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { global_config } from '../config/global.js';
import { COIN_MAPPINGS } from './price.js';

/**
 * 基础 API 类 - 处理通用网络请求
 */
export class BaseAPI {
    static baseUrl = 'https://api.binance.us/api/v3';
    static proxyUrl = global_config.local_proxy;

    /**
     * 发送请求的通用方法
     * @param {string} endpoint - API 端点
     * @param {object} params - 请求参数
     * @returns {Promise<object>}
     */
    static async request(endpoint, params = {}) {
        const url = new URL(`${this.baseUrl}${endpoint}`);
        Object.entries(params).forEach(([key, value]) => {
            url.searchParams.append(key, value);
        });

        try {
            const agent = new HttpsProxyAgent(this.proxyUrl);
            const response = await fetch(url.toString(), {
                agent: agent,
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`API error: ${response.status} - ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            throw new Error(`请求失败: ${error.message}`);
        }
    }

    /**
     * 格式化币种符号
     * @param {string} coin - 币种代号
     * @returns {string} 交易对符号
     */
    static formatSymbol(coin) {
        const upperCoin = coin.toUpperCase();
        return COIN_MAPPINGS[upperCoin] || `${upperCoin}USDT`;
    }
}

