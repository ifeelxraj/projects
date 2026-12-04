.PHONY: test demo full serve
test:
	python3 -m unittest discover -s tests
	node --test tests/*.test.mjs
	node signal_school_check.mjs
demo:
	python3 signal_school_author.py storyboard gallery | node signal_school_check.mjs --stdin storyboard gallery
full:
	node signal_school_check.mjs --full
	python3 signal_school_audit.py
serve:
	python3 -m http.server 4104 --bind 0.0.0.0
