import { GlobalRegistrator } from "@happy-dom/global-registrator";

// Gives every test a DOM (document, window, KeyboardEvent) without a real browser.
GlobalRegistrator.register();
