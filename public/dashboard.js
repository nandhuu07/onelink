
const displayNameInput = document.getElementById("displayName");
const bioInput = document.getElementById("bio");
const profileImageInput = document.getElementById("profileImage");
const myLinksContainer = document.getElementById("myLinks");
const usernameInput = document.getElementById("username");
// Check login and load dashboard data
async function loadDashboard() {
    try {
        const loginResponse = await fetch("/api/me");

        if (!loginResponse.ok) {
            alert("Please log in first!");
            return;
        }

        // Load profile
        const profileResponse = await fetch("/api/profile");
        const profileData = await profileResponse.json();

        if (profileResponse.ok && profileData.profile) {
            displayNameInput.value = profileData.profile.display_name || "";
            bioInput.value = profileData.profile.bio || "";
            profileImageInput.value = profileData.profile.profile_image || "";
        }

        // Load links
        const linksResponse = await fetch("/api/links");
        const linksData = await linksResponse.json();

        myLinksContainer.innerHTML = "";

        if (linksData.links.length === 0) {
            myLinksContainer.textContent = "You haven't added any links yet.";
            return;
        }

        
linksData.links.forEach(link => {
    const linkCard = document.createElement("div");
    linkCard.className = "link-card";

    const linkInfo = document.createElement("div");
    linkInfo.className = "link-info";

    const title = document.createElement("h3");
    title.textContent = link.title;

    const url = document.createElement("a");
    url.textContent = link.url;
    url.href = link.url;
    url.target = "_blank";
    url.rel = "noopener noreferrer";

    linkInfo.appendChild(title);
    linkInfo.appendChild(url);

    const buttons = document.createElement("div");
    buttons.className = "link-buttons";

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    const upButton = document.createElement("button");
    upButton.textContent = "↑";

    const downButton = document.createElement("button");
    downButton.textContent = "↓";
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "delete-button";

    buttons.appendChild(upButton);
    buttons.appendChild(downButton);
    buttons.appendChild(editButton);
    buttons.appendChild(deleteButton);
    

    linkCard.appendChild(linkInfo);
    linkCard.appendChild(buttons);
    

    myLinksContainer.appendChild(linkCard);

    // Edit link
    editButton.addEventListener("click", async () => {
        const newTitle = prompt("Enter new link title:", link.title);
        if (newTitle === null || !newTitle.trim()) return;

        const newUrl = prompt("Enter new link URL:", link.url);
        if (newUrl === null || !newUrl.trim()) return;

        const response = await fetch(`/api/links/${link.link_id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: newTitle.trim(),
                url: newUrl.trim()
            })
        });

        const result = await response.json();

        if (response.ok) {
            alert("Link updated!");
            loadDashboard();
        } else {
            alert(result.message);
        }
    });

    // Delete link
    deleteButton.addEventListener("click", async () => {
        const confirmDelete = confirm(`Delete "${link.title}"?`);

        if (!confirmDelete) return;

        const response = await fetch(`/api/links/${link.link_id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (response.ok) {
            alert("Link deleted!");
            loadDashboard();
        } else {
            alert(result.message);
        }
    });
    // Move link up
    upButton.addEventListener("click", () => {
    moveLink(link.link_id, -1);
    });

    // Move link down
    downButton.addEventListener("click", () => {
    moveLink(link.link_id, 1);
    });
});


    } catch (error) {
        console.error("Dashboard loading error:", error);
        alert("Could not load dashboard data.");
    }
}

const profileForm = document.getElementById("profileForm");

profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const profileData = {
    username: usernameInput.value.trim(),
    displayName: displayNameInput.value.trim(),
    bio: bioInput.value,
    profileImage: profileImageInput.value
};

    try {
        // Check if profile already exists
        const checkResponse = await fetch("/api/profile");
        const checkData = await checkResponse.json();

        // Choose POST to create, or PUT to update
        const method = checkResponse.ok && checkData.profile
            ? "PUT"
            : "POST";

        const response = await fetch("/api/profile", {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(profileData)
        });

        const result = await response.json();

        if (response.ok) {
            alert("Profile saved successfully!");
            loadDashboard();
        } else {
            alert(result.message);
        }

    } catch (error) {
        console.error(error);
        alert("Could not save profile.");
    }
});

const linkForm = document.getElementById("linkForm");

linkForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = document.getElementById("linkTitle").value;
    const url = document.getElementById("linkUrl").value;

    try {
        const response = await fetch("/api/links", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: title,
                url: url
            })
        });

        const result = await response.json();

        if (response.ok) {
            alert("Link added successfully!");

            linkForm.reset();

            loadDashboard();
        } else {
            alert(result.message);
        }

    } catch (error) {
        console.error(error);
        alert("Could not add link.");
    }
});


loadDashboard();

async function moveLink(linkId, direction) {
    const response = await fetch("/api/links");
    const data = await response.json();

    const links = data.links;

    const currentIndex = links.findIndex(
        link => link.link_id === linkId
    );

    const newIndex = currentIndex + direction;

    // Don't move outside the list
    if (newIndex < 0 || newIndex >= links.length) {
        return;
    }

    // Swap the two links
    [links[currentIndex], links[newIndex]] =
        [links[newIndex], links[currentIndex]];

    const linkIds = links.map(link => link.link_id);

    const reorderResponse = await fetch("/api/links/reorder", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ linkIds })
    });

    const result = await reorderResponse.json();

    if (reorderResponse.ok) {
        loadDashboard();
    } else {
        alert(result.message);
    }
}
const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", async () => {
    const response = await fetch("/api/logout", {
        method: "POST"
    });

    const result = await response.json();

    if (response.ok) {
        alert("Logged out successfully!");
        window.location.href = "/";
    } else {
        alert(result.message);
    }
});