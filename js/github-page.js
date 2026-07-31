"use strict";

(function () {
    var GITHUB_USERNAME =
        "Vinisha1503";

    var GITHUB_API =
        "https://api.github.com";

    var avatarElement =
        document.getElementById(
            "github-avatar"
        );

    var nameElement =
        document.getElementById(
            "github-name"
        );

    var usernameElement =
        document.getElementById(
            "github-username"
        );

    var bioElement =
        document.getElementById(
            "github-bio"
        );

    var repositoriesCountElement =
        document.getElementById(
            "github-page-repositories"
        );

    var followersElement =
        document.getElementById(
            "github-page-followers"
        );

    var followingElement =
        document.getElementById(
            "github-page-following"
        );

    var repositoryList =
        document.getElementById(
            "github-repository-list"
        );

    var activityList =
        document.getElementById(
            "github-page-activity"
        );

    var refreshButton =
        document.getElementById(
            "github-page-refresh"
        );

    var totalContributionsElement =
        document.getElementById(
            "github-total-contributions"
        );

    var totalCommitsElement =
        document.getElementById(
            "github-total-commits"
        );

    var totalPullRequestsElement =
        document.getElementById(
            "github-total-pull-requests"
        );

    var totalIssuesElement =
        document.getElementById(
            "github-total-issues"
        );

    var contributionMessageElement =
        document.getElementById(
            "github-contribution-message"
        );

    function escapeHTML(value) {
        var element =
            document.createElement("div");

        element.textContent =
            String(value || "");

        return element.innerHTML;
    }

    function requestGitHubJSON(
        endpoint,
        success,
        failure
    ) {
        var request =
            new XMLHttpRequest();

        request.open(
            "GET",
            GITHUB_API + endpoint,
            true
        );

        request.setRequestHeader(
            "Accept",
            "application/vnd.github+json"
        );

        request.onreadystatechange =
            function () {
                if (
                    request.readyState !== 4
                ) {
                    return;
                }

                if (
                    request.status >= 200 &&
                    request.status < 300
                ) {
                    try {
                        success(
                            JSON.parse(
                                request.responseText
                            )
                        );
                    } catch (error) {
                        failure(error);
                    }

                    return;
                }

                failure(
                    new Error(
                        "GitHub returned status " +
                        request.status
                    )
                );
            };

        request.onerror =
            function () {
                failure(
                    new Error(
                        "Could not connect to GitHub."
                    )
                );
            };

        request.send();
    }

    function formatDate(dateString) {
        var date =
            new Date(dateString);

        try {
            return date.toLocaleString(
                "en-GB",
                {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );
        } catch (error) {
            return date.toDateString();
        }
    }

    function getNestedValue(
        object,
        path,
        fallback
    ) {
        var current = object;
        var index;

        for (
            index = 0;
            index < path.length;
            index += 1
        ) {
            if (
                current === null ||
                typeof current === "undefined" ||
                typeof current[path[index]] ===
                    "undefined"
            ) {
                return fallback;
            }

            current =
                current[path[index]];
        }

        return current;
    }

    function getActivityDetails(event) {
        var repositoryName =
            getNestedValue(
                event,
                ["repo", "name"],
                "Unknown repository"
            );

        var payload =
            event.payload || {};

        var action;
        var title;
        var commits;
        var commitCount;

        switch (event.type) {
            case "PushEvent":
                commits =
                    payload.commits || [];

                commitCount =
                    commits.length;

                title =
                    commitCount === 1
                        ? "Pushed 1 commit"
                        : (
                            "Pushed " +
                            commitCount +
                            " commits"
                        );

                return {
                    icon: "fa-code-commit",
                    title: title,
                    description:
                        repositoryName
                };

            case "CreateEvent":
                return {
                    icon: "fa-code-branch",
                    title:
                        payload.ref_type ===
                        "repository"
                            ? "Created repository"
                            : (
                                "Created " +
                                (
                                    payload.ref_type ||
                                    "item"
                                )
                            ),
                    description:
                        repositoryName
                };

            case "PullRequestEvent":
                action =
                    payload.action ||
                    "Updated";

                title =
                    getNestedValue(
                        payload,
                        [
                            "pull_request",
                            "title"
                        ],
                        repositoryName
                    );

                return {
                    icon:
                        "fa-code-pull-request",
                    title:
                        action +
                        " pull request",
                    description:
                        title
                };

            case "IssuesEvent":
                action =
                    payload.action ||
                    "Updated";

                title =
                    getNestedValue(
                        payload,
                        [
                            "issue",
                            "title"
                        ],
                        repositoryName
                    );

                return {
                    icon:
                        "fa-circle-exclamation",
                    title:
                        action + " issue",
                    description:
                        title
                };

            case "IssueCommentEvent":
                return {
                    icon: "fa-comment",
                    title:
                        "Commented on an issue",
                    description:
                        repositoryName
                };

            case "WatchEvent":
                return {
                    icon: "fa-star",
                    title:
                        "Starred repository",
                    description:
                        repositoryName
                };

            case "ForkEvent":
                return {
                    icon: "fa-code-fork",
                    title:
                        "Forked repository",
                    description:
                        repositoryName
                };

            case "ReleaseEvent":
                return {
                    icon: "fa-tag",
                    title:
                        "Published a release",
                    description:
                        repositoryName
                };

            default:
                return {
                    icon: "fa-circle-dot",
                    title:
                        String(
                            event.type ||
                            "GitHub activity"
                        ).replace(
                            "Event",
                            ""
                        ),
                    description:
                        repositoryName
                };
        }
    }

    function renderProfile(profile) {
        if (avatarElement) {
            avatarElement.src =
                profile.avatar_url || "";

            avatarElement.alt =
                (
                    profile.name ||
                    profile.login ||
                    GITHUB_USERNAME
                ) +
                "'s GitHub avatar";
        }

        if (nameElement) {
            nameElement.textContent =
                profile.name ||
                profile.login ||
                GITHUB_USERNAME;
        }

        if (usernameElement) {
            usernameElement.textContent =
                "@" +
                (
                    profile.login ||
                    GITHUB_USERNAME
                );
        }

        if (bioElement) {
            bioElement.textContent =
                profile.bio ||
                "No profile biography available.";
        }

        if (repositoriesCountElement) {
            repositoriesCountElement.textContent =
                typeof profile.public_repos !==
                "undefined"
                    ? profile.public_repos
                    : "--";
        }

        if (followersElement) {
            followersElement.textContent =
                typeof profile.followers !==
                "undefined"
                    ? profile.followers
                    : "--";
        }

        if (followingElement) {
            followingElement.textContent =
                typeof profile.following !==
                "undefined"
                    ? profile.following
                    : "--";
        }
    }

    function renderRepositories(
        repositories
    ) {
        if (!repositoryList) {
            return;
        }

        repositoryList.innerHTML = "";

        if (!repositories.length) {
            repositoryList.innerHTML =
                '<p class="muted">' +
                "No public repositories found." +
                "</p>";

            return;
        }

        var index;

        for (
            index = 0;
            index < repositories.length;
            index += 1
        ) {
            var repository =
                repositories[index];

            var card =
                document.createElement(
                    "article"
                );

            card.className =
                "github-repository";

            card.innerHTML =
                '<a class="github-repository__name"' +
                    ' href="' +
                    escapeHTML(
                        repository.html_url
                    ) +
                    '"' +
                    ' target="_blank"' +
                    ' rel="noopener noreferrer">' +
                    escapeHTML(
                        repository.name
                    ) +
                "</a>" +

                '<p class="github-repository__description">' +
                    escapeHTML(
                        repository.description ||
                        "No description provided."
                    ) +
                "</p>" +

                '<div class="github-repository__meta">' +
                    "<span>" +
                        escapeHTML(
                            repository.language ||
                            "Other"
                        ) +
                    "</span>" +

                    "<span>" +
                        '<i class="fa-regular fa-star"></i> ' +
                        Number(
                            repository.stargazers_count ||
                            0
                        ) +
                    "</span>" +

                    "<span>" +
                        '<i class="fa-solid fa-code-branch"></i> ' +
                        Number(
                            repository.forks_count ||
                            0
                        ) +
                    "</span>" +
                "</div>";

            repositoryList.appendChild(
                card
            );
        }
    }

    function renderActivity(events) {
        if (!activityList) {
            return;
        }

        activityList.innerHTML = "";

        if (!events.length) {
            activityList.innerHTML =
                '<li class="muted">' +
                "No recent public activity." +
                "</li>";

            return;
        }

        var index;

        for (
            index = 0;
            index < events.length;
            index += 1
        ) {
            var event =
                events[index];

            var details =
                getActivityDetails(event);

            var item =
                document.createElement("li");

            item.innerHTML =
                '<span class="activity-icon">' +
                    '<i class="fa-solid ' +
                        escapeHTML(
                            details.icon
                        ) +
                    '"></i>' +
                "</span>" +

                '<div class="activity-content">' +
                    "<p>" +
                        escapeHTML(
                            details.title
                        ) +
                    "</p>" +

                    "<small>" +
                        escapeHTML(
                            details.description
                        ) +
                        " · " +
                        escapeHTML(
                            formatDate(
                                event.created_at
                            )
                        ) +
                    "</small>" +
                "</div>";

            activityList.appendChild(
                item
            );
        }
    }

    function resetContributionStats() {
        if (totalContributionsElement) {
            totalContributionsElement.textContent =
                "--";
        }

        if (totalCommitsElement) {
            totalCommitsElement.textContent =
                "--";
        }

        if (totalPullRequestsElement) {
            totalPullRequestsElement.textContent =
                "--";
        }

        if (totalIssuesElement) {
            totalIssuesElement.textContent =
                "--";
        }

        if (contributionMessageElement) {
            contributionMessageElement.textContent =
                "Contribution statistics require the secure PiHub server.";
        }
    }

    function requestPiHubJSON(
        url,
        success,
        failure
    ) {
        var request =
            new XMLHttpRequest();
    
        request.open(
            "GET",
            url,
            true
        );
    
        request.onreadystatechange =
            function () {
                if (
                    request.readyState !== 4
                ) {
                    return;
                }
    
                if (
                    request.status >= 200 &&
                    request.status < 300
                ) {
                    try {
                        success(
                            JSON.parse(
                                request.responseText
                            )
                        );
                    } catch (error) {
                        failure(error);
                    }
    
                    return;
                }
    
                failure(
                    new Error(
                        "PiHub server returned status " +
                        request.status
                    )
                );
            };
    
        request.onerror =
            function () {
                failure(
                    new Error(
                        "Could not connect to the PiHub server."
                    )
                );
            };
    
        request.send();
    }
    
    function renderContributionStats(data) {
        if (totalContributionsElement) {
            totalContributionsElement.textContent =
                typeof data.contributions !==
                "undefined"
                    ? data.contributions
                    : "--";
        }
    
        if (totalCommitsElement) {
            totalCommitsElement.textContent =
                typeof data.commits !==
                "undefined"
                    ? data.commits
                    : "--";
        }
    
        if (totalPullRequestsElement) {
            totalPullRequestsElement.textContent =
                typeof data.pullRequests !==
                "undefined"
                    ? data.pullRequests
                    : "--";
        }
    
        if (totalIssuesElement) {
            totalIssuesElement.textContent =
                typeof data.issues !==
                "undefined"
                    ? data.issues
                    : "--";
        }
    
        if (contributionMessageElement) {
            contributionMessageElement.textContent =
                "Contribution statistics for " +
                data.year +
                ".";
        }
    }
    
    function loadContributionStats() {
        resetContributionStats();
    
        if (contributionMessageElement) {
            contributionMessageElement.textContent =
                "Loading contribution statistics...";
        }
    
        requestPiHubJSON(
            "http://localhost:3000/api/github/contributions",
    
            function (data) {
                renderContributionStats(
                    data
                );
            },
    
            function (error) {
                console.error(
                    "Could not load contributions:",
                    error
                );
    
                resetContributionStats();
    
                if (
                    contributionMessageElement
                ) {
                    contributionMessageElement.textContent =
                        "Could not load contribution statistics.";
                }
            }
        );
    }

    loadContributionStats();

    function showLoading() {
        if (bioElement) {
            bioElement.textContent =
                "Loading profile...";
        }

        if (repositoryList) {
            repositoryList.innerHTML =
                '<p class="muted">' +
                "Loading repositories..." +
                "</p>";
        }

        if (activityList) {
            activityList.innerHTML =
                '<li class="muted">' +
                "Loading activity..." +
                "</li>";
        }

        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.className +=
                " is-loading";
        }
    }

    function finishLoading() {
        if (!refreshButton) {
            return;
        }

        refreshButton.disabled = false;

        refreshButton.className =
            refreshButton.className
                .replace(
                    /\s*is-loading/g,
                    ""
                );
    }

    function showError(error) {
        console.error(
            "Could not load GitHub page:",
            error
        );

        if (bioElement) {
            bioElement.textContent =
                "Could not load GitHub profile.";
        }

        if (repositoryList) {
            repositoryList.innerHTML =
                '<p class="calendar-task-message--error">' +
                "Could not load repositories." +
                "</p>";
        }

        if (activityList) {
            activityList.innerHTML =
                '<li class="calendar-task-message--error">' +
                "Could not load activity." +
                "</li>";
        }

        finishLoading();
    }

    function loadGitHubPage() {
        var encodedUsername =
            encodeURIComponent(
                GITHUB_USERNAME
            );

        showLoading();
        resetContributionStats();

        requestGitHubJSON(
            "/users/" +
            encodedUsername,

            function (profile) {
                renderProfile(profile);

                requestGitHubJSON(
                    "/users/" +
                    encodedUsername +
                    "/repos" +
                    "?sort=updated" +
                    "&type=owner" +
                    "&per_page=6",

                    function (repositories) {
                        renderRepositories(
                            repositories
                        );

                        requestGitHubJSON(
                            "/users/" +
                            encodedUsername +
                            "/events/public" +
                            "?per_page=8",

                            function (events) {
                                renderActivity(
                                    events
                                );

                                finishLoading();
                            },

                            showError
                        );
                    },

                    showError
                );
            },

            showError
        );
    }

    if (refreshButton) {
        refreshButton.addEventListener(
            "click",
            loadGitHubPage
        );
    }

    loadGitHubPage();

    window.setInterval(
        loadGitHubPage,
        15 * 60 * 1000
    );
})();