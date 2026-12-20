// SPDX-License-Identifier: GPL-3.0-only
static s16 echo[4096],chor[2048];
static int ep,wp,low[2],high[2];
static inline int aux123(int x){
 int a=x<0?-x:x;
 if(a<=26000)return x;
 int v=32760-45697600/(a-19240);
 return x<0?-v:v;
}
static int predelay(int x){
 echo[ep]=aux123(x);int y=echo[(ep-44*C[PRE])&4095];ep=(ep+1)&4095;return y;
}
// Six fractional delays share the old 2048-sample mono buffer.
// A 32-sample phase step is interpolated at audio rate.
static const s16 sinE[256]={0,804,1608,2410,3212,4011,4808,5602,6393,7179,7962,8739,9512,10278,11039,11793,12539,13279,14010,14732,15446,16151,16846,17530,18204,18868,19519,20159,20787,21403,22005,22594,23170,23731,24279,24811,25329,25832,26319,26790,27245,27683,28105,28510,28898,29268,29621,29956,30273,30571,30852,31113,31356,31580,31785,31971,32137,32285,32412,32521,32609,32678,32728,32757,32767,32757,32728,32678,32609,32521,32412,32285,32137,31971,31785,31580,31356,31113,30852,30571,30273,29956,29621,29268,28898,28510,28105,27683,27245,26790,26319,25832,25329,24811,24279,23731,23170,22594,22005,21403,20787,20159,19519,18868,18204,17530,16846,16151,15446,14732,14010,13279,12539,11793,11039,10278,9512,8739,7962,7179,6393,5602,4808,4011,3212,2410,1608,804,0,-804,-1608,-2410,-3212,-4011,-4808,-5602,-6393,-7179,-7962,-8739,-9512,-10278,-11039,-11793,-12539,-13279,-14010,-14732,-15446,-16151,-16846,-17530,-18204,-18868,-19519,-20159,-20787,-21403,-22005,-22594,-23170,-23731,-24279,-24811,-25329,-25832,-26319,-26790,-27245,-27683,-28105,-28510,-28898,-29268,-29621,-29956,-30273,-30571,-30852,-31113,-31356,-31580,-31785,-31971,-32137,-32285,-32412,-32521,-32609,-32678,-32728,-32757,-32767,-32757,-32728,-32678,-32609,-32521,-32412,-32285,-32137,-31971,-31785,-31580,-31356,-31113,-30852,-30571,-30273,-29956,-29621,-29268,-28898,-28510,-28105,-27683,-27245,-26790,-26319,-25832,-25329,-24811,-24279,-23731,-23170,-22594,-22005,-21403,-20787,-20159,-19519,-18868,-18204,-17530,-16846,-16151,-15446,-14732,-14010,-13279,-12539,-11793,-11039,-10278,-9512,-8739,-7962,-7179,-6393,-5602,-4808,-4011,-3212,-2410,-1608,-804};
static const int msE[6]={529,706,882,1058,1235,1411};
static const u32 rateE[6]={841463u,1121951u,654471u,997289u,716802u,1277777u};
static u32 phaseE[6],slowE;
static int lagE[6],stepE[6],toneE,subE,sub2E,sub3E,nearE,farE,nearStep,farStep,moveE;
static inline int oscE(u32 p){
 int i=p>>24,f=(p>>16)&255;
 return sinE[i]+((sinE[(i+1)&255]-sinE[i])*f>>8);
}
static void updateE(void){
 int a=C[CHOR]?C[DEPTH]:0,w=C[CWIDTH];
 // Equal thickness on three pairs at 96. Width controls the side signal.
 int nearTarget=(a*w*10)>>2;
 int farTarget=(a*a*w*5)/192;
 nearStep=(nearTarget-nearE)/1536;farStep=(farTarget-farE)/1536;
 if(!nearStep)nearStep=clamp((nearTarget-nearE)/32,-1,1);if(!farStep)farStep=clamp((farTarget-farE)/32,-1,1); if(!nearStep)nearE=nearTarget;if(!farStep)farE=farTarget;
 moveE+=(C[RATE]*256-moveE)/96;
 for(int k=0;k<6;k++){
  u32 offset=k*1633732647u;
  int wave=oscE(phaseE[k]+offset),slow=oscE(slowE+2*offset);
  int mod=(wave*82+slow*20)>>8;
  int target=(msE[k]<<13)+mod*(moveE>>8)*2/3;
  if(!lagE[k])lagE[k]=target;
  stepE[k]=(target-lagE[k])/32;
  phaseE[k]+=rateE[k];
 }
 slowE+=414498u;
}
static inline int tapE(int k){
 int lag=lagE[k]+=stepE[k],ix=wp-(lag>>13),f=(lag>>5)&255;
 int a=chor[ix&2047],b=chor[(ix-1)&2047];
 return a+(((b-a)*f)>>8);
}
static inline int ensemble(int m){
 if(!lagE[0])updateE();
 // High-pass the copies, keep the direct signal intact.
 subE+=((m-subE)*34)>>10;
 sub2E+=((m-subE-sub2E)*34)>>10;
 sub3E+=((m-subE-sub2E-sub3E)*34)>>10;
 toneE+=((m-subE-sub2E-sub3E-toneE)*630)>>10;
 chor[wp]=aux123(toneE);
 
 int a=tapE(0)-tapE(1),b=tapE(2)-tapE(3)+tapE(4)-tapE(5);
 wp=(wp+1)&2047;
 int side=((a*(nearE>>3))>>13)+((b*(farE>>3))>>13); if(!(wp&31))updateE(); nearE+=nearStep;farE+=farStep;return side;
}
// Signed gain above unity in Q10. Ramp all bands on every change.
static const short gain171[25]={-767,-735,-700,-661,-616,-567,-511,-448,-378,-299,-211,-111,0,125,265,422,599,797,1019,1268,1548,1862,2214,2609,3053};
static int eqL,eqM,eqH;
static inline int slew171(int x,int n){
 int t=C[EQ]?gain171[12+C[n]]:0;
 return x+clamp(t-x,-4,4);
}
static void process(int *l,int *r){
 eqL=slew171(eqL,LO);eqM=slew171(eqM,MID);eqH=slew171(eqH,HI);
 int mid=(*l+*r)/2,side=(*l-*r)*C[WIDTH]/200;
 for(int i=0;i<2;i++){
   int z=i?mid-side:mid+side;
   low[i]+=((z-low[i])*26+512)>>10;
   high[i]+=((z-high[i])*362+512)>>10;
   if(eqL|eqM|eqH)z+=(low[i]*eqL+(high[i]-low[i])*eqM+(z-high[i])*eqH+512)>>10;
   if(i)*r=z;else *l=z;
 }
}
