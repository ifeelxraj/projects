.PHONY: test demo full serve
test:
	node --test tests/*.test.mjs
	node signal_school_check.mjs
demo:
	python3 signal_school_author.py storyboard gallery | node signal_school_check.mjs --stdin storyboard gallery
full:
	node signal_school_check.mjs --full
serve:
	python3 -m http.server 4104 --bind 0.0.0.0
