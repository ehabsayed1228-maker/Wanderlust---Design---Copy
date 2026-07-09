// =============================================================================
// 1. نظام التنقل والتبديل بين الواجهات (Navigation) - Classic OOP
// =============================================================================
function NavigationManager(navItemsSelector, viewsSelector) {
  this.navItemsSelector = navItemsSelector || ".nav-item";
  this.viewsSelector = viewsSelector || ".view";

  this.navItems = document.querySelectorAll(this.navItemsSelector);
  this.views = document.querySelectorAll(this.viewsSelector);

  if (this.navItems.length > 0) {
    this.init();
  }
}

NavigationManager.prototype.init = function () {
  var self = this;
  for (var i = 0; i < this.navItems.length; i++) {
    var item = this.navItems[i];

    // استخدام .bind(this) لضمان أن الكلمة المفتاحية 'this' داخل handleNavClick تشير للكائن البرمجي وليس لعنصر الـ HTML
    item.addEventListener("click", this.handleNavClick.bind(this, item));
  }
};

NavigationManager.prototype.handleNavClick = function (clickedItem, event) {
  for (var i = 0; i < this.navItems.length; i++) {
    this.navItems[i].classList.remove("active");
  }
  for (var j = 0; j < this.views.length; j++) {
    this.views[j].classList.remove("active");
  }

  clickedItem.classList.add("active");

  var targetSelector = clickedItem.getAttribute("href");
  if (targetSelector && targetSelector !== "#") {
    var targetElement = document.querySelector(targetSelector);
    if (targetElement) {
      targetElement.classList.add("active");
    }
  }
};

// =============================================================================
// 2. نظام الوقت والتاريخ التلقائي (Current Date & Time) - Classic OOP
// =============================================================================
function DateTimeTracker(elementId, intervalMs) {
  this.clockElement = document.getElementById(elementId || "current-datetime");
  this.intervalMs = intervalMs || 1000;
  this.timerId = null;

  if (this.clockElement) {
    this.start();
  }
}
DateTimeTracker.prototype.updateDisplay = function () {
  this.clockElement.textContent = new Date().toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

DateTimeTracker.prototype.start = function () {
  this.updateDisplay();

  this.timerId = setInterval(this.updateDisplay.bind(this), this.intervalMs);
};

var appNavigation = new NavigationManager();
var appClock = new DateTimeTracker();

// =============================================================================
// 3. تحديد عناصر الـ DOM والتكوينات الأساسية
// =============================================================================

const countrySelect = document.getElementById("global-country");
const citySelect = document.getElementById("global-city");
const yearSelect = document.getElementById("global-year");
const statCountries = document.getElementById("stat-countries");
const statHolidays = document.getElementById("stat-holidays");
const destinationContainer = document.getElementById("selected-destination");
const countryFlagImg = document.getElementById("selected-country-flag");
const countryNameSpan = document.getElementById("selected-country-name");
const cityNameSpan = document.getElementById("selected-city-name");
const holidayContent = document.getElementById("holidays-content");

// =============================================================================
//4. close button
//==============================================================================
document
  .getElementById("clear-selection-btn")
  .addEventListener("click", function () {
    document.getElementById("selected-destination").style.display = "none";
  });
//==============================================================================
// 5. countries
// =============================================================================
async function loadCountries() {
  if (!countrySelect) return;
  try {
    const response = await fetch(
      "https://date.nager.at/api/v3/AvailableCountries",
    );
    if (!response.ok) throw new Error("فشل في جلب قائمة الدول");

    const countries = await response.json();
    if (statCountries) statCountries.textContent = countries.length;

    countrySelect.innerHTML = '<option value="">Select Country</option>';
    countries.forEach((country) => {
      countrySelect.innerHTML += `<option value="${country.countryCode}">${country.name}</option>`;
    });

    updateHeaderParagraph();
  } catch (error) {
    console.error("حدث خطأ أثناء تحميل الدول:", error);
  }
}

function updateHeaderParagraph() {
  const headerText = document.querySelector(".view-header-content p");
  if (headerText && countrySelect && countrySelect.value) {
    headerText.innerHTML = `Browse public holidays for ${countrySelect.value} and plan your trips around them`;
  }
}

loadCountries();

// =============================================================================
// 5. الـ Event Listener الرئيسي عند تغيير الدولة أو السنة
// =============================================================================
async function handleCountryOrYearChange() {
  if (!countrySelect) return;

  const countryCode = countrySelect.value
    ? countrySelect.value.toLowerCase()
    : "";
  const selectedCountryName =
    countrySelect.options[countrySelect.selectedIndex]?.text.trim() || "";
  const currentYear = yearSelect?.value || new Date().getFullYear();

  if (!countryCode || selectedCountryName === "Select Country") {
    if (destinationContainer) destinationContainer.style.display = "none";
    return;
  }

  updateHeaderParagraph();

  try {
    const res = await fetch(
      `https://api.restcountries.com/countries/v5?codes.alpha_2=${countryCode}&response_fields_omit=names.translations&pretty=1`,
      {
        headers: {
          Authorization: "Bearer rc_live_12aa23676585478da4490a5d0e30d8c3",
        },
      },
    );

    let capitalCity = "No Capital";
    let flagUrl = `https://flagcdn.com/w80/${countryCode}.png`;
    let finalCountryName = selectedCountryName;

    let lat = 30.0444;
    let lon = 31.2357;

    if (res.ok) {
      const resData = await res.json();
      const countryData =
        resData?.data?.objects?.[0] ||
        (Array.isArray(resData) ? resData[0] : resData);
      console.log(resData);

      if (countryData) {
        const capField = countryData.capital || countryData.capitals;
        if (capField) {
          if (typeof capField === "string") capitalCity = capField;
          else if (Array.isArray(capField) && capField.length > 0) {
            capitalCity =
              typeof capField[0] === "object"
                ? capField[0].name || Object.values(capField[0])[0]
                : capField[0];
          } else if (typeof capField === "object") {
            capitalCity =
              capField.name || capField.common || Object.values(capField)[0];
          }
        }
        // فك العلم والاسم بأمان
        flagUrl = countryData.flags?.png || countryData.flag?.png || flagUrl;
        finalCountryName =
          countryData.names?.common ||
          countryData.name?.common ||
          finalCountryName;

        if (
          countryData.capitalInfo &&
          countryData.capitalInfo.latlng &&
          countryData.capitalInfo.latlng.length === 2
        ) {
          lat = countryData.capitalInfo.latlng[0];
          lon = countryData.capitalInfo.latlng[1];
        } else if (countryData.latlng && countryData.latlng.length === 2) {
          lat = countryData.latlng[0];
          lon = countryData.latlng[1];
        }

        updateCountryDashboard(countryData);
      }
    }

    if (citySelect)
      citySelect.innerHTML = `<option value="${capitalCity}" selected>${capitalCity}</option>`;
    if (countryNameSpan) countryNameSpan.innerText = finalCountryName;
    if (cityNameSpan) cityNameSpan.innerText = `• ${capitalCity}`;
    if (countryFlagImg) {
      countryFlagImg.src = flagUrl;
      countryFlagImg.alt = finalCountryName;
    }
    if (destinationContainer) destinationContainer.style.display = "flex";

    loadHolidays(countryCode.toUpperCase(), currentYear);
    renderLongWeekends(
      countryCode.toUpperCase(),
      finalCountryName,
      flagUrl,
      currentYear,
    );

    updateWeatherForecast(capitalCity, lat, lon, finalCountryName, flagUrl);
    updateSunTimes(lat, lon, capitalCity);

    fetchTicketmasterEvents(capitalCity, countryCode);
  } catch (error) {
    console.error("حدث خطأ أثناء معالجة تغيير الدولة:", error);
  }
}

if (countrySelect)
  countrySelect.addEventListener("change", handleCountryOrYearChange);
if (yearSelect)
  yearSelect.addEventListener("change", handleCountryOrYearChange);

// =============================================================================
// 6. Dashboard Country Info
// =============================================================================
function updateCountryDashboard(countryData) {
  var dashboardContainer = document.getElementById("dashboard-country-info");
  if (!dashboardContainer) return;

  var commonName = "Unknown";
  if (countryData && countryData.names) {
    if (countryData.names.common) {
      commonName = countryData.names.common;
    }
  }

  var officialName = "No Official Name";
  if (countryData && countryData.names) {
    if (countryData.names.official) {
      officialName = countryData.names.official;
    }
  }

  var flagUrl = "";
  if (countryData && countryData.flag) {
    if (countryData.flag.url_png) {
      flagUrl = countryData.flag.url_png;
    } else if (countryData.flag.url_svg) {
      flagUrl = countryData.flag.url_svg;
    }
  }

  var region = countryData.region || "";
  var subregion = countryData.subregion || "";
  var regionText = subregion ? region + " • " + subregion : region;

  var capital = "No Capital";
  if (countryData && countryData.capitals) {
    if (countryData.capitals.length > 0) {
      var capObj = countryData.capitals[0];
      if (capObj && capObj.name) {
        capital = capObj.name;
      } else if (typeof capObj === "string") {
        capital = capObj;
      }
    }
  }

  var population = countryData.population
    ? countryData.population.toLocaleString()
    : "0";
  var area = "0";
  if (countryData && countryData.area) {
    if (typeof countryData.area === "object") {
      if (
        countryData.area.kilometers !== undefined &&
        countryData.area.kilometers !== null
      ) {
        area = countryData.area.kilometers.toLocaleString();
      } else if (countryData.area.value) {
        area = countryData.area.value.toLocaleString();
      }
    } else {
      area = countryData.area.toLocaleString();
    }
  }
  var continent = region;
  if (countryData && countryData.continents) {
    if (countryData.continents.length > 0) {
      continent = countryData.continents[0];
    }
  }
  if (
    countryData.data &&
    countryData.data.objects &&
    countryData.data.objects[0] &&
    countryData.data.objects[0].codes
  ) {
    console.log(countryData.data.objects[0].codes.alpha_2);
  }

  var callingCode = "N/A";
  if (countryData && countryData.calling_codes) {
    if (countryData.calling_codes.length > 0) {
      callingCode = "+" + countryData.calling_codes[0];
    }
  }

  var drivingSide = "Right";
  if (countryData.car && countryData.car.side) {
    drivingSide =
      countryData.car.side.charAt(0).toUpperCase() +
      countryData.car.side.slice(1);
  }

  var weekStarts = "Sunday";
  if (countryData.startOfWeek) {
    weekStarts =
      countryData.startOfWeek.charAt(0).toUpperCase() +
      countryData.startOfWeek.slice(1);
  }

  var currencyText = "N/A";
  if (countryData.currencies) {
    var currencyArr = [];
    var currencyKeys = Object.keys(countryData.currencies);

    for (var i = 0; i < currencyKeys.length; i++) {
      var curr = countryData.currencies[currencyKeys[i]];
      currencyArr.push(curr.name + " (" + (curr.symbol || "") + ")");
    }
    currencyText = currencyArr.join(", ");
  }

  var languagesText = "N/A";
  if (countryData && countryData.languages) {
    var langArr = [];

    for (var j = 0; j < countryData.languages.length; j++) {
      var langObj = countryData.languages[j];

      if (langObj && langObj.name) {
        langArr.push(langObj.name);
      } else if (typeof langObj === "string") {
        langArr.push(langObj);
      }
    }

    if (langArr.length > 0) {
      languagesText = langArr.join(", ");
    }
  }

  var neighborsHtml = '<span class="extra-tag">No land borders</span>';
  if (countryData.borders && countryData.borders.length > 0) {
    var borderArr = [];
    for (var k = 0; k < countryData.borders.length; k++) {
      borderArr.push(
        '<span class="extra-tag border-tag">' +
          countryData.borders[k] +
          "</span>",
      );
    }
    neighborsHtml = borderArr.join("");
  }

  var timezoneOffset =
    countryData.timezones && countryData.timezones.length > 0
      ? countryData.timezones[0]
      : "UTC";
  var localTimeFormatted = getCountryLocalTime(timezoneOffset);

  var mapsLink =
    countryData.maps && countryData.maps.googleMaps
      ? countryData.maps.googleMaps
      : "https://www.google.com/maps/place/$" + encodeURIComponent(commonName);

  dashboardContainer.innerHTML =
    '<div class="dashboard-country-header">' +
    '<img src="' +
    flagUrl +
    '" alt="' +
    commonName +
    '" class="dashboard-country-flag" />' +
    '<div class="dashboard-country-title">' +
    "<h3>" +
    commonName +
    "</h3>" +
    '<p class="official-name">' +
    officialName +
    "</p>" +
    '<span class="region"><i class="fa-solid fa-location-dot"></i> ' +
    regionText +
    "</span>" +
    "</div>" +
    "</div>" +
    '<div class="dashboard-local-time">' +
    '<div class="local-time-display">' +
    '<i class="fa-solid fa-clock"></i>' +
    '<span class="local-time-value" id="country-local-time">' +
    localTimeFormatted +
    "</span>" +
    '<span class="local-time-zone">' +
    timezoneOffset +
    "</span>" +
    "</div>" +
    "</div>" +
    '<div class="dashboard-country-grid">' +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-building-columns"></i>' +
    '<span class="label">Capital</span>' +
    '<span class="value">' +
    capital +
    "</span>" +
    "</div>" +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-users"></i>' +
    '<span class="label">Population</span>' +
    '<span class="value">' +
    population +
    "</span>" +
    "</div>" +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-ruler-combined"></i>' +
    '<span class="label">Area</span>' +
    '<span class="value">' +
    area +
    " km²</span>" +
    "</div>" +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-globe"></i>' +
    '<span class="label">Continent</span>' +
    '<span class="value">' +
    continent +
    "</span>" +
    "</div>" +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-phone"></i>' +
    '<span class="label">Calling Code</span>' +
    '<span class="value">' +
    callingCode +
    "</span>" +
    "</div>" +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-car"></i>' +
    '<span class="label">Driving Side</span>' +
    '<span class="value">' +
    drivingSide +
    "</span>" +
    "</div>" +
    '<div class="dashboard-country-detail">' +
    '<i class="fa-solid fa-calendar-week"></i>' +
    '<span class="label">Week Starts</span>' +
    '<span class="value">' +
    weekStarts +
    "</span>" +
    "</div>" +
    "</div>" +
    '<div class="dashboard-country-extras">' +
    '<div class="dashboard-country-extra">' +
    '<h4><i class="fa-solid fa-coins"></i> Currency</h4>' +
    '<div class="extra-tags">' +
    '<span class="extra-tag">' +
    currencyText +
    "</span>" +
    "</div>" +
    "</div>" +
    '<div class="dashboard-country-extra">' +
    '<h4><i class="fa-solid fa-language"></i> Languages</h4>' +
    '<div class="extra-tags">' +
    '<span class="extra-tag">' +
    languagesText +
    "</span>" +
    "</div>" +
    "</div>" +
    '<div class="dashboard-country-extra">' +
    '<h4><i class="fa-solid fa-map-location-dot"></i> Neighbors</h4>' +
    '<div class="extra-tags">' +
    neighborsHtml +
    "</div>" +
    "</div>" +
    "</div>" +
    '<div class="dashboard-country-actions">' +
    '<a href="' +
    mapsLink +
    '" target="_blank" class="btn-map-link">' +
    '<i class="fa-solid fa-map"></i> View on Google Maps' +
    "</a>" +
    "</div>";
}

function getCountryLocalTime(offsetString) {
  try {
    const now = new Date();
    const utcOffset = now.getTimezoneOffset();
    const utcTime = new Date(now.getTime() + utcOffset * 60000);

    const match = offsetString.match(/UTC([+-])(\d+):(\d+)/);
    if (!match) {
      return now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    }

    const sign = match[1] === "+" ? 1 : -1;
    const hours = parseInt(match[2], 10);
    const minutes = parseInt(match[3], 10);

    const totalOffsetMinutes = sign * (hours * 60 + minutes);
    const targetLocalTime = new Date(
      utcTime.getTime() + totalOffsetMinutes * 60000,
    );

    return targetLocalTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch (e) {
    return new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  }
}

// =============================================================================
// 7.  Public Holidays
// =============================================================================

async function loadHolidays(countryCode, year) {
  if (!countryCode || !year || !holidayContent) return;

  var holidaysURL =
    "https://date.nager.at/api/v3/PublicHolidays/" + year + "/" + countryCode;

  try {
    var response = await fetch(holidaysURL);
    if (!response.ok) {
      throw new Error("فشل في جلب الإجازات");
    }

    var responseText = await response.text();
    var holidays = [];

    if (responseText && responseText.trim().length > 0) {
      holidays = JSON.parse(responseText);
    } else {
      holidays = [];
    }

    if (statHolidays) {
      statHolidays.textContent = holidays.length;
    }

    holidayContent.innerHTML = "";

    var favorites = [];
    var localFavs = localStorage.getItem("app_favorites");
    if (localFavs) {
      favorites = JSON.parse(localFavs);
    }

    var cleanCountryName = "Country";
    if (typeof countryNameSpan === "object" && countryNameSpan !== null) {
      cleanCountryName =
        countryNameSpan.textContent || countryNameSpan.innerText || "Country";
    } else if (typeof countryNameSpan === "string") {
      cleanCountryName = countryNameSpan;
    }

    var cleanYear = year;
    if (typeof yearSelect === "object" && yearSelect !== null) {
      cleanYear = yearSelect.value || yearSelect.textContent || year;
    }

    var holidayheader = document.getElementById("holidayheader");
    if (holidayheader) {
      holidayheader.innerHTML = `
        <div class="view-header-icon">
          <i class="fa-solid fa-calendar-days"></i>
        </div>
        <div class="view-header-content">
          <h2>Public Holidays Explorer</h2>
          <p>
            Browse public holidays for ${cleanCountryName} and plan your trips around them
          </p>
        </div>
        <div class="view-header-selection" id="holidays-selection">
          <div class="current-selection-badge">
            <img
              src="https://flagcdn.com/w40/${countryCode.toLowerCase()}.png"
              alt="${cleanCountryName}"
              class="selection-flag"
            />
            <span>${cleanCountryName}</span>
            <span class="selection-year">${cleanYear}</span>
          </div>
        </div>
      `;
    }

    for (var i = 0; i < holidays.length; i++) {
      var holiday = holidays[i];

      var date = new Date(holiday.date);
      var day = date.getDate();
      var month = date.toLocaleString("en-US", { month: "short" });
      var weekday = date.toLocaleString("en-US", { weekday: "long" });

      // تنظيف اسم الإجازة لإنشاء معرف فريد للكارت (ID)
      var cleanName = "";
      if (holiday.name) {
        cleanName = holiday.name.replace(/\s+/g, "-").toLowerCase();
      }

      var cardId =
        "holiday-" + countryCode + "-" + holiday.date + "-" + cleanName;

      // التحقق من حالة الإعجاب بالأسلوب القديم
      var isLiked = false;
      if (favorites.indexOf(cardId) !== -1) {
        isLiked = true;
      }

      var heartIconClass = isLiked
        ? "fa-solid fa-heart"
        : "fa-regular fa-heart";

      // جلب نوع الإجازة
      var holidayType = "Public";
      if (holiday.types && holiday.types.length > 0) {
        holidayType = holiday.types.join(", ");
      }

      // إضافة كرت الإجازة الحالي إلى القائمة
      holidayContent.innerHTML += `
        <div class="holiday-card" data-id="${cardId}">
          <div class="holiday-card-header">
            <div class="holiday-date-box">
              <span class="day">${day}</span>
              <span class="month">${month}</span>
            </div>
            <button  class="holiday-action-btn">
              <i class="${heartIconClass}"></i>
            </button>
          </div>
          <h3>${holiday.name || "N/A"}</h3>
          <p class="holiday-name">${holiday.localName || ""}</p>
          <div class="holiday-card-footer">
            <span class="holiday-day-badge">
              <i class="fa-regular fa-calendar"></i> ${weekday}
            </span>
            <span class="holiday-type-badge">
              ${holidayType}
            </span>
          </div>
        </div>
      `;
    }
  } catch (error) {
    console.error("Failed to load holidays:", error);
    if (holidayContent) {
      holidayContent.innerHTML =
        '<p style="text-align:center; padding:20px;">No holidays found.</p>';
    }
  }
}

// =============================================================================
//  9. Events Explorer
// =============================================================================
async function renderLongWeekends(
  countryCode,
  countryName,
  flagUrl,
  year,
  capitalName,
) {
  var gridContainer = document.getElementById("lw-content");
  if (!gridContainer) return;

  var targetYearSelect = document.getElementById("global-year");
  var currentYear =
    year ||
    (targetYearSelect ? targetYearSelect.value : null) ||
    new Date().getFullYear();

  var cleanCapitalName = capitalName;
  var targetCitySpan = document.getElementById("selected-city-name");
  if (!cleanCapitalName && targetCitySpan) {
    cleanCapitalName = targetCitySpan.textContent || targetCitySpan.innerText;
    if (cleanCapitalName) {
      cleanCapitalName = cleanCapitalName.replace(/^•\s*/, "").trim();
    }
  }
  cleanCapitalName = cleanCapitalName || "your destination";

  var cleanCountryName = countryName || "Country";
  var targetCountrySpan = document.getElementById("selected-country-name");
  if (!countryName && targetCountrySpan) {
    cleanCountryName =
      targetCountrySpan.textContent ||
      targetCountrySpan.innerText ||
      cleanCountryName;
  }

  var eventheader = document.getElementById("eventsheader");
  if (eventheader) {
    eventheader.innerHTML =
      '<div class="view-header-content">' +
      "<h2>Events Explorer</h2>" +
      "<p>Discover concerts, sports, theatre and more in " +
      cleanCapitalName +
      "</p>" +
      "</div>" +
      '<div class="view-header-selection">' +
      '<div class="current-selection-badge">' +
      '<img src="https://flagcdn.com/w40/' +
      countryCode.toLowerCase() +
      '.png" alt="' +
      cleanCountryName +
      '" class="selection-flag" />' +
      "<span>" +
      cleanCountryName +
      "</span>" +
      '<span class="selection-city"> ' +
      cleanCapitalName +
      "</span>" +
      "</div>" +
      "</div>";
  }

  // تحديث الشارات الفرعية للسنة والعلم إن وجدت في واجهة الـ Long Weekends
  var lwBadgeImg = document.querySelector(
    ".view-header-selection .current-selection-badge img",
  );
  var lwBadgeName = document.querySelector(
    ".view-header-selection .current-selection-badge span",
  );
  var lwYearSpan = document.querySelector(".selection-year");

  if (lwBadgeImg) {
    lwBadgeImg.src =
      flagUrl ||
      "https://flagcdn.com/w40/" + countryCode.toLowerCase() + ".png";
    lwBadgeImg.alt = cleanCountryName;
  }
  if (lwBadgeName) lwBadgeName.textContent = cleanCountryName;
  if (lwYearSpan) lwYearSpan.textContent = currentYear;

  // عرض مؤشر التحميل (Spinner) داخل الحاوية
  gridContainer.innerHTML =
    '<div class="loading-state" style="grid-column: 1/-1; text-align: center; padding: 3rem;">' +
    '<i class="fa-solid fa-spinner fa-spin" style="font-size: 2rem; color: var(--primary-500);"></i>' +
    '<p style="margin-top: 1rem; color: var(--gray-500);">Looking up extended breaks...</p>' +
    "</div>";

  try {
    var response = await fetch(
      "https://date.nager.at/api/v3/LongWeekend/" +
        currentYear +
        "/" +
        countryCode,
    );
    if (!response.ok) {
      throw new Error("مشكلة في خادم الـ Long Weekends");
    }

    var responseText = await response.text();
    var data = [];
    if (responseText && responseText.trim().length > 0) {
      data = JSON.parse(responseText);
    }

    // التحقق من وجود الدالة المساعدة للتحليلات قبل استدعائها
    if (typeof generateEventPlannerInsights === "function") {
      generateEventPlannerInsights(data, cleanCountryName);
    }

    gridContainer.innerHTML = "";

    // حالة عدم العثور على عطلات أسبوعية مطولة
    if (!data || data.length === 0) {
      gridContainer.innerHTML =
        '<div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 3rem;">' +
        '<div class="empty-icon" style="font-size: 3rem; color: var(--gray-400); margin-bottom: 1rem;">' +
        '<i class="fa-solid fa-umbrella-beach"></i>' +
        "</div>" +
        "<h3>No Long Weekends Found</h3>" +
        "<p>No long weekends logged for this calendar cycle.</p>" +
        "</div>";
      return;
    }

    // جلب وحفظ المفضلة من الـ Local Storage بأسلوب آمن
    var favorites = [];
    var localFavs = localStorage.getItem("app_favorites");
    if (localFavs) {
      try {
        favorites = JSON.parse(localFavs) || [];
      } catch (e) {
        favorites = [];
      }
    }

    // بناء وعرض بطاقات الـ Long Weekends ديناميكياً
    for (var i = 0; i < data.length; i++) {
      var weekend = data[i];
      var cardId =
        "lw-" + countryCode + "-" + weekend.startDate + "-" + weekend.endDate;

      var isLiked = favorites.indexOf(cardId) !== -1;
      var heartIconClass = isLiked
        ? "fa-solid fa-heart"
        : "fa-regular fa-heart";

      var infoBoxClass = weekend.needBridgeDay ? "warning" : "success";
      var infoBoxIcon = weekend.needBridgeDay
        ? "fa-info-circle"
        : "fa-check-circle";
      var infoBoxText = weekend.needBridgeDay
        ? "Requires taking a bridge day off"
        : "No extra days off needed!";

      // التحقق الوقائي من الدوال المساعدة للتاريخ والرسوم البيانية الأفقية للأيام
      var dateRangeText =
        typeof formatLwDates === "function"
          ? formatLwDates(weekend.startDate, weekend.endDate)
          : weekend.startDate + " to " + weekend.endDate;

      var visualHtml =
        typeof generateDaysVisualHtml === "function"
          ? generateDaysVisualHtml(weekend.startDate, weekend.endDate)
          : "";

      var cardHtml =
        '<div class="lw-card" data-id="' +
        cardId +
        '">' +
        '<div class="lw-card-header">' +
        '<span class="lw-badge"><i class="fa-solid fa-calendar-days"></i> ' +
        weekend.dayCount +
        " Days</span>" +
        '<button  class="holiday-action-btn">' +
        '<i class="' +
        heartIconClass +
        '"></i>' +
        "</button>" +
        "</div>" +
        "<h3>Long Weekend #" +
        (i + 1) +
        "</h3>" +
        '<div class="lw-dates"><i class="fa-regular fa-calendar"></i> ' +
        dateRangeText +
        "</div>" +
        '<div class="lw-info-box ' +
        infoBoxClass +
        '">' +
        '<i class="fa-solid ' +
        infoBoxIcon +
        '"></i> ' +
        infoBoxText +
        "</div>" +
        '<div class="lw-days-visual">' +
        visualHtml +
        "</div>" +
        "</div>";

      gridContainer.insertAdjacentHTML("beforeend", cardHtml);
    }
  } catch (error) {
    console.error("Could not render long weekend component:", error);
    gridContainer.innerHTML =
      '<div class="error-state" style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--danger-500);">' +
      '<i class="fa-solid fa-circle-exclamation" style="font-size: 3rem; margin-bottom: 1rem;"></i>' +
      "<h3>Failed to load weekend data</h3>" +
      "<p>An error occurred while connecting to the server. Please try again later.</p>" +
      "</div>";
  }
}

function formatLwDates(startStr, endStr) {
  var start = new Date(startStr);
  var end = new Date(endStr);
  return (
    start.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    " - " +
    end.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
    ", " +
    end.getFullYear()
  );
}

function generateDaysVisualHtml(startStr, endStr) {
  var start = new Date(startStr);
  var end = new Date(endStr);
  var html = "";

  // حلقة التكرار تم ضبطها لتعمل بمتغيرات تقليدية آمنة تماماً
  var d = new Date(start);
  while (d <= end) {
    var dayName = d.toLocaleDateString("en-US", { weekday: "short" });
    var dayNum = d.getDate();
    var dayOfWeek = d.getDay();

    // الجمعة (5) أو السبت (6) أو الأحد (0)
    var isWeekend = dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0;

    html +=
      '<div class="lw-day ' +
      (isWeekend ? "weekend" : "") +
      '">' +
      '<span class="name">' +
      dayName +
      "</span>" +
      '<span class="num">' +
      dayNum +
      "</span>" +
      "</div>";

    d.setDate(d.getDate() + 1);
  }
  return html;
}

// =============================================================================
// 9. محرك اقتراح أفضل الأوقات لتنظيم الفعاليات والرحلات
// =============================================================================
function generateEventPlannerInsights(longWeekends, countryName) {
  let insightsContainer = document.getElementById("smart-event-insights");

  if (!insightsContainer) {
    const lwContent = document.getElementById("lw-content");
    if (lwContent) {
      insightsContainer = document.createElement("div");
      insightsContainer.id = "smart-event-insights";
      insightsContainer.className = "smart-insights-card";
      lwContent.parentNode.insertBefore(insightsContainer, lwContent);
    } else {
      return;
    }
  }
}

// =============================================================================
// 10. نظام الطقس والمناخ العالمي الديناميكي (Weather Forecast)
// =============================================================================
function getWeatherMeta(code) {
  var meta = {
    0: { text: "Clear sky", icon: "fa-sun", bgClass: "weather-sunny" },
    1: { text: "Mainly clear", icon: "fa-cloud-sun", bgClass: "weather-sunny" },
    2: {
      text: "Partly cloudy",
      icon: "fa-cloud-sun",
      bgClass: "weather-cloudy",
    },
    3: { text: "Overcast", icon: "fa-cloud", bgClass: "weather-cloudy" },
    45: { text: "Foggy", icon: "fa-smog", bgClass: "weather-cloudy" },
    48: {
      text: "Depositing rime fog",
      icon: "fa-smog",
      bgClass: "weather-cloudy",
    },
    51: {
      text: "Light drizzle",
      icon: "fa-cloud-rain",
      bgClass: "weather-rainy",
    },
    53: {
      text: "Moderate drizzle",
      icon: "fa-cloud-rain",
      bgClass: "weather-rainy",
    },
    55: {
      text: "Dense drizzle",
      icon: "fa-cloud-rain",
      bgClass: "weather-rainy",
    },
    61: {
      text: "Slight rain",
      icon: "fa-cloud-showers-heavy",
      bgClass: "weather-rainy",
    },
    63: {
      text: "Moderate rain",
      icon: "fa-cloud-showers-heavy",
      bgClass: "weather-rainy",
    },
    65: {
      text: "Heavy rain",
      icon: "fa-cloud-showers-heavy",
      bgClass: "weather-rainy",
    },
    71: {
      text: "Slight snowfall",
      icon: "fa-snowflake",
      bgClass: "weather-snowy",
    },
    73: {
      text: "Moderate snowfall",
      icon: "fa-snowflake",
      bgClass: "weather-snowy",
    },
    75: {
      text: "Heavy snowfall",
      icon: "fa-snowflake",
      bgClass: "weather-snowy",
    },
    95: {
      text: "Thunderstorm",
      icon: "fa-cloud-bolt",
      bgClass: "weather-stormy",
    },
  };
  return (
    meta[code] || {
      text: "Unknown",
      icon: "fa-cloud",
      bgClass: "weather-sunny",
    }
  );
}

function formatDayLabel(dateStr, index) {
  if (index === 0) return { day: "Today", date: "Today" };
  var date = new Date(dateStr);
  return {
    day: date.toLocaleDateString("en-US", { weekday: "short" }),
    date: date.toLocaleDateString("en-US", { day: "numeric", month: "short" }),
  };
}

async function updateWeatherForecast(cityName, lat, lon, countryName, flagUrl) {
  var url =
    "https://api.open-meteo.com/v1/forecast?latitude=" +
    lat +
    "&longitude=" +
    lon +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index" +
    "&hourly=temperature_2m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=auto";

  try {
    var response = await fetch(url);
    if (!response.ok) throw new Error("مشكلة في جلب بيانات الطقس");
    var data = await response.json();

    var weatherP = document.getElementById("weather-description");
    if (weatherP) {
      weatherP.textContent = "Check 7-day weather forecasts for " + cityName;
    }

    var badgeImg = document.querySelector(".current-selection-badge img");
    var badgeSpan = document.querySelector(".current-selection-badge span");
    var selectionCity = document.querySelector(".selection-city");

    if (badgeImg) {
      badgeImg.src = flagUrl;
      badgeImg.alt = countryName;
    }
    if (badgeSpan) badgeSpan.textContent = countryName;
    if (selectionCity) selectionCity.textContent = "• " + cityName;

    var weatherselection = document.getElementById("weatherselection");
    if (weatherselection) {
      weatherselection.innerHTML =
        '<div class="current-selection-badge">' +
        '<img src="' +
        flagUrl +
        '" alt="' +
        countryName +
        '" class="selection-flag" />' +
        "<span>" +
        countryName +
        "</span>" +
        '<span class="selection-city">• ' +
        cityName +
        "</span>" +
        "</div>";
    }

    var currentMeta = getWeatherMeta(data.current.weather_code);
    var heroCard = document.querySelector(".weather-hero-card");

    if (heroCard) {
      heroCard.className = "weather-hero-card " + currentMeta.bgClass;

      var locSpan = heroCard.querySelector(".weather-location span");
      if (locSpan) locSpan.textContent = cityName;

      var timeEl = heroCard.querySelector(".weather-time");
      if (timeEl) {
        timeEl.textContent = new Date().toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });
      }

      var iconEl = heroCard.querySelector(".weather-hero-icon i");
      if (iconEl) iconEl.className = "fa-solid " + currentMeta.icon;

      var tempEl = heroCard.querySelector(".temp-value");
      if (tempEl) tempEl.textContent = Math.round(data.current.temperature_2m);

      var condEl = heroCard.querySelector(".weather-condition");
      if (condEl) condEl.textContent = currentMeta.text;

      var feelsEl = heroCard.querySelector(".weather-feels");
      if (feelsEl)
        feelsEl.textContent =
          "Feels like " + Math.round(data.current.apparent_temperature) + "°C";

      var highEl = heroCard.querySelector(".high");
      if (highEl) {
        highEl.innerHTML =
          '<i class="fa-solid fa-arrow-up"></i> ' +
          Math.round(data.daily.temperature_2m_max[0]) +
          "°";
      }

      var lowEl = heroCard.querySelector(".low");
      if (lowEl) {
        lowEl.innerHTML =
          '<i class="fa-solid fa-arrow-down"></i> ' +
          Math.round(data.daily.temperature_2m_min[0]) +
          "°";
      }
    }

    var detailCards = document.querySelectorAll(
      ".weather-detail-card .detail-value",
    );
    if (detailCards.length >= 4) {
      detailCards[0].textContent = data.current.relative_humidity_2m + "%";
      detailCards[1].textContent =
        Math.round(data.current.wind_speed_10m) + " km/h";
      detailCards[2].textContent = Math.round(data.current.uv_index);
      detailCards[3].textContent =
        data.daily.precipitation_probability_max[0] + "%";
    }

    var hourlyScroll = document.querySelector(".hourly-scroll");
    if (hourlyScroll) {
      hourlyScroll.innerHTML = "";
      for (var i = 0; i < 8; i++) {
        var hourlyTime = new Date(data.hourly.time[i]);
        var timeString =
          i === 0
            ? "Now"
            : hourlyTime.toLocaleTimeString("en-US", {
                hour: "numeric",
                hour12: true,
              });
        var hourMeta = getWeatherMeta(data.hourly.weather_code[i]);
        var nowClass = i === 0 ? " now" : "";

        hourlyScroll.innerHTML +=
          '<div class="hourly-item' +
          nowClass +
          '">' +
          '<span class="hourly-time">' +
          timeString +
          "</span>" +
          '<div class="hourly-icon"><i class="fa-solid ' +
          hourMeta.icon +
          '"></i></div>' +
          '<span class="hourly-temp">' +
          Math.round(data.hourly.temperature_2m[i]) +
          "°</span>" +
          "</div>";
      }
    }

    var forecastList = document.querySelector(".forecast-list");
    if (forecastList) {
      forecastList.innerHTML = "";
      // استخدام حلقة تكرار عادية لتجنب تضارب سياق forEach القديم
      for (var d = 0; d < data.daily.time.length; d++) {
        var dayStr = data.daily.time[d];
        var labels = formatDayLabel(dayStr, d);
        var dayMeta = getWeatherMeta(data.daily.weather_code[d]);
        var precipProb = data.daily.precipitation_probability_max[d];
        var todayClass = d === 0 ? " today" : "";

        var precipHtml =
          precipProb > 0
            ? '<i class="fa-solid fa-droplet"></i><span>' +
              precipProb +
              "%</span>"
            : "";

        forecastList.innerHTML +=
          '<div class="forecast-day' +
          todayClass +
          '">' +
          '<div class="forecast-day-name">' +
          '<span class="day-label">' +
          labels.day +
          "</span>" +
          '<span class="day-date">' +
          labels.date +
          "</span>" +
          "</div>" +
          '<div class="forecast-icon"><i class="fa-solid ' +
          dayMeta.icon +
          '"></i></div>' +
          '<div class="forecast-temps">' +
          '<span class="temp-max">' +
          Math.round(data.daily.temperature_2m_max[d]) +
          "°</span>" +
          '<span class="temp-min">' +
          Math.round(data.daily.temperature_2m_min[d]) +
          "°</span>" +
          "</div>" +
          '<div class="forecast-precip">' +
          precipHtml +
          "</div>" +
          "</div>";
      }
    }
  } catch (error) {
    console.error("خطأ في الطقس:", error);
  }
}

// =============================================================================
// 11. محرك جلب وعرض فعاليات Ticketmaster ديناميكياً
// =============================================================================
async function fetchTicketmasterEvents(cityName, countryCode) {
  const eventsContent = document.getElementById("events-content");
  const eventsDesc = document.getElementById("events-hero-desc");
  const eventsFlag = document.getElementById("events-country-flag");
  const eventsCountryName = document.getElementById("events-country-name");
  const eventsCityName = document.getElementById("events-city-name");

  if (!eventsContent) return;

  // 1. تحديث نصوص الهيدر بالمدينة والدولة الحالية
  if (eventsDesc)
    eventsDesc.textContent = `Discover concerts, sports, theatre and more in ${cityName}`;
  if (eventsFlag) {
    eventsFlag.src = `https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`;
    eventsFlag.alt = countryCode;
  }
  if (eventsCountryName)
    eventsCountryName.textContent = countryCode.toUpperCase();
  if (eventsCityName) eventsCityName.textContent = `• ${cityName}`;

  // 2. إظهار مؤشر تحميل (Spinner) لحين جلب البيانات
  eventsContent.innerHTML = `
    <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #6f42c1;">
      <i class="fa-solid fa-circle-notch fa-spin fa-2x"></i>
      <p style="margin-top: 10px; font-weight: 500;">Fetching live events from Ticketmaster...</p>
    </div>
  `;

  const apiKey = "VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y";
  const apiUrl = `https://app.ticketmaster.com/discovery/v2/events.json?apikey=${apiKey}&city=${encodeURIComponent(cityName)}&countryCode=${countryCode.toUpperCase()}&size=20`;

  try {
    const response = await fetch(apiUrl);
    if (!response.ok) throw new Error("Network response was not ok");

    const data = await response.json();
    eventsContent.innerHTML = "";

    // فحص غياب الفعاليات في المدينة المختارة
    if (
      !data._embedded ||
      !data._embedded.events ||
      data._embedded.events.length === 0
    ) {
      eventsContent.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #666;">
          <i class="fa-solid fa-calendar-xmark fa-2x" style="color: #ccc; margin-bottom: 10px;"></i>
          <p>No upcoming events found for ${cityName} at the moment.</p>
        </div>`;
      return;
    }

    const events = data._embedded.events;
    const favorites = JSON.parse(localStorage.getItem("app_favorites")) || [];

    // 3. الدوران لبناء كروت الفعاليات وتثبيت حالة أزرار الإعجاب
    events.forEach((event) => {
      const cardId = `tm-event-${event.id}`;
      const isLiked = favorites.includes(cardId);
      const heartClass = isLiked ? "fa-solid fa-heart" : "fa-regular fa-heart";

      const title = event.name || "Special Event";
      const imageUrl =
        event.images && event.images.length > 0
          ? event.images[0].url
          : "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=200&fit=crop";
      const category =
        (event.classifications && event.classifications[0]?.segment?.name) ||
        "Entertainment";
      const venueName =
        (event._embedded &&
          event._embedded.venues &&
          event._embedded.venues[0]?.name) ||
        "Local Venue";
      const ticketLink = event.url || "#";

      let eventDateFormatted = "TBD";
      if (event.dates && event.dates.start && event.dates.start.localDate) {
        const dateObj = new Date(event.dates.start.localDate);
        eventDateFormatted = dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        if (event.dates.start.localTime) {
          const timeParts = event.dates.start.localTime.split(":");
          const hour = parseInt(timeParts[0]);
          const ampm = hour >= 12 ? "PM" : "AM";
          const formattedHour = hour % 12 || 12;
          eventDateFormatted += ` at ${formattedHour}:${timeParts[1]} ${ampm}`;
        }
      }

      eventsContent.innerHTML += `
      <div class="event-card" data-id="${cardId}">
      <div class="event-card-image">
      <img src="${imageUrl}" alt="${title}" loading="lazy" />
            <span class="event-card-category">${category}</span>
            <button  class="event-card-save">
              <i class="${heartClass}"></i>
              </button>
          </div>
          <div class="event-card-body">
            <h3>${title}</h3>
            <div class="event-card-info">
            <div>
            <i class="fa-regular fa-calendar"></i> ${eventDateFormatted}
              </div>
              <div>
              <i class="fa-solid fa-location-dot"></i> ${venueName}, ${cityName}
              </div>
              </div>
              <div class="event-card-footer">
              <button  class="btn-event">
                <i class="${heartClass}"></i> Save
              </button>
              <a href="${ticketLink}" target="_blank" class="btn-buy-ticket">
                <i class="fa-solid fa-ticket"></i> Buy Tickets
              </a>
            </div>
          </div>
        </div>
      `;
    });
  } catch (error) {
    console.error("Error loading Ticketmaster events:", error);
    eventsContent.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; color: #ef4444; padding: 40px;">
        <i class="fa-solid fa-triangle-exclamation fa-2x"></i>
        <p style="margin-top: 10px;">Failed to load live events. Please try again later.</p>
      </div>`;
  }
}

//================================= 12. نظام مواقيت الشمس ومؤشرات النهار (Sun Times) ==========================
async function updateSunTimes(lat, lon, cityName, countryName, countryCode) {
  var content = document.getElementById("sun-times-content");
  if (!content) return;

  var res = await fetch(
    "https://api.open-meteo.com/v1/forecast?latitude=" +
      lat +
      "&longitude=" +
      lon +
      "&daily=sunrise,sunset,daylight_duration&timezone=auto",
  );
  if (!res.ok) throw new Error(res.status);
  var data = await res.json();
  if (!data.daily) return;

  var d = data.daily;

  var formatTime = function (dateStr) {
    if (!dateStr) return "--:--";
    var parts = dateStr.split("T");
    if (parts.length < 2) return "--:--";
    var timeParts = parts[1].split(":");
    var hr = parseInt(timeParts[0], 10);
    var min = timeParts[1];
    var ampm = hr >= 12 ? " PM" : " AM";
    hr = hr % 12;
    hr = hr ? hr : 12;
    return (hr < 10 ? "0" + hr : hr) + ":" + min + ampm;
  };

  var sunrise = formatTime(d.sunrise[0]);
  var sunset = formatTime(d.sunset[0]);

  // تحديث وحقن التاريخ واليوم بدقة طبقاً للمعرفات المتواجدة في الـ HTML الخاص بك
  var dateSunEl = document.getElementById("date-sun");
  var daySunEl = document.querySelector("#sundatedisplay .day");
  var currentDayDate = new Date();

  if (dateSunEl) {
    dateSunEl.textContent = currentDayDate.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }
  if (daySunEl) {
    daySunEl.textContent = currentDayDate.toLocaleDateString("en-US", {
      weekday: "long",
    });
  }

  var targetSpan = document.getElementById("selected-country-name");
  var cleanCountry =
    (targetSpan && targetSpan.textContent.trim()) || countryName || "Country";

  var globalFlagImg = document.querySelector(
    ".view-header-selection .selection-flag, .current-selection-badge img",
  );
  var cleanCode = countryCode;
  if (!cleanCode && globalFlagImg) {
    var imgSrc = globalFlagImg.getAttribute("src") || "";
    var match = imgSrc.match(/\/w40\/([a-z0-9]+)\.png/i);
    if (match) cleanCode = match[1];
  }
  cleanCode = (cleanCode || "us").toLowerCase();

  var sunselection = document.getElementById("sunselection");
  if (sunselection) {
    sunselection.innerHTML =
      '<div class="current-selection-badge">' +
      '<img src="https://flagcdn.com/w40/' +
      cleanCode +
      '.png" alt="' +
      cleanCountry +
      '" class="selection-flag" />' +
      "<span>" +
      cleanCountry +
      '</span><span class="selection-city">' +
      cityName +
      "</span></div>";
  }

  var loc = document.querySelector(".sun-location h2");
  if (loc)
    loc.innerHTML = '<i class="fa-solid fa-location-dot"></i> ' + cityName;

  var el = function (sel) {
    return document.querySelector(sel);
  };
  if (el(".sun-time-card.sunrise .time"))
    el(".sun-time-card.sunrise .time").textContent = sunrise;
  if (el(".sun-time-card.sunset .time"))
    el(".sun-time-card.sunset .time").textContent = sunset;

  var daySec = d.daylight_duration[0];
  var dayStr =
    Math.floor(daySec / 3600) + "h " + Math.floor((daySec % 3600) / 60) + "m";
  var nightSec = 86400 - daySec;
  var nightStr =
    Math.floor(nightSec / 3600) +
    "h " +
    Math.floor((nightSec % 3600) / 60) +
    "m";
  var pct = ((daySec / 86400) * 100).toFixed(1);

  if (el(".sun-time-card.daylight .time"))
    el(".sun-time-card.daylight .time").textContent = dayStr;
  if (el(".day-progress-fill"))
    el(".day-progress-fill").style.width = pct + "%";
  if (el(".day-stat:nth-child(1) .value"))
    el(".day-stat:nth-child(1) .value").textContent = dayStr;
  if (el(".day-stat:nth-child(2) .value"))
    el(".day-stat:nth-child(2) .value").textContent = pct + "%";
  if (el(".day-stat:nth-child(3) .value"))
    el(".day-stat:nth-child(3) .value").textContent = nightStr;
}
window.updateSunTimes = updateSunTimes;

// =============================================================================
// 14. التحكم الأولي عند إقلاع الصفحة (Initial Load On DOM Ready)
// =============================================================================
document.addEventListener("DOMContentLoaded", () => {
  // 1. تشغيل طقس القاهرة ومواقيت الشمس الافتراضية عند التحميل الأول
  updateWeatherForecast(
    "Cairo",
    30.0444,
    31.2357,
    "Egypt",
    "https://flagcdn.com/w40/eg.png",
  );
  updateSunTimes(30.0444, 31.2357, "Cairo");

  // 2. تشغيل فعاليات نيويورك بشكل افتراضي كحالة أولى ممتازة في واجهة الفعاليات الحية
  fetchTicketmasterEvents("New York", "US");

  // 3. تفعيل وإقلاع نظام محول العملات وحمايته من التوقف
  initCurrencySystem();
});

// =============================================================================
// 15. نظام تحويل العملات المطور المقاوم للأخطاء والـ Rate Limiting
// =============================================================================
const API_KEY_EXCHANGE = "805842951e5953ad31497176";
const FALLBACK_RATES = {
  USD: 1.0,
  EGP: 48.5,
  SAR: 3.75,
  EUR: 0.92,
  GBP: 0.78,
  AED: 3.67,
  CAD: 1.36,
};

function initCurrencySystem() {
  const convertBtn = document.getElementById("convert-btn");
  const swapBtn = document.getElementById("swap-currencies-btn");

  if (convertBtn) convertBtn.addEventListener("click", convertCurrency);
  if (swapBtn) {
    swapBtn.addEventListener("click", () => {
      const from = document.getElementById("currency-from");
      const to = document.getElementById("currency-to");
      if (from && to) {
        [from.value, to.value] = [to.value, from.value];
        convertCurrency();
      }
    });
  }
  updateQuickConvert();
}

async function convertCurrency() {
  const amountEl = document.getElementById("currency-amount");
  const fromEl = document.getElementById("currency-from");
  const toEl = document.getElementById("currency-to");

  if (!amountEl || !fromEl || !toEl) return;

  const amount = parseFloat(amountEl.value) || 0;
  const from = fromEl.value;
  const to = toEl.value;

  const amountDisplay = document.querySelector(
    "#currency-result .conversion-to .amount",
  );
  const rateInfo = document.querySelector(".exchange-rate-info p");

  const url = `https://v6.exchangerate-api.com/v6/${API_KEY_EXCHANGE}/pair/${from}/${to}/${amount}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`API Status: ${res.status}`);

    const data = await res.json();
    if (data.result === "success") {
      if (amountDisplay)
        amountDisplay.textContent = data.conversion_result.toLocaleString(
          undefined,
          { minimumFractionDigits: 2 },
        );
      if (rateInfo)
        rateInfo.textContent = `1 ${from} = ${data.conversion_rate.toFixed(4)} ${to}`;
    } else {
      throw new Error("API returned failure status");
    }
  } catch (e) {
    console.warn(
      "تم استخدام أسعار احتياطية نتيجة استهلاك الكوتا المتاحة (429):",
      e,
    );

    if (FALLBACK_RATES[from] && FALLBACK_RATES[to]) {
      const rateInUSD = 1 / FALLBACK_RATES[from];
      const conversionRate = rateInUSD * FALLBACK_RATES[to];
      const result = amount * conversionRate;

      if (amountDisplay)
        amountDisplay.textContent = result.toLocaleString(undefined, {
          minimumFractionDigits: 2,
        });
      if (rateInfo)
        rateInfo.textContent = `1 ${from} = ${conversionRate.toFixed(4)} ${to} (Offline Mode)`;
    }
  }
}

async function updateQuickConvert() {
  const cachedRates = localStorage.getItem("cached_usd_rates");
  const cacheTimestamp = localStorage.getItem("cached_rates_time");
  const oneHour = 60 * 60 * 1000;

  if (cachedRates && cacheTimestamp && Date.now() - cacheTimestamp < oneHour) {
    renderQuickRates(JSON.parse(cachedRates));
    return;
  }

  try {
    const res = await fetch(
      `https://v6.exchangerate-api.com/v6/${API_KEY_EXCHANGE}/latest/USD`,
    );
    if (!res.ok) throw new Error(`API Status: ${res.status}`);

    const data = await res.json();
    if (data.result === "success") {
      localStorage.setItem(
        "cached_usd_rates",
        JSON.stringify(data.conversion_rates),
      );
      localStorage.setItem("cached_rates_time", Date.now().toString());
      renderQuickRates(data.conversion_rates);
    } else {
      throw new Error("Failed to fetch latest rates");
    }
  } catch (e) {
    console.warn("عرض الأسعار السريعة عبر المصادر الاحتياطية الثابتة:", e);
    renderQuickRates(FALLBACK_RATES);
  }
}

function renderQuickRates(rates) {
  document.querySelectorAll(".popular-currency-card").forEach((card) => {
    const codeEl = card.querySelector(".code");
    if (codeEl) {
      const code = codeEl.textContent;
      if (rates[code]) {
        const rateEl = card.querySelector(".rate");
        if (rateEl) rateEl.textContent = rates[code].toFixed(4);
      }
    }
  });
}
// =============================================================================
// 16. حل مشكلة ربط الأزرار وإصلاح دالة الإعجاب وإدارة الخطط المحفوظة (My Saved Plans)
// =============================================================================

// دالة تحديث وعرض الخطط المحفوظة داخل قسم "My Saved Plans" ديناميكياً
function renderSavedPlans() {
  var plansContent = document.getElementById("plans-content");
  if (!plansContent) return;

  // جلب العناصر المفضلة من الـ Local Storage
  var favorites = [];
  var localFavs = localStorage.getItem("app_favorites");
  if (localFavs) {
    try {
      favorites = JSON.parse(localFavs) || [];
    } catch (e) {
      favorites = [];
    }
  }

  // العدادات الافتراضية للفلاتر
  var counts = { all: favorites.length, holiday: 0, event: 0, longweekend: 0 };

  // إذا كانت المفضلة فارغة، اعرض الـ Empty State التلقائي
  if (favorites.length === 0) {
    plansContent.innerHTML =
      '<div class="empty-state">' +
      '<div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>' +
      "<h3>No Saved Plans Yet</h3>" +
      "<p>Start exploring and save holidays, events, or long weekends you like!</p>" +
      '<button class="btn-primary" id="start-exploring-btn"><i class="fa-solid fa-compass"></i> Start Exploring</button>' +
      "</div>";
    updateFilterCounts(counts);
    return;
  }

  var htmlContent = "";

  favorites.forEach(function (id) {
    // البحث بالمعرف الفريد بطريقة آمنة لتفادي أخطاء علامات الاقتباس
    var originalCard = document.getElementById(id);

    // إذا لم يجدها بالـ ID، نبحث عنها بالـ data-id بطريقة دورانية آمنة
    if (!originalCard) {
      var allCards = document.querySelectorAll("[data-id]");
      for (var i = 0; i < allCards.length; i++) {
        if (allCards[i].getAttribute("data-id") === id) {
          originalCard = allCards[i];
          break;
        }
      }
    }

    if (originalCard) {
      // تحديد نوع الكرت البرمجي بدقة لتحديث العدادات
      var type = "holiday";
      if (
        originalCard.classList.contains("event-card") ||
        originalCard.querySelector(".plan-card-type.event")
      )
        type = "event";
      if (
        originalCard.classList.contains("lw-card") ||
        originalCard.querySelector(".plan-card-type.longweekend")
      )
        type = "longweekend";

      counts[type]++;

      // إنشاء كرت منسوخ ومخصص لواجهة "My Saved Plans"
      var clonedCard = originalCard.cloneNode(true);

      // التأكد من أن الأزرار داخل الكرت المنسوخ تحتفظ وتظهر بشكل القلب الممتلئ
      var icons = clonedCard.querySelectorAll(
        ".event-card-save i, .holiday-action-btn i, .lw-card-save i, .btn-event i",
      );
      icons.forEach(function (icon) {
        icon.className = "fa-solid fa-heart";
      });

      htmlContent += clonedCard.outerHTML;
    }
  });

  if (htmlContent === "") {
    plansContent.innerHTML =
      '<div class="empty-state">' +
      '<div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>' +
      "<h3>No Saved Plans Yet</h3>" +
      "<p>Your saved items are secured. Try exploring countries to reveal them.</p>" +
      "</div>";
  } else {
    plansContent.innerHTML = htmlContent;
  }

  // تحديث أرقام العدادات في الفلاتر العلوية
  updateFilterCounts(counts);
  applySavedPlansFilter();
}

// دالة مساعدة لتحديث الأرقام فوق فلاتر التصفية لـ My Saved Plans
function updateFilterCounts(counts) {
  if (document.getElementById("filter-all-count"))
    document.getElementById("filter-all-count").textContent = counts.all;
  if (document.getElementById("filter-holiday-count"))
    document.getElementById("filter-holiday-count").textContent =
      counts.holiday;
  if (document.getElementById("filter-event-count"))
    document.getElementById("filter-event-count").textContent = counts.event;
  if (document.getElementById("filter-lw-count"))
    document.getElementById("filter-lw-count").textContent = counts.longweekend;
}

// دالة تصفية البطاقات عند الضغط على فلاتر (All, Holidays, Events, Long Weekends)
function applySavedPlansFilter() {
  var activeFilterBtn = document.querySelector(".plan-filter.active");
  if (!activeFilterBtn) return;

  var filterValue = activeFilterBtn.getAttribute("data-filter");
  var cards = document.querySelectorAll(
    "#plans-content .holiday-card, #plans-content .event-card, #plans-content .lw-card, #plans-content .plan-card",
  );

  cards.forEach(function (card) {
    if (filterValue === "all") {
      card.style.display = "";
    } else {
      var isMatch = false;
      if (
        filterValue === "holiday" &&
        (card.classList.contains("holiday-card") ||
          card.querySelector(".plan-card-type.holiday"))
      )
        isMatch = true;
      if (
        filterValue === "event" &&
        (card.classList.contains("event-card") ||
          card.querySelector(".plan-card-type.event"))
      )
        isMatch = true;
      if (
        filterValue === "longweekend" &&
        (card.classList.contains("lw-card") ||
          card.querySelector(".plan-card-type.longweekend"))
      )
        isMatch = true;

      card.style.display = isMatch ? "" : "none";
    }
  });
}

// دالة معالجة زر الإعجاب والحفظ والتبديل اللحظي للقلوب
function handleLikeClick(element) {
  if (!element) return;

  var card = element.closest(
    ".holiday-card, .event-card, .lw-card, .plan-card",
  );
  if (!card) return;

  var cardId = card.getAttribute("data-id") || card.id;
  if (!cardId) return;

  var favorites = [];
  var localFavs = localStorage.getItem("app_favorites");
  if (localFavs) {
    try {
      favorites = JSON.parse(localFavs) || [];
    } catch (e) {
      favorites = [];
    }
  }

  var index = favorites.indexOf(cardId);
  var isAdding = index === -1;

  if (isAdding) {
    favorites.push(cardId);
  } else {
    favorites.splice(index, 1);
  }

  localStorage.setItem("app_favorites", JSON.stringify(favorites));

  // تبديل أشكال القلوب في كافة الصفحة بشكل متزامن فوري
  var allButtons = document.querySelectorAll(
    ".event-card-save, .btn-event, .holiday-action-btn, .lw-card-save",
  );
  allButtons.forEach(function (btn) {
    var pCard = btn.closest(".holiday-card, .event-card, .lw-card, .plan-card");
    if (
      pCard &&
      (pCard.getAttribute("data-id") === cardId || pCard.id === cardId)
    ) {
      var icon = btn.querySelector("i");
      if (icon) {
        icon.className = isAdding ? "fa-solid fa-heart" : "fa-regular fa-heart";
      }
      if (btn.classList.contains("btn-event")) {
        btn.innerHTML = isAdding
          ? '<i class="fa-solid fa-heart"></i> Saved'
          : '<i class="fa-regular fa-heart"></i> Save';
      }
    }
  });

  // إعادة بناء واجهة الخطط المحفوظة تلقائياً للتحديث الديناميكي
  renderSavedPlans();
}

// إعداد الاستماع لكافة الأحداث التفاعلية (Global Event Delegation)
document.addEventListener("click", function (event) {
  var saveButton = event.target.closest(
    ".event-card-save, .btn-event, .holiday-action-btn, .lw-card-save",
  );
  if (saveButton) {
    event.preventDefault();
    handleLikeClick(saveButton);
  }

  if (event.target.closest("#start-exploring-btn")) {
    var dashboardNavItem = document.querySelector(
      '.nav-item[data-view="dashboard-view"]',
    );
    if (dashboardNavItem) dashboardNavItem.click();
  }

  if (event.target.closest("#clear-all-plans-btn")) {
    if (confirm("Are you sure you want to clear all your saved plans?")) {
      localStorage.setItem("app_favorites", JSON.stringify([]));
      document
        .querySelectorAll(
          ".event-card-save i, .holiday-action-btn i, .lw-card-save i",
        )
        .forEach(function (icon) {
          icon.className = "fa-regular fa-heart";
        });
      document.querySelectorAll(".btn-event").forEach(function (btn) {
        btn.innerHTML = '<i class="fa-regular fa-heart"></i> Save';
      });
      renderSavedPlans();
    }
  }
});

// إعداد فلاتر التصفية لواجهة المفضلة
document.querySelectorAll(".plan-filter").forEach(function (button) {
  button.addEventListener("click", function () {
    document.querySelectorAll(".plan-filter").forEach(function (btn) {
      btn.classList.remove("active");
    });
    this.classList.add("active");
    applySavedPlansFilter();
  });
});

// تحديث وعرض الخطط تلقائياً عند قيام المستخدم بفتح الواجهة الخاصة بها
document.querySelectorAll(".nav-item").forEach(function (item) {
  item.addEventListener("click", function () {
    if (this.getAttribute("data-view") === "my-plans-view") {
      renderSavedPlans();
    }
  });
});

// حل وإصلاح تفادي تمرير معاملات فارغة لـ userinput من الـ HTML القديم لمنع ظهور undefined
function userinput(param) {
  if (param === undefined) {
    console.log(
      "User input method caught securely without any raw text parameter.",
    );
  } else {
    console.log("User input text received:", param);
  }
}

// تصدير وتأمين النطاق العام للمتصفح (Global Windows Object)
window.handleLikeClick = handleLikeClick;
window.renderSavedPlans = renderSavedPlans;
window.userinput = userinput;
