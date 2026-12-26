static unsigned le20(const u8 *p);
#include "map20.h"
#define LOW20 __attribute__((section(".lowram"),aligned(4)))
static u8 cache20[8192] LOW20;
static const u8 *pages20[5],*custom20;
static char names201[130][24] __attribute__((section(".pool")));
static void namesFrom201(const u8 *p,int n){
 while(n>0){
  int size=2+le20(p);
  char *dst=names201[p[2]-1];
  if(p[7])for(int j=0;j<24;j++)dst[j]=p[18+j];
  else dst[0]=0;
  n-=size;p+=size;
 }
}
static int cached20=-1;
static unsigned le20(const u8 *p){return p[0]+256*p[1];}
static int unpack20(const u8 *p,u8 *out){
 int n=le20(p+2),i=0,j=0;p+=16;
 if(n>4080)return 0;
 while(i<n){
  int c=p[i++],l=c<128?c+1:3+((c>>4)&7);
  if(j+l>8190)return 0;
  if(c<128){if(i+l>n)return 0;while(l--)out[j++]=p[i++];}
  else {if(i>=n)return 0;int d=1+p[i++]+256*(c&15);if(d>j)return 0;while(l--){out[j]=out[j-d];j++;}}
 }
 return j;
}
static const u8 *score20(int id){
 int k=group20[id-1];
 if(cached20!=k){unpack20(pages20[k],cache20);cached20=k;}
 const u8 *p=cache20;
 while(p[2]!=id)p+=2+le20(p);
 return p+3;
}
static void select20(int id){
 custom20=0;
 if(id<130){
  const u8 *p=score20(id);
  if(p[4]==1)custom20=p+12;
 }
}

