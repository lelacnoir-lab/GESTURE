// F0 7D 47 53 12 op session seqL seqH [payload] crcL crcM crcH F7.
// CRC-16/CCITT-FALSE per packet and over metadata + complete score.
static unsigned pvCRC(unsigned c,const u8 *p,int n){
 while(n--){c^=(unsigned)*p++<<8;for(int j=0;j<8;j++)c=((c<<1)^((c&32768)?0x1021:0))&65535;}
 return c;
}
static unsigned pvCheck(const u8 *p){return pv14(p)+16384u*p[2];}
static u8 pvHeader[18];
static int pvRx,pvSize,pvPos,pvNext,pvLast,pvBurst;
static unsigned pvStamp,pvSum;
static int pvCommit(int end){
 // Only the main loop publishes a complete bank; never write flash.
 if(request||nk||fm1_in.notes||mi_r!=mi_w||queued_count||fillDir||fillWait)return 3;
 for(int k=0;k<N;k++)if(voices[k].active)return 3;
 fm1_irq_off();
 if(nk||queued_count||mi_r!=mi_w||fm1_in.notes||request){fm1_irq_on();return 3;}
 pvLeave();
 if(end)gesture_select(phrase);
 else{
  gesture_select(pv14(pvHeader));
  pvOldTempo=bpm;pvOldLayer=base;pvOldExpr=expression;
  pvCount=pvSize;pvSlot^=1;pvCursor=0;
  pvLength=length=pv14(pvHeader+4);pvBar=bar=pv14(pvHeader+6);
  bpm=pv14(pvHeader+2);expression=base=pvHeader[8];
  pvKeys=pvHeader[9];for(int j=0;j<pvKeys;j++)pvChord[j]=pvHeader[10+j];
  pvOn=1;rewind_tracks();
 }
 fm1_irq_on();return 0;
}
static int pvPacket(const u8 *p,int n,unsigned now){
 if(n<11||pvCheck(p+n-3)!=pvCRC(65535,p,n-3))return 1;
 int op=p[4],sid=p[5],seq=pv14(p+6);const u8 *d=p+8;n-=11;
 if(op==0)return n?1:0;
 if(op==4&&n==0){pvRx=0;return pvOn?pvCommit(1):0;}
 if(op==1){
  if(n!=17||seq||!sid)return 1;
  int id=pv14(d),tempo=pv14(d+2),len=pv14(d+4),beat=pv14(d+6),count=pv14(d+15);
  if(id<1||id>129||tempo<40||tempo>220||beat<24||beat>192||len<beat||len>1024||d[9]<1||d[9]>5||!count||count>PV_MAX)return 2;
  for(int j=1;j<d[9];j++)if(d[10+j]<=d[9+j])return 2;
  for(int j=0;j<n;j++)pvHeader[j]=d[j];
  pvSize=count;pvRx=sid;pvPos=0;pvNext=1;pvLast=-1;pvBurst=0;pvStamp=now;pvSum=pvCRC(65535,d,n);return 0;
 }
 if(!pvRx||sid!=pvRx||seq!=pvNext||now-pvStamp>5000u)return 4;
 if(op==2){
  if(!n||n>50||n%10||pvPos+n/10>pvSize)return 2;
  int prev=pvLast,burst=pvBurst;
  for(int i=0;i<n;i+=10){
   const u8 *q=d+i;int t=pv14(q);
   burst=t==prev?burst+1:1;
   if(t<prev||t>=pv14(pvHeader+4)||burst>14||q[2]>5||!pv14(q+4)||pv14(q+4)>1023||pv14(q+6)>512||q[8]>31||q[9]>55)return 2;
   prev=t;
  }
  pvLast=prev;pvBurst=burst;
  u8 *dst=pvData[1-pvSlot]+pvPos*10;
  for(int i=0;i<n;i++)dst[i]=d[i];
  pvSum=pvCRC(pvSum,d,n);pvNext++;pvPos+=n/10;pvStamp=now;return 0;
 }
 if(op!=3||n!=3||pvPos!=pvSize||pvCheck(d)!=pvSum)return 1;
 pvRx=0;return pvCommit(0);
}
#include "link20.h"
static int pvService(void){
 const u8 *p;u32 n;
 if(!ota_frame_get(&p,&n)||n<8||p[0]!=125||p[1]!=71||p[2]!=83||p[3]!=18||p[4]>9)return 0;
 if(p[4]>=5)return link20(p,n);
 int status=pvPacket(p,n,ms);
 u8 ack[15]={240,125,71,83,18,64+p[4],p[5],p[6],p[7],status,pvOn,0,0,0,247};
 unsigned c=pvCRC(65535,ack+1,10);ack[11]=c&127;ack[12]=(c>>7)&127;ack[13]=c>>14;
 ota_frame_done();ota_wire_send(ack,15);return 1;
}

