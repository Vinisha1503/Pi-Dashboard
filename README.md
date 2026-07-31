# PiHub Dashboard

A personal productivity dashboard developed using HTML, CSS, JavaScript and Node.js. The application integrates GitHub, Google Calendar, Spotify and Raspberry Pi system monitoring into a single responsive interface, providing real-time information and quick access to personal services.

## Overview

PiHub Dashboard is a full-stack web application designed to centralise commonly used productivity tools and personal services into a single dashboard. The project was developed to explore full-stack web development, API integration, responsive interface design, and server-side application development using Node.js and Express.

The application demonstrates practical software engineering concepts including RESTful API development, environment variable management, third-party API integration, responsive frontend design, system monitoring, authentication workflows, and modular application architecture.

## Features

* Responsive dashboard interface
* GitHub contribution statistics
* Google Calendar event integration
* Spotify authentication and playback controls
* Raspberry Pi system monitoring
* CPU, memory, disk and network usage statistics
* Real-time system information
* Interactive dashboard widgets
* Express REST API backend
* Environment variable configuration
* Modular JavaScript architecture
* Error handling and API validation

## Tech Stack

* Node.js
* Express.js
* JavaScript
* HTML5
* CSS3
* GitHub GraphQL API
* Spotify Web API
* Google Calendar iCal API
* Node-ical
* Express Session
* CORS
* Git

## System Monitoring Features

The Raspberry Pi monitoring module provides:

* CPU utilisation
* CPU temperature
* Memory usage
* Disk utilisation
* Network upload and download rates
* Operating system information
* Hostname and IP address
* System uptime
* Load averages

## Project Structure

```text
pihub-dashboard/
├── css/               Frontend stylesheets
├── js/                Client-side JavaScript
├── pihub-server/      Express backend server
├── index.html         Dashboard homepage
├── calendar.html      Calendar interface
├── github.html        GitHub statistics
├── raspberry-pi.html  Raspberry Pi monitoring
├── settings.html      Dashboard settings
└── README.md
```

## How to Run

### Clone the Repository

```bash
git clone https://github.com/yourusername/pihub-dashboard.git
```

### Install Dependencies

```bash
cd pihub-dashboard/pihub-server
npm install
```

### Configure Environment Variables

Create a `.env` file using `.env.example` and configure:

```text
PORT=
GITHUB_TOKEN=
GITHUB_USERNAME=
PRIVATE_ICAL_URL=
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REDIRECT_URI=
SESSION_SECRET=
```

### Start the Server

```bash
npm start
```

### Open the Dashboard

Open:

```text
http://127.0.0.1:5500/index.html
```

or serve the frontend using your preferred local web server.

## APIs Used

* GitHub GraphQL API
* Spotify Web API
* Google Calendar iCal Feed

## Software Engineering Concepts

* RESTful API development
* Environment variable management
* Secure credential storage
* API authentication
* Responsive web design
* Client-server architecture
* Modular JavaScript design
* Error handling
* Asynchronous programming
* System monitoring using Node.js

## Future Improvements

* Persistent Spotify authentication
* Weather API integration
* Docker deployment
* User authentication
* Database integration
* Custom dashboard widgets
* Notification system
* Dark/light theme switching

## Notes

This project was developed as a personal software engineering portfolio project to demonstrate full-stack web development, third-party API integration, and Raspberry Pi system monitoring.

Sensitive credentials, API tokens and private configuration files are excluded from this repository using Git ignore rules. Environment variables required to run the project are documented in `.env.example`.
