.PHONY: test demo serve
test:
	node --test finance_*.test.mjs
demo:
	node --input-type=module -e "import{sample,csvPlan}from'./finance_runway.mjs';console.log(csvPlan(sample))"
serve:
	$(MAKE) -C ../trading-terminal serve
