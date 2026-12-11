import { computed, ref } from "vue";
import { useStorage } from "@vueuse/core";
import type { QueryClient } from "@tanstack/vue-query";

// No defaults: the solidtime cloud only accepts the official extension, so
// this fork always needs the address and client ID of a self-hosted instance
export const defaultEndpoint = "";
export const defaultClientId = "";

const ENDPOINT_KEY = "instance_endpoint";
const CLIENT_ID_KEY = "instance_client_id";

// The instance settings live in extension storage. localStorage would be the
// host page's storage inside a content script, so the tracking buttons would
// talk to the default instance instead of the configured one.
export const endpoint = ref(defaultEndpoint);
export const clientId = ref(defaultClientId);

// Use chrome.storage for tokens (survives popup closing)
export const accessToken = ref("");
export const refreshToken = ref("");

// localStorage of a content script belongs to the host page, so only
// extension pages (the popup) may touch the locally stored state
function isExtensionPage() {
  return location.href.startsWith(browser.runtime.getURL("/"));
}

// Settings and tokens are read together, so a token is never used with the
// wrong instance
async function loadSession() {
  const result = await browser.storage.local.get<{
    access_token?: string;
    refresh_token?: string;
    instance_endpoint?: string;
    instance_client_id?: string;
  }>([
    "access_token",
    "refresh_token",
    ENDPOINT_KEY,
    CLIENT_ID_KEY,
  ]);

  let storedEndpoint = result.instance_endpoint;
  let storedClientId = result.instance_client_id;

  // Settings saved by earlier versions are still in the popup's localStorage
  if (!storedEndpoint && !storedClientId && isExtensionPage()) {
    const legacyEndpoint = localStorage.getItem(ENDPOINT_KEY);
    const legacyClientId = localStorage.getItem(CLIENT_ID_KEY);
    if (legacyEndpoint || legacyClientId) {
      storedEndpoint = legacyEndpoint || defaultEndpoint;
      storedClientId = legacyClientId || defaultClientId;
      await browser.storage.local.set({
        [ENDPOINT_KEY]: storedEndpoint,
        [CLIENT_ID_KEY]: storedClientId,
      });
    }
  }

  endpoint.value = storedEndpoint || defaultEndpoint;
  clientId.value = storedClientId || defaultClientId;
  accessToken.value = result.access_token || "";
  refreshToken.value = result.refresh_token || "";
}

/** Resolves once the stored settings and tokens are loaded */
export const sessionReady = loadSession();

export async function setInstanceSettings(
  newEndpoint: string,
  newClientId: string,
): Promise<void> {
  endpoint.value = newEndpoint;
  clientId.value = newClientId;
  await browser.storage.local.set({
    [ENDPOINT_KEY]: newEndpoint,
    [CLIENT_ID_KEY]: newClientId,
  });
}

// Watch for storage changes (from background script)
browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local") {
    if (changes.access_token) {
      accessToken.value =
        (changes.access_token.newValue as string | undefined) ?? "";
    }
    if (changes.refresh_token) {
      refreshToken.value =
        (changes.refresh_token.newValue as string | undefined) ?? "";
    }
    if (changes[ENDPOINT_KEY]) {
      endpoint.value =
        (changes[ENDPOINT_KEY].newValue as string | undefined) ||
        defaultEndpoint;
    }
    if (changes[CLIENT_ID_KEY]) {
      clientId.value =
        (changes[CLIENT_ID_KEY].newValue as string | undefined) ||
        defaultClientId;
    }
  }
});


// Use browser.identity.getRedirectURL() which works for both Firefox and Chrome
export const getRedirectUrl = () => browser.identity.getRedirectURL();

export const isLoggedIn = computed(() => !!accessToken.value);

async function clearTokens() {
  accessToken.value = "";
  refreshToken.value = "";
  await browser.storage.local.remove(["access_token", "refresh_token"]);
}

interface ActiveRefresh {
  promise: Promise<void>;
  controller: AbortController;
}

let activeRefresh: ActiveRefresh | null = null;

function isActiveRefresh(controller: AbortController): boolean {
  return activeRefresh?.controller === controller;
}

export async function refreshAccessToken(): Promise<void> {
  if (activeRefresh) {
    return activeRefresh.promise;
  }

  const currentRefreshToken = refreshToken.value;
  if (!currentRefreshToken) {
    await clearTokens();
    throw new Error("No refresh token available - user logged out");
  }

  const controller = new AbortController();
  const pendingRefresh = (async () => {
    try {
      const response = await browser.runtime.sendMessage({
        type: "REFRESH_TOKEN",
        payload: {
          endpoint: endpoint.value,
          clientId: clientId.value,
          refreshToken: currentRefreshToken,
        },
      });

      if (controller.signal.aborted) {
        throw new DOMException("Token refresh was cancelled", "AbortError");
      }

      if (!response.success) {
        throw new Error(response.error || "Failed to refresh token");
      }

      await browser.storage.local.set({
        access_token: response.data.access_token,
        refresh_token: response.data.refresh_token,
      });

      accessToken.value = response.data.access_token;
      refreshToken.value = response.data.refresh_token;
    } catch (error) {
      // An aborted/superseded refresh must not clear a newer auth session
      if (!controller.signal.aborted && isActiveRefresh(controller)) {
        await clearTokens();
      }
      throw error;
    }
  })();

  activeRefresh = { promise: pendingRefresh, controller };
  try {
    await pendingRefresh;
  } finally {
    if (isActiveRefresh(controller)) {
      activeRefresh = null;
    }
  }
}

export async function startOAuthFlow(): Promise<void> {
  return new Promise((resolve, reject) => {
    browser.runtime.sendMessage(
      {
        type: "START_OAUTH_FLOW",
        payload: {
          endpoint: endpoint.value,
          clientId: clientId.value,
        },
      },
      (response) => {
        if (browser.runtime.lastError) {
          reject(new Error(browser.runtime.lastError.message));
          return;
        }

        if (!response.success) {
          reject(new Error(response.error || "OAuth failed"));
          return;
        }

        resolve();
      },
    );
  });
}

/**
 * Logs out and clears everything tied to the previous session, so a new
 * login (possibly on another instance) starts from a clean state.
 */
export async function logout(queryClient?: QueryClient) {
  activeRefresh?.controller.abort();
  activeRefresh = null;
  queryClient?.clear();

  if (isExtensionPage()) {
    useStorage("currentTimeEntry", null).value = null;
    useStorage("lastTimeEntry", null).value = null;
    useStorage("currentMembershipId", null).value = null;
  }

  await clearTokens();
  await browser.storage.local.remove([
    "current_organization_id",
    "currentMembershipId",
  ]);
}
