// Only double real sample pitches. Keep the base arrangement's random sequence.
static void doubles17(void){
 if(!octLevel||!num17)return;
 int dense=octLevel==2||octLevel==-2;
 if(!dense&&position%24)return;
 unsigned seed=rng,seq[6];for(int t=0;t<6;t++)seq[t]=rr[t];
 int saved=missing,old=active_note,added=0;
 for(int k=0;k<num17;k++){
   int x=notes17[k][0]+(octLevel>0?12:-12),part;
   if(octLevel<0){
     if(x>=37&&x<=48)part=3;
     else if(x>=54&&x<=67)part=2;
     else continue;
   }else{
     if(x<59||x>72)continue;
     part=x<66?1:0;
   }
   int free=0;for(int z=0;z<N;z++)free+=!voices[z].active;
   if(free<4||added>=(dense?2:1))break;
   int before=sameCount;
   special17=1;active_note=2;
   int level=octLevel<0?(dense?77:62):(dense?120:96);
   note(part,1,x,clamp(notes17[k][1],6,dense?20:14),level,1);
   special17=0;added+=sameCount>before;
 }
 active_note=old;missing=saved;rng=seed;for(int t=0;t<6;t++)rr[t]=seq[t];
}
static int imported201(int t){
 if(pvOn||custom20)return (desks201>>t)&1;
 return t>=4?counts120[t-4]:total[t];
}
static int can172(int t){
 if(!PART.level[t])return 0;
 int r=base<reinforce?base:reinforce;
 if(t>=4)return imported201(t)&&r>(t==4?36:101);
 if(PART.role[t]==1&&!r)return 0;
 if(!imported201(PART.role[t]>=2?PART.role[t]-2:t))return 0;
 return t>=2||r>(t?8:76);
}
static int pitch172(int t,int k){
 static const u8 lo[]={59,59,54,37,47,58},hi[]={72,72,67,48,60,70};
 int root=(hsize?harm[0]:keys[0])%12,mask=1;
 for(int j=0;j<nk;j++)mask|=1<<((keys[j]+12-root)%12);
 int minor=(mask&8)&&!(mask&16);
 int scale=minor?0x5ad:0xab5;
 if(!(mask&24)&&(mask&36))scale&=~24;
 if(mask&64&&!(mask&128))scale&=~128;
 if(mask&1024)scale&=~2048;
 scale|=mask;
 int a[14],n=0;
 for(int i=lo[t];i<=hi[t];i++)if(scale&(1<<((i-root)%12)))a[n++]=i;
 return a[(k*(n-1)+7)/15];
}
static void run17(void){
 int t=fillAt;
 if(t%6)return;
 int free=0;for(int z=0;z<N;z++)free+=!voices[z].active;
 if(free<3)return;
 static const u8 order[]={5,0,4,1,2,3};
 int k=(t/6)*15/(fillLen/6-1);if(fillDir<0)k=15-k;
 int old=active_note,saved=missing;unsigned seed=rng;
 active_note=2;special17=2;
 int played=0;
 for(int j=0;j<6;j++){
  int part=order[j];if(!can172(part))continue;
  if(played&&(t%12||free<6||part==3))break;
  int pitch=pitch172(part,k),before=sameCount;
  unsigned seq=rr[part];
  int gain=(part==0?106:part==4?94:65)+k*(part==0?6:5);
  note(part,part<4,pitch,played?8:7,played?gain*2/3:gain,0);
  rr[part]=seq;
  if(sameCount>before&&++played==2)break;
 }
 active_note=old;missing=saved;special17=0;rng=seed;
}
