.PHONY: test catalog

test: catalog couples-test tapehouse-test
	$(MAKE) -C projects/jarvis test
	$(MAKE) -C projects/atm-simulator test
	$(MAKE) -C projects/csv-cleaner test
	$(MAKE) -C projects/slot-finder test
	$(MAKE) -C projects/phasepress test
	$(MAKE) -C projects/signal-school test full

catalog:
	python3 tools/projects_catalog_check.py
	python3 tools/projects_evening_batch.py check
	python3 -m unittest discover -s tools/tests

.PHONY: demo
demo: couples-demo tapehouse-demo
	$(MAKE) -C projects/jarvis demo
	$(MAKE) -C projects/atm-simulator demo
	$(MAKE) -C projects/csv-cleaner demo
	$(MAKE) -C projects/slot-finder demo
	$(MAKE) -C projects/phasepress demo
	$(MAKE) -C projects/signal-school demo
	python3 examples/availability/csv_cleaner_to_slot_finder.py

.PHONY: verify
verify: test tapehouse-audit tapehouse-fieldbooks tapehouse-studies
	$(MAKE) -C projects/atm-simulator test-ubsan
	$(MAKE) demo

.PHONY: couples-test couples-demo
couples-test:
	node --test long-distance/tests/between_us_suite.test.mjs

couples-demo:
	node long-distance/examples/between_us_date_demo.mjs

.PHONY: evening-plan
evening-plan:
	python3 tools/projects_evening_batch.py plan

.PHONY: evening-topics
evening-topics:
	python3 -m tools.studio.preview calendar

TAPEHOUSE_PROJECTS := finance stock-market trading-terminal free-demo-account
.PHONY: tapehouse-test tapehouse-demo tapehouse-audit
tapehouse-test:
	@set -e; for project in $(TAPEHOUSE_PROJECTS); do $(MAKE) -C projects/$$project test; done
tapehouse-demo:
	@set -e; for project in $(TAPEHOUSE_PROJECTS); do $(MAKE) -C projects/$$project demo; done
tapehouse-audit:
	$(MAKE) -C projects/trading-terminal audit

.PHONY: tapehouse-fieldbooks
tapehouse-fieldbooks:
	node tools/projects_tapehouse_books.mjs check
	node projects/trading-terminal/trading_terminal_practice_cli.mjs grade T-0005 Partial

.PHONY: tapehouse-studies
tapehouse-studies:
	node tools/projects_tapehouse_studies.mjs check
