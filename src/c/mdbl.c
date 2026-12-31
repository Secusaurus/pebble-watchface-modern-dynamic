#include <pebble.h>

int main(void) {
  Window *w = window_create();
  window_stack_push(w, true);

  moddable_createMachine(&(ModdableCreationRecord){
    .recordSize = sizeof(ModdableCreationRecord),
#ifdef PBL_DEBUG
    .flags = kModdableCreationFlagDebug,   // nur bei pebble build --debug (xsbug)
#endif
    .fxBuildFFI = fxBuildFFI,
  });

  window_destroy(w);

  return 0;
}
