// SPDX-License-Identifier: GPL-3.0-only
enum {HOME,FX,SEL,ENV,LFO,EDIT,GLO,MAP15};
static int map15[12]={100,100,0,0,100,100,100,100,0,50,50,0};
enum {VEL,ACC,ATT,EXLV,EXPOS,EXDIR,TIME,PRE,TONE,LAYER,PLACE,LEVEL,CHOR,RATE,DEPTH,CWIDTH,HALL,ARC,SPREAD,BOWVAR,
 AA,AR,PA,PR,VDEP,VRATE,VWAIT,VTGT,TDEP,TRATE,TWAVE,TTGT,EQ,LO,MID,HI,WIDTH,CHANNEL,NC};
typedef struct {u8 grid,quant,level[6],send[6],balance[6],role[4];signed char oct[4];} Part;
typedef struct {unsigned short id;u8 part,pad;u32 event;} Patch;
typedef struct {u32 magic,seq,crc;int id,speed,ext,oct,live[4],cfg[NC],count;Part parts[130];Patch patches[30];} Preset;
_Static_assert(sizeof(Preset)<=4096,"sector");
static Preset prefs={.cfg={64,16,0,64,0,0,80,14,64,0,0,64,36,30,35,94,1,0,64,0,
 14,124,2,50,0,55,180,0,0,40,0,0,0,0,0,0,100,0}};
#define C prefs.cfg
#define PART prefs.parts[phrase==130?0:phrase]
static volatile int poster;static int strip; static int page,sub,part,cursor;
static volatile unsigned redraw=1,request;
static volatile int notice;
static int clamp(int x,int lo,int hi);
static const int grids[]={0,48,24,12,18,8,6,3};
static u32 edited[4][512];static int total[4];
static int vib[4],trem[4],atk[2],rel[2];
static int pattern_scale(int p){
 int g=grids[PART.grid],c=phrase==130?24:pulse120[phrase-1];return g?(p*g+c/2)/c:p;
}
static const u8 *winds120[2];static int counts120[2];
static void prepare_tracks(void){
 const u8 *p=record(phrase)+4;while(*p++){}
 for(int i=0;i<4;i++){
   int n=*p++;total[i]=n;
   for(int k=0;k<n;k++,p+=4)edited[i][k]=rd(p);
 }
 if(phrase!=130)for(int i=0;i<2;i++){int n=*p++;winds120[i]=p;counts120[i]=n;p+=n*4;}
 for(int j=0;j<prefs.count;j++){
   Patch *e=&prefs.patches[j];if(e->id!=phrase)continue;
   int i=e->part,n=total[i],k=0;u32 *x=edited[i];
   while(k<n&&(x[k]&1023)<(e->event&1023))k++;
   if(k==n||(x[k]&1023)!=(e->event&1023)){
     for(int l=n;l>k;l--)x[l]=x[l-1];total[i]++;
   }
   x[k]=e->event;
 }
}
static int cursor_pos(void){return cursor*record(phrase)[1];}
static u32 current_event(void){
 int p=cursor_pos();
 for(int i=0;i<total[part];i++)if((edited[part][i]&1023)==(u32)p)return edited[part][i];
 return (u32)p|(6u<<10)|(15u<<20)|((part>=2?1u:0u)<<24);
}
static void change_event(int slot,int d){
 u32 e=current_event();int x=(e>>20)&15,g=(e>>10)&1023,a=(e>>24)&15;
 if(slot==1){x=clamp((x==15?-1:x)+d,-1,6);if(x<0)x=15;}
 if(slot==2)g=clamp(g+d,1,1023);
 if(slot==3)a=clamp(a+d,0,12);
 int j=0;for(;j<prefs.count;j++){Patch *q=prefs.patches+j;
 if(q->id==phrase&&q->part==part&&(q->event&1023)==(e&1023))break;}
 if(j==30){notice=4;return;}
 if(j==prefs.count)prefs.count++;
 Patch *q=prefs.patches+j;q->id=phrase;q->part=part;
 q->event=(e&(slot==1?0x100003ffu:0xf00003ffu))|(u32)g<<10|(u32)x<<20|(u32)a<<24;
 prepare_tracks();
}
static int tri(u32 t){int z=(t>>23)&511;return z<256?z-128:383-z;}
static u32 vp,tp,cp;
static void modulate(int frames){
 for(int b=0;b<2;b++){atk[b]=32767/(1+44*(C[b?AA:PA]+C[ATT]));rel[b]=32767/(1+44*(C[b?AR:PR]+(b?expression:0)))+1;}
 vp+=974u*C[VRATE]*frames;tp+=974u*C[TRATE]*frames;cp+=195u*(1+C[RATE])*frames;
 int tv=C[TWAVE]==1?((tp>>31)?127:-128):C[TWAVE]==2?(int)(tp>>24)-128:tri(tp);
 for(int i=0;i<4;i++){
   vib[i]=(!C[VTGT]||C[VTGT]==i+1)?tri(vp)*C[VDEP]/256:0;
   trem[i]=(!C[TTGT]||C[TTGT]==i+1)?(128-tv)*C[TDEP]/256:0;
 }
}
static int active_note,queued_count;static u8 queued[5];
static void apply_keys(void);
