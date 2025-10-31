// 价格相关的功能函数
import { getBinancePrice } from './api/price.js';

/**
 * 显示价格信息
 * @param {string} symbol - 交易对符号
 * @param {number} price - 价格
 */
export function displayPrice(symbol, price) {
    console.clear();
    console.log(`时间: ${new Date().toLocaleString()}`);
    console.log(`${symbol} 价格: ${price.toFixed(3)} USDT`);
}

/**
 * 启动价格监控
 * @param {string} symbol - 交易对符号
 * @param {number} interval - 更新间隔（毫秒）
 */
export function startPriceMonitor(symbol, interval = 2000) {
    async function updatePrice() {
        try {
            const price = await getBinancePrice(symbol);
            displayPrice(symbol, price);
        } catch (error) {
            console.error(error.message);
        }
    }

    // 立即执行一次
    updatePrice();
    // 设置定时器
    return setInterval(updatePrice, interval);
}
