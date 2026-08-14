window.__ModuleLoader__.load({
	id: "@local/dsh-web-speech-input",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region \0dsh-css:/Users/lisongyang/workspace/项目/Deepsee harness/dsh-web-speech-input/src/VoiceInputButton.module.css.mjs
		const css = ".dshSpeech_root{align-items:center;gap:6px;display:inline-flex}.dshSpeech_idleButton,.dshSpeech_recordingPill{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2-darkmode-thin,#0000001a);height:34px;font:inherit;cursor:pointer;justify-content:center;align-items:center;transition:background-color .12s,border-color .12s,color .12s;display:inline-flex}.dshSpeech_idleButton{width:34px;color:var(--dsw-alias-label-secondary,#61666b);background:0 0;border-radius:10px;padding:0;font-size:16px}.dshSpeech_idleButton:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#0000000d)}.dshSpeech_recordingPill{border-color:var(--dsw-alias-state-error-secondary,#fda4af);background:var(--dsw-alias-interactive-bg-hover-danger,#fff1f2);color:var(--dsw-alias-state-error-primary,#dc2626);white-space:nowrap;border-radius:11px;gap:8px;padding:0 11px;font-size:12px;font-weight:600}.dshSpeech_idleButton:focus-visible,.dshSpeech_recordingPill:focus-visible{outline:2px solid var(--dsw-alias-state-error-primary,#dc2626);outline-offset:2px}.dshSpeech_idleButton:disabled,.dshSpeech_recordingPill:disabled{opacity:.55;cursor:default}.dshSpeech_waveform{align-items:center;gap:2px;height:15px;display:inline-flex}.dshSpeech_waveBar{background:currentColor;border-radius:2px;width:2px;height:13px;animation:.7s ease-in-out infinite dshSpeech_waveform}.dshSpeech_waveBar:nth-child(2){animation-delay:.12s}.dshSpeech_waveBar:nth-child(3){animation-delay:.24s}.dshSpeech_waveBar:nth-child(4){animation-delay:.36s}.dshSpeech_status{color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}@keyframes dshSpeech_waveform{0%,to{transform:scaleY(.35)}50%{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){.dshSpeech_waveBar{animation:none}}";
		const tagId = "@local/dsh-web-speech-input/VoiceInputButton.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "@local/dsh-web-speech-input";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var VoiceInputButton_module_css_default = {
			"root": "dshSpeech_root",
			"recordingPill": "dshSpeech_recordingPill",
			"waveform": "dshSpeech_waveform",
			"idleButton": "dshSpeech_idleButton",
			"status": "dshSpeech_status",
			"waveBar": "dshSpeech_waveBar"
		};
		//#endregion
		//#region src/VoiceInputButton.tsx
		/** Default browser-recognition options for Chinese speech input. */
		const DEFAULT_SPEECH_OPTIONS = {
			lang: "zh-CN",
			continuous: false,
			interimResults: true
		};
		/** Add browser speech recognition to an editable text draft without submitting it. */
		function VoiceInputButton({ draft, disabled = false, options = DEFAULT_SPEECH_OPTIONS, setDraft, controller }) {
			const [state, setState] = (0, react.useState)({ kind: "idle" });
			const [listening, setListening] = (0, react.useState)(false);
			const [elapsedSeconds, setElapsedSeconds] = (0, react.useState)(0);
			const draftRef = (0, react.useRef)(draft);
			draftRef.current = draft;
			(0, react.useEffect)(() => {
				return controller.subscribe((next) => {
					setState(next);
					if (next.kind === "listening") setListening(true);
					if (next.kind === "idle" || next.kind === "error" || next.kind === "unsupported") {
						setListening(false);
						setElapsedSeconds(0);
					}
					if (next.kind !== "result" || !next.final || next.text === "") return;
					const text = `${draftRef.current}${next.text}`;
					draftRef.current = text;
					setDraft(text);
				});
			}, [controller, setDraft]);
			(0, react.useEffect)(() => () => {
				controller.dispose();
			}, [controller]);
			(0, react.useEffect)(() => {
				if (!listening) return;
				const interval = window.setInterval(() => {
					setElapsedSeconds((seconds) => seconds + 1);
				}, 1e3);
				return () => {
					window.clearInterval(interval);
				};
			}, [listening]);
			const unavailable = state.kind === "unsupported";
			const label = listening ? "停止语音输入" : "开始语音输入";
			const status = statusText(state);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: VoiceInputButton_module_css_default.root,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					"aria-label": label,
					"aria-pressed": listening,
					className: listening ? VoiceInputButton_module_css_default.recordingPill : VoiceInputButton_module_css_default.idleButton,
					disabled: disabled || unavailable,
					onClick: () => {
						listening ? controller.stop() : controller.start(options);
					},
					title: label,
					type: "button",
					children: listening ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						"aria-hidden": "true",
						className: VoiceInputButton_module_css_default.waveform,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { className: VoiceInputButton_module_css_default.waveBar }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { className: VoiceInputButton_module_css_default.waveBar }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { className: VoiceInputButton_module_css_default.waveBar }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("i", { className: VoiceInputButton_module_css_default.waveBar })
						]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: ["正在听 ", formatElapsed(elapsedSeconds)] })] }) : "🎙"
				}), status === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: VoiceInputButton_module_css_default.status,
					role: "status",
					children: status
				})]
			});
		}
		/** Format the compact recording timer as MM:SS. */
		function formatElapsed(seconds) {
			return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
		}
		/** Convert a browser recognition state into concise product copy. */
		function statusText(state) {
			if (state.kind === "unsupported") return "此浏览器不支持语音输入";
			if (state.kind !== "error") return void 0;
			if (state.reason === "permission-denied") return "麦克风权限被拒绝";
			if (state.reason === "no-input") return "未检测到语音输入";
			return "语音识别失败，请重试";
		}
		//#endregion
		//#region src/speech-recognition.ts
		/** Create recognition through the browser's standard or Chromium-prefixed constructor. */
		function createBrowserSpeechRecognition() {
			const browser = globalThis;
			const Constructor = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
			return createSpeechRecognition({ create: () => Constructor === void 0 ? void 0 : new Constructor() });
		}
		/** Wrap the browser Web Speech API behind deterministic state callbacks. */
		function createSpeechRecognition(factory) {
			let recognition;
			let listener = () => {};
			const clear = () => {
				if (recognition === void 0) return;
				recognition.onresult = null;
				recognition.onerror = null;
				recognition.onend = null;
				recognition = void 0;
			};
			return {
				subscribe(next) {
					listener = next;
					listener({ kind: "idle" });
					return () => {
						listener = () => {};
					};
				},
				start(options) {
					clear();
					recognition = factory.create();
					if (recognition === void 0) {
						listener({ kind: "unsupported" });
						return;
					}
					recognition.lang = options.lang;
					recognition.continuous = options.continuous;
					recognition.interimResults = options.interimResults;
					recognition.onresult = (event) => {
						const result = event.results[event.resultIndex];
						const alternative = result?.[0];
						if (result !== void 0 && alternative !== void 0) listener({
							kind: "result",
							text: alternative.transcript,
							final: result.isFinal
						});
					};
					recognition.onerror = (event) => {
						listener({
							kind: "error",
							reason: mapError(event.error)
						});
					};
					recognition.onend = () => {
						clear();
						listener({ kind: "idle" });
					};
					recognition.start();
					listener({ kind: "listening" });
				},
				stop() {
					recognition?.stop();
				},
				dispose() {
					if (recognition === void 0) return;
					const active = recognition;
					clear();
					active.stop();
				}
			};
		}
		/** Translate browser-specific error names into the product's small status vocabulary. */
		function mapError(error) {
			if (error === "not-allowed" || error === "service-not-allowed") return "permission-denied";
			if (error === "no-speech") return "no-input";
			return "failed";
		}
		//#endregion
		//#region src/client.tsx
		/** Services required to register the client contribution. */
		const inject = ["slots"];
		/** Mounts the browser microphone control beside dsh's ordinary submit control. */
		function VoiceInputSlot({ useInput, inputActions }) {
			const input = useInput((state) => state);
			const controller = (0, react.useMemo)(createBrowserSpeechRecognition, []);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(VoiceInputButton, {
				controller,
				disabled: input.phase !== "plain",
				draft: input.draft,
				setDraft: inputActions.setDraft
			});
		}
		/** Register the optional web speech control after the conversation plugin declares its slot. */
		function apply(ctx) {
			ctx.slots.inject("conversation.input.right", () => ctx.slots.register({
				name: "conversation.input.right",
				id: "web-speech-input",
				order: 10
			}, VoiceInputSlot));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map