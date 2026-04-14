const AUTH_COOKIE_NAME = "media_api_key";
const API_BASE_URL = '';

const Auth = {
    getApiKey() {
        const name = AUTH_COOKIE_NAME + "=";
        const decodedCookie = decodeURIComponent(document.cookie);
        const ca = decodedCookie.split(';');
        for (let i = 0; i < ca.length; i++) {
            let c = ca[i].trim();
            if (c.indexOf(name) === 0) {
                return c.substring(name.length, c.length);
            }
        }
        return "";
    },

    setApiKey(key) {
        const d = new Date();
        d.setTime(d.getTime() + (30 * 24 * 60 * 60 * 1000)); // 30 days
        const expires = "expires=" + d.toUTCString();
        document.cookie = AUTH_COOKIE_NAME + "=" + key + ";" + expires + ";path=/;SameSite=Strict;Secure";
    },

    clearApiKey() {
        document.cookie = AUTH_COOKIE_NAME + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;SameSite=Strict;Secure";
    },

    async checkAuth(key) {
        try {
            const response = await fetch(`${API_BASE_URL}/info`, {
                headers: {
                    'Authorization': `Bearer ${key}`
                }
            });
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
    
    const isValid = await Auth.checkAuth(key);
    if (isValid) {
        Auth.setApiKey(key);
        Auth.hideModal();
        // Dispatch whatever the current hash says (root, a dir, or a deep-linked viewer)
        if (window.handleRoute) {
            window.handleRoute();
        }
        document.getElementById('logoutBtn').style.display = 'block';
    } else {
        authError.style.display = 'block';
    }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    Auth.clearApiKey();
    location.reload();
});
