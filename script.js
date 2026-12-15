const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const statusMsg = document.getElementById("statusMsg");
const weatherResult = document.getElementById("weatherResult");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const STORAGE_KEY = "recentWeatherCities";


function getWeatherDescription(code) {
  if (code === 0) return "سماء صافية";
  if (code >= 1 && code <= 3) return "غائم جزئياً";
  if (code === 45 || code === 48) return "ضباب";
  if (code >= 51 && code <= 67) return "أمطار خفيفة إلى متوسطة";
  if (code >= 71 && code <= 77) return "ثلوج";
  if (code >= 80 && code <= 82) return "زخات مطر";
  if (code >= 95) return "عاصفة رعدية";
  return "حالة طقس متقلبة";
}


async function fetchWeatherByCity(cityName) {
  const cleanCity = cityName.trim();
  if (!cleanCity) return;

  statusMsg.style.color = "#475569";
  statusMsg.textContent = "جاري البحث عن بيانات الطقس...";
  weatherResult.classList.add("hidden");

  try {
    
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=ar&format=json`;
    const geoResponse = await fetch(geoUrl);

    if (!geoResponse.ok) {
      throw new Error("تعذر الاتصال بخدمة تحديد المواقع");
    }

    const geoData = await geoResponse.json();
    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("لم يتم العثور على المدينة، تأكد من كتابة الاسم بشكل صحيح");
    }

    const place = geoData.results[0];

  
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
    const weatherResponse = await fetch(weatherUrl);

    if (!weatherResponse.ok) {
      throw new Error("تعذر جلب بيانات الطقس");
    }

    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

  
    renderWeather(place, current);
    saveCityToHistory(place.name);
    statusMsg.textContent = "";
  } catch (error) {
    statusMsg.style.color = "#b91c1c";
    statusMsg.textContent = error.message || "حدث خطأ غير متوقع";
  }
}


function renderWeather(place, current) {
  const countryText = place.country ? `، ${place.country}` : "";
  const description = getWeatherDescription(current.weather_code);

  weatherResult.innerHTML = `
    <h3>${place.name}${countryText}</h3>
    <div class="temp">${current.temperature_2m}°C</div>
    <div class="details">
      <p><strong>الحالة:</strong> ${description}</p>
      <p><strong>الرطوبة:</strong> ${current.relative_humidity_2m}%</p>
      <p><strong>سرعة الرياح:</strong> ${current.wind_speed_10m} كم/س</p>
    </div>
  `;

  weatherResult.classList.remove("hidden");
}


function getHistory() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}


function saveCityToHistory(cityName) {
  let history = getHistory();


  history = history.filter((item) => item.toLowerCase() !== cityName.toLowerCase());
  history.unshift(cityName);

  if (history.length > 6) {
    history = history.slice(0, 6);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = getHistory();
  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML = `<span style="font-size: 13px; color: #64748b;">لا توجد عمليات بحث سابقة بعد.</span>`;
    return;
  }

  history.forEach((city) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "history-item";
    btn.textContent = city;
    btn.addEventListener("click", () => {
      cityInput.value = city;
      fetchWeatherByCity(city);
    });
    historyList.appendChild(btn);
  });
}


searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  fetchWeatherByCity(cityInput.value);
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
});


renderHistory();
