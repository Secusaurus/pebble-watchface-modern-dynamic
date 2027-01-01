#include <pebble.h>

/***********************************************
* Wrapper function for submitting speaker 
* mute information to JavaScript
************************************************/
uint8_t speakerMuted(void)
{
  return speaker_is_muted() ? 1 : 0;
}