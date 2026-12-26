static int padBits,physBits;
static u32 padTime;
static void padsScan(int b,u32 now){
 physBits=b;
 octScan(b|padBits,now);
}
static int padEvent(int st,int k,int v,u32 now){
 if((k!=36&&k!=37)||(st&15)!=9)return 0;
 if(st==0xa9)return 1;
 if(st!=0x89&&st!=0x99)return 0;
 int bit=1<<(k-36);
 if(st==0x99&&v)padBits|=bit;else padBits&=~bit;
 octScan(physBits|padBits,now);
 return 1;
}
