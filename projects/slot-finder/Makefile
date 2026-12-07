PYTHON ?= python3

.PHONY: test demo clinic

test: clinic
	$(PYTHON) -m unittest discover -s tests

demo:
	sh examples/slot-finder-morning-demo.sh

clinic:
	$(PYTHON) -m slotfind.slot_finder_quorum_lab check
