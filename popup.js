document.addEventListener("DOMContentLoaded", () => {
  const nameInput = document.getElementById("webhook-name");
  const urlInput = document.getElementById("webhook-url");
  const addBtn = document.getElementById("add-webhook-btn");
  const cancelBtn = document.getElementById("cancel-edit-btn");
  const webhooksList = document.getElementById("webhooks-list");

  let editIndex = null;
  let feedbackTimer = null;

  const smallCheckmarkSVG = `
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" style="vertical-align: middle;">
    <path fill="white" d="M9 16.17l-3.88-3.88L4 13.41 9 18.41l12-12-1.41-1.41z"/>
  </svg>
  `;

  function clearFeedback() {
    if (feedbackTimer) {
      clearTimeout(feedbackTimer);
      feedbackTimer = null;
    }
    addBtn.disabled = false;
  }

  function showButtonFeedback(label) {
    clearFeedback();
    addBtn.disabled = true;
    addBtn.innerHTML = `${smallCheckmarkSVG} <span>${label}</span>`;
    feedbackTimer = setTimeout(() => {
      feedbackTimer = null;
      addBtn.disabled = false;
      addBtn.textContent = "Add Webhook";
    }, 1200);
  }

  // Function to reset the form
  function resetForm() {
    clearFeedback();
    nameInput.value = "";
    urlInput.value = "";
    addBtn.textContent = "Add Webhook";
    cancelBtn.style.display = "none";
    addBtn.style.flexGrow = "0";
    editIndex = null;
  }

  // Function to render webhooks
  function renderWebhooks(webhooks) {
    webhooksList.textContent = ""; // Clear existing list
    if (webhooks && webhooks.length > 0) {
      webhooks.forEach((webhook, index) => {
        const li = document.createElement("li");

        const info = document.createElement("div");
        info.className = "webhook-info";

        const nameSpan = document.createElement("span");
        nameSpan.className = "webhook-name";
        // Use textContent so names containing HTML are displayed literally.
        nameSpan.textContent = webhook.name;
        info.appendChild(nameSpan);

        const actions = document.createElement("div");
        actions.className = "webhook-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "edit-btn";
        editBtn.dataset.index = String(index);
        editBtn.textContent = "Edit";

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "delete-btn";
        deleteBtn.dataset.index = String(index);
        deleteBtn.textContent = "Delete";

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);
        li.appendChild(info);
        li.appendChild(actions);
        webhooksList.appendChild(li);
      });
    } else {
      const li = document.createElement("li");
      li.className = "empty-state";
      li.textContent = "No webhooks saved yet.";
      webhooksList.appendChild(li);
    }
  }

  // Load and render webhooks on startup
  chrome.storage.local.get("webhooks", (data) => {
    // Basic migration from old format
    if (!data.webhooks) {
      chrome.storage.local.get("webhookUrl", (oldData) => {
        if (oldData.webhookUrl) {
          const migratedWebhooks = [
            { name: "Default", url: oldData.webhookUrl },
          ];
          chrome.storage.local.set({ webhooks: migratedWebhooks }, () => {
            chrome.storage.local.remove("webhookUrl");
            renderWebhooks(migratedWebhooks);
          });
        } else {
          renderWebhooks([]);
        }
      });
    } else {
      renderWebhooks(data.webhooks);
    }
  });

  // Add or Update webhook
  addBtn.addEventListener("click", () => {
    if (addBtn.disabled) return;

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();

    if (!name || !url) {
      alert("Please provide both a name and a URL.");
      return;
    }
    if (
      !url.startsWith("https://discord.com/api/webhooks/") &&
      !url.startsWith("https://discordapp.com/api/webhooks/")
    ) {
      alert("Please enter a valid Discord webhook URL.");
      return;
    }

    // Lock the button immediately so rapid clicks can't add duplicates.
    addBtn.disabled = true;

    chrome.storage.local.get("webhooks", (data) => {
      const webhooks = Array.isArray(data.webhooks) ? data.webhooks : [];
      const wasEditing = editIndex !== null;

      if (wasEditing) {
        if (editIndex < 0 || editIndex >= webhooks.length) {
          resetForm();
          return;
        }
        // Update existing webhook
        webhooks[editIndex] = { name, url };
      } else {
        // Add new webhook
        webhooks.push({ name, url });
      }

      chrome.storage.local.set({ webhooks }, () => {
        renderWebhooks(webhooks);

        // Reset the form immediately so new input isn't wiped by a timer,
        // then show feedback while the button is temporarily disabled.
        nameInput.value = "";
        urlInput.value = "";
        cancelBtn.style.display = "none";
        addBtn.style.flexGrow = "0";
        editIndex = null;
        showButtonFeedback(wasEditing ? "Saved!" : "Added!");
      });
    });
  });

  // Cancel Edit
  cancelBtn.addEventListener("click", resetForm);

  // Edit/Delete webhook (using event delegation)
  webhooksList.addEventListener("click", (e) => {
    const target = e.target.closest(".edit-btn, .delete-btn");
    if (!target) return;

    if (target.classList.contains("delete-btn")) {
      const indexToDelete = parseInt(target.dataset.index, 10);
      chrome.storage.local.get("webhooks", (data) => {
        const webhooks = Array.isArray(data.webhooks) ? data.webhooks : [];
        if (indexToDelete < 0 || indexToDelete >= webhooks.length) return;
        webhooks.splice(indexToDelete, 1); // Remove the item
        chrome.storage.local.set({ webhooks }, () => {
          renderWebhooks(webhooks);
          if (editIndex !== null) {
            if (indexToDelete === editIndex) {
              resetForm();
            } else if (indexToDelete < editIndex) {
              editIndex -= 1;
            }
          }
        });
      });
    } else if (target.classList.contains("edit-btn")) {
      const indexToEdit = parseInt(target.dataset.index, 10);
      chrome.storage.local.get("webhooks", (data) => {
        const webhooks = Array.isArray(data.webhooks) ? data.webhooks : [];
        const webhookToEdit = webhooks[indexToEdit];
        if (webhookToEdit) {
          clearFeedback();
          nameInput.value = webhookToEdit.name;
          urlInput.value = webhookToEdit.url;
          addBtn.textContent = "Save Changes";
          cancelBtn.style.display = "block";
          addBtn.style.flexGrow = "1";
          editIndex = indexToEdit;
          nameInput.focus();
        }
      });
    }
  });
});
