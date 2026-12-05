/** Makes `navigator.platform` report `value` (for example "MacIntel") and returns a function that restores it. */
export function stubNavigatorPlatform(value: string): () => void {
  const record = navigator as unknown as Record<string, unknown>;
  const platform = Object.getOwnPropertyDescriptor(navigator, "platform");
  const userAgentData = Object.getOwnPropertyDescriptor(navigator, "userAgentData");
  Object.defineProperty(navigator, "platform", { value, configurable: true });
  Object.defineProperty(navigator, "userAgentData", { value: undefined, configurable: true });
  return () => {
    if (platform) Object.defineProperty(navigator, "platform", platform);
    else delete record["platform"];
    if (userAgentData) Object.defineProperty(navigator, "userAgentData", userAgentData);
    else delete record["userAgentData"];
  };
}
