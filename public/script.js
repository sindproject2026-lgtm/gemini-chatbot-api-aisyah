document.addEventListener('DOMContentLoaded', () => {
  const chatForm = document.getElementById('chat-form');
  const userInput = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');

  // Simple Markdown Parser
  function parseMarkdown(text) {
    // 1. Escape HTML first to prevent XSS (basic)
    let html = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // 2. Bold: **text**
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // 3. Italic: *text*
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // 4. Unordered Lists: - item or * item
    // We need to handle this line by line
    let lines = html.split('\n');
    let inList = false;
    let processedLines = lines.map(line => {
      const trimmed = line.trim();
      // Check for list item
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
        let content = trimmed.replace(/^[-*]\s|^\d+\.\s/, '');

        // Allow bold/italic in list items too (recurse or re-run replacement? simpler to just keep it as is since we ran bold/italic above)

        if (!inList) {
          inList = true;
          return '<ul><li>' + content + '</li>';
        } else {
          return '<li>' + content + '</li>';
        }
      } else {
        if (inList) {
          inList = false;
          return '</ul>' + (trimmed ? '<p>' + trimmed + '</p>' : '');
        }
        return trimmed ? '<p>' + trimmed + '</p>' : ''; // Wrap regular text in p
      }
    });

    html = processedLines.join('');
    if (inList) html += '</ul>'; // Close list if still open

    return html;
  }

  // Helper to add message
  function addMessage(text, role) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', role);

    if (role === 'bot') {
      msgDiv.innerHTML = parseMarkdown(text);
    } else {
      msgDiv.textContent = text; // User input stays textContent for safety
    }

    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return msgDiv;
  }

  chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const text = userInput.value.trim();
    if (!text) return;

    // 1. Add User Message
    addMessage(text, 'user');

    // Clear input
    userInput.value = '';

    // 2. Show "Thinking..."
    const botMsgDiv = addMessage('Thinking...', 'bot');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation: [{ role: "user", text: text }]
        })
      });

      if (!response.ok) throw new Error(`Server returned ${response.status}`);

      const data = await response.json();

      // 3. Update with real response
      if (data && data.result) {
        botMsgDiv.innerHTML = parseMarkdown(data.result);
      } else {
        botMsgDiv.textContent = 'Sorry, no response received.';
      }

    } catch (error) {
      console.error('Error:', error);
      botMsgDiv.textContent = 'Failed to get response from server.';
      botMsgDiv.style.color = '#ef4444'; // Red text for error
    }

    // Force scroll to bottom after rendering Markdown
    setTimeout(() => chatBox.scrollTop = chatBox.scrollHeight, 50);
  });
});