import { Coin } from '../core/coin.js';
import { CoinSymbol } from '../core/symbols.js';
import { NewsAPI } from '../api/news.js';
import { DerivativesAPI } from '../api/derivatives.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================
// 合约开仓信息配置（请在此填写你的合约信息）
// ============================================
// symbol: 币种符号
// side: 开仓方向
// amount: 开仓数量
// leverage: 杠杆倍数
// openPrice: 开仓价格
// openTime: 开仓时间
// margin: 保证金
const POSITION_CONFIG = [

];

/**
 * 获取币种完整信息并保存到文件
 */
async function fetchCoinData(symbol) {
    console.log(`正在获取 ${symbol} 数据...`);

    const coin = new Coin(symbol);
    const result = {
        timestamp: new Date().toISOString(),
        symbol: symbol,
        data: null,
        error: null
    };

    try {
        // 获取市场概览和技术指标
        const overview = await coin.getMarketOverview(true);

        // 获取订单簿
        const orderBook = await coin.getOrderBook(20);


        result.data = {
            price: {
                current: overview.currentPrice,
                high24h: overview.highPrice,
                low24h: overview.lowPrice,
                change: overview.priceChange,
                changePercent: overview.priceChangePercent,
                open24h: overview.openPrice
            },
            volume: {
                base: overview.volume,
                quote: overview.quoteVolume
            },
            technical: overview.technical || null,
            recentKlines: overview.klines.map(k => ({
                time: new Date(k.openTime).toISOString(),
                open: k.open,
                high: k.high,
                low: k.low,
                close: k.close,
                volume: k.volume
            })),
            orderBook: {
                bids: orderBook.bids.slice(0, 10),
                asks: orderBook.asks.slice(0, 10)
            }
        };

        console.log(`✓ ${symbol} 数据获取成功`);
    } catch (error) {
        result.error = error.message;
        console.error(`✗ ${symbol} 数据获取失败:`, error.message);
    }

    return result;
}

/**
 * 格式化合约信息
 */
function formatPositionInfo() {
    let content = `\n【合约持仓信息】\n`;
    content += `${'='.repeat(80)}\n\n`;

    if (!POSITION_CONFIG || POSITION_CONFIG.length === 0) {
        content += `无持仓记录\n\n`;
        return content;
    }

    POSITION_CONFIG.forEach((pos, index) => {
        content += `${index + 1}. ${pos.symbol} ${pos.side} (${pos.side === 'LONG' ? '做多' : '做空'})\n`;
        content += `   数量: ${pos.amount}\n`;
        content += `   杠杆: ${pos.leverage}x\n`;
        content += `   开仓价: ${pos.openPrice.toFixed(2)} USDT\n`;
        content += `   开仓时间: ${pos.openTime}\n`;
        if (pos.margin) {
            content += `   保证金: ${pos.margin.toFixed(2)} USDT\n`;
        }
        content += '\n';
    });

    return content;
}

/**
 * 格式化输出内容
 */
function formatOutput(data, topNews, oiList) {
    let content = `币种数据报告\n`;
    content += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;
    content += `${'='.repeat(80)}\n`;

    // 在开头添加合约持仓信息
    content += formatPositionInfo();
    
    // 顶部新闻摘要（全局最重要若干条）
    content += `\n【新闻摘要】\n`;
    content += `${'='.repeat(80)}\n`;
    // 衍生品指标（全网持仓量聚合，单位 USDT）
    content += `\n【衍生品指标 - 全网合约持仓量(USDT计价，粗略聚合)】\n`;
    content += `${'='.repeat(80)}\n`;
    if (Array.isArray(oiList) && oiList.length) {
        oiList.forEach(oi => {
            const total = (oi?.total || 0).toFixed(2);
            content += `[${oi.symbol}] 总持仓量(估算): ${total}\n`;
            const venues = oi?.venues || {};
            Object.keys(venues).forEach(name => {
                const v = venues[name];
                content += `  - ${name}: ${Number(v).toFixed(2)}\n`;
            });
            // 辅助信息：使用的现价
            if (oi?.price) {
                content += `  价格基准: ${Number(oi.price).toFixed(2)} USDT\n`;
            }
        });
    } else {
        content += '暂无可用数据\n';
    }
    content += `\n`;

    if (!Array.isArray(topNews) || topNews.length === 0) {
        content += `暂无相关新闻（可在 config 中配置 CryptoPanic Token 以增强来源）\n\n`;
    } else {
        topNews.forEach((n, i) => {
            const when = n.published_at ? new Date(n.published_at).toLocaleString('zh-CN') : '';
            content += `  ${i + 1}. ${n.title} [${n.source || ''}] ${when}\n`;
            if (n.url) content += `     ${n.url}\n`;
        });
        content += `\n\n`;
    }

    content += `\n【市场数据】\n`;
    content += `${'='.repeat(80)}\n`;

    data.forEach(item => {
        content += `\n[${item.symbol}]\n`;
        content += `-`.repeat(80) + '\n';

        if (item.error) {
            content += `错误: ${item.error}\n\n`;
            return;
        }

        const d = item.data;

        // 价格信息
        content += `当前价格: ${d.price.current.toFixed(2)} USDT\n`;
        content += `24h最高: ${d.price.high24h.toFixed(2)} USDT\n`;
        content += `24h最低: ${d.price.low24h.toFixed(2)} USDT\n`;
        content += `24h涨跌: ${d.price.change >= 0 ? '+' : ''}${d.price.change.toFixed(2)} (${d.price.changePercent >= 0 ? '+' : ''}${d.price.changePercent.toFixed(2)}%)\n`;
        content += `24h成交量: ${d.volume.base.toFixed(2)} ${item.symbol}\n`;

        // 技术指标
        if (d.technical) {
            content += `\n技术指标:\n`;
            if (d.technical.macd) {
                const lastDIF = d.technical.macd.dif[d.technical.macd.dif.length - 1];
                const lastDEA = d.technical.macd.dea[d.technical.macd.dea.length - 1];
                const lastHist = d.technical.macd.histogram[d.technical.macd.histogram.length - 1];
                content += `  MACD: DIF=${lastDIF.toFixed(4)}, DEA=${lastDEA.toFixed(4)}, Histogram=${lastHist.toFixed(4)}\n`;
            }
            if (d.technical.rsi !== undefined) {
                content += `  RSI(14): ${d.technical.rsi.toFixed(2)}`;
                if (d.technical.rsi > 70) content += ` (超买)`;
                if (d.technical.rsi < 30) content += ` (超卖)`;
                content += '\n';
            }
            if (d.technical.bollingerBands) {
                content += `  布林带: 上=${d.technical.bollingerBands.upper.toFixed(2)}, 中=${d.technical.bollingerBands.middle.toFixed(2)}, 下=${d.technical.bollingerBands.lower.toFixed(2)}\n`;
            }
        }

        // 最近K线
        if (d.recentKlines && d.recentKlines.length > 0) {
            content += `\n最近K线 (最近${d.recentKlines.length}根):\n`;
            d.recentKlines.slice(-3).forEach((k, i) => {
                content += `  ${i + 1}. 开=${k.open.toFixed(2)}, 高=${k.high.toFixed(2)}, 低=${k.low.toFixed(2)}, 收=${k.close.toFixed(2)}, 量=${k.volume.toFixed(2)}\n`;
            });
        }



        // 订单簿
        if (d.orderBook) {
            content += `\n订单簿 (前10档):\n`;

            // 卖单（Ask）
            content += `  卖单 (Ask):\n`;
            d.orderBook.asks.forEach((ask, i) => {
                content += `    ${i + 1}. 价格: ${ask.price.toFixed(2)} USDT, 数量: ${ask.quantity.toFixed(4)}\n`;
            });

            // 买单（Bid）
            content += `  买单 (Bid):\n`;
            d.orderBook.bids.forEach((bid, i) => {
                content += `    ${i + 1}. 价格: ${bid.price.toFixed(2)} USDT, 数量: ${bid.quantity.toFixed(4)}\n`;
            });
        }

        content += '\n';
    });

    return content;
}



/**
 * 主函数
 */
async function main() {
    console.log('开始获取币种数据...\n');

    // 获取 BTC, ETH, SOL 数据
    const symbols = [CoinSymbol.BTC, CoinSymbol.ETH, CoinSymbol.SOL];
    const results = await Promise.all(symbols.map(symbol => fetchCoinData(symbol)));

    // 顶部新闻：RSS-only 全局 Top 10
    const topNews = await NewsAPI.getTopHeadlines(10);

    // 全网合约持仓量（Binance + OKX 粗聚合）
    const oiList = await Promise.all(symbols.map(sym => DerivativesAPI.getAggregatedOpenInterest(sym)));

    // 格式化并输出到文件
    const content = formatOutput(results, topNews, oiList);
    const outputPath = path.join(__dirname, '../../coin_data_report.txt');

    fs.writeFileSync(outputPath, content, 'utf-8');

    console.log(`\n${'='.repeat(80)}`);
    console.log('数据已保存到文件:', outputPath);
    console.log(`${'='.repeat(80)}\n`);

    // 同时在控制台显示简要信息
    console.log('\n简要概览:\n');
    results.forEach(item => {
        if (item.data) {
            console.log(`${item.symbol}: ${item.data.price.current.toFixed(2)} USDT (${item.data.price.changePercent >= 0 ? '+' : ''}${item.data.price.changePercent.toFixed(2)}%)`);
        } else {
            console.log(`${item.symbol}: 获取失败`);
        }
    });
}

// 运行
main().catch(console.error);
