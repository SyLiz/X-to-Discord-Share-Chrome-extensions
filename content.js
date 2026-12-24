const discordIconSVG = `
  <svg xmlns="http://www.w3.org/2000/svg" fill="#5865F2" viewBox="0 0 24 24" width="20" height="20">
<path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.515.07.07 0 00-.075.035c-.211.375-.444.864-.608 1.249a18.225 18.225 0 00-5.487 0 12.51 12.51 0 00-.617-1.25.07.07 0 00-.075-.035A19.736 19.736 0 003.683 4.37a.064.064 0 00-.03.027C.533 9.046-.32 13.579.099 18.057a.076.076 0 00.028.051 19.9 19.9 0 005.993 3.04.07.07 0 00.076-.027c.46-.63.873-1.295 1.226-1.994a.07.07 0 00-.038-.098 12.69 12.69 0 01-1.792-.858.07.07 0 01.007-.124c.12-.09.24-.18.355-.272a.07.07 0 01.073-.01c3.748 1.714 7.791 1.714 11.504 0a.07.07 0 01.075.01c.116.091.236.182.357.272a.07.07 0 01.007.124c-.57.334-1.169.623-1.79.857a.07.07 0 00-.04.1c.36.698.773 1.363 1.225 1.993a.07.07 0 00.076.028 19.888 19.888 0 006.001-3.04.07.07 0 00.028-.05c.5-5.177-.838-9.664-3.548-13.66a.061.061 0 00-.03-.03zM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.174 1.094 2.157 2.418 0 1.334-.955 2.419-2.157 2.419zm7.974 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.418 2.157-2.418 1.21 0 2.174 1.094 2.157 2.418 0 1.334-.947 2.419-2.157 2.419z"/>  </svg>
`;

const checkmarkSVG = `
<svg xmlns="http://www.w3.org/2000/svg" fill="#3BA55D" viewBox="0 0 24 24" width="20" height="20">
  <path d="M9 16.17l-3.88-3.88L4 13.41 9 18.41l12-12-1.41-1.41z"/>
</svg>
`;

// When creating the button
function createShareButton() {
  const button = document.createElement("button");
  button.className = "share-to-discord";
  button.innerHTML = discordIconSVG;
  button.title = "Share to Discord";
  button.setAttribute("aria-label", "Share to Discord");
  button.type = "button";

  Object.assign(button.style, {
    width: "32px",
    height: "32px",
    padding: "0",
    margin: "0",
    marginLeft: "8px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "transparent",
    border: "none",
    cursor: "pointer",
    transition: "all 0.2s ease",
    boxSizing: "border-box",
    position: "absolute",
    top: "50%",
    transform: "translateY(-50%)",
    right: "0px",
    zIndex: "10",
    flexShrink: "0",
  });

  // Debounce flag
  let isProcessing = false;

  button.onmouseover = () => {
    if (!button.dataset.shared) {
      button.style.background = "#e3e6f8";
      button.style.transform = "translateY(-50%) scale(1.1)";
    }
  };

  button.onmouseout = () => {
    if (!button.dataset.shared) {
      button.style.background = "transparent";
      button.style.transform = "translateY(-50%) scale(1)";
    }
  };

  button.onclick = () => {
    if (isProcessing) return; // ignore if debounce active

    isProcessing = true; // lock debounce

    const post = button.closest("article");
    const link = getPostUrl(post);
    if (link) {
      chrome.storage.local.get("webhooks", (data) => {
        const webhooks = data.webhooks;
        if (webhooks && webhooks.length > 0) {
          // If there's only one webhook, send directly
          if (webhooks.length === 1) {
            sendToDiscord(link, button, webhooks[0].url).finally(() => {
              isProcessing = false;
            });
          } else {
            // If there are multiple, show the selector
            showWebhookSelector(link, button, webhooks);
            isProcessing = false; // Unlock immediately after showing selector
          }
        } else {
          alert("Please set up your Discord webhooks in the extension popup.");
          isProcessing = false;
        }
      });
    } else {
      isProcessing = false;
    }
  };

  return button;
}

function showWebhookSelector(link, button, webhooks) {
  // Remove existing selector if any
  const existingSelector = document.getElementById(
    "discord-webhook-context-backdrop"
  );
  if (existingSelector) {
    existingSelector.remove();
  }

  // Create a full-viewport backdrop to capture clicks
  const backdrop = document.createElement("div");
  backdrop.id = "discord-webhook-context-backdrop";
  Object.assign(backdrop.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    backgroundColor: "transparent",
    zIndex: "9998",
  });

  const rect = button.getBoundingClientRect();
  const selectorContainer = document.createElement("div");
  selectorContainer.id = "discord-webhook-selector";

  // --- Theme detection for the menu ---
  const bodyStyles = getComputedStyle(document.body);
  const backgroundColor = bodyStyles.backgroundColor;

  let menuBackgroundColor, menuBorderColor, textColor, hoverBackgroundColor;

  if (backgroundColor === "rgb(0, 0, 0)") {
    // Lights Out (Black) theme
    menuBackgroundColor = "rgb(0, 0, 0)";
    menuBorderColor = "rgb(47, 51, 54)";
    textColor = "rgb(247, 249, 249)";
    hoverBackgroundColor = "rgba(255, 255, 255, 0.03)";
  } else if (backgroundColor === "rgb(21, 32, 43)") {
    // Dim theme
    menuBackgroundColor = "rgb(21, 32, 43)";
    menuBorderColor = "rgba(255, 255, 255, 0.2)";
    textColor = "#f7f9f9";
    hoverBackgroundColor = "rgba(255, 255, 255, 0.05)";
  } else {
    // Light theme
    menuBackgroundColor = "rgb(255, 255, 255)";
    menuBorderColor = "rgba(0, 0, 0, 0.1)";
    textColor = "#0f1419";
    hoverBackgroundColor = "rgba(0, 0, 0, 0.025)";
  }

  Object.assign(selectorContainer.style, {
    position: "fixed",
    top: "0px",
    left: "0px",
    visibility: "hidden",
    backgroundColor: menuBackgroundColor,
    border: `1px solid ${menuBorderColor}`,
    borderRadius: "12px",
    padding: "0px",
    zIndex: "9999",
    boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
    minWidth: "220px",
    maxHeight: "min(60vh, 360px)",
    overflowY: "auto",
  });

  // Clicks on the backdrop will close it.
  backdrop.addEventListener("click", () => {
    document.body.removeChild(backdrop);
  });

  // Clicks on the menu itself shouldn't close it.
  selectorContainer.addEventListener("click", (e) => e.stopPropagation());

  const list = document.createElement("ul");
  Object.assign(list.style, {
    listStyle: "none",
    padding: "0",
    margin: "0",
  });

  webhooks.forEach((webhook) => {
    const item = document.createElement("li");
    const webhookButton = document.createElement("button");
    webhookButton.textContent = webhook.name;
    Object.assign(webhookButton.style, {
      width: "100%",
      padding: "10px 12px",
      border: "none",
      borderRadius: "8px",
      backgroundColor: "transparent",
      cursor: "pointer",
      textAlign: "left",
      color: textColor,
      fontSize: "15px",
      fontWeight: "bold",
    });
    webhookButton.onmouseover = () => {
      webhookButton.style.backgroundColor = hoverBackgroundColor;
    };
    webhookButton.onmouseout = () => {
      webhookButton.style.backgroundColor = "transparent";
    };

    webhookButton.onclick = (e) => {
      e.stopPropagation();
      sendToDiscord(link, button, webhook.url);
      document.body.removeChild(backdrop);
    };
    item.appendChild(webhookButton);
    list.appendChild(item);
  });
  selectorContainer.appendChild(list);

  backdrop.appendChild(selectorContainer);
  document.body.appendChild(backdrop);

  // Position the menu next to the button, flipping above it if needed.
  const menuRect = selectorContainer.getBoundingClientRect();
  let top = rect.bottom + 6;
  if (top + menuRect.height > window.innerHeight - 8) {
    top = Math.max(8, rect.top - menuRect.height - 6);
  }
  const maxLeft = Math.max(8, window.innerWidth - menuRect.width - 8);
  const left = Math.min(Math.max(8, rect.right - menuRect.width), maxLeft);
  selectorContainer.style.top = `${top}px`;
  selectorContainer.style.left = `${left}px`;
  selectorContainer.style.visibility = "visible";
}

function detectAndStoreTheme() {
  const colorScheme = getComputedStyle(document.documentElement).colorScheme;
  const theme = colorScheme === "dark" ? "dark" : "light";
  chrome.storage.local.set({ theme: theme });
}

function addShareButtons() {
  detectAndStoreTheme(); // Check theme when adding buttons
  const posts = document.querySelectorAll("article");

  posts.forEach((post) => {
    const postUrl = getPostUrl(post);
    if (!postUrl) return; // Skip ads or posts without a status link

    const actionBar = getActionBar(post);
    if (!actionBar) return;

    // If this article is a quoted post nested inside a real post, the outer
    // article owns the share button. Wrapper articles (e.g. repost wrappers)
    // have no own URL/action bar, so their nested real article is used instead.
    const ancestorArticle =
      post.parentElement && post.parentElement.closest("article");
    if (
      ancestorArticle &&
      getPostUrl(ancestorArticle) &&
      getActionBar(ancestorArticle)
    ) {
      return;
    }

    if (actionBar.querySelector(".share-to-discord")) return;

    // Make the action bar relative positioned and add padding for the button space
    actionBar.style.position = "relative";
    actionBar.style.paddingRight = "48px"; // More space for better spacing
    actionBar.style.boxSizing = "border-box";

    const button = createShareButton();
    actionBar.appendChild(button);
  });
}

// Finds the tweet engagement bar, not the video player's own role="group"
// (which is also used for video media and would place the button inside it).
function getActionBar(post) {
  const groups = getOwnedElements(post, '[role="group"]');
  const engagementSelector = [
    '[data-engagement-action="reply"]',
    '[data-engagement-action="retweet"]',
    '[data-engagement-action="like"]',
    '[data-engagement-action="share"]',
    'button[aria-label*="Reply" i]',
    'button[aria-label*="Repost" i]',
    'button[aria-label*="Like" i]',
  ].join(", ");

  return (
    groups.find((group) => group.querySelector(engagementSelector)) ||
    groups
      .filter((group) => {
        if (group.querySelector("video")) return false;
        const label = group.getAttribute("aria-label") || "";
        return !/^(video|seek slider)$/i.test(label.trim());
      })
      .pop() ||
    null
  );
}

// Returns elements belonging to this post only, excluding quoted/nested posts.
function getOwnedElements(post, selector) {
  return Array.from(post.querySelectorAll(selector)).filter((el) => {
    const ownerArticle = el.closest("article");
    if (ownerArticle && ownerArticle !== post) return false;

    const linkContainer = el.closest('[role="link"]');
    if (linkContainer && linkContainer !== post && post.contains(linkContainer)) {
      return false;
    }
    return true;
  });
}

// Normalize any x.com/twitter.com status link (relative or absolute, with or
// without /photo/... or query strings) to its canonical base status URL.
function normalizeStatusUrl(href) {
  if (!href) return null;
  try {
    const url = new URL(href, "https://x.com");
    if (!/^(www\.|mobile\.)?(x|twitter)\.com$/i.test(url.hostname)) {
      return null;
    }
    const match =
      url.pathname.match(/^\/[^/]+\/status\/\d+/) ||
      url.pathname.match(/^\/i\/web\/status\/\d+/);
    if (!match) return null;
    return `https://x.com${match[0]}`;
  } catch (e) {
    return null;
  }
}

function getPostUrl(post) {
  if (!post) return null;
  const statusLinks = getOwnedElements(post, 'a[href*="/status/"]');
  for (const link of statusLinks) {
    const url = normalizeStatusUrl(link.getAttribute("href"));
    if (url) return url;
  }
  return null;
}

// Rewrite x.com / twitter.com links to fixupx.com for better Discord embeds.
// A trailing "?" is appended (any existing query/hash is dropped).
function toFixupxUrl(url) {
  try {
    const parsed = new URL(url);
    if (/^(www\.|mobile\.)?(x|twitter)\.com$/i.test(parsed.hostname)) {
      parsed.hostname = "fixupx.com";
    }
    return `${parsed.origin}${parsed.pathname}?`;
  } catch (e) {
    return url;
  }
}

function sendToDiscord(postUrl, button, webhookUrl) {
  // If the user is viewing a specific photo of this same post, share that
  // photo URL; otherwise share the canonical status URL.
  let finalUrl = postUrl;
  const currentUrl = window.location.href;

  if (/\/photo\/\d+/.test(currentUrl)) {
    const currentBaseUrl = normalizeStatusUrl(currentUrl);
    const postBaseUrl = normalizeStatusUrl(postUrl);
    if (currentBaseUrl && currentBaseUrl === postBaseUrl) {
      finalUrl = currentUrl;
    }
  }

  finalUrl = toFixupxUrl(finalUrl);

  return fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: `📢 ${finalUrl}` }),
  })
    .then(async (res) => {
      if (res.ok) {
        showSuccess(button);
        return;
      }
      // Handle Discord API rate limits or other errors
      let message = "Unknown error";
      try {
        const body = await res.json();
        if (body && body.message) message = body.message;
      } catch (e) {
        message = "could not parse error response";
      }
      alert(`Failed to send to Discord: ${message}`);
    })
    .catch((err) => {
      console.error("Error sending to Discord:", err);
      alert(`An error occurred: ${err.message}`);
    });
}

function showSuccess(button) {
  button.dataset.shared = "true";
  button.innerHTML = checkmarkSVG;
  button.style.background = "#d4f8df";
  button.style.transform = "translateY(-50%) scale(1.15)"; // Keep centering on success
  button.style.transition = "all 0.2s ease";

  setTimeout(() => {
    button.innerHTML = discordIconSVG;
    button.style.background = "transparent";
    button.style.transform = "translateY(-50%) scale(1)"; // Keep centering
    button.dataset.shared = "";
  }, 1500);
}

// Improved approach using MutationObserver instead of setInterval
function initializeShareButtons() {
  // Add buttons to existing posts
  addShareButtons();

  let renderScheduled = false;
  const scheduleAddShareButtons = () => {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(() => {
      renderScheduled = false;
      addShareButtons();
    });
  };

  // Set up MutationObserver to watch for new posts and late-loaded action bars
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList" || mutation.addedNodes.length === 0) {
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (
          node.matches("article, [role='group'], a[href*='/status/']") ||
          node.querySelector("article, [role='group'], a[href*='/status/']")
        ) {
          scheduleAddShareButtons();
          return;
        }
      }
    }
  });

  // Start observing the document body for changes
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // Also handle dynamic content loading (for infinite scroll, etc.)
  let scrollTimeout;
  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(addShareButtons, 100);
    },
    { passive: true }
  );

  // Handle URL changes (for SPA navigation)
  let currentUrl = window.location.href;
  const checkForUrlChange = () => {
    if (window.location.href !== currentUrl) {
      currentUrl = window.location.href;
      // Small delay to let the page content load
      setTimeout(() => {
        addShareButtons();
        detectAndStoreTheme(); // Also check on navigation
      }, 500);
    }
  };

  // Content scripts run in an isolated world, so overriding history.pushState
  // here cannot see the page's own SPA navigation calls. Watch the title and
  // popstate/hashchange events, plus a cheap URL poll for full coverage.
  const titleElement = document.querySelector("title");
  if (titleElement) {
    const urlObserver = new MutationObserver(checkForUrlChange);
    urlObserver.observe(titleElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  window.addEventListener("popstate", checkForUrlChange);
  window.addEventListener("hashchange", checkForUrlChange);
  setInterval(checkForUrlChange, 1000);
}

// Initialize when the page is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeShareButtons);
} else {
  initializeShareButtons();
}

// Observe for theme changes on the body
const themeObserver = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.attributeName === "style") {
      detectAndStoreTheme();
    }
  });
});

themeObserver.observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["style"],
});
