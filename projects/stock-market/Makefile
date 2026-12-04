.PHONY: test demo serve
test:
	node --test stock_market_*.test.mjs
demo:
	node --input-type=module -e "import{START,overview}from'./stock_market_tape.mjs';console.table(overview('rotation',START).map(({symbol,sector,price,bps})=>({symbol,sector,INR:price/100,changePct:bps/100})))"
serve:
	$(MAKE) -C ../trading-terminal serve
