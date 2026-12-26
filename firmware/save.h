// SPDX-License-Identifier: GPL-3.0-only
// Only the two designated 4K sectors. Never erase a foreign sector.
#define SECTOR0 0xDE000u
#define SIG 0x34455347u
static int active=-1;
static union {Preset v;u8 data[4096];} scratch_nv;
static u32 checksum(Preset *pr){
 u8 *b=(u8*)pr;u32 x=~0u;
 for(unsigned i=0;i<sizeof(Preset);i++){
   if(i>=8&&i<12)continue;
   x^=b[i];for(int j=0;j<8;j++)x=(x>>1)^((0u-(x&1))*0xedb88320u);
 }
 return ~x;
}
#include "storefx.h"
static int valid(Preset *pr){
 if((pr->magic!=SIG&&pr->magic!=FX_SIG)||pr->crc!=checksum(pr)||pr->id<1||pr->id>130||pr->count<0||pr->count>30)return 0;
 if(pr->magic==FX_SIG){if(!unpack(pr,0))return 0;}else{
 for(int i=1;i<=129;i++)if(pr->parts[i].grid>7||pr->parts[i].quant>7)return 0;
 for(int i=1;i<=129;i++)for(int j=0;j<4;j++)if(pr->parts[i].role[j]>5)return 0;
 }
 for(int i=0;i<pr->count;i++)if(((pr->patches[i].event>>24)&15)>12||pr->patches[i].part>3||pr->patches[i].id<1||pr->patches[i].id>129)return 0;
 for(int n=0;n<NC;n++)if(pr->cfg[n]>bound(n)||pr->cfg[n]<(n>=LO&&n<=HI?-12:0))return 0;
 return pr->speed>=40&&pr->speed<=220&&pr->oct>=-3&&pr->oct<=3;
}
static int nvstate(int i){
 if(nvread(SECTOR0+4096*i,scratch_nv.data,4096))return -1;
 if(valid(&scratch_nv.v))return 1;
 for(int k=0;k<4096;k++)if(scratch_nv.data[k]!=255)return -1;
 return 0;
}
static void restore(void){
 active=-1;
 for(int i=0;i<2;i++)if(nvstate(i)==1&&(active<0||(int)(scratch_nv.v.seq-prefs.seq)>0)){
   for(unsigned j=0;j<sizeof prefs;j++)((u8*)&prefs)[j]=scratch_nv.data[j];
   if(prefs.magic==FX_SIG)unpack(&scratch_nv.v,1);
   else for(int j=0;j<130;j++)fxUser[j][24]=0;
   active=i;
 }
 if(active<0)return;
 // Keep old preset offsets, discard legacy modulation and start dry.
 if(C[VWAIT]!=1499||C[TTGT]!=4){
  C[VDEP]=0;C[VRATE]=48;C[VWAIT]=1499;C[VTGT]=2;C[TDEP]=78;C[TTGT]=4;
 }
 // Earlier versions never used part zero. Only initialize a completely empty slot.
 unsigned any=0;
 for(unsigned j=0;j<sizeof(Part);j++)any|=((const u8*)&prefs.parts[0])[j];
 if(prefs.magic==SIG&&!any)defaultDesk16(&prefs.parts[0],0);
 bpm=prefs.speed;external=prefs.ext;running=!external;
 phrase=0;fxSaveID=0;gesture_select(prefs.id);
}
static int commit(void){
 int dest=active<0?0:1-active;int state=nvstate(dest);
 if(active<0&&state<0){dest=1;state=nvstate(dest);}
 if(state<0)return 3;
 prefs.magic=FX_SIG;prefs.seq++;prefs.id=fxSaveID?fxSaveID:phrase;fxSaveID=0;prefs.speed=bpm;prefs.ext=external;prefs.oct=0;
 prefs.live[0]=intensity;prefs.live[1]=extras;prefs.live[2]=wet;prefs.live[3]=base;
 for(unsigned j=0;j<sizeof prefs;j++)scratch_nv.data[j]=((u8*)&prefs)[j];
 if(!encodeBank(&scratch_nv.v))return 5;
 scratch_nv.v.crc=checksum(&scratch_nv.v);
 u32 addr=SECTOR0+4096*dest;
 if(state&&nverase(addr))return 3;
 for(unsigned j=0;j<sizeof prefs;j+=256){
   unsigned n=sizeof prefs-j;if(n>256)n=256;
   if(nvwrite(addr+j,scratch_nv.data+j,n))return 3;
 }
 if(nvstate(dest)!=1||scratch_nv.v.seq!=prefs.seq)return 3;
 active=dest;return 1;
}

// Only change the saved FX record. Never commit unrelated in-memory edits.
static int resetSelected(void){
 int id=saveResultID;
 if(id<1||id>130||id!=phrase)return 10;
 int index=id-1;
 if(active>=0){
  int dest=1-active,state=nvstate(dest);
  if(nvstate(active)!=1)return 3;
  Preset *p=&scratch_nv.v;
  if(p->magic==FX_SIG&&fxBegin[index]<fxEnd[index]){
   if(state<0)return 3;
   u8 *bytes=(u8*)p->parts;
   unsigned start=fxBegin[index],skip=fxEnd[index]-start;
   bytes[index]&=4;
   for(unsigned j=start;j<sizeof p->parts;j++)
    bytes[j]=j+skip<sizeof p->parts?bytes[j+skip]:0;
   p->seq++;u32 seq=p->seq;
   p->crc=checksum(p);
   if(!valid(p))return 3;
   u32 addr=SECTOR0+4096*dest;
   if(state&&nverase(addr))return 3;
   for(unsigned j=0;j<sizeof prefs;j+=256){
    unsigned n=sizeof prefs-j;if(n>256)n=256;
    if(nvwrite(addr+j,scratch_nv.data+j,n))return 3;
   }
   if(nvstate(dest)!=1||scratch_nv.v.seq!=seq)return 3;
   active=dest;prefs.seq=seq;
  }
 }
 fxUser[index][24]=0;loadFX(id);return 9;
}
