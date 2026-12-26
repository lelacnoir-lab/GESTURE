// SPDX-License-Identifier: GPL-3.0-only
// Global insert before stereo peak protection. Only echo memory is companded.
enum { PP_CAP=4160 };
static u8 ppRing[2][PP_CAP];
static int ppLen,ppStride,ppAt,ppCount,ppValid,ppTime,ppClock;
static int ppBass,ppAir,ppSum,ppL,ppR,ppNextL,ppNextR,ppMix,ppFb,ppWidth,ppGoal;
static u8 ppPack(int s){
 int a=s<0?-s:s,e=0;
 if(a>32767)a=32767;
 while(a>=32){a>>=1;e++;}
 // 11 segments of 10 mantissa steps.
 if(!e&&a<16)return (s<0?128:0)|a;
 return (s<0?128:0)|(16+10*e+((a-16)*10>>4));
}
static int ppRead(u8 code){
 int n=code&127,q=n-16;
 int v=n<16?n:(16+((q%10)*16+8)/10)<<(q/10);
 return code&128?-v:v;
}
static void ppPrepare(void){
 static const int ticks[]={6,12,18,24,8};
 int sync=clamp(C[VTGT],0,4),tempo=clamp(bpm,40,220);
 int distance=(110250*ticks[sync]+tempo/2)/tempo;
 int stride=(distance+PP_CAP-1)/PP_CAP;
 int len=(distance+stride/2)/stride;
 // Ignore clock jitter. Fade out before discarding an obsolete delay line.
 if(!ppLen||sync!=ppTime||tempo!=ppClock){
  if(ppLen && sync==ppTime && external && tempo-ppClock<=1 && ppClock-tempo<=1){}
  else {
   if(ppMix){ppGoal=0;return;}
   ppClock=tempo;ppTime=sync;ppLen=len;ppStride=stride;
   ppValid=ppAt=ppCount=ppL=ppR=ppNextL=ppNextR=ppSum=ppBass=ppAir=0;
  }
 }
 ppGoal=clamp(C[VDEP],0,100)*256;
 ppFb=clamp(C[VRATE],0,80)*256/100;
 ppWidth=clamp(C[TDEP],0,100)*256/100;
}
static inline void ppProcess(int *left,int *right){
 if(!ppMix&&!ppGoal){ppValid=ppL=ppR=ppNextL=ppNextR=ppSum=ppCount=ppBass=ppAir=0;return;}
 ppMix+=clamp(ppGoal-ppMix,-32,32);
 int mono=(*left+*right)/2;
 ppBass+=((mono-ppBass)*25)>>10;
 ppAir+=((mono-ppBass-ppAir)*123)>>8;
 ppSum+=ppAir;
 if(++ppCount==ppStride){
  ppRing[0][ppAt]=ppPack(ppSum/ppStride+ppNextR*ppFb/256);
  ppRing[1][ppAt]=ppPack(ppNextL*ppFb/256);
  if(++ppAt==ppLen)ppAt=0;
  if(ppValid<ppLen)ppValid++;
  if(ppValid==ppLen){
   ppNextL=ppRead(ppRing[0][ppAt]);
   ppNextR=ppRead(ppRing[1][ppAt]);
  }
  ppCount=ppSum=0;
 }
 // Read the next pair and smooth the steps back to the output rate.
 ppL=(ppL*2+ppNextL)/3;
 ppR=(ppR*2+ppNextR)/3;
 int mid=(ppL+ppR)/2,side=(ppL-ppR)*ppWidth/512;
 *left+=(mid+side)*ppMix/25600;
 *right+=(mid-side)*ppMix/25600;
}
