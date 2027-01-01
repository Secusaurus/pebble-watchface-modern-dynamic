import Poco from "commodetto/Poco";
import parseBMF from "commodetto/parseBMF";
import parseRLE from "commodetto/parseRLE";
import Battery from "embedded:sensor/Battery";
import Health from "pebble/health";
import Message from "pebble/message";
import { drawTextRotated } from "rotatedtext";



console.log("Watchface starting");

/** Main renderer instance */
let render = new Poco(screen);



// ------- Helper functions ------- //

/**
 * Get correct font
 * @param {int} size 
 * @returns the ont object to be used in drawing
 */
function getFont(size)
{
	const font = parseBMF(new Resource(`carterone-${size}.fnt`));
	font.bitmap = parseRLE(new Resource(`carterone-${size}-alpha.bm4`));
	return font;
}

/**
 * Draws a text based on the defined surroundings
 * @param {string} text is the text to write
 * @param {*} font is the font to use
 * @param {*} color is the color we like
 * @param {float} baselineX is the desired x-position (left border)
 * @param {float} baselineY is the desired y-position (upper border)
 */
function drawText(text, font, color, baselineX, baselineY)
{
    render.drawText(text, font, color, Math.round(baselineX), Math.round(baselineY - font.ascent));
}


/**
 * Translates a weather status id into the resource id of the fitting icon
 * @param {string} weatherCode is the weather code like `sun`, `cloudy`,...
 * @returns {Poco.PebbleDrawCommandImage} draw command for the correct icon
 */
function getWeatherIcon(weatherStatus)
{
	const IMG_RES_WEATHER_CLOUDY = 2;
	const IMG_RES_WEATHER_PARTLY_CLOUDY = 3;
	const IMG_RES_WEATHER_RAINY = 4;
	const IMG_RES_WEATHER_SNOWY = 5;
	const IMG_RES_WEATHER_SUNNY = 6;
	const IMG_RES_WEATHER_THUNDERSTORM = 7;
	const IMG_RES_WEATHER_WINDY = 8;

	let weatherIconId = IMG_RES_WEATHER_PARTLY_CLOUDY;

	switch (weatherStatus)
	{
		case "sun":
			weatherIconId =  IMG_RES_WEATHER_SUNNY;
			break;
		case "partly_cloudy":
			weatherIconId =  IMG_RES_WEATHER_PARTLY_CLOUDY;
			break;
		case "cloudy":
			weatherIconId =  IMG_RES_WEATHER_CLOUDY;
			break;
		case "light_rain":
		case "heavy_rain":
			weatherIconId =  IMG_RES_WEATHER_RAINY;
			break;
		case "light_snow":
		case "heavy_snow":
		case "rain_and_snow":
			weatherIconId =  IMG_RES_WEATHER_SNOWY;
			break;
		case "unknown":
		default:
			weatherIconId =  IMG_RES_WEATHER_PARTLY_CLOUDY;
			break;
	}

	return new Poco.PebbleDrawCommandImage(weatherIconId);
}

/**
 * Translates the weekday id to a string
 * @param {int} weekdayId the id (0-6 / sunday-saturday) of the weekday
 * @returns {string} a string for the current weekday
 */
function getWeekdayText(weekdayId)
{
	switch (weekdayId)
	{
		case 0: return "SO";
		case 1: return "MO";
		case 2: return "DI";
		case 3: return "MI";
		case 4: return "DO";
		case 5: return "FR";
		case 6: return "SA";
		default:
			return "--"
	}
}


// ------- Main variables ------- //

/** Black color */
const COL_BLACK = render.makeColor(0, 0, 0);
/** White color */
const COL_WHITE = render.makeColor(255, 255, 255);
/** Red color */
const COL_RED = render.makeColor(255, 0, 0);

/** Fonts for the watchface */
/** Font for the main time */
const FONT_MAIN_TIME = getFont(62);
/** Font for the date */
const FONT_DATE = getFont(18);
/** Font for small texts */
const FONT_SMALL = getFont(12);

/** Resource id for background image */
const IMG_RES_BACKGROUND = 1;
/** Drawn background image */
const background = new Poco.PebbleDrawCommandImage(IMG_RES_BACKGROUND);



// ------- Positions for drawing ------- //

/** Angle for texts */
const ANGLE = -0.1476;
/** Position for the time */
const TIME_POS = { x: 43.4, y: 164.3 };
/** Position for the weekday */
const DAY_POS = { x: 68.0, y: 52.4 };
/** Position for the date */
const DATE_POS = { x: 61.0, y: 78.1 };
/** Position for the weather icon */
const WEATHER_ICON_POS = { x: 156, y: 17 };
/** Position for the weather temperature */
const WEATHER_TEXT = { x: 148.3, y: 57.0 };
/** Position for the step count */
const STEPS_TEXT = { x: 82.5, y: 213.9 };
/** Position for the step bar */
const STEPS_BAR = { x: 84.3, y: 219.7, w: 35.5, h: 3.8 };
/** Step count number for filling the bar */
const STEPS_GOAL = 5000;
/** Position and size for the battery frame */
const BATTERY_FRAME = { x: 181.4, y: 193.8, w: 13.5, h: 6.1 };
/** Position for the battery text */
const BATTERY_TEXT = { x: 170.9, y: 222.8 };





// ------- Variables to be set by the following functions ------- //

/** Percentage of the battery */
let batteryPercent = 100;
/** Current step count */
let steps = 0;
/** Information, if bluetooth connection is available */
let btConnected = false;
/** Information, if watch is muted */
let muted = false;
/** Information, if a quick view overlay currently covers the lower screen area */
let overlayActive = false;
/** The current weather */
let weather = {
	/** The current temperature */
	temp: null,
	/** The weather code for getting the correct icon */
	code: "unknown",
	/** The degrees-unit */
	unit: "C"
};



// ------- Get the current values ------- //


// Get battery
// Callback redraws the watchface
const battery = new Battery(
{
	onSample()
	{
        batteryPercent = this.sample().percent;

		// Redraw the watchface with the updated information
        draw();
    }
});
// And set initial value
batteryPercent = battery.sample().percent;



// Get step count
/**
 * Reads and returns the current step count from health metrics
 * @returns {int} the step count
 */
function readSteps() {
    try
	{
        const now = Date.now();
        const access = Health.metric.accessible({ metric: "step count", start: now, end: now });
        if (access & Health.access.available) return Health.metric.get("step count") | 0;
    } catch (err) {}
    return 0;
}


// Get watch information flags
/**
 * Reads and returns the current information of the general flags
 * @returns {object} flags in the form of `{ "bt_connected": true, "muted": false, "overlay_active": false }`
 */
function readFlags()
{
	let muteInfo = false;
	try {
        muteInfo = Natives.speakerMuted() === 1;           // FFI -> src/c/ffi.c (speaker_is_muted)
    } catch (err) {}

	return {
		bt_connected: watch.connected.app,
		muted: muteInfo,
		overlay_active: render.unobstructed.height < render.height
	};
}



// Get weather (via push from phone)
const message = new Message(
{
    keys: ["WEATHER_TEMP", "WEATHER_CODE", "WEATHER_UNIT"],
    onReadable()
	{
        const msg = this.read();
        const t = msg.get("WEATHER_TEMP");
        const c = msg.get("WEATHER_CODE");
        const u = msg.get("WEATHER_UNIT");
        if (t !== undefined) weather.temp = t | 0;
        if (c !== undefined) weather.code = String(c);

		// For the unit, we need to remove the degree sign (enables us to not rely on font support)
        if (u !== undefined) weather.unit = String(u).slice(-1);

		// Store in local storage (survives reboot)
        try { localStorage.setItem("weather", JSON.stringify(weather)); } catch (err) {}

		// Redraw the watchface with the updated information
        draw();
    }
});
// Initial value
try
{
    const cached = JSON.parse(localStorage.getItem("weather") || "null");
    if (cached && typeof cached.temp === "number")
	{
		weather = cached;
	}
} catch (err) {}





// ------- Rendering ------- //

/**
 * Main drawing function
 */
function draw(event)
{
	// Get current values

	// time
	const now = event && event.date ? event.date : new Date();

	// steps (we could receive that via health, but this would trigger an unnecessary redraw)
	steps = readSteps();

	// flags
	let currentFlags = readFlags();
	btConnected = currentFlags.bt_connected;
	muted = currentFlags.muted;
	overlayActive = currentFlags.overlay_active;

	// weather and battery are updated via callbacks




	// AND GO!
	render.begin();
	// Make sure, rest of the background is black
    render.fillRectangle(COL_BLACK, 0, 0, render.width, render.height);
	// Draw background image
    render.drawDCI(background, 0, 0);

    
	// Draw time
    let h = now.getHours();
    let timeStr;
    if (watch.hour12) {
        timeStr = `${((h + 11) % 12) + 1}:${String(now.getMinutes()).padStart(2, "0")}`;
    } else {
        timeStr = `${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }
    drawTextRotated(render, timeStr, timeFont, COL_WHITE, TIME_POS.x, TIME_POS.y, ANGLE, COL_BLACK);

    // Draw the date
    const dayStr = getWeekdayText(now.getDay());
    const dateStr = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.`;
    drawTextRotated(render, dayStr, dateFont, COL_WHITE, DAY_POS.x, DAY_POS.y, ANGLE);
    drawTextRotated(render, dateStr, dateFont, COL_WHITE, DATE_POS.x, DATE_POS.y, ANGLE);


    // Draw the weather and the icon
    const icon = getWeatherIcon(weather.code);
    render.drawDCI(icon, WEATHER_ICON_POS.x, WEATHER_ICON_POS.y);
    const tempStr = weather.temp === null ? `--°${weather.unit}` : `${weather.temp}°${weather.unit}`;
    drawText(tempStr, smallFont, COL_WHITE, WEATHER_TEXT.x, WEATHER_TEXT.y);

    // Draw the steps and the progress bar
    drawText(String(steps), smallFont, COL_WHITE, STEPS_TEXT.x, STEPS_TEXT.y);
    render.frameRoundRect(STEPS_BAR.x | 0, STEPS_BAR.y | 0, STEPS_BAR.w | 0, STEPS_BAR.h | 0, COL_WHITE, 1);
    const stepsFill = Math.min(steps / STEPS_GOAL, 1) * (STEPS_BAR.w - 2);
    if (stepsFill > 0) render.fillRectangle(COL_WHITE, (STEPS_BAR.x + 1) | 0, (STEPS_BAR.y + 1) | 0, stepsFill | 0, (STEPS_BAR.h - 2) | 0);

    // Draw the "progress" and number
    const bf = BATTERY_FRAME;
    render.frameRoundRect(bf.x | 0, bf.y | 0, bf.w | 0, bf.h | 0, COL_WHITE, 1);
    render.fillRectangle(COL_WHITE, (bf.x + bf.w) | 0, (bf.y + 2) | 0, 2, (bf.h - 4) | 0); // Pluspol
    const batFill = Math.min(batteryPercent / 100, 1) * (bf.w - 2);
    if (batFill > 0) render.fillRectangle(COL_WHITE, (bf.x + 1) | 0, (bf.y + 1) | 0, batFill | 0, (bf.h - 2) | 0);
    drawText(`${batteryPercent}%`, smallFont, COL_WHITE, BATTERY_TEXT.x, BATTERY_TEXT.y);

    render.end();

    console.log(`Drawing: ${timeStr} bat=${batteryPercent}% steps=${steps} bt=${btConnected} muted=${muted} overlay=${overlayActive} weather=${weather.temp}°${weather.unit} code=${weather.code}`);

	
}


// ------- Event listeners ------- //

// clock-based
watch.addEventListener("minutechange", draw);
watch.addEventListener("hourchange", draw);
watch.addEventListener("daychange", draw);

// Bluetooth status
watch.addEventListener("connected", draw);
// System overlay inserted/removed
watch.addEventListener("resize", draw);

// update from health is not used, but could be:
//watch.addEventListener("health", () => { steps = readSteps(); draw(); });

