
// ---------- Clock ----------
function updateClock() {
    const now = new Date();

    document.getElementById('clock').textContent =
        now.toLocaleString(undefined, {
            weekday: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
}

updateClock();
setInterval(updateClock, 30000);


// ---------- Weather code -> label / icon ----------
const WMO = {
    0: { label: 'Clear sky', icon: 'clear' },
    1: { label: 'Mainly clear', icon: 'partly' },
    2: { label: 'Partly cloudy', icon: 'partly' },
    3: { label: 'Overcast', icon: 'cloudy' },
    45: { label: 'Fog', icon: 'fog' },
    48: { label: 'Depositing rime fog', icon: 'fog' },
    51: { label: 'Light drizzle', icon: 'rain' },
    53: { label: 'Drizzle', icon: 'rain' },
    55: { label: 'Dense drizzle', icon: 'rain' },
    61: { label: 'Light rain', icon: 'rain' },
    63: { label: 'Rain', icon: 'rain' },
    65: { label: 'Heavy rain', icon: 'rain' },
    71: { label: 'Light snow', icon: 'snow' },
    73: { label: 'Snow', icon: 'snow' },
    75: { label: 'Heavy snow', icon: 'snow' },
    80: { label: 'Rain showers', icon: 'rain' },
    81: { label: 'Rain showers', icon: 'rain' },
    82: { label: 'Violent showers', icon: 'rain' },
    95: { label: 'Thunderstorm', icon: 'storm' },
    96: { label: 'Thunderstorm + hail', icon: 'storm' },
    99: { label: 'Thunderstorm + hail', icon: 'storm' }
};

function wmoInfo(code) {
    return WMO[code] || { label: 'Unknown', icon: 'cloudy' };
}


function iconSvg(kind, size = 88) {
    const c = {
        clear: `<circle cx="32" cy="32" r="13" fill="var(--amber)"/><g stroke="var(--amber)" stroke-width="3" stroke-linecap="round"><line x1="32" y1="4" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="60"/><line x1="4" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="60" y2="32"/><line x1="12.7" y1="12.7" x2="18.3" y2="18.3"/><line x1="45.7" y1="45.7" x2="51.3" y2="51.3"/><line x1="12.7" y1="51.3" x2="18.3" y2="45.7"/><line x1="45.7" y1="18.3" x2="51.3" y2="12.7"/></g>`,

        partly: `<circle cx="24" cy="26" r="11" fill="var(--amber)"/><path d="M20 44a13 13 0 1 1 24-9 10 10 0 0 1-3 19H24a10 10 0 0 1-4-10z" fill="var(--mist)" opacity="0.9"/>`,

        cloudy: `<path d="M14 44a13 13 0 1 1 24-9 10 10 0 0 1-3 19H18a10 10 0 0 1-4-10z" fill="var(--mist)"/>`,

        fog: `<g stroke="var(--paper-dim)" stroke-width="3" stroke-linecap="round"><line x1="10" y1="24" x2="54" y2="24"/><line x1="16" y1="34" x2="48" y2="34"/><line x1="10" y1="44" x2="54" y2="44"/></g>`,

        rain: `<path d="M14 34a13 13 0 1 1 24-9 10 10 0 0 1-3 19H18a10 10 0 0 1-4-10z" fill="var(--mist)"/><g stroke="var(--mist)" stroke-width="3" stroke-linecap="round"><line x1="22" y1="48" x2="19" y2="58"/><line x1="32" y1="48" x2="29" y2="58"/><line x1="42" y1="48" x2="39" y2="58"/></g>`,

        snow: `<path d="M14 34a13 13 0 1 1 24-9 10 10 0 0 1-3 19H18a10 10 0 0 1-4-10z" fill="var(--paper-dim)"/><g stroke="var(--paper)" stroke-width="3" stroke-linecap="round"><line x1="22" y1="50" x2="22" y2="58"/><line x1="32" y1="50" x2="32" y2="58"/><line x1="42" y1="50" x2="42" y2="58"/></g>`,

        storm: `<path d="M14 32a13 13 0 1 1 24-9 10 10 0 0 1-3 19H18a10 10 0 0 1-4-10z" fill="var(--paper-dim)"/><polygon points="34,44 24,44 30,54 27,54 36,64 33,54 38,54" fill="var(--amber)"/>`
    };

    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">${c[kind] || c.cloudy}</svg>`;
}


const WEATHER_TAGS = {
    clear: 'Sunny sky',
    partly: 'Partly cloudy',
    cloudy: 'Cloudy sky',
    fog: 'Foggy',
    rain: 'Raining',
    snow: 'Snowing',
    storm: 'Thunderstorm'
};


// ---------- Sky Theme ----------
function applySkyTheme(kind, isDay) {

    const themes = {
        clear: isDay
            ? ['#1c2c46', '#2c4368', '#0e1420']
            : ['#0a0e1c', '#141b30', '#05070d'],

        partly: isDay
            ? ['#1a2436', '#2a3550', '#0e1420']
            : ['#0c111e', '#161f34', '#060810'],

        cloudy: ['#1a1f2b', '#232a38', '#0c0f16'],
        fog: ['#1e222a', '#282d37', '#101318'],
        rain: ['#0f1526', '#141c30', '#070a12'],
        snow: ['#1c2230', '#28303f', '#0d1017'],
        storm: ['#100e1c', '#1a1730', '#06050c']
    };

    const t = themes[kind] || themes.cloudy;

    document.documentElement.style.setProperty('--sky-a', t[0]);
    document.documentElement.style.setProperty('--sky-b', t[1]);
    document.documentElement.style.setProperty('--sky-c', t[2]);

    const tagColors = {
        clear: '#ffb454',
        partly: '#7fd8e8',
        cloudy: '#c9c3b3',
        fog: '#c9c3b3',
        rain: '#7fd8e8',
        snow: '#e8f0f7',
        storm: '#ffb454'
    };

    document.documentElement.style.setProperty(
        '--sky-tag',
        tagColors[kind] || '#7fd8e8'
    );

    document.getElementById('weatherTag').style.display = 'inline-flex';

    document.getElementById('weatherTagText').textContent =
        WEATHER_TAGS[kind] || 'Cloudy sky';
}


// ---------- Animated Background ----------
const canvas = document.getElementById('weatherCanvas');
const ctx = canvas.getContext('2d');

const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;


function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();


let particles = [];
let animId = null;


function initParticles(type) {

    particles = [];

    const count = type === 'snow'
        ? 90
        : (type === 'stormrain' ? 170 : 130);

    for (let i = 0; i < count; i++) {

        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,

            len: type === 'snow'
                ? Math.random() * 3 + 2
                : Math.random() * 18 + 12,

            speed: type === 'snow'
                ? Math.random() * 1 + 0.6
                : Math.random() * 6 + 9,

            drift: type === 'snow'
                ? (Math.random() - 0.5) * 1
                : -1.5 - Math.random() * 1.5,

            opacity: Math.random() * 0.5 + 0.35,
            radius: Math.random() * 1.6 + 0.8
        });
    }
}


function drawFrame(type) {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach(p => {

        if (type === 'snow') {

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);

            ctx.fillStyle = `rgba(255,255,255,${p.opacity})`;
            ctx.fill();

            p.y += p.speed;
            p.x += p.drift;

        } else {

            ctx.strokeStyle = `rgba(190,215,255,${p.opacity})`;
            ctx.lineWidth = 1.3;

            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.drift * 3, p.y + p.len);
            ctx.stroke();

            p.y += p.speed;
            p.x += p.drift;
        }

        if (p.y > canvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * canvas.width;
        }

        if (p.x > canvas.width + 20) p.x = -20;
        if (p.x < -20) p.x = canvas.width + 20;

    });
}


function animateParticles(type) {

    drawFrame(type);

    if (reduceMotion) return;

    animId = requestAnimationFrame(() => animateParticles(type));
}


function stopParticles() {

    if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = [];
}


let lightningTimer = null;


function startLightning() {

    if (reduceMotion) return;

    const flash = document.getElementById('lightningFlash');

    function strike() {

        flash.style.transition = 'none';
        flash.style.opacity = (0.55 + Math.random() * 0.35).toString();

        requestAnimationFrame(() => {
            flash.style.transition = 'opacity 0.5s ease';
            flash.style.opacity = '0';
        });

        if (Math.random() > 0.6) {

            setTimeout(() => {

                flash.style.transition = 'none';
                flash.style.opacity = (0.3 + Math.random() * 0.3).toString();

                requestAnimationFrame(() => {
                    flash.style.transition = 'opacity 0.4s ease';
                    flash.style.opacity = '0';
                });

            }, 180);
        }

        lightningTimer = setTimeout(
            strike,
            2500 + Math.random() * 5500
        );
    }

    lightningTimer = setTimeout(
        strike,
        1000 + Math.random() * 1500
    );
}


function stopLightning() {

    if (lightningTimer) {
        clearTimeout(lightningTimer);
        lightningTimer = null;
    }

    document.getElementById('lightningFlash').style.transition =
        'opacity 0.3s ease';

    document.getElementById('lightningFlash').style.opacity = '0';
}


function cloudsHtml(count, dark) {

    let html = '';

    for (let i = 0; i < count; i++) {

        const top = 4 + Math.random() * 26;
        const scale = 0.7 + Math.random() * 0.9;
        const duration = 38 + Math.random() * 42;
        const delay = -Math.random() * 40;

        const opacity = dark
            ? 0.55 + Math.random() * 0.2
            : 0.32 + Math.random() * 0.25;

        html += `<div class="cloud ${dark ? 'cloud-dark' : ''}"
            style="top:${top}%; transform:scale(${scale});
            animation-duration:${duration}s;
            animation-delay:${delay}s;
            opacity:${opacity};"></div>`;
    }

    return html;
}


function fogHtml() {

    let html = '';

    for (let i = 0; i < 4; i++) {

        html += `<div class="fog-band"
            style="top:${12 + i * 20}%;
            animation-duration:${22 + i * 7}s;
            opacity:${0.22 + i * 0.06};"></div>`;
    }

    return html;
}


function starsHtml() {

    let html = '';

    for (let i = 0; i < 45; i++) {

        html += `<div class="star"
            style="top:${Math.random() * 55}%;
            left:${Math.random() * 100}%;
            animation-delay:${(Math.random() * 4).toFixed(2)}s;"></div>`;
    }

    return html;
}


function buildSkyLayer(kind, isDay) {

    const sky = document.getElementById('skyLayer');

    sky.innerHTML = '';

    if (kind === 'clear') {

        sky.innerHTML = isDay
            ? `<div class="sun-glow"></div><div class="sun-rays"></div>`
            : `<div class="moon-glow"></div>${starsHtml()}`;

    } else if (kind === 'partly') {

        sky.innerHTML =
            (isDay
                ? `<div class="sun-glow small"></div>`
                : `<div class="moon-glow small"></div>`) +
            cloudsHtml(3, false);

    } else if (kind === 'cloudy') {

        sky.innerHTML = cloudsHtml(5, false);

    } else if (kind === 'fog') {

        sky.innerHTML = fogHtml();

    } else if (kind === 'rain') {

        sky.innerHTML = cloudsHtml(4, true);

    } else if (kind === 'storm') {

        sky.innerHTML = cloudsHtml(5, true);

    } else if (kind === 'snow') {

        sky.innerHTML = cloudsHtml(3, false);
    }
}


function setWeatherScene(kind, isDay) {

    stopParticles();
    stopLightning();

    buildSkyLayer(kind, isDay);
    applySkyTheme(kind, isDay);

    if (kind === 'rain') {

        initParticles('rain');
        animateParticles('rain');

    } else if (kind === 'storm') {

        initParticles('stormrain');
        animateParticles('stormrain');
        startLightning();

    } else if (kind === 'snow') {

        initParticles('snow');
        animateParticles('snow');
    }
}


// ---------- DOM Elements ----------
const cityInput = document.getElementById('cityInput');
const suggestionsBox = document.getElementById('suggestions');

const searchBtn = document.getElementById('searchBtn');
const geoBtn = document.getElementById('geoBtn');

const loadingMsg = document.getElementById('loadingMsg');
const errorMsg = document.getElementById('errorMsg');
const idleMsg = document.getElementById('idleMsg');
const results = document.getElementById('results');


// ---------- Application State ----------
function setState(state, message) {

    loadingMsg.classList.remove('show');
    errorMsg.classList.remove('show');
    idleMsg.classList.remove('show');
    results.classList.remove('show');

    if (state === 'loading') {
        loadingMsg.classList.add('show');
    }

    if (state === 'error') {
        errorMsg.textContent =
            message || 'Something went wrong. Try another city.';

        errorMsg.classList.add('show');
    }

    if (state === 'idle') {
        idleMsg.classList.add('show');
    }

    if (state === 'results') {
        results.classList.add('show');
    }
}


// ---------- City Autocomplete ----------
let geoDebounce;

cityInput.addEventListener('input', () => {

    clearTimeout(geoDebounce);

    const q = cityInput.value.trim();

    if (q.length < 2) {
        suggestionsBox.classList.remove('show');
        return;
    }

    geoDebounce = setTimeout(() => fetchSuggestions(q), 300);
});


document.addEventListener('click', (e) => {

    if (
        !suggestionsBox.contains(e.target) &&
        e.target !== cityInput
    ) {
        suggestionsBox.classList.remove('show');
    }
});


// ---------- Fetch City Suggestions Through Backend ----------
async function fetchSuggestions(q) {

    try {

        const res = await fetch(
            `/api/weather/search?q=${encodeURIComponent(q)}`
        );

        if (!res.ok) {
            throw new Error('City search failed');
        }

        const data = await res.json();

        if (!data.results || data.results.length === 0) {
            suggestionsBox.classList.remove('show');
            return;
        }

        suggestionsBox.innerHTML = data.results.map(r => `

            <div class="suggestion-item"
                data-lat="${r.latitude}"
                data-lon="${r.longitude}"
                data-name="${r.name}"
                data-country="${r.country || ''}">

                <span class="place">
                    ${r.name}${r.admin1 ? ', ' + r.admin1 : ''}
                </span>

                <span class="region">
                    ${r.country_code || ''}
                </span>

            </div>

        `).join('');

        suggestionsBox.classList.add('show');

        suggestionsBox
            .querySelectorAll('.suggestion-item')
            .forEach(item => {

                item.addEventListener('click', () => {

                    cityInput.value = item.dataset.name;

                    suggestionsBox.classList.remove('show');

                    loadWeather(
                        parseFloat(item.dataset.lat),
                        parseFloat(item.dataset.lon),
                        item.dataset.name,
                        item.dataset.country
                    );
                });
            });

    } catch (err) {

        console.error('Suggestion error:', err);

        suggestionsBox.classList.remove('show');
    }
}


// ---------- Search Button ----------
searchBtn.addEventListener('click', () => searchCity());

cityInput.addEventListener('keydown', (e) => {

    if (e.key === 'Enter') {
        searchCity();
    }
});


// ---------- Search City Through Backend ----------
async function searchCity() {

    const q = cityInput.value.trim();

    if (!q) return;

    setState('loading');

    try {

        const res = await fetch(
            `/api/weather/search?q=${encodeURIComponent(q)}`
        );

        if (!res.ok) {
            throw new Error('City search failed');
        }

        const data = await res.json();

        if (!data.results || data.results.length === 0) {

            setState(
                'error',
                `No city found matching "${q}". Try a different spelling.`
            );

            return;
        }

        const r = data.results[0];

        loadWeather(
            r.latitude,
            r.longitude,
            r.name,
            r.country || ''
        );

    } catch (err) {

        console.error('City search error:', err);

        setState(
            'error',
            'Could not reach the weather service. Check your connection and try again.'
        );
    }
}


// ---------- Current Location ----------
geoBtn.addEventListener('click', () => {

    if (!navigator.geolocation) {

        setState(
            'error',
            'Geolocation is not supported by this browser.'
        );

        return;
    }

    setState('loading');

    navigator.geolocation.getCurrentPosition(

        (pos) => {

            loadWeather(
                pos.coords.latitude,
                pos.coords.longitude,
                'Your Location',
                ''
            );
        },

        () => {

            setState(
                'error',
                'Location access denied. Try searching a city name instead.'
            );
        }
    );
});


// ---------- Main Weather API ----------
async function loadWeather(lat, lon, name, country) {

    setState('loading');

    try {

        // Request weather data from our Express backend.
        const res = await fetch(
            `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
        );

        if (!res.ok) {
            throw new Error('Weather service error');
        }

        const data = await res.json();

        // Display weather on existing dashboard.
        renderWeather(data, name, country);

        setState('results');


        // ---------- Save Search History in MongoDB ----------
        try {

            const historyRes = await fetch('/api/history', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({

                    city: name,
                    country: country,
                    latitude: lat,
                    longitude: lon

                })
            });

            if (!historyRes.ok) {

                console.error(
                    'Could not save search history:',
                    await historyRes.text()
                );
            }

        } catch (historyError) {

            // Weather display should continue even if history saving fails.
            console.error(
                'Search history error:',
                historyError
            );
        }

    } catch (err) {

        console.error('Weather error:', err);

        setState(
            'error',
            'Could not load weather data for this location. Please try again.'
        );
    }
}


// ---------- Render Weather Dashboard ----------
function renderWeather(data, name, country) {

    const cur = data.current;

    const info = wmoInfo(cur.weather_code);

    const isDay = cur.is_day === 1;


    // Change background according to weather.
    setWeatherScene(info.icon, isDay);


    // Main Weather Information.
    document.getElementById('heroLoc').textContent =
        country ? `${country} · Current conditions` : 'Current conditions';

    document.getElementById('heroCity').textContent = name;

    document.getElementById('heroTemp').innerHTML =
        `${Math.round(cur.temperature_2m)}<span>°C</span>`;

    document.getElementById('heroCond').textContent = info.label;

    document.getElementById('heroFeels').textContent =
        `${Math.round(cur.apparent_temperature)}°C`;

    document.getElementById('heroHigh').textContent =
        `${Math.round(data.daily.temperature_2m_max[0])}°`;

    document.getElementById('heroLow').textContent =
        `${Math.round(data.daily.temperature_2m_min[0])}°`;

    document.getElementById('heroIcon').innerHTML =
        iconSvg(info.icon, 100);


    // ---------- Weather Instruments ----------
    const humidity = cur.relative_humidity_2m;

    document.getElementById('humidityVal').innerHTML =
        `${humidity}<small>%</small>`;

    const ring = document.getElementById('humidityRing');

    const circumference = 163.4;

    ring.style.strokeDashoffset =
        circumference - (circumference * humidity / 100);


    document.getElementById('windVal').innerHTML =
        `${Math.round(cur.wind_speed_10m)}<small>km/h</small>`;

    document.getElementById('pressureVal').innerHTML =
        `${Math.round(cur.surface_pressure)}<small>hPa</small>`;

    document.getElementById('uvVal').innerHTML =
        `${Number(data.daily.uv_index_max[0]).toFixed(1)}<small></small>`;


    // ---------- Next 24 Hours ----------
    const nowIso = data.current.time;

    const startIdx = data.hourly.time.findIndex(
        t => t >= nowIso
    );

    const idx0 = startIdx >= 0 ? startIdx : 0;

    const track = document.getElementById('hourlyTrack');

    track.innerHTML = data.hourly.time
        .slice(idx0, idx0 + 24)
        .map((t, i) => {

            const hr = new Date(t).getHours();

            const label =
                hr === 0 ? '12A' :
                hr === 12 ? '12P' :
                hr > 12 ? `${hr - 12}P` :
                `${hr}A`;

            const temp = Math.round(
                data.hourly.temperature_2m[idx0 + i]
            );

            const hInfo = wmoInfo(
                data.hourly.weather_code[idx0 + i]
            );

            return `
                <div class="hour-col">

                    <div class="hour-time">
                        ${i === 0 ? 'NOW' : label}
                    </div>

                    ${iconSvg(hInfo.icon, 30)}

                    <div class="hour-temp">
                        ${temp}°
                    </div>

                </div>
            `;

        }).join('');


    // ---------- 5-Day Forecast ----------
    const grid = document.getElementById('forecastGrid');

    grid.innerHTML = data.daily.time
        .slice(0, 5)
        .map((t, i) => {

            const d = new Date(t + 'T12:00:00');

            const dayName =
                i === 0
                    ? 'Today'
                    : d.toLocaleDateString(undefined, {
                        weekday: 'short'
                    });

            const dInfo = wmoInfo(
                data.daily.weather_code[i]
            );

            return `
                <div class="day-card">

                    <div class="day-name">
                        ${dayName}
                    </div>

                    ${iconSvg(dInfo.icon, 44)}

                    <div class="day-range">
                        <span class="hi">
                            ${Math.round(data.daily.temperature_2m_max[i])}°
                        </span>

                        /

                        <span class="lo">
                            ${Math.round(data.daily.temperature_2m_min[i])}°
                        </span>
                    </div>

                    <div class="day-pop">
                        💧 ${data.daily.precipitation_probability_max[i] ?? 0}%
                    </div>

                </div>
            `;

        }).join('');
}


// ---------- Default Weather: Kolkata ----------
loadWeather(
    22.5726,
    88.3639,
    'Kolkata',
    'IN'
);
