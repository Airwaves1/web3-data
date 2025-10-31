import { PriceAPI, COIN_MAPPINGS } from "./api/price.js";

async function main() {
    for (const coin of Object.keys(COIN_MAPPINGS)) {
        const price = await PriceAPI.fetchPrice(coin);
        console.log(price);
    }
}

main().catch(console.error);