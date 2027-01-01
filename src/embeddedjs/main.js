import Poco from "commodetto/Poco";
import parseBMF from "commodetto/parseBMF";
import parseRLE from "commodetto/parseRLE";
import Battery from "embedded:sensor/Battery";
import Health from "pebble/health";
import Message from "pebble/message";
import { drawTextRotatedCentered } from "rotatedtext";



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

	return new Poco.PebbleBitmap(weatherIconId);
}

/**
 * Translates the weekday id to a string
 * @param {int} weekdayId the id (0-6 / sunday-saturday) of the weekday
 * @returns {string} a string for the current weekday
 */
function getWeekdayText(weekdayId)
{
	const lang = ((device.info && device.info.language) || "en").slice(0, 2).toLowerCase();
    const days = lang === "de"
        ? ["SO", "MO", "DI", "MI", "DO", "FR", "SA"]
        : ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    return days[weekdayId] || "--";
}


// ------- Main variables ------- //

/** Black color */
const COL_BLACK = render.makeColor(0, 0, 0);
/** White color */
const COL_WHITE = render.makeColor(255, 255, 255);
/** Red color */
const COL_RED = render.makeColor(255, 0, 0);
/** Steps progress green */
const COL_STEPS_GREEN = render.makeColor(0, 85, 85);
/** Steps progress red */
const COL_STEPS_RED = render.makeColor(85, 0, 0);

/** Fonts for the watchface */
/** Font for the main time */
const FONT_MAIN_TIME = getFont(62);
/** Font for the date */
const FONT_DATE = getFont(18);
/** Font for small texts */
const FONT_SMALL = getFont(11); //fonts_get_system_font(FONT_KEY_GOTHIC_14);

/** Resource id for background image */
const IMG_RES_BACKGROUND = 1;
/** Draw command for background image */
const DRW_BACKGROUND = new Poco.PebbleDrawCommandImage(IMG_RES_BACKGROUND);

/** Resource id for battery image */
const IMG_RES_BATTERY = 7;
/** Draw command for battery image */
const DRW_BATTERY = new Poco.PebbleBitmap(IMG_RES_BATTERY);
/** Resource id for progress bar image */
const IMG_RES_PROGRESS = 8;
/** Draw command for progress bar image */
const DRW_PROGRESS = new Poco.PebbleBitmap(IMG_RES_PROGRESS);
/** Resource id for shoe image */
const IMG_RES_SHOE = 9;
/** Draw command for shoe image */
const DRW_SHOE = new Poco.PebbleBitmap(IMG_RES_SHOE);



// ------- Positions for drawing ------- //

/** Angle for texts */
const ANGLE = -0.1476;
/** Position for the time */
const TIME_POS = { x: 130.0, y: 164.3 };
/** Position for the weekday */
const DAY_POS = { x: 130.0, y: 52.4 };
/** Position for the date */
const DATE_POS = { x: 130.0, y: 78.1 };
/** Position for the weather icon */
const WEATHER_ICON_POS = { x: 156, y: 17 };
/** Position for the weather temperature */
const WEATHER_TEXT = { x: 148.3, y: 57.0 };

/** Position for the shoe icon */
const SHOE_ICON_POS = { x: 58, y: 204 };
/** Position for the battery icon */
const BATTERY_ICON_POS = { x: 176, y: 192 };
/** Position for the step progress bar */
const PROGRESS_ICON_POS = { x: 83, y: 218 };

/** Position for the step count */
const STEPS_TEXT = { x: 83, y: 214 };
/** Position for the step bar */
const STEPS_BAR = { x: 85, y: 219, w: 42, h: 5 };
/** Step count number for filling the bar */
const STEPS_GOAL = 5000;
/** Position and size for the battery frame */
const BATTERY_FRAME = { x: 178, y: 194, w: 15.5, h: 8 };
/** Position for the battery text */
const BATTERY_TEXT = { x: 171, y: 223 };





// ------- Variables to be set by the following functions ------- //

/** Percentage of the battery */
let batteryPercent = 100;
/** Current step count */
let steps = 0;
/** Information, if bluetooth connection is available */
let btConnected = false;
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

var dirty = true;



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
 * @returns {object} flags in the form of `{ "bt_connected": true, "overlay_active": false }`
 */
function readFlags()
{
	return {
		bt_connected: watch.connected.app,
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
	if (!dirty)
	{
		if (steps != readSteps()) { dirty = true; }
	}

	if (dirty)
	{

		// Get current values

		// time
		const now = event && event.date ? event.date : new Date();

		// steps (we could receive that via health, but this would trigger an unnecessary redraw)
		steps = readSteps();

		// flags
		let currentFlags = readFlags();
		btConnected = currentFlags.bt_connected;
		overlayActive = currentFlags.overlay_active;

		// weather and battery are updated via callbacks




		// AND GO!
		render.begin();

		// Make sure, rest of the background is black
		render.fillRectangle(COL_BLACK, 0, 0, render.width, render.height);

		// Draw background image
		render.drawDCI(DRW_BACKGROUND, 0, 0);

		// Draw additional images
		render.drawBitmap(DRW_SHOE, SHOE_ICON_POS.x, SHOE_ICON_POS.y);
		render.drawBitmap(DRW_PROGRESS, PROGRESS_ICON_POS.x, PROGRESS_ICON_POS.y);
		render.drawBitmap(DRW_BATTERY, BATTERY_ICON_POS.x, BATTERY_ICON_POS.y);

		
		// Draw time
		let h = now.getHours();
		let timeStr;
		if (watch.hour12) {
			timeStr = `${((h + 11) % 12) + 1}:${String(now.getMinutes()).padStart(2, "0")}`;
		} else {
			timeStr = `${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
		}
		render.drawText(timeStr, FONT_MAIN_TIME, COL_WHITE, 40, 80);
		//drawTextRotatedCentered(render, timeStr, getFont(62), COL_WHITE, TIME_POS.x, TIME_POS.y, ANGLE, COL_BLACK);

		// Draw the date
		const dayStr = getWeekdayText(now.getDay());
		const dateStr = `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.`;
		render.drawText(dayStr, FONT_DATE, COL_WHITE, 65, 33);
		render.drawText(dateStr, FONT_DATE, COL_BLACK, 58.5, 56.5);
		//drawTextRotatedCentered(render, dayStr, FONT_DATE, COL_WHITE, DAY_POS.x, DAY_POS.y, ANGLE);
		//drawTextRotatedCentered(render, dateStr, FONT_DATE, COL_BLACK, DATE_POS.x, DATE_POS.y, ANGLE);
		
		// Draw the weather and the icon
		const icon = getWeatherIcon(weather.code);
		render.drawBitmap(icon, WEATHER_ICON_POS.x, WEATHER_ICON_POS.y);
		const tempStr = weather.temp === null ? `--°${weather.unit}` : `${weather.temp}°${weather.unit}`;
		drawText(tempStr, FONT_SMALL, COL_WHITE, WEATHER_TEXT.x, WEATHER_TEXT.y);


		// Draw the steps and the progress bar
		drawText(String(steps), FONT_SMALL, COL_WHITE, STEPS_TEXT.x, STEPS_TEXT.y);
		render.frameRoundRect(STEPS_BAR.x | 0, STEPS_BAR.y | 0, STEPS_BAR.w | 0, STEPS_BAR.h | 0, COL_WHITE, 1);
		const stepsFill = Math.max(Math.min(steps / STEPS_GOAL, 1) * (STEPS_BAR.w - 2), 1);
		let stepsFillColor = COL_BLACK;
		if (Math.min(steps / STEPS_GOAL, 1) < .1) { stepsFillColor = COL_STEPS_RED; }
		if (Math.min(steps / STEPS_GOAL, 1) > .99) { stepsFillColor = COL_STEPS_GREEN; }
		if (stepsFill > 0) render.fillRectangle(stepsFillColor, (STEPS_BAR.x + 1) | 0, (STEPS_BAR.y + 1) | 0, stepsFill | 0, (STEPS_BAR.h - 2) | 0);

		// Draw the "progress" and number
		const bf = BATTERY_FRAME;
		const batFill = Math.min(batteryPercent / 100, 1) * (bf.w - 2);
		let batColor = (batteryPercent < 20 ? COL_RED : COL_WHITE);
		if (batFill > 0) render.fillRectangle(batColor, (bf.x + 1) | 0, (bf.y + 1) | 0, batFill | 0, (bf.h - 2) | 0);
		drawText(`${batteryPercent}%`, FONT_SMALL, batColor, BATTERY_TEXT.x, BATTERY_TEXT.y);



		render.end();

		console.log(`Drawing: ${timeStr} bat=${batteryPercent}% steps=${steps} bt=${btConnected} overlay=${overlayActive} weather=${weather.temp}°${weather.unit} code=${weather.code}`);


		dirty = false;
	} else
	{
		console.log("No redraw needed");
	}
	
}


// ------- Event listeners ------- //

// clock-based
watch.addEventListener("minutechange", () => { dirty = true; draw(); });
//watch.addEventListener("hourchange", draw);
//watch.addEventListener("daychange", draw);

// Bluetooth status
watch.addEventListener("connected", () => { dirty = true; draw(); });
// System overlay inserted/removed
watch.addEventListener("resize",  () => { dirty = true; draw(); });

// update from health is not used, but could be:
//watch.addEventListener("health", () => { steps = readSteps(); dirty = true; draw(); });

