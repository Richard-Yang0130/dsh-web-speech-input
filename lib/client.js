window.__ModuleLoader__.load({
	id: "@local/dsh-web-speech-input",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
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
			const draftRef = (0, react.useRef)(draft);
			draftRef.current = draft;
			(0, react.useEffect)(() => {
				return controller.subscribe((next) => {
					setState(next);
					if (next.kind !== "result" || !next.final || next.text === "") return;
					const text = `${draftRef.current}${next.text}`;
					draftRef.current = text;
					setDraft(text);
				});
			}, [controller, setDraft]);
			(0, react.useEffect)(() => () => {
				controller.dispose();
			}, [controller]);
			const listening = state.kind === "listening";
			const unavailable = state.kind === "unsupported";
			const label = listening ? "停止语音输入" : "开始语音输入";
			const status = statusText(state);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				"aria-label": label,
				disabled: disabled || unavailable,
				onClick: () => {
					listening ? controller.stop() : controller.start(options);
				},
				title: label,
				type: "button",
				children: "🎙"
			}), status === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				role: "status",
				children: status
			})] });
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
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(VoiceInputButton, {
				controller: (0, react.useMemo)(createBrowserSpeechRecognition, []),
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