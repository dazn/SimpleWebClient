const fileList = document.getElementById('file-list');

let currentPath = "";

async function loadContent(path = "") {
    currentPath = path;
    const key = Auth.getApiKey();
    if (!key) {
        Auth.showModal();
        return;
    }

    try {
        const url = `${API_BASE_URL}/objects/${path}`;
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${key}`
            }
        });

        if (response.status === 401) {
            Auth.clearApiKey();
            Auth.showModal();
            return;
        }

        if (!response.ok) {
            throw new Error(`Failed to fetch objects: ${response.statusText}`);
        }

        const data = await response.json();
        renderFiles(data);
        document.getElementById('logoutBtn').style.display = 'block';
    } catch (error) {
        console.error("Error loading content:", error);
        alert("Error loading content. Check console for details.");
    }
}

function renderFiles(items) {
    fileList.innerHTML = '';

    if (currentPath) {
        const li = document.createElement('li');
        li.className = 'file-item directory';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = '.. (Back)';
        li.appendChild(nameSpan);
        li.addEventListener('click', () => {
            const parts = currentPath.split('/');
            parts.pop();
            loadContent(parts.join('/'));
        });
        fileList.appendChild(li);
    }

    items.forEach(item => {
        const isDir = item.type === 'directory';
        const li = document.createElement('li');
        li.className = `file-item ${isDir ? 'directory' : 'file'}`;
        
        const parts = item.path.split('/');
        const displayName = parts[parts.length - 1] || item.path;
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = displayName;
        li.appendChild(nameSpan);

        if (isDir) {
            li.addEventListener('click', () => {
                loadContent(item.path);
            });
        } else {
            li.title = `Type: ${item.content_type || 'unknown'}, Size: ${item.size || 'N/A'}`;
            li.addEventListener('click', () => {
                 window.open(`view.html?path=${encodeURIComponent(item.path)}&type=${encodeURIComponent(item.content_type || '')}`, '_blank');
            });
        }

        fileList.appendChild(li);
    });
}

// Make loadContent globally accessible for auth.js
window.loadContent = loadContent;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadContent();
});
