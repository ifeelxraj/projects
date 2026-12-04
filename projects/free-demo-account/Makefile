.PHONY: test demo serve
test:
	node --test demo_account_*.test.mjs
demo:
	node --input-type=module -e "import{DeskStore}from'./demo_account_store.mjs';let db=new DeskStore();let a=db.create('Fictional desk',{cash:100000000});console.log(a.desk.alias,db.read(a.key).sheet.cash/100,'virtual INR');db.close()"
serve:
	$(MAKE) -C ../trading-terminal serve
