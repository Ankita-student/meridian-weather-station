# 🌦️ MERIDIAN – Weather Station

**A Full-Stack Weather Forecasting Web Application**

**🌐 Live Website:** https://meridian-weather-station.onrender.com

**📂 GitHub Repository:** https://github.com/Ankita-student/meridian-weather-station

---

MERIDIAN Weather Station is a full-stack weather forecasting application that allows users to search for different cities, detect their current location, and view current weather conditions, hourly updates, and a 5-day weather forecast.

The application combines a responsive frontend with a Node.js and Express backend and MongoDB Atlas for storing weather search history. It uses the Open-Meteo API to retrieve weather and geographical information.

## ✨ Features

- 🔍 **City Search:** Search for weather information by entering a city name.
- 🌡️ **Current Weather:** View current temperature and weather conditions.
- 💧 **Humidity:** View the current humidity level.
- 🌬️ **Wind Speed:** Get information about wind speed.
- 🌤️ **Weather Details:** View atmospheric pressure and UV index.
- 🕒 **Hourly Forecast:** Check upcoming hourly weather conditions for the next 24 hours.
- 📅 **5-Day Forecast:** View weather predictions for the next five days.
- 📍 **Geolocation:** Automatically detect your current location and display local weather information.
- 🗄️ **Search History:** Store searched city information in MongoDB Atlas.
- 🎨 **Interactive UI:** Enjoy a modern interface with dynamic weather animations and visual effects.
- 📱 **Responsive Design:** Access the application across different screen sizes.

## 🛠️ Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js
- REST APIs

### Database
- MongoDB Atlas
- Mongoose

### Weather API
- Open-Meteo API

### Development Tools
- Visual Studio Code
- Git
- GitHub
- Nodemon

### Deployment
- Render

## 📂 Project Structure

```text
meridian-weather-station/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── backend/
│   ├── config/
│   │   └── db.js
│   │
│   ├── models/
│   │   └── SearchHistory.js
│   │
│   ├── routes/
│   │   ├── weatherRoutes.js
│   │   └── historyRoutes.js
│   │
│   ├── server.js
│   └── .env
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation and Setup

Follow these steps to run the project locally.

### 1. Clone the repository

```bash
git clone https://github.com/Ankita-student/meridian-weather-station.git
```

### 2. Navigate to the project directory

```bash
cd meridian-weather-station
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` folder.

Add the following configuration:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Replace `your_mongodb_connection_string` with your own MongoDB Atlas connection string.

**Important:** Never upload your `.env` file or database credentials to GitHub.

### 5. Start the development server

```bash
npm run dev
```

### 6. Open the application

Visit the following URL in your browser:

```text
http://localhost:5000
```

## 🗄️ Database

MongoDB Atlas is used to store weather search history.

The application stores information such as:

- City name
- Country
- Latitude
- Longitude
- Search date and time

Mongoose is used to define the database schema and manage database operations.

## 🌐 API Integration

The application uses the Open-Meteo API to retrieve weather and geographical information.

**API Website:** https://open-meteo.com/

Weather data includes:

- Current temperature
- Apparent temperature
- Relative humidity
- Wind speed
- Surface pressure
- Hourly weather information
- Daily weather forecasts
- UV index

### Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/weather/search?q=city` | Search for city locations |
| GET | `/api/weather?lat=LAT&lon=LON` | Retrieve weather information |
| POST | `/api/history` | Save searched city information |
| GET | `/api/history` | Retrieve recent search history |

## 🚀 Deployment

The application is deployed using Render.

- **Hosting Platform:** Render
- **Build Command:** `npm install`
- **Start Command:** `npm run start`
- **Database:** MongoDB Atlas
- **Environment Variable:** `MONGO_URI`

**Live Application:** https://meridian-weather-station.onrender.com

## 🎯 Project Objective

The main objective of MERIDIAN Weather Station is to develop a user-friendly full-stack application that provides weather information for different geographical locations while demonstrating frontend development, backend API integration, database connectivity, geolocation, and data management.

This project also provides practical experience in developing REST APIs, integrating third-party services, working with cloud databases, and deploying a full-stack web application.

## 👩‍💻 Author

**Ankita Das**

Computer Science and Engineering

GitHub: [Ankita-student](https://github.com/Ankita-student)

Project Repository: [MERIDIAN Weather Station](https://github.com/Ankita-student/meridian-weather-station)

---
