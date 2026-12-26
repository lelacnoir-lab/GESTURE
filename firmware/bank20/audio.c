// SPDX-License-Identifier: GPL-3.0-only
// Only the audio consumer mutates the synthesis and effect state.
static int physical;
static int extras,expression,external,running=1;
static int intensity=64,wet=22,base;
#include "source/engine.c"
void *memset(void *dst,int c,unsigned n){volatile u8*p=dst;while(n--)*p++=c;return dst;}
u8 rom[24576];
s16 sound[512];
int init201(int id){
 for(int i=0;i<5;i++)pages20[i]=rom+4096*i;
 cached20=-1;
 if(!gesture_init())return 0;
 gesture_select(id);base=114;gesture_control(96,114);running=1;return bar;
}
void chord201(int alt){static u8 keys201[]={45,48,52,41,45,48};gesture_chord(3,keys201+3*alt);}
void press201(int b,int t){octScan(b,t);}
void motion201(){motion(1,1,3,15);}
int info201(int i){return i==0?octLevel:i==1?fillDir:i==2?moAmount:i==3?position:i==4?nk:i==5?reinforce:bar;}
int block201(){
 begin_render(256);voice_range(sound,0,256,256);
 int mask=0;for(int i=0;i<N;i++)if(voices[i].active)mask|=1<<voices[i].art;
 return mask;
}

static int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
static void apply_keys(void){}
int *audio201(){return &desks16[0][0];} int desksMask(){return desks201;}
#include "source/pads.h"
void pad201(int k,int down,int now){padEvent(down?0x99:0x89,k,down?99:0,now);}
void scan201(int t){padsScan(0,t);}
void preview201(void){
 const u8 *q=custom20;
 pvLength=length;pvBar=bar;pvCount=le20(q+1);
 for(int j=0;j<pvCount*10;j++)pvData[0][j]=q[27+j];
 pvSlot=0;pvOn=1;custom20=0;rewind_tracks();
}
