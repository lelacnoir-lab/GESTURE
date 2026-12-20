static int octLevel,fillWait,fillDir,fillAt,fillLen,octKey,octLatch,octLabel;
static u32 octSince,labelAt;
static int special17,num17;
static u8 notes17[32][2];
static int releaseCheck;
static void end17(void){
 if(fillDir){
  for(int z=0;z<N;z++)if(voices[z].active&&voices[z].art==14)soften(voices+z);
 }
 if(fillWait||fillDir)redraw++;
 fillWait=fillDir=0;
}
static void octScan(int b,u32 now){
 if(octLabel&&now-labelAt>=1150u){octLabel=0;redraw++;}
 if((fillDir||fillWait)&&b!=((fillDir?fillDir:fillWait)>0?2:1))end17();
 if(b==3){
  if(octLatch!=2){octLevel=0;octLabel=1;labelAt=now;redraw++;}
  octLatch=2;octKey=0;return;
 }
 if(octLatch){if(!b)octLatch=octKey=0;return;}
 if(octKey){
  int direction=octKey==1?-1:1;
  if(now-octSince>=400u){
   if(b==octKey&&running&&phrase!=130&&!fillDir&&!fillWait){
    fillWait=direction;octLabel=0;redraw++;
   }
   octKey=0;octLatch=b!=0;return;
  }
  if(b==octKey)return;
  octLevel=clamp(octLevel+direction,-2,2);
  octLabel=1;labelAt=now;redraw++;
 }
 octKey=b;octSince=now;
}
