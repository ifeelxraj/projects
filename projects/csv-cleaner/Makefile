PYTHON ?= python3

.PHONY: test demo workbook

test: workbook
	$(PYTHON) -m unittest discover -s tests

demo:
	sh examples/csv-cleaner-stock-demo.sh

workbook:
	$(PYTHON) -m csvclean.csv_cleaner_compare_lab check
