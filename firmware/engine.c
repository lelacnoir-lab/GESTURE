/* GESTURE Hardware Lab 0.3. Freestanding audio engine, no hardware startup.
   All controls must be called between audio blocks. 44100 Hz stereo Q15. */
typedef unsigned char u8;
typedef signed short s16;
typedef unsigned int u32;
typedef signed int s32;
#include "assets.h"
#ifndef LAB_N
#define LAB_N 12
#endif
#define N LAB_N
#define SPAN16 32
#if N != 12 && N != 14 && N != 16
#error invalid voice count
#endif
#define BOW 13332
#define Q 16384u
static u32 rd(const u8 *p){return p[0]|(p[1]<<8)|(p[2]<<16)|((u32)p[3]<<24);}
static int sat(int n){return n>32767?32767:n< -32768?-32768:n;}
typedef struct {
 const u8 *p; s16 a[10],hist[20]; u32 n,bits,buf,step,bufindex;
} Decoder;
static void setup(Decoder *d,int i){
 const u8 *p=bank+rd(bank+20+16*i);
 for(int j=0;j<10;j++){d->a[j]=(s16)(p[0]+256*p[1]);p+=2;d->hist[j]=d->hist[j+10]=0;}
 d->p=p; d->bufindex=d->n=d->bits=d->buf=0;
}
static int next(Decoder *d){
 if(!(d->n++&63)){d->step=d->p[0]+256*d->p[1];d->p+=2;}
 if(d->bits<5){d->buf|=(u32)*d->p++<<d->bits;d->bits+=8;}
 int q=(int)(d->buf&15)-(int)(d->buf&16);d->buf>>=5;d->bits-=5;
 int sum=2048;
 int idx=d->bufindex;
 const s16 *h=d->hist+idx;
 #pragma clang loop unroll(full)
 for(int k=0;k<10;k++)sum+=h[k]*d->a[k];
 d->bufindex=idx=idx?idx-1:9;
 return d->hist[idx+10]=d->hist[idx]=sat((sum>>12)+q*(int)d->step);
}
// Startup only: the two C cellos use signed 8-bit prediction errors, as do violins. Violas and basses use 7 bits.
static int next16(Decoder *d,int width){
 if(!(d->n++&63)){d->step=d->p[0]+256*d->p[1];d->p+=2;}
 if(d->bits<(unsigned)width){d->buf|=(u32)*d->p++<<d->bits;d->bits+=8;}
 int sign=1<<(width-1);
 int q=(int)(d->buf&(sign-1))-(int)(d->buf&sign),sum=2048,idx=d->bufindex;
 d->buf>>=width;d->bits-=width;
 for(int k=0;k<10;k++)sum+=d->hist[idx+k]*d->a[k];
 d->bufindex=idx=idx?idx-1:9;
 return d->hist[idx+10]=d->hist[idx]=sat((sum>>12)+q*(int)d->step);
}
static s16 sustain[8][BOW] __attribute__((section(".pool"),aligned(4)));
typedef struct {
 Decoder d; u32 pos,inc,len,gate; int cross127;u32 previous127;int roll,period,depth,shortB,mixB,softGain,hardGain,last,held,amp,delta,pitch,wait,shape,fade,totalgate,age,art,left,right,env,gain,attack,release,prio,part,slot,active;
} Voice;
static Voice voices[N];
static volatile u32 peak_ticks,late,steals;
// Producer and consumer never own the same half. No quantization.
static int desks16[2*SPAN16][6] __attribute__((aligned(32)));
static int residual127[6],remain127[6],panNow[6],sendNow[6],swell;
static s16 air[6][6600] __attribute__((section(".pool")));
static void tail(Voice *v){
 int t=v->part;
 // Keep the outgoing signal in the same EQ, pan and send path.
 residual127[t]=v->last+((residual127[t]*remain127[t])>>7);
 remain127[t]=128;v->last=0;

}
static void releaseHeld(void){for(int i=0;i<N;i++)if(voices[i].active)voices[i].gate=0;}

static int pizzLevel=100;static int profile=1,variation; static unsigned rr[6],rng=817;
static const unsigned char style[5][10]={
 {125,110,114,82,44,36,108,147,90,64},{128,128,128,128,128,128,128,128,128,128},
 {116,128,146,141,143,102,159,75,155,182},{128,125,145,150,159,96,105,215,136,111},
 {83,81,69,54,59,78,183,35,152,211}};
static void soften(Voice *v){v->gate=0;v->fade=1+v->env/1400;}

static const u8 *track[4];static int remaining[4];
static int keys[5],nk,phrase,position,length,bar,reinforce,bpm,cycle;
static u32 phase;static int windIndex[2],missing;
static const u32 steps[7]={6889,7298,7732,8192,8679,9195,9742};
static const int pan[6]={61,105,159,141,96,180};
#include "bank20.h"
static const u8 *record(int id){static const u8 pad[]="\011\030\140\000Accord tenu\000\000\000\000";if(id==130)return pad;return score20(id);}
#include "params.h"
static int density,rhythmTarget;
#include "phrasefx.h"
#include "savebutton.h"
#include "state.h"

static int due125[3],gate125[3],level125[3];
static u32 extra125[3];
static int horn126(int r){
 return r<38?r*52/38:r<76?52+(r-38)*62/38:114+(r-76)*29/51;
}
static void reset15(void);
#include "preview_ram.h"
static unsigned desks201;
static void rewind_tracks(void){pvCursor=0;
 if(pvOn||custom20){
  desks201=0;
  const u8 *q=pvOn?pvData[pvSlot]:custom20+27;
  int n=pvOn?pvCount:le20(custom20+1);
  while(n--){desks201|=1u<<q[2];q+=10;}
 }
reset15();
 for(int i=0;i<3;i++)due125[i]=0;
 const u8 *p=record(phrase);
 length=pattern_scale(p[2]+256*p[3]);bar=phrase==130?96:custom20?custom20[0]:pattern_scale(meter120[phrase-1]);if(custom20)length=le20(p+2);windIndex[0]=windIndex[1]=0;
 for(int i=0;i<4;i++){track[i]=(const u8*)edited[i];remaining[i]=total[i];}
 position=0;if(pvOn){length=pvLength;bar=pvBar;}
}
int gesture_select(int id){
 if(id<1||id>130)return 0;if(id!=phrase)pvLeave();if(id==130||phrase==130){releaseHeld();swell=0;queued_count=0;}
 end17();if(phrase!=id){cancelOnPhraseChange();loadFX(id);}missing=nk>=3?(1<<nk)-1:0;phrase=id;select20(id);cursor=0;prepare_tracks();redraw++;cycle=0;rewind_tracks();phase=2646000;return length;
}
void gesture_control(int tempo,int amount){
 bpm=tempo<40?40:tempo>220?220:tempo;
 reinforce=amount<0?0:amount>127?127:amount;
}
static int harm[5],hsize,hcolour,hindex;
static const struct {unsigned short mask;u8 iv[5];} forms[]={
{145,{0,4,7}},{137,{0,3,7}},{133,{0,2,7}},{161,{0,5,7}},{73,{0,3,6}},{273,{0,4,8}},{1169,{0,4,7,10}},{2193,{0,4,7,11}},{1161,{0,3,7,10}},{2185,{0,3,7,11}},{149,{0,4,7,2}},{141,{0,3,7,2}},{657,{0,4,7,9}},{649,{0,3,7,9}},{585,{0,3,6,9}},{1097,{0,3,6,10}},{1297,{0,4,8,10}},{2321,{0,4,8,11}},{1185,{0,5,7,10}},{1157,{0,2,7,10}},{1173,{0,4,7,10,2}},{2197,{0,4,7,11,2}},{1165,{0,3,7,10,2}},{2189,{0,3,7,11,2}},{661,{0,4,7,9,2}},{653,{0,3,7,9,2}},{1189,{0,5,7,10,2}}
};
static void analyse(int n){
 hsize=0;hindex=-1;hcolour=-1;
 if(n<3)return;
 for(int skip=0;skip<=n-3;skip++){
  for(int j=skip;j<n;j++){
   int map[12],m=0,count=0;
   for(int k=skip;k<n;k++){
    int z=(keys[k]+132-keys[j])%12;
    if(!(m&(1<<z)))count++;
    m|=1<<z;map[z]=k;
   }
   for(int q=0;q<(int)(sizeof(forms)/sizeof(forms[0]));q++){
    if(forms[q].mask!=m)continue;
    hindex=q;hsize=count;
    for(int k=0;k<count;k++)harm[k]=keys[map[forms[q].iv[k]]];
    hcolour=harm[count>=4?3:(q==4||q==5)?2:1];
    return;
   }
  }
 }
}
void gesture_chord(int n,const u8 *notes){
 if(n<0||n>5)return;
 for(int i=0;i<n;i++){int j=i;while(j&&keys[j-1]>notes[i]){keys[j]=keys[j-1];j--;}keys[j]=notes[i];}
 if(!nk||!n)swell=0; if(n&&nk&&phrase!=130){for(int i=0;i<N;i++){Voice *w=voices+i;if(!w->active||!w->gate||(w->slot<0&&w->part<4))continue;int keep=0;for(int j=0;j<n;j++)if((notes[j]-w->pitch)%12==0)keep=1;if(!keep)soften(w);}}
 if(!n){end17();for(int i=0;i<N;i++)voices[i].gate=0;}
 else if(!nk){cycle=0;rewind_tracks();phase=2646000;}
 missing=n>=3?(1<<n)-1:0;nk=n;analyse(n);
}
static const u8 sends14[6]={145,120,100,100,120,145};
// Deterministic factory mix. Independent of performance humanization.
static void defaultDesk16(Part *m,int i){
 for(int k=0;k<6;k++){
  m->level[k]=k?100:50;m->send[k]=i?sends14[k]:100;
  m->balance[k]=(pan[k]*100+64)/128;
 }
 unsigned x=(i&&fam20[i-1]==9?129:i?i:130)*2654435963u;
 x^=x>>16;x*=2246822519u;x^=x>>13;
 m->balance[0]=50+((x&255)*41>>8);
 m->balance[5]=110+(((x>>8)&255)*41>>8);
 m->send[0]=100+(((x>>16)&255)*51>>8);
 m->send[5]=96+((x>>24)*55>>8);
}
static void unpack16(void);
int gesture_init(void){
 unpack16();
 if(rd(bank)!=0x31444847u)return 0;
 for(int i=0;i<N;i++)voices[i].active=0;
 for(int i=0;i<8;i++){
   Decoder d;int id=(i/2)*4+(i&1);setup(&d,id);
   if(rd(bank+24+16*id)!=BOW)return 0;
   for(int j=0;j<BOW;j++)sustain[i][j]=next16(&d,8-((i>>1)&1));
   for(int j=0;j<992;j++){
     int k=13330-992+j;
     sustain[i][k]=(sustain[i][k]*(992-j)+sustain[i][7167-992+j]*j)/992;
   }
   sustain[i][13329]=sustain[i][7166];
   sustain[i][13330]=sustain[i][7167];
 }
 for(int i=0;i<6;i++){
 Decoder d;setup(&d,16+i);
 for(int j=0;j<6600;j++)air[i][j]=next(&d);
 // Smoothstep crossfade ending exactly on the matching waveform.
 for(int j=0;j<1200;j++){
   int u=j*4096/1199;
   int t=(((u*u)>>12)*(12288-2*u))>>12;
   air[i][5399+j]=(air[i][5399+j]*(4096-t)+air[i][2199+j]*t)>>12;
 }
 air[i][6599]=air[i][3399];
 }
 for(int i=0;i<=129;i++)defaultDesk16(&prefs.parts[i],i);nk=0;phrase=0;fxSaveID=0;for(int i=0;i<130;i++)fxUser[i][24]=0;gesture_control(96,0);return gesture_select(110);
}
static int degree(int d){
 if(hsize&&d<6){
   if(d>=3)return hsize>=4?harm[3]:harm[d-3];
   return harm[d];
 }
 int a=nk==5,m=nk-a;
 if(d>=3&&d<=5)return keys[a+(m==4?3:(d-3)%m)];
 if(d==6)return keys[nk-1];
 return keys[a+d%m];
}
static int writtenPitch(u32 e,int i){
 int d=(e>>20)&15;
 if(i==3&&nk>=3)return keys[0];
 if(hsize){
   if(hsize==5&&((i==5&&d>=3)||(i==0&&d==2&&position%bar>=bar/2)))return harm[4];
   if(i==1&&d>=3)return hcolour;
   if(i==4&&hsize>=4&&d==1)return harm[1];
 }
 int orn=e>>29;
 if(nk==3&&orn){
  int third=(keys[1]-keys[0])%12,fifth=(keys[2]-keys[0])%12;
  if((third==3||third==4)&&fifth==7){
    int root=keys[0],pc=root%12;
    if(orn==1)return root+2;
    if(orn==2)return root+(third==4&&pc==5?6:5);
    if(orn==3)return root+(third==3?8:9);
    return root+(third==3?10:11);
  }
 }
 return degree(d);
}
#include "interpret.h"
static int sameTick[32],sameCount;
static int audible14(int t){
 if(phrase==130||t>=2)return 1;
 return base>(t==0?76:8);
}
static void note(int part,int bow,int midi,int pulses,int gain,int priority){
 int rawgate=pulses;
 if(fillDir&&!special17&&part!=3){
  // Preserve bass and rhythmic attacks, pull long backing voices behind the fill.
  if(part!=2&&bow&&pulses>15)gain=gain*3/8;
  else if(part>=4)gain=gain/3;
  else if(part!=2)gain=gain*3/4;
 }
 int shortB=phrase>=1&&phrase<=129&&part<3&&bow&&pulses<=14;
 if(shortB){
   if(position%24<3)gain=gain*feelB[phrase-1].accent/100;
   else {pulses=(pulses*feelB[phrase-1].dur+25)/100;gain=gain*94/100;}
 }
 if(!special17&&!audible14(part))return;
 int first=part<4?part*4+(bow?0:2):part==4?16:19;
 unsigned seq=rr[part]++;int best=-1,shift=0,cost=999;
 for(int i=first;i<first+(part<4?2:3);i++){
   int s;
   /* nearest signed interval modulo the octave */
   s=(midi-bank[18+16*i]+126)%12-6;
   int t=s<0?-s:s;int score=t;
   if(special17&&bank[18+16*i]+s!=midi)continue;
   if(part<4&&PART.oct[part])score-=PART.oct[part]*(bank[18+16*i]+s);
   if(t<=3&&(score<cost||(score==cost&&(seq&1)))){best=i;shift=s;cost=score;}
 }
 if(best<0||(part<4&&(!PART.level[part]||(PART.role[part]==1&&!reinforce))))return;
 int key=best*8+shift+3;
 if(phrase!=130){
   for(int i=0;i<sameCount;i++)if(sameTick[i]==key)return;
 }
 Voice *v=0;
 if(density==-1&&phrase!=130){
  for(int i=0;i<N;i++){
   Voice *w=voices+i;
   if(!w->active||w->part!=part||w->pitch!=midi||w->age<128)continue;
   if(priority<3&&w->prio>=priority&&w->gate)return;
   if(priority==3&&w->age>500&&w->env>0&&!w->fade)soften(w);
  }
 }
 for(int i=0;i<N;i++){
   Voice *w=voices+i;
   if(!w->active){v=w;break;}
   if(w->prio>priority&&w->gate)continue;
   if(!v){v=w;continue;}
   int wr=!w->gate||w->fade,vr=!v->gate||v->fade;
   if(wr!=vr){if(wr)v=w;continue;}
   if(wr){if(w->env*(w->amp>>10)<v->env*(v->amp>>10))v=w;continue;}
   if(w->prio<v->prio||(w->prio==v->prio&&w->gate<v->gate))v=w;
 }
 if(!v||(priority<3&&v->active&&v->gate&&v->prio>=priority))return;if(phrase!=130&&sameCount<32)sameTick[sameCount++]=key;
 if(v->active&&v->last){tail(v);steals++;}v->held=phrase==130;v->amp=-1;v->last=0;int join=0;
 if(phrase!=130&&bow&&priority==3&&active_note!=2&&active_note!=7&&active_note!=5&&active_note!=6){
  for(int j=0;j<N;j++){Voice*w=voices+j;
   if(w!=v&&w->active&&w->part==part&&w->prio==3&&w->slot>=0&&w->age>440&&w->env>5000&&w->pitch!=midi&&(active_note==4||w->gate<3000)){
    soften(w);join=1;
   }
  }
 }
 rng=rng*1664525u+1013904223u;
 v->pitch=midi;v->fade=0;const int human=60;static const int maxvar[]={15,10,12,5,8,14};
 int random=(int)(rng>>24)-128;
 int phase14=(position+part*7+cycle*13)%96;
 int swell=phase14<60?phase14*32/60-16:16-(phase14-60)*32/36;
 int accent=position%24==0?10:position%12==0?-4:-9;
 int change=(random*maxvar[part]/128+swell+accent)*human;
 v->wait=human*((int)((rng>>12)&255)*(part==3?1:2)+part*12)/100;
 
 v->shape=style[profile][7]*(115+(int)((seq*13)%26))/128;
 if(join)v->shape=144;
 gain=gain*(10000+change)/10000;
 gain=gain*style[profile][part]/128;
 if(profile==3&&position%bar==0)gain+=gain/8;
 if(active_note==12)pulses+=pulses/5+1;
 v->age=0;v->art=active_note;v->part=part;v->prio=priority;v->slot=bow?(best/4)*2+best%2:-1;
 v->pos=bow?(join?550u:(seq%4)*26u)*Q:0;v->len=rd(bank+24+16*best);v->inc=steps[shift+3];
 v->totalgate=v->gate=((u32)clamp(pulses,1,8192)*110250u/bpm/128)*style[profile][6];v->env=0;
 if(density==-1&&phrase!=130){
  int room=length-position-1;
  if(room>0&&room<256){u32 cap=(u32)room*110250u/bpm;if(v->gate>cap)v->totalgate=v->gate=cap;}
 }
 v->shortB=shortB;v->cross127=0;v->roll=0;v->mixB=0;
 v->period=part?4850:4360;
 v->depth=(phrase>=1&&phrase<=129&&part<2&&bow&&pulses>=18)?feelB[phrase-1].roll:0;
 if(part<4){
  
  if(PART.role[part]==1)gain=gain*reinforce/127;
  gain=gain*(128+C[ARC]*(length-2*(position>length/2?position-length/2:length/2-position))/length)/128;
  if(bow&&((cycle+position/6)&1))gain=gain*(256-C[BOWVAR])/256;
 }
 // New attacks follow the wheel. Held notes retain their full dynamic range.
 if(!v->held)gain=(gain*(470+reinforce/3)+256)>>9;
 int arch=length-(position*2>length?position*2-length:length-position*2);v->gain=gain*(116+24*arch/length)/128;
 v->attack=part==4?18:part==5?32:bow?54:370;
 v->release=bow?6-expression/42:part>=4?9:15;
 if(v->held){v->gate=0x7fffffffu;v->wait=0;if(part>=4){v->slot=best-8;v->attack=8;v->release=5;}}
 if(part>=4)v->attack=clamp((v->attack*(129+reinforce))>>8,1,1700);
 if(!bow&&v->slot<0){setup(&v->d,best);v->left=next(&v->d);v->right=next(&v->d);}
 v->active=1;
 if(special17)v->art=special17==1?13:14;
 else if(octLevel&&phrase!=130&&num17<32){
   notes17[num17][0]=bank[18+16*best]+shift;notes17[num17++][1]=clamp(rawgate,1,20);
 }
 if(missing&&gain>0&&PART.level[part])for(int j=0;j<nk;j++)if((midi-keys[j])%12==0)missing&=~(1<<j);
}
static int keep125(int i,int p){
 int bar0=meter120[phrase-1],b=p%bar0;
 if(phrase==110){
  if(density==-2){
   if(i==0)return !b||p==48||p==336||p==720;
   if(i==1)return b==36||p==720;
   if(i==2)return !b||p==720;
   if(i==3)return !b;
   if(i==4)return !b||p==36||p==720;
   return b==48||p==72||p==720;
  }
  if(i==0)return !(p%24)||p==320;
  if(i==1)return b==36||b==84||p==720;
  if(i==2)return !(p%24);
  if(i==3)return !b||b==72||p==720;
  return 1;
 }
 if(!b)return 1;
 if(density==-2)return (i==1&&b==bar0/2)||(i==5&&b>=bar0-24&&b%12==0);
 return i>=4||b%24==(i==1?12:0);
}
static int long125(int i,int p,const u8 *ptr,int left){
 static const u8 lengths[2][6]={{21,26,18,28,44,16},{78,50,72,48,56,31}};
 int g=lengths[density==-2][i];
 if(density==-1&&i==4)g+=(g+2)/5;
 for(int j=0;j<left;j++){
   int q=rd(ptr+4*j)&1023;
   if(q-p>g)break;
   if(keep125(i,q)){g=q-p-(density==-1?2:1);break;}
 }
 return clamp(g,1,1023);
}
#include "map15.h"
#include "music.h"
static int room175(int need){
 int free=0;for(int z=0;z<N;z++)free+=!voices[z].active;
 return free>=need;
}
static int moMode,moSpeed=1,moDepth=3,moSmooth=15,moStep,moTick,moAmount,moStart,moTarget,moSpan;
static unsigned moRand=317;
static int motionTarget(int i){
 int n=moDepth+1;
 if(moMode==1)return i%n;
 if(moMode==2)return moDepth-i%n;
 if(moMode==3){int j=i%(2*n);return j<n?j:2*n-1-j;}
 if(!i)return 0;
 moRand=moRand*1664525u+1013904223u;
 int next=(moRand>>16)%moDepth;
 return next>=moTarget?next+1:next;
}
static void motionRestart(void){
 redraw++;moStep=moTick=0;moTarget=motionTarget(0);
 moAmount=moStart=moTarget*256;
}
static void motion(int mode,int speed,int depth,int smooth){
 int reset=moMode!=mode||moDepth!=depth;
 moMode=clamp(mode,0,4);moSpeed=clamp(speed,0,4);
 moDepth=clamp(depth,1,3);moSmooth=clamp(smooth,0,100);
 int span=clamp((bar<<moSpeed)/2,1,32767);
 if(moSpan)moTick=moTick*span/moSpan;
 moSpan=span;
 if(reset)motionRestart();
 if(moTarget>moDepth)moTarget=moDepth;
 moAmount=clamp(moAmount,0,moDepth*256);
 moStart=clamp(moStart,0,moDepth*256);
}
static void motionTick(void){
 if(!moMode)return;
 if(!position&&!cycle)motionRestart();
 if(moTick>=moSpan){
  moTick=0;moStart=moAmount;moTarget=motionTarget(++moStep);redraw++;
 }
 int fade=moSpan*moSmooth/100;
 moTick++;
 moAmount=moTick>=fade?moTarget*256:moStart+(moTarget*256-moStart)*moTick/fade;
}
static void movement175(int t){
 int amount=moMode?moAmount:variation*256;
 if(!amount)return;
 
 unsigned seed=rng,seq[6];for(int i=0;i<6;i++)seq[i]=rr[i];
 int saved=missing,old=active_note;active_note=0;
 for(int layer=1;(layer-1)*256<amount;layer++){
  int strength=clamp(amount-(layer-1)*256,0,256);
  if(strength<8)continue;
  int before=sameCount;
 if(layer==1&&(pvOn||custom20)&&t==(phrase%3+1)*6&&room175(2))note(2,1,degree(2),8,68*strength/256,2);
 if(layer>=2){
  int reply=((position/bar)+cycle)&1;
  int p=-1,gate=6,accent=64,bow=1,deg=0;
  if(layer==2){
   // Anticipate the next beat, answer in the upper desk, leave a gap.
   if(t==(reply?6:18)){p=2;deg=reply?1:0;gate=13;accent=67;}
   else if(t==(reply?30:36)){p=1;deg=2;gate=9;bow=0;}
   else if(t==bar-18){p=2;deg=reply?0:1;gate=11;accent=61;}
   else if(!reply&&bar>=84&&t==54){p=1;deg=1;bow=0;}
  }else{
   // One triplet call and a shorter answer, shifted on alternate bars.
   int head=reply?24:0;
   int tail=bar==84?48:bar-24;
   if(t>=head&&t<head+24&&(t-head)%8==0){
    int step=(t-head)/8;p=step==2?1:2;deg=step==2?2:0;
    accent=step?48:68;gate=step==2?8:5;
   }else if(t==tail+8||t==tail+16){
    p=t==tail+8?1:2;deg=p==1?1:0;bow=p==2;accent=p==2?60:46;
   }
  }
  if(p>0&&bow){
   if(p==1)p=2;
   int free=0;for(int z=0;z<N;z++)free+=!voices[z].active;
   if(free>=2&&PART.level[p])note(p,bow,degree(deg),gate,accent*strength/256,2);
  }
 }


 if(layer==2&&t==30&&room175(3)&&PART.level[3])note(3,1,keys[0],10,89*strength/256,1);
  // One short answering line, only from desks admitted by live reinforcement.
  if(sameCount>before&&room175(4)){
   int q=((position/bar)+cycle+t/6+layer)&1;
   int desk=can172(5)&&q?5:can172(0)&&!q?0:can172(4)&&q?4:can172(1)?1:-1;
   if(desk>=0)note(desk,desk<4,degree(q?2:1),desk>=4?12:7,(desk==0?64:48)*strength/256,1);
  }
 }
 missing=saved;active_note=old;rng=seed;for(int i=0;i<6;i++)rr[i]=seq[i];
}
static void tick(void){
 if(queued_count&&(!PART.quant||position%grids[PART.quant]==0))apply_keys();
 if(position>=length){cycle++;rewind_tracks();}
 if(moMode&&phrase!=130){if(moSpan!=((bar<<moSpeed)/2))motion(moMode,moSpeed,moDepth,moSmooth);motionTick();}
 if(!(position%6)&&density!=rhythmTarget){density=rhythmTarget;for(int z=0;z<3;z++)due125[z]=0;}
 sameCount=0;num17=0;
 if(fillDir&&fillAt>=fillLen)fillAt=0;
 if(fillWait&&position%6==0){
  fillDir=fillWait;fillWait=fillAt=0;fillLen=(pvOn||custom20)?bar:meter120[phrase-1];redraw++;
 }
 if(pvOn||custom20){
  int match=nk==pvKeys;
  for(int j=0;j<nk&&match;j++)if(keys[j]!=pvChord[j])match=0;
  while(pvCursor<(pvOn?pvCount:le20(custom20+1))){
   const u8 *q=(pvOn?pvData[pvSlot]:custom20+27)+pvCursor*10;
   if(pv14(q)>position)break;
   pvCursor++;
   if(!nk||pv14(q)!=position||!PART.level[q[2]])continue;
   active_note=q[8]>>1;
   note(q[2],q[8]&1,pvOn&&match?q[3]:degree(q[9]>>3),pv14(q+4),pv14(q+6),q[9]&7);
  }
  active_note=0;goto finish201;
 }
 advance15();

 int hit=0,all=0,desk13=-1,activeBow13=1,gate13=0;
 
 
 for(int i=0;i<4;i++){
   if(i<3&&due125[i]&&position>=due125[i]){
     due125[i]=0;
     if(density>0&&PART.role[i]<2&&PART.level[i]&&(!PART.role[i]||reinforce)){
       active_note=0;note(i,1,writtenPitch(extra125[i],i),gate125[i],level125[i],2);
     }
   }
   while(remaining[i]&&pattern_scale(rd(track[i])&1023)<=position){
     u32 e=rd(track[i]);track[i]+=4;remaining[i]--;
     
     int d=(e>>20)&15,g=(e>>10)&1023,a=(e>>24)&15;
     if(d==15)continue;
     int pp=e&1023;
     if(density<0){
       if(!keep125(i,pp)){
         int b=meter120[phrase-1];
         if(phrase==110||(remaining[i]<total[i]-1&&((rd(track[i]-8)&1023)/b==pp/b)))continue;
       }
       g=long125(i,pp,track[i],remaining[i]);if(density==-2&&i<3&&a!=1&&a!=3)a=4;
     }
     if(density>0&&i<3&&a!=1&&a!=3){
       int b=pp%meter120[phrase-1],gap=remaining[i]?(int)(rd(track[i])&1023)-pp:pattern_scale(1)+12;
       int step=i==0?4:i==1?12:6;
       int fill=i==0?(density==2&&gap==8&&b>=72):
          i==1?(pp%24==12&&gap>=24&&(density==2||b==36||b==84)):
          (gap==12&&(density==2||b==36||b==84));
       if(phrase!=110){
         int family=record(phrase)[0],calm=family==2||family==7||family==8;
         if(i==0&&gap>=18&&pp%24==0){step=12;fill=1;}
         if(i==2&&gap>=24&&pp%24==0){step=density==2?6:12;fill=1;}
         if(calm&&(b<24||b%48!=24||(density==1&&i!=1)))fill=0;
       }else if(pp>=(i==0?704:i==1?708:720))fill=0;
       int when=pattern_scale(pp+step);
       if(fill&&when>position&&when<length&&when<pattern_scale(pp+gap)){
         due125[i]=when;extra125[i]=e&0x0fffffffu;gate125[i]=clamp(pattern_scale(step-1),1,512);
         level125[i]=(i==0?62:i==1?45:57);if(g>=step)g=step-1;
       }
     }
     int pluck=(a==1||a==3)&&(e>>29)==4;
     int amount=moMode?moAmount:variation*256;
     int strength=256;
     if(pluck){
       int layer=pp?((pp/6+i+phrase)%4):0;
       strength=clamp(amount+256-256*layer,0,256);
       if(strength<8)continue;
     }
     int pitch=writtenPitch(pluck?e&0x1fffffffu:e,i);g=clamp(pattern_scale(g),1,8192);
     if(a==5||a==6)g=clamp(g/(a==5?3:2),1,8192);
     active_note=a;
     int accent=(a==2||a==3||a==7||a==8)?C[ACC]:0;
     int level=(i==0?83:i==1?60:i==2?76:69)+accent;
     if(e&(1u<<28))level=level*3/4;
     if(pluck){
       static const u8 gainP[]={98,109,66,79,98,87,91,58,68,101};
       int f=fam20[phrase-1];
       level=(gainP[f]+(i==3?9:-6)+(a==3?5:-5))*strength/256;
     }
     if(hsize&&i<2&&pitch==hcolour)level+=9;
     if(hsize==5&&i==0&&pitch==harm[4])level+=8;
     if(morph15){if(!shape15(i,pp,&g,&a,&level)){active_note=0;continue;}active_note=a;}
     if(PART.role[i]<2&&PART.level[i]&&(!PART.role[i]||reinforce)){
        if(audible14(i))hit=1;
        if(i<3&&desk13<0&&audible14(i)){desk13=i;activeBow13=a!=1&&a!=3;gate13=g;}
        note(i,a!=1&&a!=3,pitch,g,level,3);
     }
     for(int target=0;target<4;target++)if(target!=i&&PART.role[target]==2+i&&PART.level[target])
       note(target,target<2,pitch,g,52+accent,2);
     active_note=0;if(accent)all=1;
   }
 }
 int t=position%bar;
 // Keep extensions in a sounding section; never introduce a new desk or an attack in a rest.
 if(nk>=4&&missing&&desk13>=0){
   for(int j=nk-1;j>=0;j--)if(missing&(1<<j)){
      note(desk13,activeBow13,keys[j],clamp(gate13,3,36),44,2);break;
   }
 }
 for(int k=0;k<2;k++){
  while(windIndex[k]<counts120[k]){
   u32 e=rd(winds120[k]+4*windIndex[k]);
   if(pattern_scale(e&1023)>position)break;
   windIndex[k]++;if(morph15)last15[k+4]=e&1023;
   if(!PART.level[k+4]||base<=(k?101:36))continue;
   int level=k?109:133;if(e&(1u<<28))level=level*3/4;
   int wg=(e>>10)&1023;
   if(density<0){
     if(counts120[k]>2&&!keep125(k+4,e&1023))continue;
     wg=long125(k+4,e&1023,winds120[k]+4*windIndex[k],counts120[k]-windIndex[k]);
   }
   if(!k&&density!=-1)wg+=(wg+2)/5;
   note(k+4,0,writtenPitch(e,k+4),pattern_scale(wg),level,3);
  }
 }
 // Layer on existing attacks only. Preserve desk gates and voice priority.
 if(hit&&C[LEVEL]&&reinforce&&
    (C[PLACE]==0?(all||!t):C[PLACE]==1?t%24!=0:t%24==0)){
   int gain=(C[LEVEL]*(64+reinforce)+160)/320;
   int section=C[LAYER];
   if(gain){
     if(section!=4)note(section?section-1:2,1,degree(0),16,gain,1);
     if(!section||section==4)note(3,1,keys[0],14,gain,1);
   }
 }
 if(extras&&(C[EXPOS]==2?position%12==0:position%24==(C[EXPOS]?0:12))&&((position/24*37+phrase*13+cycle*17)%127)<extras)
   note(1,1,degree(C[EXDIR]==1?2:C[EXDIR]==2?1:1+(position/24)%2),7,(20+extras/3)*C[EXLV]/64,1);
 fill15();
finish201:
 if(fillDir){run17();fillAt++;}else {doubles17();movement175(position%bar);}position++;
}
static int sample(Voice *v){
 if(v->wait){v->wait--;return 0;}u32 j=v->pos>>14;int l,r;
 if(v->slot>=8){if(j>=6599){v->pos-=3200*Q;j-=3200;}s16 *s=air[v->slot-8];l=s[j];r=s[j+1];}else if(v->slot>=0){
   if(j>=13330){v->pos-=(13330-7167)*Q;j=v->pos>>14;}
   s16 *s=sustain[v->slot];l=s[j];r=s[j+1];
   if(v->mixB){
     const s16 *y=softB[v->slot-4];
     l=(l*v->hardGain+y[j]*v->softGain)>>7;
     r=(r*v->hardGain+y[j+1]*v->softGain)>>7;
   }
 }else{
   if(j+1>=v->len){tail(v);v->active=0;return 0;}
   if(v->d.n<j+2){v->left=v->right;v->right=next(&v->d);}
   l=v->left;r=v->right;
 }
 int x=l+(((r-l)*(int)(v->pos&(Q-1)))>>14);
 if(v->part<4){
  if(v->cross127){
   u32 at=v->previous127;if(at>=13330*Q)at-=(13330-7167)*Q;
   const s16 *src=sustain[v->slot]+(at>>14);
   int old=src[0]+(((src[1]-src[0])*(int)(at&(Q-1)))>>14);
   x+=((old-x)*v->cross127)>>7;v->cross127--;
   v->previous127=at+clamp((int)v->inc,6889,9742);
  }
  
 }
 v->age++;v->pos+=clamp((int)v->inc,6889,9742);
 if(v->gate){v->gate--;v->env+=v->attack;if(v->env>32767)v->env=32767;}
 else if((v->env-=(v->fade?v->fade:v->release))<=0){v->active=0;return 0;}
 int gain=v->amp>>6;
 if(v->depth){
   int t=++v->roll;
   if(t>=v->period){t=v->roll=0;if(v->gate>3000){v->previous127=v->pos;v->cross127=128;v->pos=(450+(v->age>>12)%3*92)*Q;}}
   if(t>v->period/2)t=v->period-t;
   if(t<810)gain=gain*(128-((810-t)*v->depth*81>>16))>>7;
 }else if(v->shortB)gain=gain*(96+(clamp(4700-v->age,0,4000)*21>>10))>>7;
 if(v->part<4){
   
   if(v->art==8&&v->age>4500)gain=gain*(1024-clamp(v->age-4500,0,512))>>10;
   if(v->art==9)gain=gain*(v->age/64+1)/(int)(v->age/64+1+v->gate/64);
   if(v->art==11)gain=gain*(32+96*(v->gate>>6)/(1+(v->totalgate>>6)))/128;
   if(v->art==10)gain=gain*(180+tri(v->age*970000u)/2)/256;
 }
 
 
 return ((x*v->env>>15)*gain)>>12;
}
static void heldChord(int frames){
 if(!nk)return;
 int last=nk-1,root=nk==5?1:0;
 int pitch[7]={keys[last],keys[last>0?last-1:0],keys[root],keys[0],keys[root],keys[last],keys[nk==4?1:2]};
 int used[7]={0};
 for(int i=0;i<N;i++){
  Voice *v=&voices[i];if(!v->active||!v->held||!v->gate)continue;
  int k=v->part;if(k==1&&nk>=4&&v->pitch==pitch[6])k=6;
  if((k==6&&nk<4)||v->pitch!=pitch[k]||used[k])soften(v);else used[k]=1;
 }
 static const int gains[]={90,72,78,72,135,112,60};
 for(int k=0;k<(nk>=4?7:6);k++)if(!used[k]){
  int i=k==6?1:k;
  if(i>=4&&(!PART.level[i]||reinforce<=(i==4?0:76)))continue;
  note(i,i<4,pitch[k],96,gains[k],3);
 }
 if(swell<176400)swell=clamp(swell+frames,0,176400);
}
static void prepareVoice(Voice *v,int frames){
 int t=v->part,g=v->gain;
 if(t<4){
  int b=v->slot>=0;
  v->attack=clamp(1+(((atk[b]*v->shape>>7)*(129+reinforce))>>8),1,1700);
  v->release=clamp(rel[b],1,512);
  if(v->art!=13&&phrase!=130&&t==1)g=g*clamp((reinforce-8)*3,0,127)/127;
  if(v->art!=13&&phrase!=130&&t==0)g=g*clamp(reinforce-76,0,51)/51;
 }else if(v->art==13){g=g*(110+(reinforce*18>>7))>>7;}else if(t==4)g=g*(phrase==130?horn126(reinforce):clamp((reinforce-36)*4,0,127))/127;
 else {int start=phrase==130?76:101;g=g*clamp(reinforce-start,0,127)/(127-start);}
 if(v->held){
  int floor=t==3?46:t==2?32:10;
  int a=clamp(swell-(t==0?28000:t==1?13000:0),0,146000);
  int shape=floor+(128-floor)*a/146000;
  if(t<2)shape+=tri((u32)swell*310000u)*a/3000000;
  g=g*shape/128;
 }
 if(!v->held&&phrase>=1&&phrase<=129&&length>0){
   int pos=clamp(position*2048/length,0,2047);
   const u8 *a=feelB[phrase-1].d+9*t+(pos>>8);
   int f=a[0]+(((a[1]-a[0])*(pos&255))>>8);
   if(t==2&&v->slot>=4&&v->slot<6){
     v->mixB=1;
     v->hardGain=blendB[f];v->softGain=2*blendB[128-f];
     g=g*(78+(f*82>>7))>>7;
   }else if(t!=2)g=g*f>>7;
 }
 if(morph15&&v->prio==1&&!v->held&&v->release<20)v->release=20;
 // Continuous pp to ff, ramped by the existing per-sample delta.
 if(t<4&&v->slot<0)g=g*pizzLevel/100;int goal=g*PART.level[t]*(940+2*(reinforce/3))/100;
 // Retire muted winds only after the previous gain ramp has finished.
 if((t>=4||!audible14(t))&&!goal&&v->amp>=0&&v->amp<1024&&(!audible14(t)||!PART.level[t]||(phrase==130?reinforce:base)<=(phrase==130?(t==4?0:76):(t==4?36:101)))){
   tail(v);v->active=0;v->gate=0;v->delta=0;return;
 }
 if(v->amp<0)v->amp=goal;
 int diff=goal-v->amp;
 if(t>=4&&(diff>2048||diff< -2048))diff/=3;
 v->delta=diff/(frames?frames:1);
}
static void begin_render(int frames){
 if(phrase==130)heldChord(frames);
 for(int t=0;t<6;t++){
  int p=clamp(128+((int)PART.balance[t]-100)*2*C[SPREAD]*style[profile][8]/12800,0,256);
  if(!panNow[t]&&!sendNow[t]){panNow[t]=p;sendNow[t]=PART.send[t];}
  panNow[t]+=clamp(p-panNow[t],-18,18);
  sendNow[t]+=clamp(PART.send[t]-sendNow[t],-12,12);
 }
 for(int i=0;i<N;i++)if(voices[i].active)prepareVoice(voices+i,frames);

 }
#include "clarity.h"
static void voice_range(s16 *out,int start,int stop,int frames){
 out+=2*start;for(int j=start;j<stop;j++){
   if(phrase!=130&&nk&&!external&&running){if(phase>=2646000){phase-=2646000;tick();}phase+=bpm*24;}
   int parts[6]={0};
   for(int i=0;i<N;i++)if(voices[i].active){Voice *v=voices+i;if(v->amp<0){prepareVoice(v,frames);if(!v->active)continue;}v->amp+=v->delta;int t=v->part,x=sample(v);v->last=x;parts[t]+=x;}for(int t=0;t<6;t++){if(remain127[t]){parts[t]+=(residual127[t]*remain127[t])>>7;remain127[t]--;} 
     desks16[j%(2*SPAN16)][t]=t<3?clarity(t,parts[t]):parts[t];
   }
 }
}
