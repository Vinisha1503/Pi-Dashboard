"use strict";

require("dotenv").config();

var os = require("os");
var fs = require("fs");
var childProcess = require("child_process");
var express = require("express");
var cors = require("cors");
var https = require("https");
var ical = require("node-ical");
var crypto = require("crypto");
var session = require("express-session");

var app = express();

var PORT =
    Number(process.env.PORT) || 3000;

var PRIVATE_ICAL_URL =
    process.env.PRIVATE_ICAL_URL || "";

var GITHUB_TOKEN =
    process.env.GITHUB_TOKEN || "";

var GITHUB_USERNAME =
    process.env.GITHUB_USERNAME ||
    "Vinisha1503";

var SPOTIFY_CLIENT_ID =
    process.env.SPOTIFY_CLIENT_ID || "";

var SPOTIFY_CLIENT_SECRET =
    process.env.SPOTIFY_CLIENT_SECRET || "";

var SPOTIFY_REDIRECT_URI =
    process.env.SPOTIFY_REDIRECT_URI ||
    "http://127.0.0.1:3000/api/spotify/callback";

var DASHBOARD_REDIRECT_URI =
    process.env.DASHBOARD_REDIRECT_URI ||
    "http://127.0.0.1:5500/index.html";

var spotifyTokens = {
    accessToken: "",
    refreshToken: "",
    expiresAt: 0
};

var SPOTIFY_SCOPES = [
    "user-read-playback-state",
    "user-read-currently-playing",
    "user-modify-playback-state"
].join(" ");

app.use(
    cors({
        origin: true,
        methods: [
            "GET",
            "POST",
            "PUT",
            "OPTIONS"
        ],
        allowedHeaders: [
            "Content-Type"
        ]
    })
);

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true
    })
);

app.use(
    session({
        secret:
            process.env.SESSION_SECRET ||
            "pihub-local-session-secret",

        resave: false,
        saveUninitialized: false,

        cookie: {
            httpOnly: true,
            sameSite: "lax",

            maxAge:
                24 *
                60 *
                60 *
                1000
        }
    })
);

/*
    ==========================================
    Health
    ==========================================
*/

app.get(
    "/api/health",
    function (request, response) {
        response.json({
            status:
                "ok",

            calendarConfigured:
                Boolean(PRIVATE_ICAL_URL),

            githubConfigured:
                Boolean(GITHUB_TOKEN),

            spotifyConfigured:
                Boolean(
                    SPOTIFY_CLIENT_ID &&
                    SPOTIFY_CLIENT_SECRET &&
                    SPOTIFY_REDIRECT_URI
                ),

            spotifyConnected:
                Boolean(
                    spotifyTokens.accessToken ||
                    spotifyTokens.refreshToken
                ),

            username:
                GITHUB_USERNAME,

            time:
                new Date()
                    .toISOString()
        });
    }
);

/*
    ==========================================
    Calendar helpers
    ==========================================
*/

function startOfDay(date) {
    var result =
        new Date(date);

    result.setHours(
        0,
        0,
        0,
        0
    );

    return result;
}

function endOfDay(date) {
    var result =
        new Date(date);

    result.setHours(
        23,
        59,
        59,
        999
    );

    return result;
}

function parseDateParameter(
    value,
    useEndOfDay
) {
    var match;
    var year;
    var month;
    var day;
    var result;

    if (!value) {
        return null;
    }

    match =
        /^(\d{4})-(\d{2})-(\d{2})$/
            .exec(value);

    if (!match) {
        return null;
    }

    year =
        Number(match[1]);

    month =
        Number(match[2]);

    day =
        Number(match[3]);

    result =
        new Date(
            year,
            month - 1,
            day
        );

    if (
        result.getFullYear() !== year ||
        result.getMonth() !== month - 1 ||
        result.getDate() !== day
    ) {
        return null;
    }

    return useEndOfDay
        ? endOfDay(result)
        : startOfDay(result);
}

function eventOverlapsRange(
    eventStart,
    eventEnd,
    rangeStart,
    rangeEnd
) {
    return (
        eventStart <= rangeEnd &&
        eventEnd >= rangeStart
    );
}

function createEventResult(
    event,
    occurrenceStart,
    occurrenceEnd
) {
    var start =
        occurrenceStart ||
        new Date(event.start);

    var end =
        occurrenceEnd ||
        new Date(event.end);

    return {
        id:
            event.uid ||
            String(start.getTime()),

        title:
            event.summary ||
            "Untitled event",

        description:
            event.description ||
            "",

        location:
            event.location ||
            "",

        start:
            start.toISOString(),

        end:
            end.toISOString(),

        allDay:
            event.datetype === "date"
    };
}

function loadEventsForRange(
    rangeStart,
    rangeEnd,
    success,
    failure
) {
    if (!PRIVATE_ICAL_URL) {
        failure(
            new Error(
                "PRIVATE_ICAL_URL is not configured."
            )
        );

        return;
    }

    ical.async
        .fromURL(PRIVATE_ICAL_URL)
        .then(function (calendarData) {
            var events = [];
            var key;

            for (key in calendarData) {
                if (
                    !Object.prototype
                        .hasOwnProperty.call(
                            calendarData,
                            key
                        )
                ) {
                    continue;
                }

                var item =
                    calendarData[key];

                if (
                    !item ||
                    item.type !== "VEVENT" ||
                    !item.start ||
                    !item.end
                ) {
                    continue;
                }

                if (item.rrule) {
                    var duration =
                        new Date(
                            item.end
                        ).getTime() -
                        new Date(
                            item.start
                        ).getTime();

                    var recurrenceSearchStart =
                        new Date(
                            rangeStart.getTime() -
                            duration
                        );

                    var recurringDates =
                        item.rrule.between(
                            recurrenceSearchStart,
                            rangeEnd,
                            true
                        );

                    var index;

                    for (
                        index = 0;
                        index < recurringDates.length;
                        index += 1
                    ) {
                        var occurrenceStart =
                            new Date(
                                recurringDates[index]
                            );

                        var occurrenceEnd =
                            new Date(
                                occurrenceStart.getTime() +
                                duration
                            );

                        if (
                            eventOverlapsRange(
                                occurrenceStart,
                                occurrenceEnd,
                                rangeStart,
                                rangeEnd
                            )
                        ) {
                            events.push(
                                createEventResult(
                                    item,
                                    occurrenceStart,
                                    occurrenceEnd
                                )
                            );
                        }
                    }

                    continue;
                }

                var normalStart =
                    new Date(
                        item.start
                    );

                var normalEnd =
                    new Date(
                        item.end
                    );

                if (
                    eventOverlapsRange(
                        normalStart,
                        normalEnd,
                        rangeStart,
                        rangeEnd
                    )
                ) {
                    events.push(
                        createEventResult(
                            item
                        )
                    );
                }
            }

            events.sort(
                function (a, b) {
                    return (
                        new Date(
                            a.start
                        ).getTime() -
                        new Date(
                            b.start
                        ).getTime()
                    );
                }
            );

            success(events);
        })
        .catch(failure);
}

/*
    ==========================================
    Calendar routes
    ==========================================
*/

app.get(
    "/api/calendar/events",
    function (request, response) {
        var rangeStart =
            parseDateParameter(
                request.query.start,
                false
            );

        var rangeEnd =
            parseDateParameter(
                request.query.end,
                true
            );

        if (
            !rangeStart ||
            !rangeEnd
        ) {
            response
                .status(400)
                .json({
                    error:
                        "Use valid start and end dates in YYYY-MM-DD format."
                });

            return;
        }

        if (rangeEnd < rangeStart) {
            response
                .status(400)
                .json({
                    error:
                        "The end date must be after the start date."
                });

            return;
        }

        loadEventsForRange(
            rangeStart,
            rangeEnd,

            function (events) {
                response.json({
                    start:
                        request.query.start,

                    end:
                        request.query.end,

                    updatedAt:
                        new Date()
                            .toISOString(),

                    events:
                        events
                });
            },

            function (error) {
                console.error(
                    "Calendar loading failed:",
                    error
                );

                response
                    .status(500)
                    .json({
                        error:
                            "Could not load Google Calendar.",

                        detail:
                            error.message
                    });
            }
        );
    }
);

app.get(
    "/api/calendar/today",
    function (request, response) {
        var today =
            new Date();

        loadEventsForRange(
            startOfDay(today),
            endOfDay(today),

            function (events) {
                response.json({
                    updatedAt:
                        new Date()
                            .toISOString(),

                    events:
                        events
                });
            },

            function (error) {
                console.error(
                    "Calendar loading failed:",
                    error
                );

                response
                    .status(500)
                    .json({
                        error:
                            "Could not load Google Calendar.",

                        detail:
                            error.message
                    });
            }
        );
    }
);

/*
    ==========================================
    GitHub
    ==========================================
*/

function requestGitHubGraphQL(
    query,
    variables,
    success,
    failure
) {
    var requestBody =
        JSON.stringify({
            query:
                query,

            variables:
                variables
        });

    var options = {
        hostname:
            "api.github.com",

        port:
            443,

        path:
            "/graphql",

        method:
            "POST",

        headers: {
            "User-Agent":
                "PiHub-Dashboard",

            "Accept":
                "application/vnd.github+json",

            "Authorization":
                "Bearer " +
                GITHUB_TOKEN,

            "Content-Type":
                "application/json",

            "Content-Length":
                Buffer.byteLength(
                    requestBody
                )
        }
    };

    var githubRequest =
        https.request(
            options,

            function (githubResponse) {
                var responseText =
                    "";

                githubResponse.on(
                    "data",
                    function (chunk) {
                        responseText +=
                            chunk;
                    }
                );

                githubResponse.on(
                    "end",
                    function () {
                        var result;

                        try {
                            result =
                                JSON.parse(
                                    responseText
                                );
                        } catch (error) {
                            failure(
                                new Error(
                                    "GitHub returned invalid JSON."
                                )
                            );

                            return;
                        }

                        if (
                            githubResponse.statusCode < 200 ||
                            githubResponse.statusCode >= 300
                        ) {
                            failure(
                                new Error(
                                    "GitHub returned status " +
                                    githubResponse.statusCode +
                                    ": " +
                                    responseText
                                )
                            );

                            return;
                        }

                        if (
                            result.errors &&
                            result.errors.length
                        ) {
                            failure(
                                new Error(
                                    result.errors[0].message ||
                                    "GitHub GraphQL error."
                                )
                            );

                            return;
                        }

                        success(result);
                    }
                );
            }
        );

    githubRequest.setTimeout(
        15000,
        function () {
            githubRequest.destroy(
                new Error(
                    "GitHub request timed out."
                )
            );
        }
    );

    githubRequest.on(
        "error",
        failure
    );

    githubRequest.write(
        requestBody
    );

    githubRequest.end();
}

app.get(
    "/api/github/contributions",
    function (request, response) {
        if (!GITHUB_TOKEN) {
            response
                .status(500)
                .json({
                    error:
                        "GITHUB_TOKEN is not configured."
                });

            return;
        }

        var currentYear =
            new Date()
                .getFullYear();

        var startOfYear =
            currentYear +
            "-01-01T00:00:00Z";

        var endOfYear =
            currentYear +
            "-12-31T23:59:59Z";

        var query =
            "query (" +
                "$username: String!, " +
                "$from: DateTime!, " +
                "$to: DateTime!" +
            ") {" +
                "user(login: $username) {" +
                    "contributionsCollection(" +
                        "from: $from, " +
                        "to: $to" +
                    ") {" +
                        "contributionCalendar {" +
                            "totalContributions" +
                        "} " +
                        "totalCommitContributions " +
                        "totalPullRequestContributions " +
                        "totalIssueContributions" +
                    "}" +
                "}" +
            "}";

        var variables = {
            username:
                GITHUB_USERNAME,

            from:
                startOfYear,

            to:
                endOfYear
        };

        requestGitHubGraphQL(
            query,
            variables,

            function (result) {
                var user =
                    result.data &&
                    result.data.user;

                var collection =
                    user &&
                    user.contributionsCollection;

                if (!collection) {
                    response
                        .status(404)
                        .json({
                            error:
                                "No GitHub contribution data was returned."
                        });

                    return;
                }

                response.json({
                    year:
                        currentYear,

                    username:
                        GITHUB_USERNAME,

                    contributions:
                        collection
                            .contributionCalendar
                            .totalContributions,

                    commits:
                        collection
                            .totalCommitContributions,

                    pullRequests:
                        collection
                            .totalPullRequestContributions,

                    issues:
                        collection
                            .totalIssueContributions,

                    updatedAt:
                        new Date()
                            .toISOString()
                });
            },

            function (error) {
                console.error(
                    "GitHub contribution request failed:",
                    error
                );

                response
                    .status(500)
                    .json({
                        error:
                            "Could not load GitHub contribution statistics.",

                        detail:
                            error.message
                    });
            }
        );
    }
);

/*
    ==========================================
    Raspberry Pi helpers
    ==========================================
*/

/*
    Raspberry Pi network throughput.

    Linux exposes interface counters through
    /proc/net/dev. The function compares the current
    counters with the previous API request.
*/

var previousNetworkSample = null;

function readLinuxNetworkCounters() {
    var filePath =
        "/proc/net/dev";

    if (!fs.existsSync(filePath)) {
        return null;
    }

    try {
        var contents =
            fs.readFileSync(
                filePath,
                "utf8"
            );

        var lines =
            contents.split("\n");

        var totalReceived = 0;
        var totalTransmitted = 0;
        var index;

        for (
            index = 0;
            index < lines.length;
            index += 1
        ) {
            var line =
                lines[index];

            if (line.indexOf(":") === -1) {
                continue;
            }

            var parts =
                line.split(":");

            var interfaceName =
                parts[0]
                    .replace(
                        /^\s+|\s+$/g,
                        ""
                    );

            /*
                Ignore the loopback interface.
            */

            if (
                !interfaceName ||
                interfaceName === "lo"
            ) {
                continue;
            }

            var values =
                parts[1]
                    .replace(
                        /^\s+|\s+$/g,
                        ""
                    )
                    .split(/\s+/);

            var receivedBytes =
                Number(values[0]);

            var transmittedBytes =
                Number(values[8]);

            if (isFinite(receivedBytes)) {
                totalReceived +=
                    receivedBytes;
            }

            if (isFinite(transmittedBytes)) {
                totalTransmitted +=
                    transmittedBytes;
            }
        }

        return {
            receivedBytes:
                totalReceived,

            transmittedBytes:
                totalTransmitted,

            timestamp:
                Date.now()
        };
    } catch (error) {
        console.error(
            "Could not read network counters:",
            error
        );

        return null;
    }
}

function getNetworkStats() {
    var currentSample =
        readLinuxNetworkCounters();

    if (!currentSample) {
        return {
            downloadBytesPerSecond: null,
            uploadBytesPerSecond: null
        };
    }

    if (!previousNetworkSample) {
        previousNetworkSample =
            currentSample;

        return {
            downloadBytesPerSecond: 0,
            uploadBytesPerSecond: 0
        };
    }

    var elapsedSeconds =
        (
            currentSample.timestamp -
            previousNetworkSample.timestamp
        ) /
        1000;

    if (
        !isFinite(elapsedSeconds) ||
        elapsedSeconds <= 0
    ) {
        previousNetworkSample =
            currentSample;

        return {
            downloadBytesPerSecond: 0,
            uploadBytesPerSecond: 0
        };
    }

    var downloadRate =
        (
            currentSample.receivedBytes -
            previousNetworkSample.receivedBytes
        ) /
        elapsedSeconds;

    var uploadRate =
        (
            currentSample.transmittedBytes -
            previousNetworkSample.transmittedBytes
        ) /
        elapsedSeconds;

    previousNetworkSample =
        currentSample;

    return {
        downloadBytesPerSecond:
            Math.max(
                0,
                Math.round(downloadRate)
            ),

        uploadBytesPerSecond:
            Math.max(
                0,
                Math.round(uploadRate)
            )
    };
}

function roundNumber(
    value,
    decimals
) {
    var multiplier =
        Math.pow(
            10,
            decimals || 0
        );

    return (
        Math.round(
            value *
            multiplier
        ) /
        multiplier
    );
}

function getCpuTimes() {
    var cpus =
        os.cpus();

    var idle =
        0;

    var total =
        0;

    var index;
    var times;
    var key;

    for (
        index = 0;
        index < cpus.length;
        index += 1
    ) {
        times =
            cpus[index].times;

        idle +=
            times.idle;

        for (key in times) {
            if (
                Object.prototype
                    .hasOwnProperty.call(
                        times,
                        key
                    )
            ) {
                total +=
                    times[key];
            }
        }
    }

    return {
        idle:
            idle,

        total:
            total
    };
}

function getCpuUsage(success) {
    var first =
        getCpuTimes();

    setTimeout(
        function () {
            var second =
                getCpuTimes();

            var idleDifference =
                second.idle -
                first.idle;

            var totalDifference =
                second.total -
                first.total;

            var usage =
                0;

            if (totalDifference > 0) {
                usage =
                    100 -
                    (
                        idleDifference /
                        totalDifference
                    ) *
                    100;
            }

            success(
                roundNumber(
                    Math.max(
                        0,
                        Math.min(
                            100,
                            usage
                        )
                    ),
                    1
                )
            );
        },
        250
    );
}

function getCpuTemperature() {
    var paths = [
        "/sys/class/thermal/thermal_zone0/temp",
        "/sys/class/hwmon/hwmon0/temp1_input"
    ];

    var index;
    var rawValue;
    var temperature;

    for (
        index = 0;
        index < paths.length;
        index += 1
    ) {
        try {
            rawValue =
                fs.readFileSync(
                    paths[index],
                    "utf8"
                );

            temperature =
                Number(
                    String(
                        rawValue
                    ).trim()
                );

            if (!isNaN(temperature)) {
                if (temperature > 1000) {
                    temperature =
                        temperature /
                        1000;
                }

                return roundNumber(
                    temperature,
                    1
                );
            }
        } catch (error) {
            /*
                Try the next Linux
                temperature path.
            */
        }
    }

    return null;
}

function getPrimaryIpAddress() {
    var interfaces =
        os.networkInterfaces();

    var interfaceName;
    var addresses;
    var index;
    var address;

    for (
        interfaceName in interfaces
    ) {
        if (
            !Object.prototype
                .hasOwnProperty.call(
                    interfaces,
                    interfaceName
                )
        ) {
            continue;
        }

        addresses =
            interfaces[
                interfaceName
            ];

        for (
            index = 0;
            index < addresses.length;
            index += 1
        ) {
            address =
                addresses[index];

            if (
                address.family === "IPv4" &&
                !address.internal
            ) {
                return address.address;
            }
        }
    }

    return "Unavailable";
}

function getOperatingSystemName() {
    try {
        var osRelease =
            fs.readFileSync(
                "/etc/os-release",
                "utf8"
            );

        var match =
            /^PRETTY_NAME="?([^"\n]+)"?/m
                .exec(osRelease);

        if (
            match &&
            match[1]
        ) {
            return match[1];
        }
    } catch (error) {
        /*
            macOS and other operating
            systems use the fallback.
        */
    }

    return (
        os.type() +
        " " +
        os.release()
    );
}

function getPiModel() {
    try {
        return fs
            .readFileSync(
                "/proc/device-tree/model",
                "utf8"
            )
            .replace(
                /\0/g,
                ""
            )
            .trim();
    } catch (error) {
        return os.hostname();
    }
}

function getDiskUsage(success) {
    childProcess.exec(
        "df -k / | tail -1",

        function (
            error,
            stdout
        ) {
            var parts;
            var totalKilobytes;
            var usedKilobytes;
            var availableKilobytes;

            if (
                error ||
                !stdout
            ) {
                success({
                    totalBytes:
                        0,

                    usedBytes:
                        0,

                    freeBytes:
                        0,

                    percentage:
                        0
                });

                return;
            }

            parts =
                stdout
                    .trim()
                    .split(/\s+/);

            if (
                parts.length < 5
            ) {
                success({
                    totalBytes:
                        0,

                    usedBytes:
                        0,

                    freeBytes:
                        0,

                    percentage:
                        0
                });

                return;
            }

            totalKilobytes =
                Number(
                    parts[1]
                ) || 0;

            usedKilobytes =
                Number(
                    parts[2]
                ) || 0;

            availableKilobytes =
                Number(
                    parts[3]
                ) || 0;

            success({
                totalBytes:
                    totalKilobytes *
                    1024,

                usedBytes:
                    usedKilobytes *
                    1024,

                freeBytes:
                    availableKilobytes *
                    1024,

                percentage:
                    totalKilobytes > 0
                        ? roundNumber(
                            (
                                usedKilobytes /
                                totalKilobytes
                            ) *
                            100,
                            1
                        )
                        : 0
            });
        }
    );
}

/*
    ==========================================
    Raspberry Pi route
    ==========================================
*/

app.get(
    "/api/raspberry-pi/stats",
    function (request, response) {
        getCpuUsage(
            function (cpuUsage) {
                getDiskUsage(
                    function (disk) {
                        var totalMemory =
                            os.totalmem();

                        var freeMemory =
                            os.freemem();

                        var usedMemory =
                            totalMemory -
                            freeMemory;
                        
                        var network =
                        getNetworkStats();    

                        var memoryPercentage =
                            totalMemory > 0
                                ? roundNumber(
                                    (
                                        usedMemory /
                                        totalMemory
                                    ) *
                                    100,
                                    1
                                )
                                : 0;

                        response.json({
                            status:
                                "online",

                            hostname:
                                os.hostname(),

                            model:
                                getPiModel(),

                            ipAddress:
                                getPrimaryIpAddress(),

                            operatingSystem:
                                getOperatingSystemName(),

                            architecture:
                                os.arch(),

                            platform:
                                os.platform(),

                            cpuCores:
                                os.cpus().length,

                            nodeVersion:
                                process.version,

                            uptime:
                                os.uptime(),

                            cpuUsage:
                                cpuUsage,

                            cpuTemperature:
                                getCpuTemperature(),

                            memory: {
                                totalBytes:
                                    totalMemory,

                                usedBytes:
                                    usedMemory,

                                freeBytes:
                                    freeMemory,

                                percentage:
                                    memoryPercentage
                            },

                            disk:
                                disk,
                            
                            network:
                                network,
                            
                            loadAverage:
                                os.loadavg(),

                            updatedAt:
                                new Date()
                                    .toISOString()
                        });
                    }
                );
            }
        );
    }
);

/*
    ==========================================
    Spotify helpers
    ==========================================
*/

function encodeFormData(values) {
    var parts = [];
    var key;

    for (key in values) {
        if (
            Object.prototype
                .hasOwnProperty.call(
                    values,
                    key
                ) &&
            values[key] !== null &&
            typeof values[key] !==
                "undefined"
        ) {
            parts.push(
                encodeURIComponent(
                    key
                ) +
                "=" +
                encodeURIComponent(
                    values[key]
                )
            );
        }
    }

    return parts.join("&");
}

async function requestSpotifyToken(
    formValues
) {
    var basicCredentials =
        Buffer.from(
            SPOTIFY_CLIENT_ID +
            ":" +
            SPOTIFY_CLIENT_SECRET
        ).toString("base64");

    var spotifyResponse =
        await fetch(
            "https://accounts.spotify.com/api/token",
            {
                method:
                    "POST",

                headers: {
                    "Authorization":
                        "Basic " +
                        basicCredentials,

                    "Content-Type":
                        "application/x-www-form-urlencoded"
                },

                body:
                    encodeFormData(
                        formValues
                    )
            }
        );

    var responseText =
        await spotifyResponse.text();

    var data = {};

    if (responseText) {
        try {
            data =
                JSON.parse(
                    responseText
                );
        } catch (error) {
            throw new Error(
                "Spotify returned an invalid token response."
            );
        }
    }

    if (!spotifyResponse.ok) {
        throw new Error(
            data.error_description ||
            data.error ||
            (
                "Spotify token request failed with status " +
                spotifyResponse.status
            )
        );
    }

    return data;
}

function saveSpotifyTokens(data) {
    if (data.access_token) {
        spotifyTokens.accessToken =
            data.access_token;
    }

    if (data.refresh_token) {
        spotifyTokens.refreshToken =
            data.refresh_token;
    }

    spotifyTokens.expiresAt =
        Date.now() +
        (
            Number(
                data.expires_in ||
                3600
            ) *
            1000
        ) -
        60000;
}

async function getSpotifyAccessToken() {
    if (
        spotifyTokens.accessToken &&
        Date.now() <
            spotifyTokens.expiresAt
    ) {
        return spotifyTokens.accessToken;
    }

    if (!spotifyTokens.refreshToken) {
        throw new Error(
            "Spotify is not connected."
        );
    }

    var refreshedTokens =
        await requestSpotifyToken({
            grant_type:
                "refresh_token",

            refresh_token:
                spotifyTokens.refreshToken
        });

    saveSpotifyTokens(
        refreshedTokens
    );

    return spotifyTokens.accessToken;
}

async function requestSpotifyApi(
    endpoint,
    options
) {
    var accessToken =
        await getSpotifyAccessToken();

    var requestOptions =
        options || {};

    requestOptions.headers =
        requestOptions.headers || {};

    requestOptions.headers.Authorization =
        "Bearer " +
        accessToken;

    if (
        requestOptions.body &&
        !requestOptions.headers[
            "Content-Type"
        ]
    ) {
        requestOptions.headers[
            "Content-Type"
        ] =
            "application/json";
    }

    var spotifyResponse =
        await fetch(
            "https://api.spotify.com/v1" +
            endpoint,
            requestOptions
        );

    if (
        spotifyResponse.status === 204
    ) {
        return null;
    }

    var responseText =
        await spotifyResponse.text();

    var data =
        null;

    if (responseText) {
        try {
            data =
                JSON.parse(
                    responseText
                );
        } catch (error) {
            data = {
                message:
                    responseText
            };
        }
    }

    if (!spotifyResponse.ok) {
        var message =
            data &&
            data.error &&
            data.error.message
                ? data.error.message
                : (
                    "Spotify request failed with status " +
                    spotifyResponse.status
                );

        var spotifyError =
            new Error(message);

        spotifyError.status =
            spotifyResponse.status;

        throw spotifyError;
    }

    return data;
}

async function handleSpotifyControl(
    response,
    endpoint,
    method,
    body
) {
    try {
        var options = {
            method:
                method
        };

        if (
            body !== null &&
            typeof body !==
                "undefined"
        ) {
            options.body =
                JSON.stringify(
                    body
                );
        }

        await requestSpotifyApi(
            endpoint,
            options
        );

        response.json({
            success:
                true
        });
    } catch (error) {
        console.error(
            "Spotify control error:",
            error
        );

        response
            .status(
                error.status ||
                500
            )
            .json({
                success:
                    false,

                error:
                    error.message
            });
    }
}

/*
    ==========================================
    Spotify routes
    ==========================================
*/

app.get(
    "/api/spotify/login",
    function (request, response) {
        if (
            !SPOTIFY_CLIENT_ID ||
            !SPOTIFY_CLIENT_SECRET
        ) {
            response
                .status(500)
                .json({
                    error:
                        "Spotify credentials are not configured."
                });

            return;
        }

        var state =
            crypto
                .randomBytes(24)
                .toString("hex");

        request.session.spotifyState =
            state;

        var authorisationUrl =
            "https://accounts.spotify.com/authorize" +
            "?response_type=code" +
            "&client_id=" +
            encodeURIComponent(
                SPOTIFY_CLIENT_ID
            ) +
            "&scope=" +
            encodeURIComponent(
                SPOTIFY_SCOPES
            ) +
            "&redirect_uri=" +
            encodeURIComponent(
                SPOTIFY_REDIRECT_URI
            ) +
            "&state=" +
            encodeURIComponent(
                state
            ) +
            "&show_dialog=true";

        response.redirect(
            authorisationUrl
        );
    }
);

app.get(
    "/api/spotify/callback",
    async function (
        request,
        response
    ) {
        try {
            if (request.query.error) {
                response
                    .status(400)
                    .send(
                        "Spotify authorisation was cancelled: " +
                        request.query.error
                    );

                return;
            }

            if (
                !request.query.state ||
                request.query.state !==
                    request.session.spotifyState
            ) {
                response
                    .status(400)
                    .send(
                        "Spotify authorisation state did not match."
                    );

                return;
            }

            if (!request.query.code) {
                response
                    .status(400)
                    .send(
                        "Spotify did not return an authorisation code."
                    );

                return;
            }

            delete request
                .session
                .spotifyState;

            var tokenData =
                await requestSpotifyToken({
                    grant_type:
                        "authorization_code",

                    code:
                        request.query.code,

                    redirect_uri:
                        SPOTIFY_REDIRECT_URI
                });

            saveSpotifyTokens(
                tokenData
            );

            response.redirect(
                DASHBOARD_REDIRECT_URI +
                "?spotify=connected"
            );
        } catch (error) {
            console.error(
                "Spotify callback error:",
                error
            );

            response
                .status(500)
                .send(
                    "Spotify could not be connected: " +
                    error.message
                );
        }
    }
);

app.get(
    "/api/spotify/status",
    function (request, response) {
        response.json({
            configured:
                Boolean(
                    SPOTIFY_CLIENT_ID &&
                    SPOTIFY_CLIENT_SECRET &&
                    SPOTIFY_REDIRECT_URI
                ),

            connected:
                Boolean(
                    spotifyTokens.accessToken ||
                    spotifyTokens.refreshToken
                )
        });
    }
);

app.get(
    "/api/spotify/playback",
    async function (
        request,
        response
    ) {
        try {
            var playback =
                await requestSpotifyApi(
                    "/me/player",
                    {
                        method:
                            "GET"
                    }
                );

            if (!playback) {
                response.json({
                    connected:
                        true,

                    active:
                        false,

                    message:
                        "No active Spotify playback."
                });

                return;
            }

            var item =
                playback.item || {};

            var artists = [];
            var artistIndex;

            if (item.artists) {
                for (
                    artistIndex = 0;
                    artistIndex <
                        item.artists.length;
                    artistIndex += 1
                ) {
                    artists.push(
                        item.artists[
                            artistIndex
                        ].name
                    );
                }
            }

            var artwork =
                "";

            if (
                item.album &&
                item.album.images &&
                item.album.images.length > 0
            ) {
                artwork =
                    item.album
                        .images[0]
                        .url;
            }

            response.json({
                connected:
                    true,

                active:
                    true,

                isPlaying:
                    Boolean(
                        playback.is_playing
                    ),

                progressMs:
                    playback.progress_ms ||
                    0,

                durationMs:
                    item.duration_ms ||
                    0,

                track: {
                    name:
                        item.name ||
                        "Unknown track",

                    artists:
                        artists.join(", "),

                    artwork:
                        artwork,

                    spotifyUrl:
                        item.external_urls
                            ? item
                                .external_urls
                                .spotify
                            : ""
                },

                device:
                    playback.device
                        ? {
                            id:
                                playback.device.id,

                            name:
                                playback.device.name,

                            type:
                                playback.device.type,

                            volume:
                                playback.device
                                    .volume_percent,

                            supportsVolume:
                                playback.device
                                    .supports_volume
                        }
                        : null
            });
        } catch (error) {
            console.error(
                "Spotify playback error:",
                error
            );

            response
                .status(
                    error.status ||
                    500
                )
                .json({
                    connected:
                        false,

                    error:
                        error.message
                });
        }
    }
);

app.put(
    "/api/spotify/play",
    function (request, response) {
        handleSpotifyControl(
            response,
            "/me/player/play",
            "PUT"
        );
    }
);

app.put(
    "/api/spotify/pause",
    function (request, response) {
        handleSpotifyControl(
            response,
            "/me/player/pause",
            "PUT"
        );
    }
);

app.post(
    "/api/spotify/next",
    function (request, response) {
        handleSpotifyControl(
            response,
            "/me/player/next",
            "POST"
        );
    }
);

app.post(
    "/api/spotify/previous",
    function (request, response) {
        handleSpotifyControl(
            response,
            "/me/player/previous",
            "POST"
        );
    }
);

app.put(
    "/api/spotify/volume",
    function (request, response) {
        var volume =
            Number(
                request.body.volume
            );

        if (
            !isFinite(volume) ||
            volume < 0 ||
            volume > 100
        ) {
            response
                .status(400)
                .json({
                    error:
                        "Volume must be between 0 and 100."
                });

            return;
        }

        handleSpotifyControl(
            response,
            "/me/player/volume?volume_percent=" +
            encodeURIComponent(
                Math.round(
                    volume
                )
            ),
            "PUT"
        );
    }
);

/*
    ==========================================
    404 and server startup
    ==========================================
*/

app.use(
    function (request, response) {
        response
            .status(404)
            .json({
                error:
                    "Route not found.",

                path:
                    request.path
            });
    }
);

app.listen(
    PORT,
    "0.0.0.0",
    function () {
        console.log("");
        console.log(
            "PiHub server running on port " +
            PORT
        );

        console.log(
            "Health: http://127.0.0.1:" +
            PORT +
            "/api/health"
        );

        console.log(
            "Calendar: http://127.0.0.1:" +
            PORT +
            "/api/calendar/events?start=2026-07-01&end=2026-07-31"
        );

        console.log(
            "Today: http://127.0.0.1:" +
            PORT +
            "/api/calendar/today"
        );

        console.log(
            "Raspberry Pi: http://127.0.0.1:" +
            PORT +
            "/api/raspberry-pi/stats"
        );

        console.log(
            "GitHub: http://127.0.0.1:" +
            PORT +
            "/api/github/contributions"
        );

        console.log(
            "Spotify login: http://127.0.0.1:" +
            PORT +
            "/api/spotify/login"
        );

        console.log("");
    }
);