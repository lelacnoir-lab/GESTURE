// SPDX-License-Identifier: GPL-3.0-only
// Only the audio consumer mutates the synthesis and effect state.
static int physical;
static int extras,expression,external,running=1;
static int intensity=64,wet=22,base;
#include "engine.c"
#include "pads.h"
static int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
static volatile int tempo_page; static int master=94;
static int midiVol=127,velocity=100,hold,dirty;
static u32 held[128],pedal[128];
static int chordHold,newAttack;
static void setPhysical(u32 notes){
 if(notes&~(u32)physical)newAttack=1;
 physical=notes;velocity=100;dirty=1;
}
static u32 last_clock; static int clock_port=-1;

static const u8 orderM[]={1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,28,30,31,32,33,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,91,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,26,27,29,34,64,65,90,92,130};
static int indexM(int id){int n=0;while(orderM[n]!=id)n++;return n;}
static int familie(int n){return n==130?10:fam20[n-1];}
static void family_move(int d){
 int f=((familie(phrase)+d)%11+11)%11;
 int n=0;while(familie(orderM[n])!=f)n++;
 gesture_select(orderM[n]);
}
static void set_sync(int on){
 external=on;running=!on;clock_port=-1;last_clock=0;
 gesture_select(phrase);for(int i=0;i<N;i++)voices[i].gate=0;
}
#include "menu.h"
static int wheelQ,expQ;
static void reinforce_now(void){
 int d=base*256-wheelQ,e=expression*256-expQ;
 wheelQ+=clamp(d,-1536,1536);
 expQ+=clamp(e,-3072,3072);
 reinforce=(wheelQ+128)>>8;
}
static void all_off(void){end17();padBits=octKey=octLatch=0;
 for(int i=0;i<128;i++)held[i]=pedal[i]=0;
 chordHold=newAttack=queued_count=0;redraw++;hold=0;dirty=1;for(int i=0;i<N;i++)voices[i].gate=0;
}
static void buttons(u32 b){
 
 
 if(b&0x3fc)poster=0;if(b&0x3c00)notice=0;
 if(b&(1u<<13)){
   chordHold=!chordHold;poster=0;redraw++;
   if(!chordHold){dirty=1;queued_count=0;}
 }
 for(int k=11;k<=12;k++)if(b&(1u<<k)){poster=poster==k?0:k;redraw++;}
 menu_press(b);
 if(b&(1u<<12)){all_off();physical=0;}
}
static void update_chord(void){
 if(releaseCheck&&!fillDir&&!fillWait){releaseCheck=0;dirty=1;}
 if(!dirty)return;
 // Releases alone must never thin a latched chord or erase a pending change.
 if(chordHold&&!newAttack){dirty=0;return;}
 if((fillDir||fillWait)&&!newAttack&&nk){releaseCheck=1;dirty=0;return;}
 releaseCheck=0;
 newAttack=0;
 u8 notes[5];int n=0;
 for(int i=0;i<128&&n<5;i++){
  int k=i-53;
  if(held[i]||pedal[i]||(k>=0&&k<27&&(physical&(1u<<k))))notes[n++]=i;
 }
 if(!n&&chordHold){dirty=0;return;}
 if(n&&nk&&phrase!=130&&PART.quant){queued_count=n;for(int i=0;i<n;i++)queued[i]=notes[i];}
 else{queued_count=0;gesture_chord(n,notes);}
 dirty=0;redraw++;
}
static void apply_keys(void){gesture_chord(queued_count,queued);queued_count=0;}
static void receive(u32 p,u32 now){
 int port=(p>>4)&1,st=(p>>8)&255,k=(p>>16)&127,v=(p>>24)&127;
 u32 mask=1u<<((st&15)+16*port);
 if(st>=248){
   if(!external)return;
   if(st==250||st==251){clock_port=port;running=1;last_clock=0;if(st==250)gesture_select(phrase);}
   if(clock_port!=port)return;
   if(st==252){end17();running=0;for(int i=0;i<N;i++)voices[i].gate=0;}
   if(st==248&&running){
     u32 gap=now-(u32)last_clock;
     if(last_clock&&gap>=9000&&gap<=70000)bpm=clamp((7*bpm+2500000/gap)/8,40,220);
     last_clock=now;update_chord();if(nk&&phrase!=130)tick();
   }
   return;
 }
 if(padEvent(st,k,v,padTime))return;
 if(C[CHANNEL]&&(st&15)+1!=C[CHANNEL])return;redraw++;
 switch(st&240){
 case 128:case 144:
   if((st&240)==144&&v){newAttack=1;held[k]|=mask;pedal[k]&=~mask;velocity=v;}
   else{if((u32)hold&mask)pedal[k]|=held[k]&mask;held[k]&=~mask;}
   dirty=1;break;
 case 224:break;
 case 192:gesture_select(k+1);break;
 case 176:
   switch(k){
    case 1:expression=v;base=v;break;
    case 7:midiVol=v;break;
    case 64:if(v>=64)hold|=mask;else{hold&=~mask;for(int j=0;j<128;j++)pedal[j]&=~mask;dirty=1;}break;
    case 120:case 123:all_off();break;
    case 20:bpm=40+(v*180+63)/127;break;
    case 21:intensity=v;break;case 22:extras=v;break;case 23:case 91:wet=v;break;
    case 24:base=v;break;case 25:gesture_select(v+1);break;
    case 26:family_move((v*11/128)-familie(phrase));break;case 27:midiVol=v;break;
   }break;
 }
}
// Four mutually coupled delay lines, orthogonal feedback and high frequency damping.
static s16 delays[4][2593] __attribute__((section(".pool")));
static const int lengths[4]={1487,1789,2131,2593};
static int pos[4],damp[4],wetQ=22*256,gainQ;
#include "mix.h"
// Two 32-frame groups of lookahead (1.45 ms). The ramp protects both
// the group being read and the following one. No instantaneous gain cuts.
static int look123[128],at123,peak123,previous123=4096,trim123=4096*1024,step123;
static void output_pair(s16 *out,int l,int r,int gain){
 ppProcess(&l,&r);
 int x=l*gain>>7,y=r*gain>>7;
 int a=x<0?-x:x,b=y<0?-y:y,peak=a>b?a:b;
 if(peak>peak123)peak123=peak;
 int u=look123[at123],v=look123[at123+1];
 look123[at123]=x;look123[at123+1]=y;
 int trim=trim123>>10;
 out[0]=sat((u*trim)>>12);out[1]=sat((v*trim)>>12);
 trim123+=step123;
 at123=(at123+2)&127;
 if(!(at123&63)){
   int next=peak123>29120?119275520/peak123:4096;
   int limit=(next<previous123?next:previous123)*1024;
   int change=limit-trim123;
   if(change>0)change=(change+127)>>7;
   step123=change>>5;
   previous123=next;peak123=0;
 }
}
static volatile int dualReady;
static s16 *fxBuffer;
static int fxGain;
static void fx_range(u32 range){
 int start=range>>16,stop=range&65535,target=fxGain;
 s16 *out=fxBuffer+2*start;
 for(int j=start;j<stop;j++,out+=2){
   int l=0,r=0,sum=0,bus=0;
   for(int t=0;t<6;t++){
     int x=desks16[j%(2*SPAN16)][t];
     if(t>=3)x=clarity(t,x);
     bus+=x*sendNow[t];int panval=panNow[t];r+=x*panval;l+=x*(256-panval);
   }
   l>>=8;r>>=8;process(&l,&r);int input=predelay(bus/200);bassverb+=mul125(input*256-bassverb,637534);input=mul125(input*256-bassverb,14092861)/256;
   for(int i=0;i<4;i++){damp[i]+=(delays[i][pos[i]]-damp[i])*(32+C[TONE])/192;sum+=damp[i];}
   for(int i=0;i<4;i++){
     int feed=((sum/2-damp[i])*(60+C[TIME]/3+C[HALL]*10))>>7;
     delays[i][pos[i]]=aux123(feed+input/2);
     if(++pos[i]==lengths[i])pos[i]=0;
   }
   wetQ+=(wet*2*style[profile][9]-wetQ)/128;gainQ+=(target*256-gainQ)/128;
   int w=(wetQ+128)>>8,g=(gainQ+128)>>8;
   if(!target&&g<1)g=0;
   l+=((damp[0]+damp[2])*w>>7);r+=((damp[1]+damp[3])*w>>7);
   int wide=ensemble((l+r)/2);
   wide=wide*82/100;output_pair(out,l+wide,r-wide,g);
 }
}



static void block(s16 *out,int frames){
 while(frames>256){block(out,256);out+=512;frames-=256;}
 update_chord();reinforce_now();modulate(frames);begin_render(frames);
 int target=master*midiVol/127*(69+intensity+expQ/3072)/128*(127-(127-velocity)*C[VEL]/254)/127;
 fxGain=target+target*3*clamp(master-32,0,95)/95;
 fxBuffer=out;
#ifdef GESTURE_DUAL
 if(dualReady&&frames==256){
  // One owner per span. No effects job survives the audio interrupt.
  int pending=0;
  for(int j=0;j<256;j+=SPAN16){
    voice_range(out,j,j+SPAN16,frames);
    if(pending&&fm1_cpu1_wait()!=0){
      dualReady=0;
      // The worker is halted. Drop the incomplete span instead of processing it twice.
      for(int i=2*(j-SPAN16);i<2*j;i++)out[i]=0;
    }
    u32 range=((u32)j<<16)|(j+SPAN16);
    pending=dualReady&&fm1_cpu1_run(fx_range,range);
    if(!pending)fx_range(range);
  }
  if(pending&&fm1_cpu1_wait()!=0){dualReady=0;for(int i=2*(256-SPAN16);i<512;i++)out[i]=0;}
  return;
 }
#endif
 for(int j=0;j<frames;j+=SPAN16){
   int end=j+SPAN16<frames?j+SPAN16:frames;
   voice_range(out,j,end,frames);fx_range(((u32)j<<16)|end);
 }
}
