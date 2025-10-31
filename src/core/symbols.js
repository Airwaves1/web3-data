/**
 * 支持的币种枚举
 * 统一管理所有可用的交易对
 */
export const CoinSymbol = {
    // 主流币
    BTC: 'BTC',
    ETH: 'ETH',
    BNB: 'BNB',
    
    // Layer 1
    SOL: 'SOL',
    AVAX: 'AVAX',
    
    // 其他热门币
    DOGE: 'DOGE',
    MATIC: 'MATIC',
    ARB: 'ARB',
    OP: 'OP',
    DOT: 'DOT',
    LINK: 'LINK',
    XRP: 'XRP',
    ADA: 'ADA',
    
    // SOL 生态
    RAY: 'RAY',
    SRM: 'SRM',
    
    // Meme 币
    SHIB: 'SHIB',
    
    /**
     * 检查symbol是否是支持的值
     * @param {string} symbol - 币种符号
     * @returns {boolean}
     */
    isValid(symbol) {
        const { isValid, getAll, ...symbols } = this;
        const allSymbols = Object.values(symbols);
        return allSymbols.includes(symbol?.toUpperCase());
    },
    
    /**
     * 获取所有支持的币种列表
     * @returns {string[]}
     */
    getAll() {
        const { isValid, getAll, ...symbols } = this;
        return Object.values(symbols);
    }
};

// 为了保持向后兼容，也导出旧的 COIN_MAPPINGS
// 这会在 symbols 定义后自动更新
export const getCoinMappings = () => {
    const mappings = {};
    CoinSymbol.getAll().forEach(symbol => {
        mappings[symbol] = `${symbol}USDT`;
    });
    return mappings;
};

