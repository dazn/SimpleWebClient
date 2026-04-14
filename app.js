const fileList = document.getElementById('file-list');
const fileListContainer = document.getElementById('file-list-container');
const viewerContainer = document.getElementById('viewer-container');
const backBtn = document.getElementById('backBtn');
const appTitle = document.getElementById('app-title');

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
            const parent = parts.join('/');
            location.hash = parent ? `dir=${encodeURIComponent(parent)}` : '';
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
                location.hash = `dir=${encodeURIComponent(item.path)}`;
            });
        } else {
            li.title = `Type: ${item.content_type || 'unknown'}, Size: ${item.size || 'N/A'}`;
            li.addEventListener('click', () => {
                location.hash = `view=${encodeURIComponent(item.path)}&type=${encodeURIComponent(item.content_type || '')}`;
            });
        }

        fileList.appendChild(li);
    });
}

function parseHash() {
    const hash = location.hash.replace(/^#/, '');
    if (!hash) return { dir: '' };
    const params = new URLSearchParams(hash);
    if (params.has('view')) {
        return { view: { path: params.get('view'), type: params.get('type') || '' } };
    }
    if (params.has('dir')) {
        return { dir: params.get('dir') || '' };
    }
    return { dir: '' };
}

function showViewer(path, type) {
    clearViewer();
    fileListContainer.style.display = 'none';
    viewerContainer.style.display = 'flex';
    backBtn.style.display = 'inline-block';
    appTitle.textContent = path.split('/').pop();

    const src = `${API_BASE_URL}/objects/${path}`;
    const fileName = path.split('/').pop();

    if (type.startsWith('video/')) {
        const video = document.createElement('video');
        video.src = src;
        video.controls = true;
        video.autoplay = true;
        viewerContainer.appendChild(video);
    } else if (type.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = fileName;
        viewerContainer.appendChild(img);
    } else if (type.startsWith('audio/')) {
        const wrapper = document.createElement('div');
        wrapper.className = 'audio-wrapper';

        const label = document.createElement('div');
        label.className = 'audio-filename';
        label.textContent = fileName;
        wrapper.appendChild(label);

        const audio = document.createElement('audio');
        audio.src = src;
        audio.controls = true;
        audio.autoplay = true;
        wrapper.appendChild(audio);

        viewerContainer.appendChild(wrapper);
    } else {
        const link = document.createElement('a');
        link.href = src;
        link.download = fileName;
        link.textContent = `Download ${fileName}`;
        link.className = 'download-link';
        viewerContainer.appendChild(link);
    }
}

function clearViewer() {
    const media = viewerContainer.querySelector('video, audio');
    if (media) {
        media.pause();
        media.removeAttribute('src');
        media.load();
    }
    viewerContainer.innerHTML = '';
}

function showList() {
    clearViewer();
    viewerContainer.style.display = 'none';
    fileListContainer.style.display = 'block';
    backBtn.style.display = 'none';
    appTitle.textContent = 'Media Library';
}

async function handleRoute() {
    const route = parseHash();
    if (route.view) {
        showViewer(route.view.path, route.view.type);
    } else {
        await loadContent(route.dir);
        showList();
    }
}

backBtn.addEventListener('click', () => {
    history.back();
});

window.addEventListener('hashchange', handleRoute);

// Expose for auth.js
window.loadContent = loadContent;
window.handleRoute = handleRoute;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    handleRoute();
});
