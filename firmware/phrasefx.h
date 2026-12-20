#include "factory.h"
_Static_assert(AA==20,"FX table order");
static u8 fxUser[130][25];
static int fxSaveID;
static void loadFX(int id){
 int i=id-1;const u8 *f=fxUser[i][24]&128?fxUser[i]:factory[i];
 int code=f==fxUser[i]?((f[24]>>1)&7):0;
 rhythmTarget=(id==130||code>4)?0:(code>2?code-5:code);
 intensity=f[0];extras=f[1];wet=f[2];base=f[3];expression=0;reinforce=base;
 for(int k=0;k<AA;k++)C[k]=f[4+k];
 C[CHOR]=!!C[CHOR];
 if(f==fxUser[i])C[ATT]+=(f[24]&1)*256;
}
static void captureFX(void){
 u8 *f=fxUser[phrase-1];fxSaveID=phrase;
 f[0]=intensity;f[1]=extras;f[2]=wet;f[3]=base;
 for(int k=0;k<AA;k++)f[4+k]=C[k];
 f[24]=128|(C[ATT]>>8)|((rhythmTarget<0?rhythmTarget+5:rhythmTarget)<<1);
}
