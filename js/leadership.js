import { db } from "./firebase.js";

import {
  collection,
  getDocs,
  query,
  where
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const container = document.getElementById(
  "prepsa-leadership-team"
);

async function loadLeadership() {
  if (!container) return;

  try {
    const leadershipQuery = query(
      collection(db, "leadership"),
      where("published", "==", true)
    );

    const snapshot = await getDocs(leadershipQuery);

    const leaders = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    }));

    leaders.sort(
      (a, b) => (a.order ?? 999) - (b.order ?? 999)
    );

    container.replaceChildren();

    if (!leaders.length) {
      const message = document.createElement("p");

      message.textContent =
        "Leadership profiles will be available soon.";

      message.style.gridColumn = "1 / -1";
      message.style.textAlign = "center";
      message.style.color = "#64748b";

      container.appendChild(message);
      return;
    }

    leaders.forEach(leader => {
      const card = document.createElement("article");
      card.className = "leader-card";

      if (leader.photoUrl) {
        const image = document.createElement("img");

        image.className = "leader-portrait";
        image.src = leader.photoUrl;
        image.alt = leader.name || "Leadership team member";
        image.loading = "lazy";

        card.appendChild(image);
      }

      const content = document.createElement("div");
      content.className = "leader-content";

      const fields = [
        ["p", "leader-position", leader.position],
        ["h3", "leader-name", leader.name],
        ["p", "leader-qualifications", leader.qualifications],
        ["p", "leader-bio", leader.bio]
      ];

      fields.forEach(([tag, className, value]) => {
        if (!value) return;

        const element = document.createElement(tag);
        element.className = className;
        element.textContent = value;

        content.appendChild(element);
      });

      if (leader.pitch) {
        const pitch = document.createElement("div");
        pitch.className = "leader-pitch";

        const label = document.createElement("p");
        label.className = "leader-pitch-label";
        label.textContent = "Leadership Vision";

        const statement = document.createElement("p");
        statement.textContent = leader.pitch;

        pitch.append(label, statement);
        content.appendChild(pitch);
      }

      card.appendChild(content);
      container.appendChild(card);
    });

  } catch (error) {
    console.error("Leadership profiles:", error);

    container.textContent =
      "Leadership profiles are temporarily unavailable.";
  }
}

loadLeadership();
