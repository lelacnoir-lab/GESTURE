typedef unsigned char u8;
typedef unsigned u32;
void *memset(void *dst,int c,unsigned n){volatile u8*p=dst;while(n--)*p++=c;return dst;}
static u32 rd(const u8 *p){return p[0]|(p[1]<<8)|(p[2]<<16)|((u32)p[3]<<24);}
#include "source/bank20.h"
static int bpm,base,expression;
#include "source/preview_ram.h"
u8 flash[24576],packet[64],ack[64];
int pvRx,size,cut=10000;
#define FL_XIP(a) (flash+((a)-0x8c000u))
#define N 14
struct {int active;} voices[N];
struct {int notes;}fm1_in;
struct {u8 data[4096];} scratch_nv;
int storage_ok=1,request,nk,mi_r,mi_w,queued_count,fillDir,fillWait,phrase=110,ms;
void lcd_sync(){} void fm1_irq_off(){} void fm1_irq_on(){} void fm1_wdt_feed(){}
void gesture_select(int i){phrase=i;select20(i);}
int nverase(unsigned a){if(!cut--)return 1;memset(FL_XIP(a),255,4096);return 0;}
int nvwrite(unsigned a,u8*p,int n){if(!cut--)return 1;while(n--){*FL_XIP(a)&=*p++;a++;}return 0;}
int fl_verify_xip(unsigned a,u8*p,int n){while(n--){if(*FL_XIP(a)!=*p++)return 1;a++;}return 0;}
void ota_frame_done(){}
void ota_wire_send(u8*a,int n){size=n;for(int j=0;j<n;j++)ack[j]=a[j];}
#include "crc.inc"
static int pizzLevel=100,bar=96,redraw,variation,position,cycle;
static int clamp(int x,int a,int b){return x<a?a:x>b?b:x;}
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

#include "source/link20.h"
int boot(){for(int i=0;i<5;i++)pages20[i]=0;if(!boot20())return 0;gesture_select(110);return custom20?2:1;}
int call(int n){link20(packet,n);return size;}
int push(int n){cut=n;return commit20(110,group20[109]);}

int debug(int i,int m){const u8 *p=BLOCK20(i);switch(m){case 0:return crc20(p,12)==rd(p+12);case 1:return crc20(p+16,4080)==rd(p+8);case 2:return unpack20(p,cache20);case 3:return check20(p,cache20,0);default:return (int)cache20;}}
void pick(int id){gesture_select(id);}
int storeOne(int id){return commit20(id,group20[id-1]);}
int current(){return custom20?custom20[3]:0;}
char *name201(int id){return names201[id-1];}
