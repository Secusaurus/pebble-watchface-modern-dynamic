/* FFI GENERATED FILE; DO NOT EDIT! */

#include "xsffi.h"

txAPI* XS = NULL;

extern uint8_t speakerMuted();

static void xs_speakerMuted(txMachine* the) {
	uint8_t result = speakerMuted();
	XS->fromUnsigned(the, mxResult, (txUnsigned)result);
}

void fxBuildFFI(txMachine* the, txAPI* api) {
	XS = api;
	XS->newHostFunction(the, xs_speakerMuted, 0, 0, 0);
	XS->push(the, mxThis);
	XS->defineID(the, XS->id(the, "speakerMuted"), 0, 0x0E);
	XS->pop(the);
}
