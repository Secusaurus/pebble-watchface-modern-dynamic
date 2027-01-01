/**
 * This draws a text "rotated"
 * 
 * Since there is no official rotation implementation, we will offset each
 * letter a little bit to fake a rotation
 * @param render is the render body
 * @param text is the text we like to draw
 * @param font is the font definition for that
 * @param color is the color we like to use
 * @param px the x position
 * @param py the y position
 * @param angle the angle
 * @param outlineColor the outline border color of the text (may be undefined)
 */
export function drawTextRotated(render, text, font, color, px, py, angle, outlineColor)
{
    // math basics for rotation parameters
    const w = Math.ceil(render.getTextWidth(text, font));
    const tan = Math.tan(angle);
    const slice = 2;
    const topY = py - font.ascent;

    // Draw letter by letter
    for (let sx = 0; sx < w; sx += slice)
    {
        render.clip(px + sx, 0, slice, render.height);
        const dy = Math.round(sx * tan);

        // Outline
        if (outlineColor !== undefined)
        {
            render.drawText(text, font, outlineColor, Math.round(px) + 1, Math.round(topY) + dy + 1);
        }

        // Text itself
        render.drawText(text, font, color, Math.round(px), Math.round(topY) + dy);

        render.clip();
    }
}



/**
 * Draws a text "rotated" and horizontally centered around centerX.
 * The rotated bounding box is centered, so the text stays visually centered
 * even with the shear applied (important for the time: "9:05" vs "23:59").
 *
 * @param render is the render body
 * @param text is the text we like to draw
 * @param font is the font definition for that
 * @param color is the color we like to use
 * @param centerX the x position of the center
 * @param py the y position
 * @param angle the angle
 * @param outlineColor the outline border color of the text (may be undefined)
 */
export function drawTextRotatedCentered(render, text, font, color, centerX, py, angle, outlineColor)
{
    // Get the box for this text to perform the offset functions
    const w = render.getTextWidth(text, font);
    const h = font.height;

    // math transformation
    const bboxW = w * Math.cos(angle) - h * Math.sin(angle);
    const px = centerX - bboxW / 2;
    const topY = py - font.ascent;
    const tan = Math.tan(angle);
    const slice = 2;

    // Draw letter by letter
    for (let sx = 0; sx < w; sx += slice)
    {
        render.clip(px + sx, 0, slice, render.height);
        const dy = Math.round(sx * tan);

        // Outline
        if (outlineColor !== undefined)
        {
            render.drawText(text, font, outlineColor, Math.round(px) + 1, Math.round(topY) + dy + 1);
        }

        // Text itself
        render.drawText(text, font, color, Math.round(px), Math.round(topY) + dy);

        render.clip();
    }
}