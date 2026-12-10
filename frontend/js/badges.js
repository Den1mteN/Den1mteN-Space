window.renderBadges = function (container, badges, emptyText) {

    container.textContent = "";

    if (!badges || badges.length === 0) {

        var empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = emptyText;
        container.appendChild(empty);

        return;

    }

    badges.forEach(function (badge) {

        var card = document.createElement("div");
        card.className = "badge-card";

        var icon = document.createElement("div");
        icon.className = "badge-icon";
        icon.textContent = badge.icon;

        var title = document.createElement("div");
        title.className = "badge-title";
        title.textContent = badge.title;

        card.appendChild(icon);
        card.appendChild(title);

        if (badge.description) {

            var desc = document.createElement("div");
            desc.className = "badge-desc";
            desc.textContent = badge.description;
            card.appendChild(desc);

        }

        container.appendChild(card);

    });

};
