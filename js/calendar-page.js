"use strict";

(function () {
    var CALENDAR_API =
        "http://localhost:3000/api/calendar/events";

    var currentDate = new Date();
    var currentView = "month";
    var currentEvents = [];

    var content =
        document.getElementById(
            "calendar-content"
        );

    var title =
        document.getElementById(
            "calendar-title"
        );

    var status =
        document.getElementById(
            "calendar-status"
        );

    var previousButton =
        document.getElementById(
            "calendar-previous"
        );

    var nextButton =
        document.getElementById(
            "calendar-next"
        );

    var todayButton =
        document.getElementById(
            "calendar-today"
        );

    var viewButtons =
        document.querySelectorAll(
            "[data-calendar-view]"
        );

    function padNumber(value) {
        return Number(value) < 10
            ? "0" + value
            : String(value);
    }

    function toDateKey(date) {
        return (
            date.getFullYear() +
            "-" +
            padNumber(
                date.getMonth() + 1
            ) +
            "-" +
            padNumber(
                date.getDate()
            )
        );
    }

    function cloneDate(date) {
        return new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate()
        );
    }

    function addDays(date, amount) {
        var result = cloneDate(date);
        result.setDate(
            result.getDate() + amount
        );
        return result;
    }

    function startOfWeek(date) {
        var result = cloneDate(date);
        var day = result.getDay();
        var difference =
            day === 0
                ? -6
                : 1 - day;

        result.setDate(
            result.getDate() + difference
        );

        return result;
    }

    function endOfWeek(date) {
        return addDays(
            startOfWeek(date),
            6
        );
    }

    function startOfMonthGrid(date) {
        return startOfWeek(
            new Date(
                date.getFullYear(),
                date.getMonth(),
                1
            )
        );
    }

    function endOfMonthGrid(date) {
        var lastDay =
            new Date(
                date.getFullYear(),
                date.getMonth() + 1,
                0
            );

        return endOfWeek(lastDay);
    }

    function escapeHTML(value) {
        var element =
            document.createElement("div");

        element.textContent =
            String(value || "");

        return element.innerHTML;
    }

    function formatTime(value) {
        var date = new Date(value);

        return (
            padNumber(date.getHours()) +
            ":" +
            padNumber(date.getMinutes())
        );
    }

    function formatEventTime(event) {
        if (event.allDay) {
            return "All day";
        }

        return (
            formatTime(event.start) +
            "–" +
            formatTime(event.end)
        );
    }

    function formatMonthYear(date) {
        try {
            return date.toLocaleDateString(
                "en-GB",
                {
                    month: "long",
                    year: "numeric"
                }
            );
        } catch (error) {
            return (
                date.getMonth() + 1 +
                "/" +
                date.getFullYear()
            );
        }
    }

    function formatLongDate(date) {
        try {
            return date.toLocaleDateString(
                "en-GB",
                {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );
        } catch (error) {
            return date.toDateString();
        }
    }

    function formatShortDate(date) {
        try {
            return date.toLocaleDateString(
                "en-GB",
                {
                    weekday: "short",
                    day: "numeric",
                    month: "short"
                }
            );
        } catch (error) {
            return date.toDateString();
        }
    }

    function requestJSON(
        url,
        success,
        failure
    ) {
        var request =
            new XMLHttpRequest();

        request.open("GET", url, true);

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
                        "Could not connect to the calendar server."
                    )
                );
            };

        request.send();
    }

    function getVisibleRange() {
        var rangeStart;
        var rangeEnd;

        if (currentView === "month") {
            rangeStart =
                startOfMonthGrid(
                    currentDate
                );

            rangeEnd =
                endOfMonthGrid(
                    currentDate
                );
        } else if (
            currentView === "week"
        ) {
            rangeStart =
                startOfWeek(
                    currentDate
                );

            rangeEnd =
                endOfWeek(
                    currentDate
                );
        } else if (
            currentView === "day"
        ) {
            rangeStart =
                cloneDate(
                    currentDate
                );

            rangeEnd =
                cloneDate(
                    currentDate
                );
        } else {
            rangeStart =
                cloneDate(
                    currentDate
                );

            rangeEnd =
                addDays(
                    currentDate,
                    30
                );
        }

        return {
            start: rangeStart,
            end: rangeEnd
        };
    }

    function getEventsForDate(date) {
        var dateKey =
            toDateKey(date);

        var results = [];
        var index;

        for (
            index = 0;
            index < currentEvents.length;
            index += 1
        ) {
            var event =
                currentEvents[index];

            var eventStart =
                new Date(event.start);

            var eventEnd =
                new Date(event.end);

            var dayStart =
                cloneDate(date);

            var dayEnd =
                addDays(dayStart, 1);

            if (
                eventStart < dayEnd &&
                eventEnd > dayStart
            ) {
                results.push(event);
            }
        }

        return results;
    }

    function createEventHTML(
        event,
        compact
    ) {
        var className =
            compact
                ? "calendar-event calendar-event--compact"
                : "calendar-event";

        var locationHTML = "";

        if (
            !compact &&
            event.location
        ) {
            locationHTML =
                '<p class="calendar-event__location">' +
                    '<i class="fa-solid fa-location-dot"></i>' +
                    " " +
                    escapeHTML(
                        event.location
                    ) +
                "</p>";
        }

        return (
            '<article class="' +
                className +
            '">' +

                '<div class="calendar-event__marker"></div>' +

                '<div class="calendar-event__body">' +
                    '<p class="calendar-event__time">' +
                        escapeHTML(
                            formatEventTime(
                                event
                            )
                        ) +
                    "</p>" +

                    '<h3 class="calendar-event__title">' +
                        escapeHTML(
                            event.title
                        ) +
                    "</h3>" +

                    locationHTML +
                "</div>" +
            "</article>"
        );
    }

    function renderMonth() {
        var gridStart =
            startOfMonthGrid(
                currentDate
            );

        var html =
            '<div class="calendar-month">' +

                '<div class="calendar-weekdays">' +
                    "<span>Mon</span>" +
                    "<span>Tue</span>" +
                    "<span>Wed</span>" +
                    "<span>Thu</span>" +
                    "<span>Fri</span>" +
                    "<span>Sat</span>" +
                    "<span>Sun</span>" +
                "</div>" +

                '<div class="calendar-month-grid">';

        var todayKey =
            toDateKey(new Date());

        var index;

        for (
            index = 0;
            index < 42;
            index += 1
        ) {
            var cellDate =
                addDays(
                    gridStart,
                    index
                );

            var events =
                getEventsForDate(
                    cellDate
                );

            var cellClass =
                "calendar-month-day";

            if (
                cellDate.getMonth() !==
                currentDate.getMonth()
            ) {
                cellClass +=
                    " calendar-month-day--outside";
            }

            if (
                toDateKey(cellDate) ===
                todayKey
            ) {
                cellClass +=
                    " calendar-month-day--today";
            }

            html +=
                '<button class="' +
                    cellClass +
                '" data-calendar-date="' +
                    toDateKey(cellDate) +
                '" type="button">' +

                    '<span class="calendar-month-day__number">' +
                        cellDate.getDate() +
                    "</span>" +

                    '<span class="calendar-month-day__events">';

            var eventIndex;
            var visibleCount =
                events.length > 3
                    ? 3
                    : events.length;

            for (
                eventIndex = 0;
                eventIndex < visibleCount;
                eventIndex += 1
            ) {
                html +=
                    '<span class="calendar-month-event">' +
                        '<span class="calendar-month-event__dot"></span>' +
                        '<span class="calendar-month-event__text">' +
                            escapeHTML(
                                events[eventIndex].title
                            ) +
                        "</span>" +
                    "</span>";
            }

            if (events.length > 3) {
                html +=
                    '<span class="calendar-month-more">' +
                        "+" +
                        (events.length - 3) +
                        " more" +
                    "</span>";
            }

            html +=
                    "</span>" +
                "</button>";
        }

        html +=
                "</div>" +
            "</div>";

        content.innerHTML = html;
    }

    function renderWeek() {
        var weekStart =
            startOfWeek(
                currentDate
            );

        var html =
            '<div class="calendar-week-view">';

        var index;

        for (
            index = 0;
            index < 7;
            index += 1
        ) {
            var date =
                addDays(
                    weekStart,
                    index
                );

            var events =
                getEventsForDate(date);

            html +=
                '<section class="calendar-week-day">' +
                    '<header class="calendar-week-day__header">' +
                        '<button data-calendar-date="' +
                            toDateKey(date) +
                        '" type="button">' +
                            escapeHTML(
                                formatShortDate(date)
                            ) +
                        "</button>" +
                    "</header>" +

                    '<div class="calendar-week-day__events">';

            if (!events.length) {
                html +=
                    '<p class="calendar-no-events">No events</p>';
            } else {
                var eventIndex;

                for (
                    eventIndex = 0;
                    eventIndex < events.length;
                    eventIndex += 1
                ) {
                    html +=
                        createEventHTML(
                            events[eventIndex],
                            true
                        );
                }
            }

            html +=
                    "</div>" +
                "</section>";
        }

        html += "</div>";

        content.innerHTML = html;
    }

    function renderDay() {
        var events =
            getEventsForDate(
                currentDate
            );

        var html =
            '<div class="calendar-day-view">' +
                '<header class="calendar-day-header">' +
                    "<h2>" +
                        escapeHTML(
                            formatLongDate(
                                currentDate
                            )
                        ) +
                    "</h2>" +
                "</header>" +

                '<div class="calendar-day-events">';

        if (!events.length) {
            html +=
                '<div class="calendar-empty-state">' +
                    '<i class="fa-regular fa-calendar-check"></i>' +
                    "<h2>Nothing scheduled</h2>" +
                    "<p>Your day is currently clear.</p>" +
                "</div>";
        } else {
            var index;

            for (
                index = 0;
                index < events.length;
                index += 1
            ) {
                html +=
                    createEventHTML(
                        events[index],
                        false
                    );
            }
        }

        html +=
                "</div>" +
            "</div>";

        content.innerHTML = html;
    }

    function renderAgenda() {
        var range =
            getVisibleRange();

        var html =
            '<div class="calendar-agenda">';

        var date =
            cloneDate(range.start);

        var hasAnyEvents = false;

        while (
            date <= range.end
        ) {
            var events =
                getEventsForDate(date);

            if (events.length) {
                hasAnyEvents = true;

                html +=
                    '<section class="calendar-agenda-day">' +
                        "<h2>" +
                            escapeHTML(
                                formatLongDate(date)
                            ) +
                        "</h2>" +
                        '<div class="calendar-agenda-day__events">';

                var index;

                for (
                    index = 0;
                    index < events.length;
                    index += 1
                ) {
                    html +=
                        createEventHTML(
                            events[index],
                            false
                        );
                }

                html +=
                        "</div>" +
                    "</section>";
            }

            date = addDays(date, 1);
        }

        if (!hasAnyEvents) {
            html +=
                '<div class="calendar-empty-state">' +
                    '<i class="fa-regular fa-calendar"></i>' +
                    "<h2>No upcoming events</h2>" +
                    "<p>No events were found in the next 30 days.</p>" +
                "</div>";
        }

        html += "</div>";

        content.innerHTML = html;
    }

    function updateTitle() {
        if (currentView === "month") {
            title.textContent =
                formatMonthYear(
                    currentDate
                );

            return;
        }

        if (currentView === "week") {
            var weekStart =
                startOfWeek(
                    currentDate
                );

            var weekEnd =
                endOfWeek(
                    currentDate
                );

            title.textContent =
                formatShortDate(weekStart) +
                " – " +
                formatShortDate(weekEnd);

            return;
        }

        if (currentView === "day") {
            title.textContent =
                formatLongDate(
                    currentDate
                );

            return;
        }

        title.textContent =
            "Upcoming events";
    }

    function renderCurrentView() {
        updateTitle();

        if (currentView === "month") {
            renderMonth();
        } else if (
            currentView === "week"
        ) {
            renderWeek();
        } else if (
            currentView === "day"
        ) {
            renderDay();
        } else {
            renderAgenda();
        }
    }

    function loadCalendar() {
        var range =
            getVisibleRange();

        status.textContent =
            "Loading calendar…";

        requestJSON(
            CALENDAR_API +
                "?start=" +
                encodeURIComponent(
                    toDateKey(
                        range.start
                    )
                ) +
                "&end=" +
                encodeURIComponent(
                    toDateKey(
                        range.end
                    )
                ),

            function (data) {
                currentEvents =
                    data.events || [];

                status.textContent = "";

                renderCurrentView();
            },

            function (error) {
                console.error(error);

                status.textContent =
                    "Could not load Google Calendar.";

                content.innerHTML =
                    '<div class="calendar-empty-state">' +
                        '<i class="fa-solid fa-triangle-exclamation"></i>' +
                        "<h2>Calendar unavailable</h2>" +
                        "<p>Check that the PiHub server is running.</p>" +
                    "</div>";
            }
        );
    }

    function moveCurrentPeriod(
        direction
    ) {
        if (currentView === "month") {
            currentDate.setMonth(
                currentDate.getMonth() +
                direction
            );
        } else if (
            currentView === "week"
        ) {
            currentDate.setDate(
                currentDate.getDate() +
                7 * direction
            );
        } else if (
            currentView === "day"
        ) {
            currentDate.setDate(
                currentDate.getDate() +
                direction
            );
        } else {
            currentDate.setDate(
                currentDate.getDate() +
                30 * direction
            );
        }

        loadCalendar();
    }

    previousButton.addEventListener(
        "click",
        function () {
            moveCurrentPeriod(-1);
        }
    );

    nextButton.addEventListener(
        "click",
        function () {
            moveCurrentPeriod(1);
        }
    );

    todayButton.addEventListener(
        "click",
        function () {
            currentDate = new Date();
            loadCalendar();
        }
    );

    var buttonIndex;

    for (
        buttonIndex = 0;
        buttonIndex < viewButtons.length;
        buttonIndex += 1
    ) {
        viewButtons[
            buttonIndex
        ].addEventListener(
            "click",
            function () {
                var index;

                for (
                    index = 0;
                    index < viewButtons.length;
                    index += 1
                ) {
                    viewButtons[
                        index
                    ].classList.remove(
                        "calendar-view-button--active"
                    );
                }

                this.classList.add(
                    "calendar-view-button--active"
                );

                currentView =
                    this.getAttribute(
                        "data-calendar-view"
                    );

                loadCalendar();
            }
        );
    }

    content.addEventListener(
        "click",
        function (event) {
            var target = event.target;

            while (
                target &&
                target !== content &&
                !target.getAttribute(
                    "data-calendar-date"
                )
            ) {
                target =
                    target.parentNode;
            }

            if (
                !target ||
                target === content
            ) {
                return;
            }

            var dateParts =
                target
                    .getAttribute(
                        "data-calendar-date"
                    )
                    .split("-");

            currentDate =
                new Date(
                    Number(dateParts[0]),
                    Number(dateParts[1]) - 1,
                    Number(dateParts[2])
                );

            currentView = "day";

            var index;

            for (
                index = 0;
                index < viewButtons.length;
                index += 1
            ) {
                var view =
                    viewButtons[
                        index
                    ].getAttribute(
                        "data-calendar-view"
                    );

                if (view === "day") {
                    viewButtons[
                        index
                    ].classList.add(
                        "calendar-view-button--active"
                    );
                } else {
                    viewButtons[
                        index
                    ].classList.remove(
                        "calendar-view-button--active"
                    );
                }
            }

            loadCalendar();
        }
    );

    loadCalendar();

    window.setInterval(
        loadCalendar,
        5 * 60 * 1000
    );
})();