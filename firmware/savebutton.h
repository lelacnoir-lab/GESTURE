// Run in the audio consumer, after MIDI and encoder events.
static int saveHeld,saveCue,saveResultID;
static u32 saveSince;
static void saveEdge(int down,u32 now){
 if(down){
   if(request||saveHeld)return;
   poster=0;saveHeld=phrase;saveSince=now;saveCue=0;notice=0;redraw++;
 }else if(saveHeld){
   int id=saveHeld;saveHeld=0;
   if(phrase!=id||request)return;
   saveResultID=id;
   if(now-saveSince>=2000u){request=2;notice=8;}
   else {captureFX();request=1;notice=2;}
   redraw++;
 }
}
static void saveProgress(u32 now){
 if(!saveHeld)return;
 unsigned dt=now-saveSince;
 int cue=dt>=2000u?7:dt>=650u?6:0;
 if(cue!=saveCue){saveCue=cue;notice=cue;redraw++;}
}
static void cancelOnPhraseChange(void){
 if(saveHeld||request==2){
  if(request==2)request=0;
  saveHeld=0;notice=10;redraw++;
 }
}
