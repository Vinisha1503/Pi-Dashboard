"use strict";

(function () {
    var PIHUB_API =
        "http://localhost:3000";

    var refreshButton =
        document.getElementById(
            "pi-refresh-button"
        );

    var statusText =
        document.getElementById(
            "pi-status-text"
        );

    var healthStatus =
        document.getElementById(
            "pi-health-status"
        );

    var deviceName =
        document.getElementById(
            "pi-device-name"
        );

    var modelElement =
        document.getElementById(
            "pi-model"
        );

    var ipAddressElement =
        document.getElementById(
            "pi-ip-address"
        );

    var operatingSystemElement =
        document.getElementById(
            "pi-operating-system"
        );

    var architectureElement =
        document.getElementById(
            "pi-architecture"
        );

    var uptimeElement =
        document.getElementById(
            "pi-uptime"
        );

    var cpuValue =
        document.getElementById(
            "pi-cpu-value"
        );

    var cpuProgress =
        document.getElementById(
            "pi-cpu-progress"
        );

    var ramValue =
        document.getElementById(
            "pi-ram-value"
        );

    var ramProgress =
        document.getElementById(
            "pi-ram-progress"
        );

    var storageValue =
        document.getElementById(
            "pi-storage-value"
        );

    var storageProgress =
        document.getElementById(
            "pi-storage-progress"
        );

    var storageUsedElement =
        document.getElementById(
            "pi-storage-used"
        );

    var storageFreeElement =
        document.getElementById(
            "pi-storage-free"
        );

    var storageTotalElement =
        document.getElementById(
            "pi-storage-total"
        );

    var temperatureElement =
        document.getElementById(
            "pi-temperature"
        );

    var temperatureMessage =
        document.getElementById(
            "pi-temperature-message"
        );

    var chartCanvas =
        document.getElementById(
            "pi-performance-chart"
        );

    var chartCpuValue =
        document.getElementById(
            "pi-chart-cpu"
        );

    var chartRamValue =
        document.getElementById(
            "pi-chart-ram"
        );

    var chartTemperatureValue =
        document.getElementById(
            "pi-chart-temperature"
        );

        var cpuCoresElement =
        document.getElementById(
            "pi-cpu-cores"
        );
    
    var nodeVersionElement =
        document.getElementById(
            "pi-node-version"
        );
    
    var platformElement =
        document.getElementById(
            "pi-platform"
        );
    
    var lastUpdatedElement =
        document.getElementById(
            "pi-last-updated"
        );

    var MAX_HISTORY_POINTS = 30;

    var performanceHistory = {
        cpu: [],
        ram: [],
        temperature: []
    };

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
                        "Server returned status " +
                        request.status
                    )
                );
            };

        request.onerror =
            function () {
                failure(
                    new Error(
                        "Could not connect to PiHub."
                    )
                );
            };

        request.send();
    }

    function formatUpdatedTime(value) {
        var date =
            new Date(value);
    
        if (isNaN(date.getTime())) {
            return "--";
        }
    
        return date.toLocaleTimeString(
            [],
            {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            }
        );
    }

    function clampPercentage(value) {
        value = Number(value) || 0;

        return Math.max(
            0,
            Math.min(
                100,
                value
            )
        );
    }

    function formatPercentage(value) {
        value =
            Math.round(
                clampPercentage(value)
            );

        return value + "%";
    }

    function formatBytes(bytes) {
        var gigabytes =
            Number(bytes || 0) /
            (
                1024 *
                1024 *
                1024
            );

        if (gigabytes >= 10) {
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

    function formatUptime(seconds) {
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
            totalMinutes % 60;

        var parts = [];

        if (days > 0) {
            parts.push(
                days + "d"
            );
        }

        if (
            hours > 0 ||
            days > 0
        ) {
            parts.push(
                hours + "h"
            );
        }

        parts.push(
            minutes + "m"
        );

        return parts.join(" ");
    }

    function updateMetric(
        valueElement,
        progressElement,
        value
    ) {
        var percentage =
            clampPercentage(value);

        if (valueElement) {
            valueElement.textContent =
                formatPercentage(
                    percentage
                );
        }

        if (progressElement) {
            progressElement.style.width =
                percentage + "%";
        }
    }

    function updateTemperature(
        temperature
    ) {
        if (
            temperature === null ||
            typeof temperature ===
                "undefined"
        ) {
            if (temperatureElement) {
                temperatureElement.textContent =
                    "--°C";
            }

            if (temperatureMessage) {
                temperatureMessage.textContent =
                    "Temperature data is unavailable on this device.";
            }

            return;
        }

        temperature =
            Number(temperature);

        if (temperatureElement) {
            temperatureElement.textContent =
                temperature.toFixed(1) +
                "°C";
        }

        if (!temperatureMessage) {
            return;
        }

        if (temperature >= 70) {
            temperatureMessage.textContent =
                "Temperature is high. Check cooling and airflow.";
        } else if (
            temperature >= 55
        ) {
            temperatureMessage.textContent =
                "Temperature is slightly elevated.";
        } else {
            temperatureMessage.textContent =
                "Temperature is within the normal range.";
        }
    }

    function addHistoryValue(
        history,
        value
    ) {
        history.push(
            Number(value) || 0
        );

        if (
            history.length >
            MAX_HISTORY_POINTS
        ) {
            history.shift();
        }
    }

    function drawLine(
        context,
        values,
        width,
        height,
        colour
    ) {
        var horizontalPadding = 12;
        var verticalPadding = 12;

        var chartWidth =
            width -
            horizontalPadding * 2;

        var chartHeight =
            height -
            verticalPadding * 2;

        var index;
        var value;
        var x;
        var y;
        var lastIndex;
        var lastValue;
        var lastX;
        var lastY;

        if (values.length < 2) {
            return;
        }

        context.beginPath();

        for (
            index = 0;
            index < values.length;
            index += 1
        ) {
            value =
                clampPercentage(
                    values[index]
                );

            x =
                horizontalPadding +
                (
                    index /
                    (
                        MAX_HISTORY_POINTS -
                        1
                    )
                ) *
                chartWidth;

            y =
                verticalPadding +
                chartHeight -
                (
                    value /
                    100
                ) *
                chartHeight;

            if (index === 0) {
                context.moveTo(x, y);
            } else {
                context.lineTo(x, y);
            }
        }

        context.strokeStyle =
            colour;

        context.lineWidth = 2;
        context.lineJoin =
            "round";
        context.lineCap =
            "round";

        context.stroke();

        lastIndex =
            values.length - 1;

        lastValue =
            clampPercentage(
                values[lastIndex]
            );

        lastX =
            horizontalPadding +
            (
                lastIndex /
                (
                    MAX_HISTORY_POINTS -
                    1
                )
            ) *
            chartWidth;

        lastY =
            verticalPadding +
            chartHeight -
            (
                lastValue /
                100
            ) *
            chartHeight;

        context.beginPath();

        context.arc(
            lastX,
            lastY,
            3,
            0,
            Math.PI * 2
        );

        context.fillStyle =
            colour;

        context.fill();
    }

    function drawPerformanceChart() {
        var context;
        var bounds;
        var pixelRatio;
        var scaledTemperature = [];
        var index;

        if (!chartCanvas) {
            return;
        }

        context =
            chartCanvas.getContext(
                "2d"
            );

        bounds =
            chartCanvas
                .getBoundingClientRect();

        if (
            bounds.width <= 0 ||
            bounds.height <= 0
        ) {
            return;
        }

        pixelRatio =
            window.devicePixelRatio ||
            1;

        chartCanvas.width =
            Math.round(
                bounds.width *
                pixelRatio
            );

        chartCanvas.height =
            Math.round(
                bounds.height *
                pixelRatio
            );

        context.setTransform(
            pixelRatio,
            0,
            0,
            pixelRatio,
            0,
            0
        );

        context.clearRect(
            0,
            0,
            bounds.width,
            bounds.height
        );

        drawLine(
            context,
            performanceHistory.cpu,
            bounds.width,
            bounds.height,
            "#ff9100"
        );

        drawLine(
            context,
            performanceHistory.ram,
            bounds.width,
            bounds.height,
            "#4f91ff"
        );

        for (
            index = 0;
            index <
                performanceHistory
                    .temperature
                    .length;
            index += 1
        ) {
            scaledTemperature.push(
                Math.min(
                    100,
                    (
                        performanceHistory
                            .temperature[index] /
                        80
                    ) *
                    100
                )
            );
        }

        drawLine(
            context,
            scaledTemperature,
            bounds.width,
            bounds.height,
            "#37d684"
        );
    }

    function updateChartValues(
        cpu,
        ram,
        temperature
    ) {
        var safeTemperature =
            temperature === null ||
            typeof temperature ===
                "undefined"
                ? 0
                : Number(
                    temperature
                );

        addHistoryValue(
            performanceHistory.cpu,
            cpu
        );

        addHistoryValue(
            performanceHistory.ram,
            ram
        );

        addHistoryValue(
            performanceHistory
                .temperature,
            safeTemperature
        );

        if (chartCpuValue) {
            chartCpuValue.textContent =
                formatPercentage(cpu);
        }

        if (chartRamValue) {
            chartRamValue.textContent =
                formatPercentage(ram);
        }

        if (
            chartTemperatureValue
        ) {
            chartTemperatureValue
                .textContent =
                temperature === null ||
                typeof temperature ===
                    "undefined"
                    ? "--°C"
                    : Number(
                        temperature
                    ).toFixed(1) +
                    "°C";
        }

        drawPerformanceChart();
    }

    function setOnlineState(
        online
    ) {
        if (statusText) {
            statusText.textContent =
                online
                    ? "Online"
                    : "Offline";
        }

        if (healthStatus) {
            healthStatus.innerHTML =
                '<span class="status-dot"></span>' +
                (
                    online
                        ? "Healthy"
                        : "Offline"
                );
        }
    }

    function renderStats(data) {
        var memory =
            data.memory || {};

        var disk =
            data.disk || {};

        if (deviceName) {
            deviceName.textContent =
                data.hostname ||
                "PiHub";
        }

        if (modelElement) {
            modelElement.textContent =
                data.model ||
                "Raspberry Pi";
        }

        if (ipAddressElement) {
            ipAddressElement.textContent =
                data.ipAddress ||
                "Unavailable";
        }

        if (cpuCoresElement) {
            cpuCoresElement.textContent =
                data.cpuCores ||
                "--";
        }
        
        if (nodeVersionElement) {
            nodeVersionElement.textContent =
                data.nodeVersion ||
                "--";
        }
        
        if (platformElement) {
            platformElement.textContent =
                data.platform ||
                "--";
        }
        
        if (lastUpdatedElement) {
            lastUpdatedElement.textContent =
                formatUpdatedTime(
                    data.updatedAt
                );
        }

        if (
            operatingSystemElement
        ) {
            operatingSystemElement
                .textContent =
                data.operatingSystem ||
                "Unknown";
        }

        if (architectureElement) {
            architectureElement
                .textContent =
                data.architecture ||
                "Unknown";
        }

        if (uptimeElement) {
            uptimeElement.textContent =
                formatUptime(
                    data.uptime
                );
        }

        updateMetric(
            cpuValue,
            cpuProgress,
            data.cpuUsage
        );

        updateMetric(
            ramValue,
            ramProgress,
            memory.percentage
        );

        updateMetric(
            storageValue,
            storageProgress,
            disk.percentage
        );

        if (storageUsedElement) {
            storageUsedElement
                .textContent =
                formatBytes(
                    disk.usedBytes
                );
        }

        if (storageFreeElement) {
            storageFreeElement
                .textContent =
                formatBytes(
                    disk.freeBytes
                );
        }

        if (storageTotalElement) {
            storageTotalElement
                .textContent =
                formatBytes(
                    disk.totalBytes
                );
        }

        updateTemperature(
            data.cpuTemperature
        );

        updateChartValues(
            data.cpuUsage,
            memory.percentage,
            data.cpuTemperature
        );

        setOnlineState(true);
    }

    function showError(error) {
        console.error(
            "Could not load Raspberry Pi statistics:",
            error
        );

        setOnlineState(false);

        if (temperatureMessage) {
            temperatureMessage.textContent =
                "Could not connect to the PiHub server.";
        }
    }

    function loadPiData() {
        if (refreshButton) {
            refreshButton.className +=
                " is-loading";

            refreshButton.disabled =
                true;
        }

        requestJSON(
            PIHUB_API +
            "/api/raspberry-pi/stats",

            function (data) {
                renderStats(data);

                if (refreshButton) {
                    refreshButton
                        .className =
                        refreshButton
                            .className
                            .replace(
                                /\s*is-loading/g,
                                ""
                            );

                    refreshButton
                        .disabled =
                        false;
                }
            },

            function (error) {
                showError(error);

                if (refreshButton) {
                    refreshButton
                        .className =
                        refreshButton
                            .className
                            .replace(
                                /\s*is-loading/g,
                                ""
                            );

                    refreshButton
                        .disabled =
                        false;
                }
            }
        );
    }

    if (refreshButton) {
        refreshButton.addEventListener(
            "click",
            loadPiData
        );
    }

    window.addEventListener(
        "resize",
        drawPerformanceChart
    );

    loadPiData();

    window.setInterval(
        loadPiData,
        10000
    );
})();