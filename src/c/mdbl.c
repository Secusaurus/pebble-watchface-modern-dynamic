#include <pebble.h>

/********************************************
* Main function for creating the watchface
********************************************/
int main(void)
{
  // Create window in general
  Window *w = window_create();
  window_stack_push(w, true);

  moddable_createMachine(&(ModdableCreationRecord) {
    // Main size
    .recordSize = sizeof(ModdableCreationRecord),

#ifdef PBL_DEBUG
    // In debug mode, note this down
    .flags = kModdableCreationFlagDebug,
#endif

    // Transfer custom Natives.* to javascript
    .fxBuildFFI = fxBuildFFI,
  });

  // Cleanup
  window_destroy(w);
  return 0;
}
