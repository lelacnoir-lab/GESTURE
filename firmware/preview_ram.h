// GESTURE 1.8: temporary preview, two independent RAM buffers.
// Bytes are already MIDI-safe. Rows: tick14, part, pitch, gate14,
// gain14, bow+art, priority+degree. 5 notes in a 63-byte SysEx.
#define PV_MAX 819
static u8 pvData[2][PV_MAX*10] __attribute__((section(".lowram"),aligned(4)));
static int pvSlot,pvOn,pvCount,pvCursor,pvOldTempo,pvOldLayer,pvOldExpr,pvBar,pvLength,pvChord[5],pvKeys;
static int pv14(const u8 *p){return p[0]+128*p[1];}
static void pvLeave(void){
 if(pvOn){pvOn=0;bpm=pvOldTempo;base=pvOldLayer;expression=pvOldExpr;}
}

