const AUTH_COOKIE_NAME = "media_api_key";

const Auth = {
    setApiKey(key) {
        const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
        document.cookie = `${AUTH_COOKIE_NAME}=${key}; expires=${expires}; path=/; SameSite=Strict; Secure`;
    },

    clearApiKey() {
        document.cookie = `${AUTH_COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Strict; Secure`;
    },

    async checkAuth() {
        try {
            const response = await fetch('/info');
            return response.ok;
        } catch (error) {
            console.error("Auth check failed:", error);
            return false;
        }
    },

    showModal() {
        document.getElementById('authModal').classList.add('show');
    },

    hideModal() {
        document.getElementById('authModal').classList.remove('show');
    }
};

document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = document.getElementById('apiKeyInput').value;
    const authError = document.getElementById('authError');

    authError.style.display = 'none';
    Auth.setApiKey(key);

    if (await Auth.checkAuth()) {
        Auth.hideModal();
        if (window.handleRoute) {
            window.handleRoute();
        }
        document.getElementById('logoutBtn').style.display = 'block';
    } else {
        Auth.clearApiKey();
        authError.style.display = 'block';
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    Auth.clearApiKey();
    location.reload();
});
