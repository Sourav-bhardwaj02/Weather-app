const apikey = import.meta.env.VITE_WEATHER_API_KEY;

window.searchByCity = searchByCity;
window.searchByLocation = searchByLocation;

// Load weather on page load
window.addEventListener("load", () => {
    document.getElementById("city").innerText = "Fetching your location...";

    const savedCoords = sessionStorage.getItem("user-coordinates");
    if (savedCoords) {
        const { lat, lon } = JSON.parse(savedCoords);
        fetchWeatherByCoordinates(lat, lon);
        return;
    }

    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        fallbackToDefaultCity();
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            // Save coordinates to sessionStorage
            sessionStorage.setItem("user-coordinates", JSON.stringify({ lat, lon }));

            fetchWeatherByCoordinates(lat, lon);
        },
        (error) => {
            let message = "Unable to get your location.";
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    message += " Permission denied.";
                    break;
                case error.POSITION_UNAVAILABLE:
                    message += " Position unavailable.";
                    break;
                case error.TIMEOUT:
                    message += " Request timed out.";
                    break;
                default:
                    message += " Unknown error.";
            }
            alert(`${message}\nUsing fallback city (Delhi).`);
            fallbackToDefaultCity();
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
});

// Used if geolocation fails
function fallbackToDefaultCity() {
    fetch(`https://api.openweathermap.org/data/2.5/weather?q=Delhi&appid=${apikey}`)
        .then(res => res.json())
        .then(data => {
            if (data.cod === 200) weatherReport(data);
            else alert("Fallback city weather unavailable.");
        })
        .catch(() => alert("Error loading fallback city weather."));
}

// Search by city name
function searchByCity() {
    const place = document.getElementById('input').value.trim();
    if (!place) return alert('Please enter a city name.');

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(place)}&appid=${apikey}`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (data.cod === '404') return alert('City not found.');
            weatherReport(data);
        })
        .catch(() => alert('Error searching for city.'));

    document.getElementById('input').value = '';
}

// Optional: more detailed location string
function searchByLocation() {
    const place = document.getElementById('input').value.trim();
    if (!place) return alert('Enter a location like "City", "City, Country" or "City, State, Country".');

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(place)}&appid=${apikey}`;

    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (data.cod === '404') return alert('Location not found.');
            weatherReport(data);
        })
        .catch(() => alert('Error searching for location.'));

    document.getElementById('input').value = '';
}

// Fetch using coordinates
function fetchWeatherByCoordinates(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apikey}`;
    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (data.cod !== 200) throw new Error(data.message || "Failed to fetch weather.");
            weatherReport(data);
        })
        .catch(() => {
            alert("Couldn't fetch weather for your location. Using fallback city.");
            fallbackToDefaultCity();
        });
}

// Render weather + forecast
function weatherReport(data) {
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(data.name)}&appid=${apikey}`;

    fetch(forecastUrl)
        .then(res => res.json())
        .then(forecast => {
            hourForecast(forecast);
            dayForecast(forecast);

            document.getElementById('city').innerText = `${data.name}, ${data.sys.country}`;
            document.getElementById('temperature').innerText = `${Math.floor(data.main.temp - 273.15)} °C`;
            document.getElementById('clouds').innerText = data.weather[0].description;

            const icon = data.weather[0].icon;
            const iconUrl = `https://openweathermap.org/img/w/${icon}.png`;
            document.getElementById('img').src = iconUrl;
        })
        .catch(() => alert('Error fetching forecast data.'));
}

// 5-hour forecast
function hourForecast(forecast) {
    const list = forecast.list.slice(0, 5);
    const container = document.querySelector('.templist');
    container.innerHTML = '';

    list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const hourEl = document.createElement('div');
        hourEl.className = 'next';

        const div = document.createElement('div');
        const time = document.createElement('p');
        time.className = 'time';
        time.innerText = date.toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata' }).replace(':00', '');

        const temp = document.createElement('p');
        temp.innerText = `${Math.floor(item.main.temp_max - 273.15)} °C / ${Math.floor(item.main.temp_min - 273.15)} °C`;

        div.append(time, temp);

        const desc = document.createElement('p');
        desc.className = 'desc';
        desc.innerText = item.weather[0].description;

        hourEl.append(div, desc);
        container.appendChild(hourEl);
    });
}

// 5-day forecast (1 per day)
function dayForecast(forecast) {
    const container = document.querySelector('.weekF');
    container.innerHTML = '';

    for (let i = 8; i < forecast.list.length; i += 8) {
        const item = forecast.list[i];

        const div = document.createElement('div');
        div.className = 'dayF';

        const day = document.createElement('p');
        day.className = 'date';
        day.innerText = new Date(item.dt * 1000).toDateString();

        const temp = document.createElement('p');
        temp.innerText = `${Math.floor(item.main.temp_max - 273.15)} °C / ${Math.floor(item.main.temp_min - 273.15)} °C`;

        const desc = document.createElement('p');
        desc.className = 'desc';
        desc.innerText = item.weather[0].description;

        div.append(day, temp, desc);
        container.appendChild(div);
    }
}
