.PHONY: test demo serve
NODE ?= node

test:
	$(NODE) --test test/*.test.mjs
	$(NODE) jarvis-lab.mjs check > /dev/null

demo:
	$(NODE) jarvis-cli.mjs --demo

serve:
	$(NODE) jarvis-server.mjs
