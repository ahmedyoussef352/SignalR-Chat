(() => {
    const nameOverlay = document.getElementById("nameOverlay");
    const nameForm = document.getElementById("nameForm");
    const nameInput = document.getElementById("nameInput");
    const chatForm = document.getElementById("chatForm");
    const messageInput = document.getElementById("txt");
    const sendButton = document.getElementById("sendButton");
    const messageList = document.getElementById("messageList");
    const welcomeCard = document.getElementById("welcomeCard");
    const statusPill = document.getElementById("connectionStatus");
    const statusText = document.getElementById("connectionText");
    const profileName = document.getElementById("profileName");
    const profileAvatar = document.getElementById("profileAvatar");
    const headerAvatar = document.getElementById("headerAvatar");
    const changeNameButton = document.getElementById("changeNameButton");
    const characterCount = document.getElementById("characterCount");
    const typingIndicator = document.getElementById("typingIndicator");
    const toastRegion = document.getElementById("toastRegion");

    let displayName = "";
    let isSending = false;

    const connection = new signalR.HubConnectionBuilder()
        .withUrl("/chat")
        .withAutomaticReconnect()
        .build();

    function setConnectionStatus(state, label) {
        statusPill.className = `connection-pill is-${state}`;
        statusText.textContent = label;
        updateComposerAvailability();
    }

    function updateComposerAvailability() {
        const canSend = Boolean(displayName) && connection.state === signalR.HubConnectionState.Connected;
        messageInput.disabled = !canSend;
        sendButton.disabled = !canSend || isSending;
    }

    function initialsFor(value) {
        const parts = value.trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return "?";
        return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0][0]).toLocaleUpperCase();
    }

    function setDisplayName(value) {
        displayName = value.trim().slice(0, 100);
        const initials = initialsFor(displayName);
        profileName.textContent = displayName;
        profileAvatar.textContent = initials;
        headerAvatar.textContent = initials;
        nameOverlay.classList.add("is-hidden");
        updateComposerAvailability();
        messageInput.focus();
    }

    function showNameDialog() {
        nameOverlay.classList.remove("is-hidden");
        nameInput.value = displayName;
        window.setTimeout(() => nameInput.focus(), 30);
    }

    function showToast(message, kind = "error") {
        const toast = document.createElement("div");
        toast.className = `chat-toast${kind === "success" ? " is-success" : ""}`;
        toast.textContent = message;
        toastRegion.appendChild(toast);

        window.setTimeout(() => {
            toast.classList.add("is-leaving");
            window.setTimeout(() => toast.remove(), 240);
        }, 3600);
    }

    function formatMessageTime(value) {
        const date = value ? new Date(value) : new Date();
        if (Number.isNaN(date.getTime())) return "now";
        return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    }

    function appendMessage(chatMessage) {
        const sender = chatMessage.sender ?? chatMessage.Sender ?? "Someone";
        const text = chatMessage.message ?? chatMessage.Message ?? "";
        const createdAt = chatMessage.createdAt ?? chatMessage.CreatedAt;
        const isOwnMessage = sender.localeCompare(displayName, undefined, { sensitivity: "accent" }) === 0;

        const row = document.createElement("article");
        row.className = `message-row${isOwnMessage ? " own-message" : ""}`;

        const avatar = document.createElement("div");
        avatar.className = "message-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = initialsFor(sender);

        const content = document.createElement("div");
        content.className = "message-content";

        const heading = document.createElement("div");
        heading.className = "message-heading";

        const senderLabel = document.createElement("span");
        senderLabel.className = "message-sender";
        senderLabel.textContent = isOwnMessage ? "You" : sender;

        const timeLabel = document.createElement("time");
        timeLabel.className = "message-time";
        timeLabel.textContent = formatMessageTime(createdAt);
        if (createdAt) timeLabel.dateTime = new Date(createdAt).toISOString?.() ?? createdAt;

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        bubble.textContent = text;

        heading.append(senderLabel, timeLabel);
        content.append(heading, bubble);
        row.append(avatar, content);
        messageList.appendChild(row);
        welcomeCard.hidden = true;
        messageList.scrollTo({ top: messageList.scrollHeight, behavior: "smooth" });
    }

    function connect() {
        setConnectionStatus("connecting", "Connecting");
        connection.start()
            .then(() => setConnectionStatus("connected", "Connected"))
            .catch((error) => {
                console.error("SignalR connection failed:", error);
                setConnectionStatus("disconnected", "Offline");
                showToast("Could not connect to the chat. Retrying in a moment.");
                window.setTimeout(() => {
                    if (connection.state === signalR.HubConnectionState.Disconnected) connect();
                }, 5000);
            });
    }

    connection.on("NewMessage", appendMessage);
    connection.onreconnecting(() => setConnectionStatus("reconnecting", "Reconnecting"));
    connection.onreconnected(() => setConnectionStatus("connected", "Connected"));
    connection.onclose(() => {
        setConnectionStatus("disconnected", "Offline");
        window.setTimeout(() => {
            if (connection.state === signalR.HubConnectionState.Disconnected) connect();
        }, 3000);
    });

    nameForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const value = nameInput.value.trim();
        if (!value) {
            nameInput.focus();
            return;
        }
        setDisplayName(value);
    });

    changeNameButton.addEventListener("click", showNameDialog);

    messageInput.addEventListener("input", () => {
        characterCount.textContent = `${messageInput.value.length} / 2000`;
        messageInput.style.height = "auto";
        messageInput.style.height = `${Math.min(messageInput.scrollHeight, 112)}px`;
    });

    messageInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            chatForm.requestSubmit();
        }
    });

    chatForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = messageInput.value.trim();
        if (!message || isSending) return;

        if (!displayName) {
            showNameDialog();
            return;
        }

        if (connection.state !== signalR.HubConnectionState.Connected) {
            showToast("The connection is not ready yet. Please try again shortly.");
            return;
        }

        const chatMessage = { sender: displayName, message };
        isSending = true;
        typingIndicator.classList.add("is-visible");
        updateComposerAvailability();

        try {
            await connection.invoke("SendMessage", chatMessage);
            messageInput.value = "";
            messageInput.style.height = "auto";
            characterCount.textContent = "0 / 2000";
        } catch (error) {
            console.error("Message send failed:", error);
            showToast("Your message could not be sent. Please try again.");
        } finally {
            isSending = false;
            typingIndicator.classList.remove("is-visible");
            updateComposerAvailability();
            messageInput.focus();
        }
    });

    connect();
    showNameDialog();
})();
