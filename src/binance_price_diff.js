// binance_price.js
import fetch from 'node-fetch';
import { HttpsProxyAgent } from 'https-proxy-agent';

const proxyAgent = new HttpsProxyAgent('http://127.0.0.1:10808');
const URL = 'https://api.binance.us/api/v3/ticker/price?symbol=SOLUSDT';

async function getPrice() {
  try {
    const response = await fetch(URL, {
      timeout: 5000,
      agent: proxyAgent
    });
    
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    
    const data = await response.json();
    console.clear();
    console.log(`时间: ${new Date().toLocaleString()}`);
    console.log(`SOL/USDT 价格: ${parseFloat(data.price).toFixed(3)} USDT`);
  } catch (err) {
    console.error('获取价格出错:', err.message);
  }
}

getPrice();
setInterval(getPrice, 10000);
