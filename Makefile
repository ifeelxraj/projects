.PHONY: test catalog

test: catalog couples-test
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
demo: couples-demo
	$(MAKE) -C projects/atm-simulator demo
	$(MAKE) -C projects/csv-cleaner demo
	$(MAKE) -C projects/slot-finder demo
	$(MAKE) -C projects/phasepress demo
	$(MAKE) -C projects/signal-school demo
	python3 examples/availability/csv_cleaner_to_slot_finder.py

.PHONY: verify
verify: test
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
