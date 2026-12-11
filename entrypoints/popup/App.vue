<script setup lang="ts">
import { PrimaryButton, SecondaryButton } from "@solidtime/ui";
import {
    Cog6ToothIcon,
    ClipboardIcon,
    CheckIcon,
} from "@heroicons/vue/16/solid";
import { computed, ref, watch, onMounted } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import {
    isLoggedIn,
    startOAuthFlow,
    logout,
    getRedirectUrl,
    endpoint,
    clientId,
    accessToken,
    refreshToken,
} from "../utils/oauth";
import { apiClient } from "../utils/api";
import InstanceSettingsModal from "./components/InstanceSettingsModal.vue";
import MainTimeEntryTable from "./components/MainTimeEntryTable.vue";
import OrganizationSwitcher from "./components/OrganizationSwitcher.vue";
import { useTheme } from "../utils/theme";

const showInstanceSettingsModal = ref(false);
const isLoggingIn = ref(false);
const loginError = ref<string | null>(null);
const showRedirectUrl = ref(false);
const copiedRedirectUrl = ref(false);

const redirectUrl = getRedirectUrl();

const queryClient = useQueryClient();

// Fetch user data for timezone and week_start settings
const {
    data: meResponse,
    isError: meError,
    failureCount: meFailureCount,
    refetch: refetchMe,
} = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
        const client = apiClient();
        return await client.getMe();
    },
    enabled: isLoggedIn,
});

// Show a recovery screen instead of an endless spinner when the instance
// cannot be reached (wrong URL, server down, offline)
const meFailed = computed(
    () => meError.value || meFailureCount.value >= 2,
);

async function retryMe() {
    await queryClient.cancelQueries({ queryKey: ["me"], exact: true });
    await refetchMe();
}

// Set up window functions for @solidtime/ui components
watch(meResponse, () => {
    if (meResponse.value?.data) {
        window.getTimezoneSetting = () => meResponse.value.data.timezone;
        window.getWeekStartSetting = () => meResponse.value.data.week_start;
    }
});

onMounted(() => {
    // Set default window functions
    window.getTimezoneSetting = () => "Europe/Vienna";
    window.getWeekStartSetting = () => "monday";

    useTheme();
});

// Watch for login state changes and stop loading spinner
watch(isLoggedIn, (newValue) => {
    if (newValue) {
        isLoggingIn.value = false;
        loginError.value = null;
    }
});

async function handleLogin() {
    // Nothing to sign in to until an instance is configured
    if (!endpoint.value || !clientId.value) {
        showInstanceSettingsModal.value = true;
        return;
    }

    isLoggingIn.value = true;
    loginError.value = null;

    try {
        await startOAuthFlow();
    } catch (error) {
        console.error("Login error:", error);
        loginError.value =
            error instanceof Error ? error.message : "Failed to log in";
        isLoggingIn.value = false;
    }
}

async function handleLogout() {
    await logout(queryClient);
}

async function copyRedirectUrl() {
    try {
        await navigator.clipboard.writeText(redirectUrl);
        copiedRedirectUrl.value = true;
        setTimeout(() => {
            copiedRedirectUrl.value = false;
        }, 2000);
    } catch (err) {
        console.error("Failed to copy:", err);
    }
}
</script>

<template>
    <div class="w-[500px] h-[600px] bg-default-background text-text-primary">
        <!-- Logged In State -->
        <div v-if="isLoggedIn" class="h-full flex flex-col">
            <!-- Header -->
            <div
                class="h-12 w-full border-b border-border-primary flex justify-between items-center px-4 relative z-50"
            >
                <div class="flex items-center space-x-2">
                    <span class="text-base font-semibold text-text-primary tracking-tight">Issue Timer</span>
                </div>
                <div class="flex items-center space-x-2">
                    <OrganizationSwitcher />
                    <button @click="showInstanceSettingsModal = true">
                        <Cog6ToothIcon
                            class="w-5 cursor-pointer text-text-secondary opacity-50 hover:opacity-100"
                        ></Cog6ToothIcon>
                    </button>
                </div>
            </div>

            <!-- Content - Time Entries -->
            <div class="flex-1 overflow-hidden">
                <div
                    v-if="meFailed && !meResponse"
                    class="h-full flex flex-col items-center justify-center space-y-4 px-6"
                >
                    <p class="text-text-primary font-medium text-sm">
                        Could not connect to the server
                    </p>
                    <p
                        class="text-center text-text-secondary text-sm max-w-sm break-all"
                    >
                        {{ endpoint }}
                    </p>
                    <div class="flex items-center space-x-2">
                        <PrimaryButton @click="retryMe">Retry</PrimaryButton>
                        <SecondaryButton
                            @click="showInstanceSettingsModal = true"
                        >
                            Instance Settings
                        </SecondaryButton>
                        <SecondaryButton @click="handleLogout">
                            Log out
                        </SecondaryButton>
                    </div>
                </div>
                <MainTimeEntryTable v-else />
            </div>
        </div>

        <!-- Logged Out State -->
        <div
            v-else
            class="h-full flex flex-col justify-center items-center p-6"
        >
            <div class="flex flex-col space-y-6 items-center justify-center">
                <span class="text-3xl font-semibold text-text-primary tracking-tight">Issue Timer</span>
                <p class="text-center text-text-secondary max-w-sm">
                    Unofficial time tracking for your solidtime instance.
                    Set your instance under Instance Settings, then sign in.
                </p>
                <PrimaryButton @click="handleLogin" :disabled="isLoggingIn">
                    {{
                        isLoggingIn ? "Logging in..." : "Log in with solidtime"
                    }}
                </PrimaryButton>
                <p
                    v-if="loginError"
                    class="text-red-500 text-sm max-w-xs text-center"
                >
                    {{ loginError }}
                </p>

                <!-- Redirect URL Info -->
                <div class="mt-4 space-y-2">
                    <button
                        @click="showRedirectUrl = !showRedirectUrl"
                        class="text-xs text-text-secondary hover:text-text-primary underline"
                    >
                        {{ showRedirectUrl ? "Hide" : "Show" }} OAuth Redirect
                        URL
                    </button>
                    <div
                        v-if="showRedirectUrl"
                        class="bg-secondary border border-border-primary rounded p-3 max-w-sm"
                    >
                        <p class="text-xs text-text-secondary mb-2">
                            Add this redirect URL to your OAuth client:
                        </p>
                        <div class="flex items-center space-x-2">
                            <code
                                class="text-xs text-text-primary bg-card-background px-2 py-1 rounded flex-1 break-all"
                            >
                                {{ redirectUrl }}
                            </code>
                            <button
                                @click="copyRedirectUrl"
                                class="text-accent-500 hover:text-accent-400"
                            >
                                <CheckIcon
                                    v-if="copiedRedirectUrl"
                                    class="w-4 h-4"
                                />
                                <ClipboardIcon v-else class="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                <button
                    class="flex items-center text-text-secondary space-x-1 text-sm font-semibold opacity-50 hover:opacity-100"
                    @click="showInstanceSettingsModal = true"
                >
                    <Cog6ToothIcon class="w-4"></Cog6ToothIcon>
                    <span> Instance Settings </span>
                </button>
            </div>
        </div>

        <InstanceSettingsModal
            :show="showInstanceSettingsModal"
            @close="showInstanceSettingsModal = false"
        ></InstanceSettingsModal>
    </div>
</template>

<style scoped></style>
