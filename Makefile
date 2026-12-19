SHELL := /bin/sh

EXTENSION_SLUG := bibilili
VERSION := $(shell node -p "require('./manifest.json').version")
DIST_DIR := dist
CHROME_PACKAGE := $(DIST_DIR)/$(EXTENSION_SLUG)-chrome-$(VERSION).zip
FIREFOX_PACKAGE := $(DIST_DIR)/$(EXTENSION_SLUG)-firefox-$(VERSION).zip
CHROME_MANIFEST_DIR := $(DIST_DIR)/chrome
FIREFOX_MANIFEST_DIR := $(DIST_DIR)/firefox
CHROME_MANIFEST := $(CHROME_MANIFEST_DIR)/manifest.json
FIREFOX_MANIFEST := $(FIREFOX_MANIFEST_DIR)/manifest.json
COMMON_PACKAGE_FILES := LICENSE README.md src assets _locales
BACKGROUND_SCRIPT_FILES := $(shell node -e "const fs=require('fs'); const bg=JSON.parse(fs.readFileSync('manifest.json','utf8')).background ?? {}; const files=[...(bg.service_worker ? [bg.service_worker] : []), ...(bg.scripts ?? [])]; process.stdout.write(files.join(' '));")
CONTENT_SCRIPT_FILES := $(shell node -e "const fs=require('fs'); const manifest=JSON.parse(fs.readFileSync('manifest.json','utf8')); process.stdout.write(manifest.content_scripts.flatMap((script)=>script.js ?? []).join(' '));")
PAGE_SCRIPT_FILES := $(shell node -e "const manifest=require('./manifest.json'); process.stdout.write(manifest.web_accessible_resources.flatMap((entry)=>entry.resources).filter((path)=>path.endsWith('.js')).join(' '));")
EXTENSION_PAGE_SCRIPT_FILES := src/cache-permission.js
RELEASE_SCRIPT_FILES := scripts/publish-chrome.mjs scripts/publish-firefox.mjs scripts/render-cache-manifests.mjs

.PHONY: help bump-major bump-minor bump-patch validate validate-js validate-tests validate-json validate-assets manual-checklist package package-chrome package-firefox inspect-package test-package clean

help:
	@printf '%s\n' 'Targets:'
	@printf '%s\n' '  make bump-major        Increment major and reset minor and patch in manifest.json.'
	@printf '%s\n' '  make bump-minor        Increment minor and reset patch in manifest.json.'
	@printf '%s\n' '  make bump-patch        Increment patch in manifest.json.'
	@printf '%s\n' '                         Bumps require a clean Git tree and commit as repo: publish.'
	@printf '%s\n' '  make validate          Run all local validation checks.'
	@printf '%s\n' '  make validate-js       Check background, content-script, and page-script JavaScript syntax.'
	@printf '%s\n' '  make validate-tests    Run Node tests.'
	@printf '%s\n' '  make validate-json     Parse manifest and locale JSON.'
	@printf '%s\n' '  make validate-assets   Verify required package assets.'
	@printf '%s\n' '  make manual-checklist  Print browser checks required before store submission.'
	@printf '%s\n' '  make package           Build Chrome and Firefox store zips.'
	@printf '%s\n' '  make package-chrome    Build dist/bibilili-chrome-<manifest version>.zip.'
	@printf '%s\n' '  make package-firefox   Build dist/bibilili-firefox-<manifest version>.zip.'
	@printf '%s\n' '  make inspect-package   List both package contents.'
	@printf '%s\n' '  make test-package      Verify both package zips can be read.'
	@printf '%s\n' '  make clean             Remove local package artifacts.'

bump-major bump-minor bump-patch:
	@state=$$(git status --porcelain --untracked-files=all) || exit $$?; \
		if [ -n "$$state" ]; then \
			printf '%s\n' 'Version bump requires a clean Git working tree and index.' >&2; \
			exit 1; \
		fi
	@node -e 'const fs = require("node:fs"); \
		const path = "manifest.json"; \
		const text = fs.readFileSync(path, "utf8"); \
		const version = JSON.parse(text).version; \
		if (!/^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$$/.test(version)) throw new Error("Expected a major.minor.patch manifest version"); \
		const parts = version.split(".").map(Number); \
		const index = ["major", "minor", "patch"].indexOf(process.argv[1]); \
		parts[index] += 1; \
		parts.fill(0, index + 1); \
		if (!parts.every(Number.isSafeInteger)) throw new Error("Version exceeds the safe integer range"); \
		const next = parts.join("."); \
		fs.writeFileSync(path, text.replace(/("version"\s*:\s*")[^"]+(")/, (_match, prefix, suffix) => prefix + next + suffix)); \
		console.log(version + " -> " + next);' $(patsubst bump-%,%,$@)
	git add -- manifest.json
	git commit -m 'repo: publish'

validate: validate-js validate-tests validate-json validate-assets

validate-js:
	@for file in $(BACKGROUND_SCRIPT_FILES) $(CONTENT_SCRIPT_FILES) $(PAGE_SCRIPT_FILES) $(EXTENSION_PAGE_SCRIPT_FILES) $(RELEASE_SCRIPT_FILES); do \
		printf '%s\n' "node --check $$file"; \
		node --check "$$file" || exit 1; \
	done

validate-tests:
	node --test tests/*.test.js

validate-json:
	node -e "JSON.parse(require('fs').readFileSync('manifest.json', 'utf8'))"
	node -e "const fs=require('fs'); for (const dir of ['en','zh_CN','zh_TW']) JSON.parse(fs.readFileSync('_locales/'+dir+'/messages.json', 'utf8'))"

validate-assets:
	test -f assets/bibilili-logo.svg
	test -f assets/bibilili-logo-white.svg
	test -f assets/bibilili-logo-16.png
	test -f assets/bibilili-logo-32.png
	test -f assets/bibilili-logo-48.png
	test -f assets/bibilili-logo-128.png
	test -f assets/bibilili-logo-thick.svg
	test -f assets/bibilili-logo-thick-16.png
	test -f assets/bibilili-logo-thick-32.png
	test -f assets/bibilili-logo-thick-48.png
	test -f assets/bibilili-logo-thick-64.png
	test -f assets/bibilili-logo-thick-128.png

manual-checklist:
	@printf '%s\n' 'Manual browser checks before publishing:'
	@printf '%s\n' '  1. Chrome: load this directory as an unpacked extension in chrome://extensions.'
	@printf '%s\n' '  2. Firefox: load this directory manifest as a temporary add-on in about:debugging.'
	@printf '%s\n' '  3. Firefox: confirm Bibilili has site access for https://www.bilibili.com/*.'
	@printf '%s\n' '  4. Refresh a https://www.bilibili.com/video/* page after reloading the extension.'
	@printf '%s\n' '  5. Verify the player remains playable and comments scroll on the right when available.'
	@printf '%s\n' '  6. Verify valid video lists render in the bottom dock.'
	@printf '%s\n' '  7. Toggle each visible source button and confirm DOM mutations do not reset disabled sources.'
	@printf '%s\n' '  8. Click an end-of-video player recommendation and confirm comments and metadata update.'

$(DIST_DIR):
	mkdir -p $(DIST_DIR)

$(CHROME_MANIFEST_DIR) $(FIREFOX_MANIFEST_DIR): | $(DIST_DIR)
	mkdir -p $@

$(CHROME_MANIFEST): manifest.json | $(CHROME_MANIFEST_DIR)
	node -e "const fs=require('fs'); const manifest=JSON.parse(fs.readFileSync('manifest.json','utf8')); delete manifest.browser_specific_settings; fs.writeFileSync('$@', JSON.stringify(manifest, null, 2) + '\n');"

$(FIREFOX_MANIFEST): manifest.json | $(FIREFOX_MANIFEST_DIR)
	node -e "const fs=require('fs'); const manifest=JSON.parse(fs.readFileSync('manifest.json','utf8')); if (manifest.background?.service_worker) { manifest.background = { scripts: [manifest.background.service_worker] }; } fs.writeFileSync('$@', JSON.stringify(manifest, null, 2) + '\n');"

package: package-chrome package-firefox

package-chrome: validate $(CHROME_MANIFEST) | $(DIST_DIR)
	rm -f $(CHROME_PACKAGE)
	zip -r $(CHROME_PACKAGE) $(COMMON_PACKAGE_FILES) -x '*.DS_Store'
	zip -j $(CHROME_PACKAGE) $(CHROME_MANIFEST)

package-firefox: validate $(FIREFOX_MANIFEST) | $(DIST_DIR)
	rm -f $(FIREFOX_PACKAGE)
	zip -r $(FIREFOX_PACKAGE) $(COMMON_PACKAGE_FILES) -x '*.DS_Store'
	zip -j $(FIREFOX_PACKAGE) $(FIREFOX_MANIFEST)

inspect-package: package
	@printf '%s\n' 'Chrome package:'
	unzip -l $(CHROME_PACKAGE)
	@printf '%s\n' 'Firefox package:'
	unzip -l $(FIREFOX_PACKAGE)

test-package: package
	unzip -t $(CHROME_PACKAGE)
	unzip -t $(FIREFOX_PACKAGE)

clean:
	rm -f $(DIST_DIR)/$(EXTENSION_SLUG)-*.zip
	rm -rf $(CHROME_MANIFEST_DIR) $(FIREFOX_MANIFEST_DIR)
