.PHONY: test demo serve
test:
	node --test trading_terminal_*.test.mjs
demo:
	node --input-type=module -e "import{fresh,place,advance,fillsCSV}from'./trading_terminal_exchange.mjs';const s=fresh();place(s,{side:'buy',kind:'market',symbol:'VYRA',qty:10,limit:null});advance(s,5);place(s,{side:'sell',kind:'market',symbol:'VYRA',qty:10,limit:null});console.log(fillsCSV(s))"
serve:
	node trading_terminal_server.mjs

.PHONY: audit
audit:
	node trading_terminal_audit.mjs
