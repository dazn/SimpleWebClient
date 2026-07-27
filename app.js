const fileList = document.getElementById('file-list');
const fileListContainer = document.getElementById('file-list-container');
const viewerContainer = document.getElementById('viewer-container');
const appTitle = document.getElementById('app-title');

// Roughly how long the browser leaves its own control bar up while playing.
const TITLE_VISIBLE_PLAYING_MS = 3000;
const TITLE_VISIBLE_PAUSED_MS = 5000;

const SEEK_STEP_S = 10;

let currentPath = "";
let titleTimer = null;

async function loadContent(path = "") {
    currentPath = path;

    try {
        const response = await fetch(`/objects/${path}`);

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

function signInPrompt(path) {
    return `Sign in to view ${path.split('/').pop()}`;
}

function showViewer(path, type) {
    clearViewer();
    fileListContainer.style.display = 'none';
    viewerContainer.style.display = 'flex';
    document.body.classList.add('viewing');

    const src = `/objects/${path}`;
    const fileName = path.split('/').pop();

    document.title = fileName;

    if (type.startsWith('video/')) {
        const stage = document.createElement('div');
        stage.className = 'media-stage';

        const video = document.createElement('video');
        video.src = src;
        video.controls = true;
        video.autoplay = true;

        const title = document.createElement('div');
        title.className = 'media-title';
        title.textContent = fileName;

        stage.appendChild(video);
        stage.appendChild(title);
        viewerContainer.appendChild(stage);

        video.addEventListener('loadedmetadata', () => {
            stage.style.setProperty('--ar', video.videoWidth / video.videoHeight);
            stage.style.setProperty('--nw', `${video.videoWidth}px`);
            stage.style.setProperty('--nh', `${video.videoHeight}px`);
        });

        setupTitleOverlay(stage, video, title);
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

// No API reports whether the browser's control bar is showing, so the title
// mirrors it: pointer activity brings it back, idling takes it away, and leaving
// the video hides it right away during playback. A paused video keeps its
// control bar up, but the title still fades after five seconds.
function setupTitleOverlay(stage, video, title) {
    const show = () => {
        title.classList.add('visible');
        clearTimeout(titleTimer);
        titleTimer = setTimeout(
            () => title.classList.remove('visible'),
            video.paused ? TITLE_VISIBLE_PAUSED_MS : TITLE_VISIBLE_PLAYING_MS
        );
    };

    stage.addEventListener('pointermove', show);
    stage.addEventListener('pointerdown', show);
    stage.addEventListener('pointerleave', () => {
        if (!video.paused) {
            clearTimeout(titleTimer);
            title.classList.remove('visible');
        }
    });
    video.addEventListener('play', show);
    video.addEventListener('pause', show);

    show();
}

// duration is NaN until metadata arrives and Infinity for a live stream, and
// Math.min against NaN poisons the result, so only clamp against a real number.
function seekBy(media, delta) {
    const target = Math.max(0, media.currentTime + delta);
    media.currentTime = Number.isFinite(media.duration)
        ? Math.min(target, media.duration)
        : target;
}

function handleMediaKeys(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    // Alt+Arrow (Cmd+Arrow on macOS) is browser back/forward, and back is the
    // only way out of the viewer, so never swallow a modified press.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const active = document.activeElement;
    if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
    if (document.getElementById('authModal').classList.contains('show')) return;

    // readyState 0 has no timeline yet: a seek would only set a start position.
    const media = viewerContainer.querySelector('video, audio');
    if (!media || !media.readyState) return;

    // The control bar seeks on arrows by its own step whenever the media element
    // has focus, so suppress it — including on auto-repeat, which we then drop.
    event.preventDefault();
    if (event.repeat) return;

    seekBy(media, event.key === 'ArrowRight' ? SEEK_STEP_S : -SEEK_STEP_S);
}

function clearViewer() {
    clearTimeout(titleTimer);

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
    document.body.classList.remove('viewing');
    appTitle.textContent = 'Media Library';
    document.title = 'Media Library';
}

async function handleRoute() {
    const route = parseHash();
    if (route.view) {
        // A deep link makes no listing request, so nothing else would surface a
        // 401 before the media element fails silently. Probing /info first also
        // catches a stale key, which the cookie alone cannot distinguish.
        if (!await Auth.checkAuth()) {
            showList();
            Auth.showModal(signInPrompt(route.view.path));
            return;
        }
        showViewer(route.view.path, route.view.type);
    } else {
        await loadContent(route.dir);
        showList();
    }
}

window.addEventListener('hashchange', handleRoute);
// Capture phase: the control bar's own arrow handling sits on its shadow DOM at
// target phase, so a bubble listener would seek a second time after it.
window.addEventListener('keydown', handleMediaKeys, true);

// Expose for auth.js
window.handleRoute = handleRoute;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    handleRoute();
});
