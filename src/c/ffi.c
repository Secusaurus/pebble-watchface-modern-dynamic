#include <pebble.h>

uint8_t speakerMuted(void)
{
  return speaker_is_muted() ? 1 : 0;
}