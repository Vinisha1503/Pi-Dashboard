"use strict";


function getDashboardSettings() {
    var defaults = {
        displayName: "Vini",
        location: "Norwich, England, United Kingdom",
        use24HourClock: true,
        animations: true,
        refreshInterval: 30000
    };

    try {
        var savedText =
            window.localStorage.getItem("pihub-settings");

        if (!savedText) {
            return defaults;
        }

        var savedSettings =
            JSON.parse(savedText);

        var result = {};

        var key;

        for (key in defaults) {
            if (
                Object.prototype.hasOwnProperty.call(
                    defaults,
                    key
                )
            ) {
                result[key] = defaults[key];
            }
        }

        for (key in savedSettings) {
            if (
                Object.prototype.hasOwnProperty.call(
                    savedSettings,
                    key
                )
            ) {
                result[key] = savedSettings[key];
            }
        }

        return result;
    } catch (error) {
        console.error(
            "Could not read PiHub settings:",
            error
        );

        return defaults;
    }
}

/*
    Page elements
*/

var clockHours =
    document.getElementById("clock-hours");

var clockMinutes =
    document.getElementById("clock-minutes");

var clockSeconds =
    document.getElementById("clock-seconds");

var currentDate =
    document.getElementById("current-date");

var weatherLocation =
    document.getElementById("weather-location");

var weatherTemperature =
    document.getElementById("weather-temperature");

var weatherCondition =
    document.getElementById("weather-condition");

var weatherIcon =
    document.getElementById("weather-icon");

var weatherWind =
    document.getElementById("weather-wind");

var weatherHumidity =
    document.getElementById("weather-humidity");

var weatherFeelsLike =
    document.getElementById("weather-feels-like");

var weatherForecast =
    document.getElementById("weather-forecast");

/*
    Add a leading zero to a time value.
*/

function padNumber(value) {
    value = Number(value);

    if (value < 10) {
        return "0" + value;
    }

    return String(value);
}

/*
    Clock
*/

function updateClock() {
    if (
        !clockHours ||
        !clockMinutes ||
        !clockSeconds ||
        !currentDate
    ) {
        return;
    }

    var now = new Date();
    var settings = getDashboardSettings();

    var hours = now.getHours();
    var dayPeriod = "";

    if (!settings.use24HourClock) {
        dayPeriod = hours >= 12 ? "PM" : "AM";

        hours = hours % 12;

        if (hours === 0) {
            hours = 12;
        }
    }

    clockHours.textContent =
        padNumber(hours);

    clockMinutes.textContent =
        padNumber(now.getMinutes());

    clockSeconds.textContent =
        padNumber(now.getSeconds());

    try {
        currentDate.textContent =
            now.toLocaleDateString(
                "en-GB",
                {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );
    } catch (error) {
        currentDate.textContent =
            now.toDateString();
    }

    var clockElement =
        document.querySelector(".clock");

    if (clockElement) {
        clockElement.setAttribute(
            "data-day-period",
            dayPeriod
        );
    }
}

/*
    Weather-code information
*/

function getWeatherDetails(code, isDay) {
    var weatherCodes = {
        0: {
            label: "Clear Sky",
            dayIcon: "fa-sun",
            nightIcon: "fa-moon"
        },

        1: {
            label: "Mainly Clear",
            dayIcon: "fa-cloud-sun",
            nightIcon: "fa-cloud-moon"
        },

        2: {
            label: "Partly Cloudy",
            dayIcon: "fa-cloud-sun",
            nightIcon: "fa-cloud-moon"
        },

        3: {
            label: "Overcast",
            dayIcon: "fa-cloud",
            nightIcon: "fa-cloud"
        },

        45: {
            label: "Foggy",
            dayIcon: "fa-smog",
            nightIcon: "fa-smog"
        },

        48: {
            label: "Freezing Fog",
            dayIcon: "fa-smog",
            nightIcon: "fa-smog"
        },

        51: {
            label: "Light Drizzle",
            dayIcon: "fa-cloud-rain",
            nightIcon: "fa-cloud-rain"
        },

        53: {
            label: "Drizzle",
            dayIcon: "fa-cloud-rain",
            nightIcon: "fa-cloud-rain"
        },

        55: {
            label: "Heavy Drizzle",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        56: {
            label: "Freezing Drizzle",
            dayIcon: "fa-cloud-rain",
            nightIcon: "fa-cloud-rain"
        },

        57: {
            label: "Heavy Freezing Drizzle",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        61: {
            label: "Light Rain",
            dayIcon: "fa-cloud-rain",
            nightIcon: "fa-cloud-rain"
        },

        63: {
            label: "Rain",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        65: {
            label: "Heavy Rain",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        66: {
            label: "Freezing Rain",
            dayIcon: "fa-cloud-rain",
            nightIcon: "fa-cloud-rain"
        },

        67: {
            label: "Heavy Freezing Rain",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        71: {
            label: "Light Snow",
            dayIcon: "fa-snowflake",
            nightIcon: "fa-snowflake"
        },

        73: {
            label: "Snow",
            dayIcon: "fa-snowflake",
            nightIcon: "fa-snowflake"
        },

        75: {
            label: "Heavy Snow",
            dayIcon: "fa-snowflake",
            nightIcon: "fa-snowflake"
        },

        77: {
            label: "Snow Grains",
            dayIcon: "fa-snowflake",
            nightIcon: "fa-snowflake"
        },

        80: {
            label: "Light Showers",
            dayIcon: "fa-cloud-rain",
            nightIcon: "fa-cloud-rain"
        },

        81: {
            label: "Rain Showers",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        82: {
            label: "Heavy Showers",
            dayIcon: "fa-cloud-showers-heavy",
            nightIcon: "fa-cloud-showers-heavy"
        },

        85: {
            label: "Snow Showers",
            dayIcon: "fa-snowflake",
            nightIcon: "fa-snowflake"
        },

        86: {
            label: "Heavy Snow Showers",
            dayIcon: "fa-snowflake",
            nightIcon: "fa-snowflake"
        },

        95: {
            label: "Thunderstorm",
            dayIcon: "fa-cloud-bolt",
            nightIcon: "fa-cloud-bolt"
        },

        96: {
            label: "Thunderstorm with Hail",
            dayIcon: "fa-cloud-bolt",
            nightIcon: "fa-cloud-bolt"
        },

        99: {
            label: "Severe Thunderstorm",
            dayIcon: "fa-cloud-bolt",
            nightIcon: "fa-cloud-bolt"
        }
    };

    var fallback = {
        label: "Unknown",
        dayIcon: "fa-cloud",
        nightIcon: "fa-cloud"
    };

    var details =
        weatherCodes[Number(code)] ||
        fallback;

    return {
        label: details.label,
        icon:
            isDay
                ? details.dayIcon
                : details.nightIcon
    };
}

/*
    Make a network request and parse JSON.

    XMLHttpRequest is used for compatibility with
    older browsers.
*/

function requestJSON(url, success, failure) {
    var request =
        new XMLHttpRequest();

    request.open(
        "GET",
        url,
        true
    );

    request.onreadystatechange =
        function () {
            if (request.readyState !== 4) {
                return;
            }

            if (
                request.status >= 200 &&
                request.status < 300
            ) {
                try {
                    var data =
                        JSON.parse(
                            request.responseText
                        );

                    success(data);
                } catch (error) {
                    failure(error);
                }

                return;
            }

            failure(
                new Error(
                    "Request failed with status " +
                    request.status
                )
            );
        };

    request.onerror =
        function () {
            failure(
                new Error(
                    "Network request failed"
                )
            );
        };

    request.send();
}

/*
    Look up the saved location.

    The Settings page saves a text location, so this
    function always searches that text and gets fresh
    coordinates.

    It does not reuse old Norwich coordinates.
*/

function getSavedWeatherLocation(
    success,
    failure
) {
    var settings =
        getDashboardSettings();

    var savedLocation =
        settings.location ||
        "Norwich, England, United Kingdom";

    var searchName =
        String(savedLocation);

    var geocodingUrl =
        "https://geocoding-api.open-meteo.com/v1/search" +
        "?name=" +
        encodeURIComponent(searchName) +
        "&count=1" +
        "&language=en" +
        "&format=json";

    requestJSON(
        geocodingUrl,

        function (data) {
            if (
                !data.results ||
                data.results.length === 0
            ) {
                /*
                    Try only the first part of the name.

                    Example:
                    "London, England, United Kingdom"
                    becomes "London".
                */

                var shorterName =
                    searchName.split(",")[0]
                    .replace(
                        /^\s+|\s+$/g,
                        ""
                    );

            if (
                shorterName &&
                shorterName !== searchName
            ) {
                var fallbackUrl =
                    "https://geocoding-api.open-meteo.com/v1/search" +
                    "?name=" +
                    encodeURIComponent(
                        shorterName
                    ) +
                    "&count=1" +
                    "&language=en" +
                    "&format=json";

                requestJSON(
                    fallbackUrl,

                    function (fallbackData) {
                        if (
                            !fallbackData.results ||
                            fallbackData.results.length === 0
                        ) {
                            failure(
                                new Error(
                                    savedLocation +
                                    " could not be found."
                                )
                            );

                            return;
                        }

                        success(
                            fallbackData.results[0]
                        );
                    },

                    failure
                );

                return;
            }

            failure(
                new Error(
                    savedLocation +
                    " could not be found."
                )
            );

            return;
        }

        success(data.results[0]);
    },

    failure
);
}

/*
Request weather using the coordinates returned
by the location search.
*/

function getWeather(
latitude,
longitude,
success,
failure
) {
var weatherUrl =
    "https://api.open-meteo.com/v1/forecast" +
    "?latitude=" +
    encodeURIComponent(latitude) +
    "&longitude=" +
    encodeURIComponent(longitude) +
    "&current=" +
    encodeURIComponent(
        [
            "temperature_2m",
            "relative_humidity_2m",
            "apparent_temperature",
            "is_day",
            "weather_code",
            "wind_speed_10m"
        ].join(",")
    ) +
    "&daily=" +
    encodeURIComponent(
        [
            "weather_code",
            "temperature_2m_max",
            "temperature_2m_min"
        ].join(",")
    ) +
    "&timezone=auto" +
    "&forecast_days=5";

requestJSON(
    weatherUrl,
    success,
    failure
);
}

/*
Remove duplicate values from an array.
*/

function uniqueValues(values) {
var result = [];
var index;

for (
    index = 0;
    index < values.length;
    index += 1
) {
    var value = values[index];

    if (
        value &&
        result.indexOf(value) === -1
    ) {
        result.push(value);
    }
}

return result;
}

/*
Render current weather.
*/

function renderCurrentWeather(
location,
current
) {
var details =
    getWeatherDetails(
        current.weather_code,
        current.is_day === 1
    );

var locationParts =
    uniqueValues(
        [
            location.name,
            location.admin1,
            location.country
        ]
    );

if (weatherLocation) {
    weatherLocation.textContent =
        locationParts.join(", ");
}

if (weatherTemperature) {
    weatherTemperature.textContent =
        Math.round(
            current.temperature_2m
        );
}

if (weatherCondition) {
    weatherCondition.textContent =
        details.label;
}

if (weatherWind) {
    weatherWind.textContent =
        Math.round(
            current.wind_speed_10m
        );
}

if (weatherHumidity) {
    weatherHumidity.textContent =
        Math.round(
            current.relative_humidity_2m
        );
}

if (weatherFeelsLike) {
    weatherFeelsLike.textContent =
        Math.round(
            current.apparent_temperature
        );
}

if (weatherIcon) {
    weatherIcon.innerHTML =
        '<i class="fa-solid ' +
        details.icon +
        '"></i>';
}
}

/*
Render the five-day forecast.
*/

function renderForecast(daily) {
if (
    !weatherForecast ||
    !daily ||
    !daily.time
) {
    return;
}

weatherForecast.innerHTML = "";

var index;

for (
    index = 0;
    index < daily.time.length;
    index += 1
) {
    var dateString =
        daily.time[index];

    var date =
        new Date(
            dateString +
            "T12:00:00"
        );

    var dayName;

    try {
        dayName =
            date.toLocaleDateString(
                "en-GB",
                {
                    weekday: "short"
                }
            );
    } catch (error) {
        dayName =
            [
                "Sun",
                "Mon",
                "Tue",
                "Wed",
                "Thu",
                "Fri",
                "Sat"
            ][date.getDay()];
    }

    var weatherDetails =
        getWeatherDetails(
            daily.weather_code[index],
            true
        );

    var maximumTemperature =
        Math.round(
            daily.temperature_2m_max[index]
        );

    var minimumTemperature =
        Math.round(
            daily.temperature_2m_min[index]
        );

    var forecastDay =
        document.createElement("div");

    forecastDay.className =
        "forecast-day";

    forecastDay.innerHTML =
        "<span>" +
        escapeHTML(dayName) +
        "</span>" +

        "<strong " +
        'title="' +
        escapeHTML(
            weatherDetails.label
        ) +
        '" ' +
        'aria-label="' +
        escapeHTML(
            weatherDetails.label
        ) +
        '">' +

        '<i class="fa-solid ' +
        weatherDetails.icon +
        '"></i>' +

        "</strong>" +

        "<b>" +
        maximumTemperature +
        "°</b>" +

        "<small>" +
        minimumTemperature +
        "°</small>";

    weatherForecast.appendChild(
        forecastDay
    );
}
}

/*
Prevent text from being interpreted as HTML.
*/

function escapeHTML(value) {
var element =
    document.createElement("div");

element.textContent =
    String(value);

return element.innerHTML;
}

/*
Weather error state.
*/

function showWeatherError(error) {
console.error(error);

var settings =
    getDashboardSettings();

if (weatherLocation) {
    weatherLocation.textContent =
        settings.location ||
        "Selected location";
}

if (weatherCondition) {
    weatherCondition.textContent =
        "Weather unavailable";
}

if (weatherTemperature) {
    weatherTemperature.textContent =
        "--";
}

if (weatherWind) {
    weatherWind.textContent =
        "--";
}

if (weatherHumidity) {
    weatherHumidity.textContent =
        "--";
}

if (weatherFeelsLike) {
    weatherFeelsLike.textContent =
        "--";
}

if (weatherIcon) {
    weatherIcon.innerHTML =
        '<i class="fa-solid ' +
        'fa-triangle-exclamation">' +
        "</i>";
}

if (weatherForecast) {
    weatherForecast.innerHTML =
        '<div class="weather-error">' +
        "Unable to load the forecast for " +
        escapeHTML(
            settings.location ||
            "the selected location"
        ) +
        "." +
        "</div>";
}
}

/*
Load weather.
*/

function loadWeather() {
if (
    !weatherCondition ||
    !weatherTemperature ||
    !weatherLocation ||
    !weatherForecast
) {
    return;
}

weatherCondition.textContent =
    "Loading weather...";

getSavedWeatherLocation(
    function (location) {
        getWeather(
            location.latitude,
            location.longitude,

            function (weather) {
                if (
                    !weather.current ||
                    !weather.daily
                ) {
                    showWeatherError(
                        new Error(
                            "Weather response was incomplete."
                        )
                    );

                    return;
                }

                renderCurrentWeather(
                    location,
                    weather.current
                );

                renderForecast(
                    weather.daily
                );
            },

            showWeatherError
        );
    },

    showWeatherError
);
}

/*
Reload after a setting changes on the same page.
*/

window.addEventListener(
"pihub-settings-changed",

function () {
    updateClock();
    loadWeather();
}
);

/*
Reload when localStorage changes in another tab
or window.
*/

window.addEventListener(
"storage",

function (event) {
    if (
        event.key === "pihub-settings"
    ) {
        updateClock();
        loadWeather();
    }
}
);

/*
Start clock and weather.
*/

updateClock();

window.setInterval(
updateClock,
1000
);

loadWeather();

/*
Refresh using the interval selected in Settings.
*/

var dashboardSettings =
getDashboardSettings();var weatherRefreshInterval =
Number(
    dashboardSettings.refreshInterval
);

if (
!isFinite(weatherRefreshInterval) ||
weatherRefreshInterval < 3000
) {
weatherRefreshInterval = 30000;
}

window.setInterval(
loadWeather,
weatherRefreshInterval
);

/*
GitHub dashboard
Older-browser-compatible version
*/

var GITHUB_USERNAME = "Vinisha1503";

var githubRepositories =
document.getElementById("github-repositories");

var githubPushes =
document.getElementById("github-pushes");

var githubFollowers =
document.getElementById("github-followers");

var githubActivity =
document.getElementById("github-activity");

var githubProfileLink =
document.getElementById("github-profile-link");

/*
Read a nested object property safely.

Example:
getNestedValue(event, ["payload", "issue", "title"], "")
*/

function getNestedValue(object, path, fallback) {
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
        typeof current[path[index]] === "undefined"
    ) {
        return fallback;
    }

    current = current[path[index]];
}

if (
    current === null ||
    typeof current === "undefined"
) {
    return fallback;
}

return current;
}

/*
Request JSON from GitHub.

XMLHttpRequest is used instead of fetch so this
works on older browsers.
*/

function requestGitHubJSON(
endpoint,
success,
failure
) {
var request =
    new XMLHttpRequest();

request.open(
    "GET",
    "https://api.github.com" + endpoint,
    true
);

request.setRequestHeader(
    "Accept",
    "application/vnd.github+json"
);

request.onreadystatechange =
    function () {
        if (request.readyState !== 4) {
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
                "GitHub request failed with status " +
                request.status
            )
        );
    };

request.onerror =
    function () {
        failure(
            new Error(
                "GitHub network request failed"
            )
        );
    };

request.send();
}

/*
Convert a GitHub date into readable relative time.
*/

function formatGitHubTime(dateString) {
var eventDate =
    new Date(dateString);

var now =
    new Date();

var differenceMilliseconds =
    now.getTime() -
    eventDate.getTime();

var differenceMinutes =
    Math.floor(
        differenceMilliseconds / 60000
    );

if (differenceMinutes < 1) {
    return "Just now";
}

if (differenceMinutes < 60) {
    return differenceMinutes + "m ago";
}

var differenceHours =
    Math.floor(
        differenceMinutes / 60
    );

if (differenceHours < 24) {
    return differenceHours + "h ago";
}

var differenceDays =
    Math.floor(
        differenceHours / 24
    );

if (differenceDays === 1) {
    return "Yesterday";
}

if (differenceDays < 7) {
    return differenceDays + "d ago";
}

try {
    return eventDate.toLocaleDateString(
        "en-GB",
        {
            day: "numeric",
            month: "short"
        }
    );
} catch (error) {
    return eventDate.toDateString();
}
}

/*
Produce readable information for each event type.
*/

function getGitHubEventDetails(event) {
var repositoryName =
    getNestedValue(
        event,
        ["repo", "name"],
        "Unknown repository"
    );

var eventType =
    event.type || "";

var payload =
    event.payload || {};

var commits;
var commitCount;
var latestCommit;
var commitMessage;
var action;
var refType;
var title;

switch (eventType) {
    case "PushEvent":
        commits =
            payload.commits || [];

        commitCount =
            commits.length;

        latestCommit =
            commits[
                commits.length - 1
            ];

        commitMessage =
            latestCommit &&
            latestCommit.message
                ? latestCommit.message
                    .split("\n")[0]
                : "";

        if (!commitMessage) {
            commitMessage =
                "Pushed " +
                commitCount +
                " commit" +
                (
                    commitCount === 1
                        ? ""
                        : "s"
                );
        }

        return {
            icon: "fa-code-commit",

            title: commitMessage,

            description:
                repositoryName +
                " · " +
                commitCount +
                " commit" +
                (
                    commitCount === 1
                        ? ""
                        : "s"
                )
        };

    case "CreateEvent":
        refType =
            payload.ref_type ||
            "item";

        return {
            icon: "fa-code-branch",

            title:
                refType === "repository"
                    ? "Created a repository"
                    : "Created " + refType,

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
            icon: "fa-code-pull-request",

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
                action +
                " issue",

            description:
                title
        };

    case "IssueCommentEvent":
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
            icon: "fa-comment",

            title:
                "Commented on an issue",

            description:
                title
        };

    case "WatchEvent":
        return {
            icon: "fa-star",

            title:
                "Starred a repository",

            description:
                repositoryName
        };

    case "ForkEvent":
        return {
            icon: "fa-code-fork",

            title:
                "Forked a repository",

            description:
                repositoryName
        };

    case "DeleteEvent":
        refType =
            payload.ref_type ||
            "item";

        return {
            icon: "fa-trash",

            title:
                "Deleted " +
                refType,

            description:
                repositoryName
        };

    case "ReleaseEvent":
        action =
            payload.action ||
            "Updated";

        title =
            getNestedValue(
                payload,
                [
                    "release",
                    "name"
                ],
                repositoryName
            );

        return {
            icon: "fa-tag",

            title:
                action +
                " a release",

            description:
                title
        };

    case "PublicEvent":
        return {
            icon: "fa-globe",

            title:
                "Made a repository public",

            description:
                repositoryName
        };

    default:
        title =
            eventType
                .replace(
                    "Event",
                    ""
                )
                .replace(
                    /([A-Z])/g,
                    " $1"
                )
                .replace(
                    /^\s+|\s+$/g,
                    ""
                );

        if (!title) {
            title =
                "GitHub activity";
        }

        return {
            icon: "fa-circle-dot",

            title: title,

            description:
                repositoryName
        };
}
}

/*
Render recent public activity.
*/

function renderGitHubActivity(events) {
if (!githubActivity) {
    return;
}

githubActivity.innerHTML = "";

var visibleEvents =
    events.slice(0, 3);

if (visibleEvents.length === 0) {
    githubActivity.innerHTML =
        "<li>" +
            '<span class="activity-dot"></span>' + "<div>" +
            "<p>No recent public activity</p>" +
            "<small>" +
                "New public GitHub events will appear here" +
            "</small>" +
        "</div>" +
    "</li>";

return;
}

var index;

for (
index = 0;
index < visibleEvents.length;
index += 1
) {
var event =
    visibleEvents[index];

var details =
    getGitHubEventDetails(event);

var listItem =
    document.createElement("li");

listItem.innerHTML =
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
                formatGitHubTime(
                    event.created_at
                )
            ) +
        "</small>" +
    "</div>";

githubActivity.appendChild(
    listItem
);
}
}

/*
Show an error inside the GitHub card.
*/

function showGitHubError(error) {
console.error(error);

if (githubRepositories) {
githubRepositories.textContent =
    "--";
}

if (githubPushes) {
githubPushes.textContent =
    "--";
}

if (githubFollowers) {
githubFollowers.textContent =
    "--";
}

if (githubActivity) {
githubActivity.innerHTML =
    "<li>" +
        '<span class="activity-icon activity-icon--error">' +
            '<i class="fa-solid fa-triangle-exclamation"></i>' +
        "</span>" +

        "<div>" +
            "<p>GitHub data unavailable</p>" +
            "<small>" +
                "Check the internet connection" +
            "</small>" +
        "</div>" +
    "</li>";
}
}

/*
Update the GitHub dashboard after all requests finish.
*/

function renderGitHubData(
profile,
repositories,
events
) {
var pushCount = 0;
var index;

for (
index = 0;
index < events.length;
index += 1
) {
if (
    events[index].type ===
    "PushEvent"
) {
    pushCount += 1;
}
}

if (githubRepositories) {
githubRepositories.textContent =
    typeof profile.public_repos !==
    "undefined"
        ? profile.public_repos
        : repositories.length;
}

if (githubPushes) {
githubPushes.textContent =
    pushCount;
}

if (githubFollowers) {
githubFollowers.textContent =
    typeof profile.followers !==
    "undefined"
        ? profile.followers
        : "--";
}

if (githubProfileLink) {
githubProfileLink.textContent =
    "@" +
    (
        profile.login ||
        GITHUB_USERNAME
    );

githubProfileLink.href =
    profile.html_url ||
    (
        "https://github.com/" +
        encodeURIComponent(
            GITHUB_USERNAME
        )
    );
}

renderGitHubActivity(events);
}

/*
Load the profile, repositories and public events.

The requests run one after another for maximum
compatibility with older browsers.
*/

function loadGitHub() {
var encodedUsername =
encodeURIComponent(
    GITHUB_USERNAME
);

requestGitHubJSON(
"/users/" +
encodedUsername,

function (profile) {
    requestGitHubJSON(
        "/users/" +
        encodedUsername +
        "/repos" +
        "?per_page=100" +
        "&sort=updated" +
        "&type=owner",

        function (repositories) {
            requestGitHubJSON(
                "/users/" +
                encodedUsername +
                "/events/public" +
                "?per_page=10",

                function (events) {
                    renderGitHubData(
                        profile,
                        repositories,
                        events
                    );
                },

                showGitHubError
            );
        },

        showGitHubError
    );
},

showGitHubError
);
}

/*
Start GitHub dashboard.
*/

loadGitHub();

/*
Refresh GitHub every 15 minutes.
*/

window.setInterval(
loadGitHub,
15 * 60 * 1000
);

/*
Dashboard Raspberry Pi system status
*/

var dashboardPiIp =
document.getElementById(
"dashboard-pi-ip"
);

var dashboardPiModel =
document.getElementById(
"dashboard-pi-model"
);

var dashboardQuickCpu =
document.getElementById(
"dashboard-quick-cpu"
);

var dashboardQuickRam =
document.getElementById(
"dashboard-quick-ram"
);

var dashboardQuickTemperature =
document.getElementById(
"dashboard-quick-temperature"
);

var dashboardQuickUptime =
document.getElementById(
"dashboard-quick-uptime"
);

var dashboardSystemHealth =
document.getElementById(
"dashboard-system-health"
);

var dashboardSystemCpu =
document.getElementById(
"dashboard-system-cpu"
);

var dashboardCpuProgress =
document.getElementById(
"dashboard-cpu-progress"
);

var dashboardSystemRam =
document.getElementById(
"dashboard-system-ram"
);

var dashboardRamProgress =
document.getElementById(
"dashboard-ram-progress"
);

var dashboardSystemTemperature =
document.getElementById(
"dashboard-system-temperature"
);

var dashboardSystemUptime =
document.getElementById(
"dashboard-system-uptime"
);

var dashboardSystemDisk =
    document.getElementById(
        "dashboard-system-disk"
    );

var dashboardSystemDiskDetails =
    document.getElementById(
        "dashboard-system-disk-details"
    );

var dashboardNetworkDownload =
    document.getElementById(
        "dashboard-network-download"
    );

var dashboardNetworkUpload =
    document.getElementById(
        "dashboard-network-upload"
    );

/*
Use the same computer name as the page.

Mac development:
http://127.0.0.1:5500
API:
http://127.0.0.1:3000

Raspberry Pi:
http://raspberrypi.local
API:
http://raspberrypi.local:3000
*/

function getPiHubApiBase() {
var hostname =
window.location.hostname;

if (
!hostname ||
hostname === "localhost"
) {
hostname = "127.0.0.1";
}

return (
window.location.protocol +
"//" +
hostname +
":3000"
);
}

function clampDashboardPercentage(value) {
value =
Number(value);

if (!isFinite(value)) {
return 0;
}

return Math.max(
0,
Math.min(
    100,
    value
)
);
}

function formatDashboardPercentage(value) {
return (
Math.round(
    clampDashboardPercentage(
        value
    )
) +
"%"
);
}

function formatDashboardGigabytes(bytes) {
var gigabytes =
Number(bytes || 0) /
(
    1024 *
    1024 *
    1024
);

if (!isFinite(gigabytes)) {
return "--";
}

return (
gigabytes.toFixed(1) +
" GB"
);
}

function formatDashboardUptime(
seconds,
compact
) {
var totalMinutes =
Math.floor(
    Number(seconds || 0) /
    60
);

var days =
Math.floor(
    totalMinutes /
    1440
);

var hours =
Math.floor(
    (
        totalMinutes %
        1440
    ) /
    60
);

var minutes =
totalMinutes %
60;

if (compact) {
if (days > 0) {
    return (
        days +
        "d " +
        hours +
        "h"
    );
}

return (
    hours +
    "h " +
    minutes +
    "m"
);
}

return (
days +
"d " +
hours +
"h " +
minutes +
"m"
);
}

function formatDashboardTemperature(
temperature
) {
if (
temperature === null ||
typeof temperature ===
    "undefined" ||
!isFinite(
    Number(temperature)
)
) {
return "--°C";
}

return (
Math.round(
    Number(temperature)
) +
"°C"
);
}

function setDashboardSystemOnline(
online
) {
if (!dashboardSystemHealth) {
return;
}

if (online) {
dashboardSystemHealth.innerHTML =
    '<span class="status-dot"></span>' +
    "Healthy";

dashboardSystemHealth.className =
    "health-status";

return;
}

dashboardSystemHealth.innerHTML =
'<span class="status-dot status-dot--offline"></span>' +
"Offline";

dashboardSystemHealth.className =
"health-status health-status--offline";
}

function formatDashboardStorage(bytes) {
    var value =
        Number(bytes);

    if (!isFinite(value) || value < 0) {
        return "--";
    }

    var gigabytes =
        value /
        (
            1024 *
            1024 *
            1024
        );

    if (gigabytes >= 100) {
        return (
            Math.round(gigabytes) +
            " GB"
        );
    }

    return (
        gigabytes.toFixed(1) +
        " GB"
    );
}

function formatDashboardNetworkRate(
    bytesPerSecond
) {
    var value =
        Number(bytesPerSecond);

    if (!isFinite(value) || value < 0) {
        return "--";
    }

    var megabytesPerSecond =
        value /
        (
            1024 *
            1024
        );

    if (megabytesPerSecond >= 0.1) {
        return (
            megabytesPerSecond.toFixed(1) +
            " MB/s"
        );
    }

    var kilobytesPerSecond =
        value /
        1024;

    return (
        Math.round(kilobytesPerSecond) +
        " KB/s"
    );
}

function renderDashboardSystemStatus(
data
) {
var memory =
data.memory || {};

var disk =
    data.disk || {};

var network =
    data.network || {};

var cpuPercentage =
clampDashboardPercentage(
    data.cpuUsage
);var ramPercentage =
clampDashboardPercentage(
    memory.percentage
);

var temperature =
formatDashboardTemperature(
    data.cpuTemperature
);

var fullUptime =
formatDashboardUptime(
    data.uptime,
    false
);

var compactUptime =
formatDashboardUptime(
    data.uptime,
    true
);

if (dashboardPiIp) {
dashboardPiIp.textContent =
    data.ipAddress ||
    "Unavailable";
}

if (dashboardPiModel) {
dashboardPiModel.textContent =
    data.model ||
    data.hostname ||
    "Raspberry Pi";
}

if (dashboardQuickCpu) {
dashboardQuickCpu.textContent =
    formatDashboardPercentage(
        cpuPercentage
    );
}

if (dashboardQuickRam) {
dashboardQuickRam.textContent =
    formatDashboardPercentage(
        ramPercentage
    );
}

if (dashboardQuickTemperature) {
dashboardQuickTemperature.textContent =
    temperature;
}

if (dashboardQuickUptime) {
dashboardQuickUptime.textContent =
    compactUptime;
}

if (dashboardSystemCpu) {
dashboardSystemCpu.textContent =
    formatDashboardPercentage(
        cpuPercentage
    );
}

if (dashboardCpuProgress) {
dashboardCpuProgress.style.width =
    cpuPercentage +
    "%";
}

if (dashboardSystemRam) {
dashboardSystemRam.textContent =
    formatDashboardPercentage(
        ramPercentage
    ) +
    " · " +
    formatDashboardGigabytes(
        memory.usedBytes
    ) +
    " / " +
    formatDashboardGigabytes(
        memory.totalBytes
    );
}

if (dashboardRamProgress) {
dashboardRamProgress.style.width =
    ramPercentage +
    "%";
}

if (
dashboardSystemTemperature
) {
dashboardSystemTemperature
    .textContent =
    temperature;
}

if (dashboardSystemUptime) {
dashboardSystemUptime.textContent =
    fullUptime;
}

if (dashboardSystemDisk) {
    dashboardSystemDisk.textContent =
        formatDashboardPercentage(
            disk.percentage
        );
}

if (dashboardSystemDiskDetails) {
    if (
        isFinite(
            Number(disk.usedBytes)
        ) &&
        isFinite(
            Number(disk.totalBytes)
        )
    ) {
        dashboardSystemDiskDetails.textContent =
            formatDashboardStorage(
                disk.usedBytes
            ) +
            " / " +
            formatDashboardStorage(
                disk.totalBytes
            );
    } else {
        dashboardSystemDiskDetails.textContent =
            "Storage unavailable";
    }
}

if (dashboardNetworkDownload) {
    dashboardNetworkDownload.textContent =
        formatDashboardNetworkRate(
            network.downloadBytesPerSecond
        );
}

if (dashboardNetworkUpload) {
    dashboardNetworkUpload.textContent =
        formatDashboardNetworkRate(
            network.uploadBytesPerSecond
        );
}

setDashboardSystemOnline(true);
}

function showDashboardSystemError(
error
) {
console.error(
"Could not load system status:",
error
);

setDashboardSystemOnline(false);

if (dashboardPiIp) {
dashboardPiIp.textContent =
    "Server unavailable";
}
}

function loadDashboardSystemStatus() {
requestJSON(
getPiHubApiBase() +
"/api/raspberry-pi/stats",

renderDashboardSystemStatus,

showDashboardSystemError
);
}

/*
Load immediately and refresh every ten seconds.
*/

loadDashboardSystemStatus();

window.setInterval(
loadDashboardSystemStatus,
10000
);


/*
==========================================
Spotify dashboard mini-player
==========================================
*/

var spotifyStatus =
document.getElementById(
"spotify-status"
);

var spotifyArtwork =
document.getElementById(
"spotify-artwork"
);

var spotifyArtworkPlaceholder =
document.getElementById(
"spotify-artwork-placeholder"
);

var spotifyTrackLink =
document.getElementById(
"spotify-track-link"
);

var spotifyTrackName =
document.getElementById(
"spotify-track-name"
);

var spotifyArtist =
document.getElementById(
"spotify-artist"
);

var spotifyProgressValue =
document.getElementById(
"spotify-progress-value"
);

var spotifyProgressTime =
document.getElementById(
"spotify-progress-time"
);

var spotifyDurationTime =
document.getElementById(
"spotify-duration-time"
);

var spotifyPreviousButton =
document.getElementById(
"spotify-previous"
);

var spotifyPlayPauseButton =
document.getElementById(
"spotify-play-pause"
);

var spotifyNextButton =
document.getElementById(
"spotify-next"
);

var spotifyVolume =
document.getElementById(
"spotify-volume"
);

var spotifyConnectButton =
document.getElementById(
"spotify-connect"
);

var spotifyMessage =
document.getElementById(
"spotify-message"
);

var spotifyPlaybackState = {
connected: false,
active: false,
isPlaying: false,
progressMs: 0,
durationMs: 0,
lastUpdatedAt: 0
};

var spotifyRequestInProgress =
false;

var spotifyVolumeTimer =
null;

function requestSpotifyJSON(
method,
endpoint,
body,
success,
failure
) {
var request =
new XMLHttpRequest();

request.open(
method,
getPiHubApiBase() +
endpoint,
true
);

if (
body !== null &&
typeof body !==
    "undefined"
) {
request.setRequestHeader(
    "Content-Type",
    "application/json"
);
}

request.onreadystatechange =
function () {
    if (
        request.readyState !== 4
    ) {
        return;
    }

    var data = null;

    if (request.responseText) {
        try {
            data =
                JSON.parse(
                    request.responseText
                );
        } catch (error) {
            failure(error);
            return;
        }
    }

    if (
        request.status >= 200 &&
        request.status < 300
    ) {
        success(data);
        return;
    }

    failure(
        new Error(
            data &&
            data.error
                ? data.error
                : (
                    "Spotify request failed with status " +
                    request.status
                )
        )
    );
};

request.onerror =
function () {
    failure(
        new Error(
            "Spotify network request failed."
        )
    );
};

request.send(
body !== null &&
typeof body !==
    "undefined"
    ? JSON.stringify(body)
    : null
);
}

function formatSpotifyTime(
milliseconds
) {
var totalSeconds =
Math.max(
    0,
    Math.floor(
        Number(
            milliseconds ||
            0
        ) /
        1000
    )
);

var minutes =
Math.floor(
    totalSeconds /
    60
);

var seconds =
totalSeconds %
60;

return (
minutes +
":" +
padNumber(seconds)
);
}

function setSpotifyControlsEnabled(
enabled
) {
if (spotifyPreviousButton) {
spotifyPreviousButton.disabled =
    !enabled;
}

if (spotifyPlayPauseButton) {
spotifyPlayPauseButton.disabled =
    !enabled;
}

if (spotifyNextButton) {
spotifyNextButton.disabled =
    !enabled;
}

if (spotifyVolume) {
spotifyVolume.disabled =
    !enabled;
}
}

function setSpotifyStatus(
text,
className
) {
if (!spotifyStatus) {
return;
}

spotifyStatus.textContent =
text;

spotifyStatus.className =
"spotify-status" +
(
    className
        ? " " + className
        : ""
);
}

function renderSpotifyProgress() {
var progress =
spotifyPlaybackState.progressMs;

if (
spotifyPlaybackState.isPlaying &&
spotifyPlaybackState.lastUpdatedAt
) {
progress +=
    Date.now() -
    spotifyPlaybackState.lastUpdatedAt;
}

progress =
Math.min(
    progress,
    spotifyPlaybackState.durationMs
);

var percentage =
spotifyPlaybackState.durationMs > 0
    ? (
        progress /
        spotifyPlaybackState.durationMs
    ) *
    100
    : 0;

if (spotifyProgressValue) {
spotifyProgressValue.style.width =
    Math.max(
        0,
        Math.min(
            100,
            percentage
        )
    ) +
    "%";
}

if (spotifyProgressTime) {
spotifyProgressTime.textContent =
    formatSpotifyTime(
        progress
    );
}

if (spotifyDurationTime) {
spotifyDurationTime.textContent =
    formatSpotifyTime(
        spotifyPlaybackState
            .durationMs
    );
}
}

function renderSpotifyDisconnected(
configured
) {
spotifyPlaybackState.connected =
false;

spotifyPlaybackState.active =
false;

spotifyPlaybackState.isPlaying =
false;

spotifyPlaybackState.progressMs =
0;

spotifyPlaybackState.durationMs =
0;

if (spotifyTrackName) {
spotifyTrackName.textContent =
    configured
        ? "Connect Spotify"
        : "Spotify not configured";
}

if (spotifyArtist) {
spotifyArtist.textContent =
    configured
        ? "Authorise PiHub to control playback"
        : "Add Spotify credentials to the server";
}

if (spotifyTrackLink) {
spotifyTrackLink.href =            "#";

spotifyTrackLink.tabIndex =
    -1;
}

if (spotifyArtwork) {
spotifyArtwork.hidden =
    true;

spotifyArtwork.removeAttribute(
    "src"
);
}

if (spotifyArtworkPlaceholder) {
spotifyArtworkPlaceholder.hidden =
    false;
}

if (spotifyConnectButton) {
spotifyConnectButton.hidden =
    !configured;
}

if (spotifyMessage) {
spotifyMessage.textContent =
    configured
        ? "Connection opens Spotify authorisation."
        : "Check SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.";
}

setSpotifyControlsEnabled(false);

setSpotifyStatus(
configured
    ? "Not connected"
    : "Not configured",
configured
    ? ""
    : "spotify-status--error"
);

renderSpotifyProgress();
}

function renderSpotifyInactive() {
spotifyPlaybackState.active =
false;

spotifyPlaybackState.isPlaying =
false;

spotifyPlaybackState.progressMs =
0;

spotifyPlaybackState.durationMs =
0;

spotifyPlaybackState.lastUpdatedAt =
Date.now();

if (spotifyTrackName) {
spotifyTrackName.textContent =
    "No active playback";
}

if (spotifyArtist) {
spotifyArtist.textContent =
    "Start a song on a Spotify device";
}

if (spotifyTrackLink) {
spotifyTrackLink.href =
    "#";

spotifyTrackLink.tabIndex =
    -1;
}

if (spotifyArtwork) {
spotifyArtwork.hidden =
    true;

spotifyArtwork.removeAttribute(
    "src"
);
}

if (spotifyArtworkPlaceholder) {
spotifyArtworkPlaceholder.hidden =
    false;
}

if (spotifyConnectButton) {
spotifyConnectButton.hidden =
    true;
}

if (spotifyMessage) {
spotifyMessage.textContent =
    "Spotify is connected and waiting for a device.";
}

setSpotifyControlsEnabled(false);

setSpotifyStatus(
"Connected",
"spotify-status--connected"
);

renderSpotifyProgress();
}

function renderSpotifyPlayback(
data
) {
var track =
data.track || {};

var device =
data.device || {};

spotifyPlaybackState.connected =
true;

spotifyPlaybackState.active =
true;

spotifyPlaybackState.isPlaying =
Boolean(
    data.isPlaying
);

spotifyPlaybackState.progressMs =
Number(
    data.progressMs ||
    0
);

spotifyPlaybackState.durationMs =
Number(
    data.durationMs ||
    0
);

spotifyPlaybackState.lastUpdatedAt =
Date.now();

if (spotifyTrackName) {
spotifyTrackName.textContent =
    track.name ||
    "Unknown track";
}

if (spotifyArtist) {
spotifyArtist.textContent =
    track.artists ||
    "Unknown artist";
}

if (spotifyTrackLink) {
spotifyTrackLink.href =
    track.spotifyUrl ||
    "#";

spotifyTrackLink.tabIndex =
    track.spotifyUrl
        ? 0
        : -1;
}

if (
spotifyArtwork &&
track.artwork
) {
spotifyArtwork.src =
    track.artwork;

spotifyArtwork.alt =
    (
        track.name ||
        "Current track"
    ) +
    " album artwork";

spotifyArtwork.hidden =
    false;
} else if (spotifyArtwork) {
spotifyArtwork.hidden =
    true;
}

if (spotifyArtworkPlaceholder) {
spotifyArtworkPlaceholder.hidden =
    Boolean(
        track.artwork
    );
}

if (spotifyPlayPauseButton) {
spotifyPlayPauseButton.innerHTML =
    data.isPlaying
        ? '<i class="fa-solid fa-pause"></i>'
        : '<i class="fa-solid fa-play"></i>';

spotifyPlayPauseButton.setAttribute(
    "aria-label",
    data.isPlaying
        ? "Pause"
        : "Play"
);
}

if (
spotifyVolume &&
typeof device.volume !==
    "undefined" &&
device.volume !== null
) {
spotifyVolume.value =
    Math.round(
        Number(
            device.volume
        )
    );
}

if (spotifyConnectButton) {
spotifyConnectButton.hidden =
    true;
}

if (spotifyMessage) {
spotifyMessage.textContent =
    device.name
        ? "Playing on " +
            device.name
        : "Spotify playback active";
}

setSpotifyControlsEnabled(true);

if (
spotifyVolume &&
device.supportsVolume === false
) {
spotifyVolume.disabled =
    true;
}

setSpotifyStatus(
data.isPlaying
    ? "Now playing"
    : "Paused",
"spotify-status--connected"
);

renderSpotifyProgress();
}

function loadSpotifyPlayback() {
if (
!spotifyStatus ||
spotifyRequestInProgress
) {
return;
}

spotifyRequestInProgress =
true;

requestSpotifyJSON(
"GET",
"/api/spotify/status",
null,

function (statusData) {
    if (
        !statusData ||
        !statusData.configured ||
        !statusData.connected
    ) {
        spotifyRequestInProgress =
            false;

        renderSpotifyDisconnected(
            Boolean(
                statusData &&
                statusData.configured
            )
        );

        return;
    }

    requestSpotifyJSON(
        "GET",
        "/api/spotify/playback",
        null,

        function (playbackData) {
            spotifyRequestInProgress =
                false;

            if (
                !playbackData ||
                !playbackData.active
            ) {
                renderSpotifyInactive();
                return;
            }

            renderSpotifyPlayback(
                playbackData
            );
        },

        function (error) {
            spotifyRequestInProgress =
                false;

            console.error(
                "Could not load Spotify playback:",
                error
            );

            setSpotifyStatus(
                "Unavailable",
                "spotify-status--error"
            );

            if (spotifyMessage) {
                spotifyMessage.textContent =
                    error.message;
            }
        }
    );
},

function (error) {
    spotifyRequestInProgress =
        false;

    console.error(
        "Could not load Spotify status:",
        error
    );

    setSpotifyStatus(
        "Offline",
        "spotify-status--error"
    );

    if (spotifyMessage) {
        spotifyMessage.textContent =
            "PiHub server is unavailable.";
    }

    setSpotifyControlsEnabled(
        false
    );
}
);
}

function sendSpotifyControl(
method,
endpoint,
body
) {
setSpotifyControlsEnabled(
false
);

requestSpotifyJSON(
method,
endpoint,
body,

function () {
    window.setTimeout(
        loadSpotifyPlayback,
        300
    );
},

function (error) {
    console.error(
        "Spotify control failed:",
        error
    );

    if (spotifyMessage) {
        spotifyMessage.textContent =
            error.message;
    }

    setSpotifyStatus(
        "Control failed",
        "spotify-status--error"
    );

    window.setTimeout(
        loadSpotifyPlayback,
        1200
    );
}
);
}

if (spotifyConnectButton) {
spotifyConnectButton.onclick =
function () {
    window.location.href =
        getPiHubApiBase() +
        "/api/spotify/login";
};
}

if (spotifyPlayPauseButton) {
spotifyPlayPauseButton.onclick =
function () {
    sendSpotifyControl(
        "PUT",
        spotifyPlaybackState
            .isPlaying
            ? "/api/spotify/pause"
            : "/api/spotify/play",
        null
    );
};
}

if (spotifyPreviousButton) {
spotifyPreviousButton.onclick =
function () {
    sendSpotifyControl(
        "POST",
        "/api/spotify/previous",
        null
    );
};
}

if (spotifyNextButton) {
spotifyNextButton.onclick =
function () {
    sendSpotifyControl(
        "POST",
        "/api/spotify/next",
        null
    );
};
}

if (spotifyVolume) {
spotifyVolume.oninput =
function () {
    if (spotifyVolumeTimer) {
        window.clearTimeout(
            spotifyVolumeTimer
        );
    }

    spotifyVolumeTimer =
        window.setTimeout(
            function () {
                sendSpotifyControl(
                    "PUT",
                    "/api/spotify/volume",
                    {
                        volume:
                            Number(
                                spotifyVolume.value
                            )
                    }
                );
            },
            180
        );
};
}

if (spotifyStatus) {
loadSpotifyPlayback();

window.setInterval(
loadSpotifyPlayback,
2500
);

window.setInterval(
renderSpotifyProgress,
500
);
}

/*
    Dashboard GitHub and calendar summaries
*/

var githubYear =
    document.getElementById(
        "github-year"
    );

var githubContributions =
    document.getElementById(
        "github-contributions"
    );

var githubCommits =
    document.getElementById(
        "github-commits"
    );

var githubPullRequests =
    document.getElementById(
        "github-pull-requests"
    );

var githubIssues =
    document.getElementById(
        "github-issues"
    );

function renderGitHubContributionSummary(data) {
    if (githubYear) {
        githubYear.textContent =
            data.year ||
            new Date().getFullYear();
    }

    if (githubContributions) {
        githubContributions.textContent =
            typeof data.contributions !== "undefined"
                ? data.contributions
                : "--";
    }

    if (githubCommits) {
        githubCommits.textContent =
            typeof data.commits !== "undefined"
                ? data.commits
                : "--";
    }

    if (githubPullRequests) {
        githubPullRequests.textContent =
            typeof data.pullRequests !== "undefined"
                ? data.pullRequests
                : "--";
    }

    if (githubIssues) {
        githubIssues.textContent =
            typeof data.issues !== "undefined"
                ? data.issues
                : "--";
    }
}

function loadGitHubContributionSummary() {
    if (!githubContributions) {
        return;
    }

    requestJSON(
        getPiHubApiBase() +
        "/api/github/contributions",

        renderGitHubContributionSummary,

        function (error) {
            console.error(
                "Could not load GitHub contributions:",
                error
            );
        }
    );
}

var calendarSummaryDay =
    document.getElementById(
        "calendar-summary-day"
    );

var calendarSummaryWeekday =
    document.getElementById(
        "calendar-summary-weekday"
    );

var calendarSummaryMonth =
    document.getElementById(
        "calendar-summary-month"
    );

var calendarSummaryCount =
    document.getElementById(
        "calendar-summary-count"
    );

var calendarSummaryNext =
    document.getElementById(
        "calendar-summary-next"
    );

function updateCalendarSummaryDate() {
    var now = new Date();

    if (calendarSummaryDay) {
        calendarSummaryDay.textContent =
            now.getDate();
    }

    if (calendarSummaryWeekday) {
        calendarSummaryWeekday.textContent =
            now.toLocaleDateString(
                "en-GB",
                {
                    weekday: "long"
                }
            );
    }

    if (calendarSummaryMonth) {
        calendarSummaryMonth.textContent =
            now.toLocaleDateString(
                "en-GB",
                {
                    month: "long",
                    year: "numeric"
                }
            );
    }
}

function updateCalendarSummaryFromPage() {
    var taskList =
        document.getElementById(
            "calendar-task-list"
        );

    if (!taskList) {
        return;
    }

    var tasks =
        taskList.querySelectorAll(
            ".calendar-task, .event"
        );

    if (calendarSummaryCount) {
        calendarSummaryCount.textContent =
            tasks.length;
    }

    if (calendarSummaryNext) {
        var nextTime =
            taskList.querySelector(
                ".calendar-task__details, .event small"
            );

        calendarSummaryNext.textContent =
            nextTime
                ? nextTime.textContent
                : "None";
    }
}

function watchCalendarSummary() {
    var taskList =
        document.getElementById(
            "calendar-task-list"
        );

    if (!taskList) {
        return;
    }

    updateCalendarSummaryFromPage();

    if (
        typeof MutationObserver !==
        "undefined"
    ) {
        var observer =
            new MutationObserver(
                updateCalendarSummaryFromPage
            );

        observer.observe(
            taskList,
            {
                childList: true,
                subtree: true
            }
        );
    }
}

loadGitHubContributionSummary();

window.setInterval(
    loadGitHubContributionSummary,
    15 * 60 * 1000
);

updateCalendarSummaryDate();
watchCalendarSummary();
