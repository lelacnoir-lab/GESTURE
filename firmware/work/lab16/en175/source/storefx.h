// Reuse the original 3640-byte mix payload. An index byte per entry
// selects the stored FX and/or mixer fields. CRC covers the full image.
#define FX_SIG 0x35455347u
static Part factoryMix;
static int encodeBank(Preset *pr){

 u8 *data=(u8*)pr->parts;
 int at=130;
 for(int i=0;i<130;i++){
  defaultDesk16(&factoryMix,i);
  const u8 *m=(const u8*)&prefs.parts[i];const u8 *f=fxUser[i];
  u32 bits=0;int n=0;
  for(unsigned k=0;k<sizeof(Part);k++)if(m[k]!=((u8*)&factoryMix)[k]){bits|=1u<<k;n++;}
  int has=(f[24]&128)!=0;
  u32 mask=0;int changed=0;
  if(has)for(int k=0;k<24;k++)if(f[k]!=factory[i][k]){mask|=1u<<k;changed++;}
  int sparse=has&&changed<21;
  if(at+(sparse?changed+3:24*has)+(n?4+n:0)>(int)sizeof(pr->parts))return 0;
  data[i]=(sparse?8:0)|(has?1|((f[24]&1)<<1)|((f[24]&14)<<3):0)|(n?4:0);
  if(sparse)for(int k=0;k<3;k++)data[at++]=mask>>(8*k);
  if(has)for(int k=0;k<24;k++)if(!sparse||(mask&(1u<<k)))data[at++]=f[k];
  if(n){
   for(int k=0;k<4;k++)data[at++]=bits>>(8*k);
   for(unsigned k=0;k<sizeof(Part);k++)if(bits&(1u<<k))data[at++]=m[k];
  }
 }
 while(at<(int)sizeof(pr->parts))data[at++]=0;
 return 1;
}
static unsigned fxBegin[130],fxEnd[130];
static int unpack(Preset *pr,int apply){

 u8 *data=(u8*)pr->parts;unsigned at=130;
 for(int i=0;i<130;i++){
  int flags=data[i];if(flags>79||((flags&112)&&!(flags&1))||((flags&8)&&!(flags&1))||(flags&3)==2)return 0;
  fxBegin[i]=at;if(apply)fxUser[i][24]=0;
  if(flags&1){
   u32 mask=0xffffff;
   if(flags&8){
    if(at+3>sizeof(pr->parts))return 0;
    mask=data[at]+(data[at+1]<<8)+(data[at+2]<<16);at+=3;
   }
   for(int k=0;k<24;k++){
    int x=factory[i][k];if(mask&(1u<<k)){if(at>=sizeof(pr->parts))return 0;x=data[at++];}if(k==ATT+4)x+=(flags&2)*128;
    if(x>(k<4?127:bound(k-4)))return 0;
    if(apply)fxUser[i][k]=x;
   }
   if(apply)fxUser[i][24]=128|((flags>>1)&1)|((flags>>3)&14);
  }
  fxEnd[i]=at;Part partCopy;u8 *m=(u8*)&partCopy;
  defaultDesk16(&factoryMix,i);
  for(unsigned k=0;k<sizeof(Part);k++)m[k]=((u8*)&factoryMix)[k];
  if(flags&4){
   if(at+4>sizeof(pr->parts))return 0;
   u32 bits=rd(data+at);at+=4;if(bits>>sizeof(Part))return 0;
   for(unsigned k=0;k<sizeof(Part);k++)if(bits&(1u<<k)){
    if(at>=sizeof(pr->parts))return 0;
    m[k]=data[at++];
   }
  }
  if(partCopy.grid>7||partCopy.quant>7)return 0;
  for(int k=0;k<4;k++)if(partCopy.role[k]>5||partCopy.oct[k]<-1||partCopy.oct[k]>1)return 0;
  if(apply)for(unsigned k=0;k<sizeof(Part);k++)((u8*)&prefs.parts[i])[k]=m[k];
 }
 return 1;
}
