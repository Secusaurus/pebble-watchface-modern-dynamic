/**
 * Send current weather to watch (via plugin)
 * @param envelope is the system-defined envelope
 * @returns nothing, but sends `WEATHER_TEMP` (int), `WEATHER_CODE` (string), `WEATHER_UNIT` (string)
 */
function sendWeather(envelope)
{
    let instances = (envelope && envelope.instances) || [];

    // We use the first location of the user (if there are multiple ones, this would be something for a setup dialog...)
    let here = instances[0];
    if (!here) return;

    // Extract information to only send the necessary bits to the watch
    let p = here.properties || {};
    let temp = p.temperature && p.temperature.numericValue ? Math.round(p.temperature.numericValue.value) : null;
    let code = p.condition_code && p.condition_code.shortText ? p.condition_code.shortText.text : "unknown";
    let msg = { WEATHER_CODE: code };
    if (temp !== null) msg.WEATHER_TEMP = temp;

    // Send, and log
    Pebble.sendAppMessage(msg,
        function () { console.log("weather sent: " + code + " " + temp); },
        function (err) { console.log("weather send failed: " + JSON.stringify(err)); });
}

/**
 * Listening to READY-Function: As soon as the phone-watch-connection is initialized
*/
Pebble.addEventListener("ready", function ()
{
    console.log("First ready event for the phone/watch connection");

    // Get and send correct unit for temperature
    Pebble.subscribeToSource(
    {
        category: "preferences", item: "units",
        onData: function (envelope)
        {
            let u = envelope.instances && envelope.instances[0] && envelope.instances[0].properties.temperature;
            let unit = u && u.shortText ? u.shortText.text : "°C";
            Pebble.sendAppMessage({ WEATHER_UNIT: unit });
        },
        onError: function (err) { console.log("Could not transmit temperature unit:", err.code); }
    });


    // The pebble plugins push data changes from their side, so we subscribe to these events
    Pebble.subscribeToSource(
    {
        category: "weather",
        item: "location",
        properties: ["name", "temperature", "condition_code"],
        onData: sendWeather,
        onError: function (err) { console.log("One-time error from weather plugin:", err.code, err.message); }
    });
});