"use strict";

(function () {
    var CALENDAR_API =
    "http://localhost:3000/api/calendar/today";

    var taskList =
        document.getElementById(
            "calendar-task-list"
        );

    var refreshButton =
        document.getElementById(
            "refresh-calendar-tasks"
        );

    function escapeHTML(value) {
        var element =
            document.createElement("div");

        element.textContent =
            String(value);

        return element.innerHTML;
    }

    function requestJSON(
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
                        "Calendar request failed with status " +
                        request.status
                    )
                );
            };

        request.onerror =
            function () {
                failure(
                    new Error(
                        "Could not connect to the Raspberry Pi."
                    )
                );
            };

        request.send();
    }

    function padNumber(value) {
        value = Number(value);

        return value < 10
            ? "0" + value
            : String(value);
    }

    function formatTime(dateText) {
        var date =
            new Date(dateText);

        return (
            padNumber(
                date.getHours()
            ) +
            ":" +
            padNumber(
                date.getMinutes()
            )
        );
    }

    function formatEventTime(event) {
        if (event.allDay) {
            return "All day";
        }

        return formatTime(
            event.start
        );
    }

    function isUpcoming(event) {
        if (event.allDay) {
            return true;
        }

        return (
            new Date(
                event.end
            ).getTime() >=
            new Date().getTime()
        );
    }

    function renderEvents(events) {
        if (!taskList) {
            return;
        }

        taskList.innerHTML = "";

        var visibleEvents = [];
        var index;

        for (
            index = 0;
            index < events.length;
            index += 1
        ) {
            if (
                isUpcoming(
                    events[index]
                )
            ) {
                visibleEvents.push(
                    events[index]
                );
            }
        }

        if (
            visibleEvents.length === 0
        ) {
            taskList.innerHTML =
                '<p class="calendar-task-message">' +
                "Nothing else scheduled today." +
                "</p>";

            return;
        }

        for (
            index = 0;
            index < visibleEvents.length;
            index += 1
        ) {
            var event =
                visibleEvents[index];

            var item =
                document.createElement(
                    "article"
                );

            item.className =
                "calendar-task";

            if (index === 0) {
                item.className +=
                    " calendar-task--next";
            }

            var details =
                formatEventTime(event);

            if (event.location) {
                details +=
                    " · " +
                    event.location;
            }

            item.innerHTML =
                '<span class="calendar-task__marker" ' +
                    'aria-hidden="true">' +
                "</span>" +

                '<div class="calendar-task__content">' +
                    '<h3 class="calendar-task__title">' +
                        escapeHTML(
                            event.title ||
                            "Untitled event"
                        ) +
                    "</h3>" +

                    '<p class="calendar-task__details">' +
                        escapeHTML(
                            details
                        ) +
                    "</p>" +
                "</div>";

            taskList.appendChild(
                item
            );
        }
    }

    function showError(error) {
        console.error(error);

        if (!taskList) {
            return;
        }

        taskList.innerHTML =
            '<p class="calendar-task-message ' +
            'calendar-task-message--error">' +
            "Could not connect to the calendar server." +
            "</p>";
    }

    function loadTodayEvents() {
        if (!taskList) {
            return;
        }

        taskList.innerHTML =
            '<p class="calendar-task-message">' +
            "Loading today’s events…" +
            "</p>";

        requestJSON(
            CALENDAR_API,

            function (data) {
                renderEvents(
                    data.events || []
                );
            },

            showError
        );
    }

    if (refreshButton) {
        refreshButton.addEventListener(
            "click",
            loadTodayEvents
        );
    }

    loadTodayEvents();

    window.setInterval(
        loadTodayEvents,
        5 * 60 * 1000
    );
})();