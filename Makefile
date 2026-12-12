PYTHON ?= python3
NODE ?= node
PORT ?= 8080

.PHONY: serve test

serve:
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory web

test:
	$(NODE) tools/verify_contracts.mjs
