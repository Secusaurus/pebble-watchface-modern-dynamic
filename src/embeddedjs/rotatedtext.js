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
    const tan = Math.tan(angle);
    const topY = py - font.ascent;
    let x = px;
    for (const ch of text)
    {
        const dy = Math.round((x - px) * tan);
        if (outlineColor !== undefined)
            render.drawText(ch, font, outlineColor, Math.round(x) + 1, Math.round(topY) + dy + 1);
        render.drawText(ch, font, color, Math.round(x), Math.round(topY) + dy);
        x += render.getTextWidth(ch, font);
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
    const w = render.getTextWidth(text, font);
    const h = font.height;
    const bboxW = w * Math.cos(angle) - h * Math.sin(angle);
    drawTextRotated(render, text, font, color, centerX - bboxW / 2, py, angle, outlineColor);
}



