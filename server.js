const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb' }));

// Serve static files
app.use(express.static(path.join(__dirname)));

// In-memory storage
const userData = {};

// API Routes
app.get('/api/user/:username', (req, res) => {
    const { username } = req.params;

    if (!userData[username]) {
        userData[username] = {
            username,
            friends: [],
            messages: {},
            createdAt: new Date().toISOString()
        };
    }

    res.json(userData[username]);
});

app.post('/api/friend/add', (req, res) => {
    const { username, friendUsername } = req.body;

    if (!username || !friendUsername) {
        return res.status(400).json({ error: 'Missing parameters' });
    }

    if (username === friendUsername) {
        return res.status(400).json({ error: 'Cannot add yourself' });
    }

    if (!userData[username]) {
        userData[username] = {
            username,
            friends: [],
            messages: {}
        };
    }

    if (!userData[username].friends) {
        userData[username].friends = [];
    }

    if (!userData[username].friends.includes(friendUsername)) {
        userData[username].friends.push(friendUsername);
    }

    res.json({ success: true, friends: userData[username].friends });
});

app.get('/api/friends/:username', (req, res) => {
    const { username } = req.params;

    if (!userData[username]) {
        return res.json({ friends: [] });
    }

    res.json({ friends: userData[username].friends || [] });
});

app.post('/api/message/send', (req, res) => {
    const { from, to, content, type } = req.body;

    if (!from || !to || !content || !type) {
        return res.status(400).json({ error: 'Missing parameters' });
    }

    if (!userData[from]) {
        userData[from] = { username: from, friends: [], messages: {} };
    }
    if (!userData[to]) {
        userData[to] = { username: to, friends: [], messages: {} };
    }

    const senderKey = `${from}_${to}`;
    const receiverKey = `${to}_${from}`;

    if (!userData[from].messages) userData[from].messages = {};
    if (!userData[to].messages) userData[to].messages = {};

    if (!userData[from].messages[senderKey]) {
        userData[from].messages[senderKey] = [];
    }
    if (!userData[to].messages[receiverKey]) {
        userData[to].messages[receiverKey] = [];
    }

    const message = {
        sender: from,
        content,
        type,
        timestamp: new Date().toISOString(),
        id: Date.now() + Math.random()
    };

    userData[from].messages[senderKey].push(message);
    userData[to].messages[receiverKey].push(message);

    res.json({ success: true, message });
});

app.get('/api/messages/:username/:friend', (req, res) => {
    const { username, friend } = req.params;

    if (!userData[username]) {
        return res.json({ messages: [] });
    }

    const key = `${username}_${friend}`;
    const messages = userData[username].messages?.[key] || [];

    res.json({ messages });
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Catch-all for client routing
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`[SERVER] Messenger running on port ${PORT}`);
    console.log(`[SERVER] Access at http://localhost:${PORT}/@username`);
});