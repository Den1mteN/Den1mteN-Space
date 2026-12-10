// =====================================
// DASHBOARD
// =====================================

async function loadDashboard() {

    const token =
        localStorage.getItem("token");


    if (!token) {

        window.location.href =
            "/index.html";

        return;
    }


    try {

        const response =
            await fetch(
                "/api/dashboard",
                {
                    headers: {
                        "Authorization":
                            "Bearer " + token
                    }
                }
            );


        const data =
            await response.json();


        if (
            !response.ok ||
            !data.success
        ) {

            console.error(
                "Dashboard API error:",
                data
            );

            if (
                response.status === 401
            ) {
                localStorage.removeItem(
                    "token"
                );

                window.location.href =
                    "/index.html";
            }

            return;
        }


        // ================================
        // USERNAME
        // ================================

try {

    const meResponse =
        await fetch(
            "/api/me",
            {
                headers: {
                    "Authorization":
                        "Bearer " + token
                }
            }
        );

    const me =
        await meResponse.json();

    if (
        me.success &&
        me.user &&
        me.user.username
    ) {

        document.getElementById(
            "dashboardUsername"
        ).textContent =
            me.user.username;

    }

} catch (error) {

    console.warn(
        "Could not load current user:",
        error
    );

}

        // ================================
        // STATS
        // ================================

        document.getElementById(
            "notesCount"
        ).textContent =
            data.stats.notes_count;


        document.getElementById(
            "forumPostsCount"
        ).textContent =
            data.stats.forum_posts_count;


        document.getElementById(
            "likesCount"
        ).textContent =
            data.stats.likes_count;


        document.getElementById(
            "blogViews"
        ).textContent =
            data.stats.blog_views;


        // ================================
        // ACTIVITY
        // ================================

        const activityList =
            document.getElementById(
                "activityList"
            );


        activityList.innerHTML = "";


        if (
            !data.activity ||
            data.activity.length === 0
        ) {

            activityList.innerHTML = `
                <div class="activity-empty">
                    No activity yet.
                </div>
            `;

            return;
        }


        data.activity.forEach(
            activity => {

                const item =
                    document.createElement(
                        "div"
                    );


                item.className =
                    "activity-item";


                const date =
                    new Date(
                        activity.created_at
                    );


                const formattedDate =
                    date.toLocaleString(
                        "uk-UA",
                        {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                        }
                    );


                item.innerHTML = `

                    <div class="activity-icon">
                        ${activity.icon}
                    </div>

                    <div class="activity-content">

                        <div class="activity-action">
                            ${escapeHtml(
                                activity.action
                            )}
                        </div>

                        <div class="activity-item-title">
                            ${escapeHtml(
                                activity.item || ""
                            )}
                        </div>

                    </div>

                    <div class="activity-date">
                        ${formattedDate}
                    </div>

                `;


                activityList.appendChild(
                    item
                );

            }
        );


    } catch (error) {

        console.error(
            "Dashboard error:",
            error
        );


        document.getElementById(
            "activityList"
        ).innerHTML = `
            <div class="activity-empty">
                Failed to load dashboard.
            </div>
        `;
    }

}


// =====================================
// SECURITY
// =====================================

function escapeHtml(value) {

    const div =
        document.createElement(
            "div"
        );

    div.textContent =
        value;

    return div.innerHTML;
}


// =====================================
// START
// =====================================

loadDashboard();
