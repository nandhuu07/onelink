
const profileImage = document.getElementById("profileImage");
const displayName = document.getElementById("displayName");
const bio = document.getElementById("bio");
const linksContainer = document.getElementById("links");

// Get the username from the URL
const username = window.location.pathname.slice(1);

async function loadProfile() {
    if (!username) {
        displayName.textContent = "Profile not found";
        return;
    }

    try {
        const response = await fetch(`/api/public/${encodeURIComponent(username)}`);
        const data = await response.json();

        if (!response.ok) {
            displayName.textContent = data.message;
            return;
        }

        displayName.textContent = data.profile.display_name;
        bio.textContent = data.profile.bio || "";

        if (data.profile.profile_image) {
            profileImage.src = data.profile.profile_image;
        } else {
            profileImage.style.display = "none";
        }

        data.links.forEach(link => {
            const button = document.createElement("a");

            button.className = "profile-link";
            button.textContent = link.title;
            button.href = link.url;
            button.target = "_blank";
            button.rel = "noopener noreferrer";

            linksContainer.appendChild(button);
        });

    } catch (error) {
        displayName.textContent = "Could not load profile";
        console.error(error);
    }
}

loadProfile();
