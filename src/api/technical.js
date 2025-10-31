/**
 * 技术指标计算类
 */
export class TechnicalAPI {
    
    /**
     * 计算简单移动平均线 (SMA)
     * @param {Array<number>} prices - 价格数组
     * @param {number} period - 周期
     * @returns {number} 移动平均值
     */
    static calculateSMA(prices, period) {
        if (prices.length < period) return null;
        const slice = prices.slice(-period);
        return slice.reduce((sum, price) => sum + price, 0) / period;
    }

    /**
     * 计算指数移动平均线 (EMA)
     * @param {Array<number>} prices - 价格数组
     * @param {number} period - 周期
     * @returns {Array<number>} EMA 数组
     */
    static calculateEMA(prices, period) {
        if (prices.length < period) return null;

        const multiplier = 2 / (period + 1);
        const ema = [prices[0]]; // 第一个值等于第一个收盘价

        for (let i = 1; i < prices.length; i++) {
            ema.push((prices[i] * multiplier) + (ema[i - 1] * (1 - multiplier)));
        }

        return ema;
    }

    /**
     * 计算 MACD 指标
     * @param {Array<number>} prices - 价格数组（通常是收盘价）
     * @param {number} fastPeriod - 快线周期 (默认12)
     * @param {number} slowPeriod - 慢线周期 (默认26)
     * @param {number} signalPeriod - 信号线周期 (默认9)
     * @returns {object} MACD 数据
     */
    static calculateMACD(prices, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
        const fastEMA = this.calculateEMA(prices, fastPeriod);
        const slowEMA = this.calculateEMA(prices, slowPeriod);

        if (!fastEMA || !slowEMA) return null;

        // 计算 DIF (MACD 线)
        const dif = fastEMA.map((fast, i) => fast - slowEMA[i]);

        // 计算 DEA (信号线) - 对 DIF 计算 EMA
        const dea = this.calculateEMA(dif.slice(slowPeriod - fastPeriod), signalPeriod);

        if (!dea) return null;

        // 计算柱状图 (Histogram)
        const histogram = dea.map((deaVal, i) => {
            const difIndex = slowPeriod - fastPeriod + i;
            return (dif[difIndex] - deaVal) * 2;
        });

        return {
            dif: dif.slice(-10), // 返回最近10个值
            dea: dea.slice(-10),
            histogram: histogram.slice(-10)
        };
    }

    /**
     * 计算 RSI (相对强弱指标)
     * @param {Array<number>} prices - 价格数组
     * @param {number} period - 周期 (默认14)
     * @returns {number} RSI 值
     */
    static calculateRSI(prices, period = 14) {
        if (prices.length < period + 1) return null;

        const changes = [];
        for (let i = 1; i < prices.length; i++) {
            changes.push(prices[i] - prices[i - 1]);
        }

        const gains = changes.map(c => c > 0 ? c : 0);
        const losses = changes.map(c => c < 0 ? -c : 0);

        let avgGain = gains.slice(0, period).reduce((sum, val) => sum + val, 0) / period;
        let avgLoss = losses.slice(0, period).reduce((sum, val) => sum + val, 0) / period;

        for (let i = period; i < changes.length; i++) {
            avgGain = (avgGain * (period - 1) + gains[i]) / period;
            avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
        }

        if (avgLoss === 0) return 100;
        const rs = avgGain / avgLoss;
        return 100 - (100 / (1 + rs));
    }

    /**
     * 计算布林带 (Bollinger Bands)
     * @param {Array<number>} prices - 价格数组
     * @param {number} period - 周期 (默认20)
     * @param {number} stdDev - 标准差倍数 (默认2)
     * @returns {object} 布林带数据
     */
    static calculateBollingerBands(prices, period = 20, stdDev = 2) {
        if (prices.length < period) return null;

        const sma = this.calculateSMA(prices, period);
        const slice = prices.slice(-period);
        
        // 计算标准差
        const variance = slice.reduce((sum, price) => {
            return sum + Math.pow(price - sma, 2);
        }, 0) / period;
        
        const standardDeviation = Math.sqrt(variance);

        return {
            middle: sma,
            upper: sma + (stdDev * standardDeviation),
            lower: sma - (stdDev * standardDeviation)
        };
    }
}

