#define AREA20 0x8c000u
#define BLOCK20(i) ((const u8*)FL_XIP(AREA20+4096u*(i)))
static unsigned crc20(const u8 *p,int n){
 unsigned x=~0u;while(n--){x^=*p++;for(int i=0;i<8;i++)x=(x>>1)^((0u-(x&1))&0xedb88320u);}return ~x;
}
static int check20(const u8 *b,u8 *out,int target){
 if(b[0]>=5||b[1]!=20||crc20(b,12)!=rd(b+12)||crc20(b+16,4080)!=rd(b+8))return 0;
 int n=unpack20(b,out),count=0;
 int seen[5]={0};
 for(int j=0;j<129;j++)count+=group20[j]==b[0];
 for(int i=0;i<n;){
  if(i+3>n)return 0;
  int l=le20(out+i);const u8 *r=out+i+2;int id=r[0];i+=l+2;
  if(i>n||l<12||id<1||id>129||group20[id-1]!=b[0]||seen[id/32]&(1u<<(id%32)))return 0;
  seen[id/32]|=1u<<(id%32);count--;
  if(target>0&&target!=id){
   const u8 *old=score20(id)-1;
   if(le20(old-2)!=l||crc20(old,l)!=crc20(r,l))return 0;
  }
  if(!r[5]){if(crc20(r,l)!=hashes20[id-1])return 0;continue;}
  if(target<0||l<50||r[5]!=1||r[1]!=fam20[id-1]||r[2]!=24||rd(r+6)||rd(r+9)||r[13]<24||r[13]>192||le20(r+3)<r[13]||le20(r+3)>1024||r[39]||l!=40+10*le20(r+14))return 0;
  int t=-1,burst=0;
  for(int j=40;j<l;j+=10){
   const u8 *q=r+j;int x=pv14(q);burst=x==t?burst+1:1;
   for(int a=0;a<10;a++)if(q[a]>127)return 0;
   if(t>x||x>=le20(r+3)||burst>14||q[2]>5||!pv14(q+4)||pv14(q+4)>1023||pv14(q+6)>512||q[8]>31||q[9]>55)return 0;
   t=x;
  }
 }
 return !count;
}
static int boot20(void){
 for(int i=0;i<6;i++){
  const u8 *p=BLOCK20(i);
  if(check20(p,cache20,0)&&(!pages20[*p]||rd(p+4)>rd(pages20[*p]+4)))pages20[*p]=p;
 }
 for(int i=0;i<5;i++){
  if(!pages20[i])return 0;
  namesFrom201(cache20,unpack20(pages20[i],cache20));
 }
 cached20=-1;return 1;
}
static int commit20(int target,int k){
 u8 *b=scratch_nv.data;
 if(!storage_ok||request||nk||fm1_in.notes||mi_r!=mi_w||queued_count||fillDir||fillWait)return 3;
 for(int i=0;i<N;i++)if(voices[i].active)return 3;
 if(target>0&&phrase!=target)return 5;
 if(b[0]!=k||rd(b+4)!=rd(pages20[k]+4)+1||!rd(b+4)||!check20(b,pvData[1-pvSlot],target))return 2;
 int i=0;
 for(;i<6;i++){int j=0;while(j<5&&pages20[j]!=BLOCK20(i))j++;if(j==5)break;}
 if(i>=6)return 2;
 u32 a=AREA20+4096*i;
 lcd_sync();fm1_irq_off();int err=3;
 if(!nk&&!queued_count&&!fm1_in.notes&&mi_r==mi_w&&!request&&(target<0||phrase==target)){
  err=6;fm1_wdt_feed();
  if(nverase(a))goto done;
  for(int j=16;j<4096;){int n=256-(j&255);if(nvwrite(a+j,b+j,n))goto done;j+=n;}
  if(fl_verify_xip(a+16,b+16,4080)||nvwrite(a,b,16)||fl_verify_xip(a,b,4096))goto done;
  pages20[k]=BLOCK20(i);namesFrom201(cache20,unpack20(pages20[k],cache20));pvLeave();cached20=-1;gesture_select(phrase);err=0;
 }
done:fm1_wdt_feed();fm1_irq_on();return err;
}
static int link20(const u8 *p,int n){
 static int sid,next,k,target;static unsigned stamp;
 int op=p[4],seq=pv14(p+6),code=1,m=11;
 u8 a[64]={240,125,71,83,18,64+op,p[5],p[6],p[7],0,0};
 if(n>=11&&pvCheck(p+n-3)==pvCRC(65535,p,n-3)){
  const u8 *d=p+8;n-=11;
  if(op==5&&(!n||(n==2&&pv14(d)<=200)||(n==4&&phrase!=130&&d[0]<=4&&d[1]<=4&&d[2]>=1&&d[2]<=3&&d[3]<=100))){
   fm1_irq_off();
   if(n==2){pizzLevel=pv14(d);redraw++;}else if(n==4){motion(d[0],d[1],d[2],d[3]);redraw++;}
   code=0;a[m++]=20;a[m++]=phrase&127;a[m++]=phrase>>7;a[m++]=pvOn;
   a[m++]=moMode;a[m++]=moSpeed;a[m++]=moDepth;a[m++]=moSmooth;
   a[m++]=moMode?moTarget:variation;
   a[m++]=moSpan?moTick*100/moSpan:0;a[m++]=pizzLevel&127;a[m++]=pizzLevel>>7;
   fm1_irq_on();}
  if(op==6&&n==1&&*d<5&&seq<=170){
   code=0;const u8 *b=pages20[*d];
   for(int j=seq*24;j<4096&&j<seq*24+24;j++){a[m++]=b[j]&15;a[m++]=b[j]>>4;}
  }
  if(op==7&&n==3&&d[0]<5&&p[5]){
   int id=pv14(d+1);
   if(!id||(id==phrase&&id<=129&&group20[id-1]==d[0])){
    k=d[0];target=id?id:-1;sid=p[5];next=0;stamp=ms;pvRx=0;code=0;
   }else code=5;
  }
  if(sid&&p[5]==sid&&seq==next&&ms-stamp<5000u){
   if(op==8&&next<=170&&n==(next==170?32:48)){
    for(int j=0;j<n;j+=2)scratch_nv.data[24*seq+j/2]=d[j]+16*d[j+1];
    code=0;next++;stamp=ms;
   }else if(op==9&&!n&&next==171){sid=0;code=commit20(target,k);}
  }
 }
 a[9]=code;unsigned c=pvCRC(65535,a+1,m-1);a[m++]=c&127;a[m++]=(c>>7)&127;a[m++]=c>>14;a[m++]=247;
 ota_frame_done();ota_wire_send(a,m);return 1;
}

