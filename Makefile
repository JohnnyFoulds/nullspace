PYTHON ?= python3
NODE ?= node
PORT ?= 8080

.PHONY: serve test sw icons hooks

serve:
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory web

# Regenerates the offline service worker from web/ (run automatically by `make test`)
sw:
	$(NODE) tools/build_sw.mjs

icons:
	$(PYTHON) tools/make_icons.py

# One-time per clone: block commits whose web/sw.js is out of date
hooks:
	git config core.hooksPath .githooks

test: sw
	$(NODE) tools/verify_contracts.mjs
	$(NODE) tools/build_sw.mjs --check
