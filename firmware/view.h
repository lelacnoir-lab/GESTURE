static const char *const titlesEN[]={"Dark Gate", "Dark Gate II", "Rising Threat", "Rising Threat II", "Backlight", "Backlight II", "Verdict", "Verdict II", "Night Hunt", "Night Hunt II", "The Trap", "The Trap II", "Last Warning", "Last Warning II", "Rampart", "Rampart II", "Fracture", "Fracture II", "Ashes", "Ashes II", "Under Strain", "Under Strain II", "Rockfall", "Rockfall II", "Witness", "Pursuit", "Iron Pulse", "Face to Face II", "Running Shadows", "Storm Ahead II", "Ultimatum", "Ultimatum II", "Iron Gate", "The Chase", "Banners High", "Banners High II", "Banners High III", "Crossing", "Crossing II", "Crossing III", "Citadel", "Citadel II", "Citadel III", "Dawn Victory", "Dawn Victory II", "Dawn Victory III", "Grand Ride", "Grand Ride II", "Grand Ride III", "Passage", "Passage II", "Passage III", "March Home", "March Home II", "March Home III", "Hill Fires", "Hill Fires II", "Hill Fires III", "Final Charge", "Final Charge II", "Final Charge III", "Beyond Pass", "Beyond Pass II", "Dark Engine", "Last Stand", "Coronation II", "Coronation III", "Dusk Letter", "Dusk Letter II", "Dusk Letter III", "Closer", "Closer II", "Closer III", "Far from Ball", "Far from Ball II", "Far from Ball III", "Open Room", "Open Room II", "Open Room III", "Memory", "Memory II", "Memory III", "New Season", "New Season II", "New Season III", "After Rain", "After Rain II", "After Rain III", "The Promise", "Rising Storm", "The Promise III", "Final Escape", "Soft Words II", "Soft Words III", "Last Dance", "Last Dance II", "Last Dance III", "Hands Free", "Hands Free II", "Hands Free III", "Soft Steps", "Before Silence", "Wall Shadow", "Low Pulse", "False Alarm", "Relay Race", "Sharp Turn", "Chase in 7/8", "Double Pulse", "Last Hurdle", "Pizz Waltz", "Two Part Jig", "Minuet", "Light Bourree", "Court Dance", "Tag", "A Wink", "On Tiptoe", "Offbeat", "Small Slip", "Calm Horizon", "Morning Light", "Still Mirror", "Breath", "Door Ajar", "Cloudy Glass", "Flicker", "In the Fog", "Momentum", "Held Chord"};
// SPDX-License-Identifier: GPL-3.0-only
#include "screen.h"
static const char *sections[]={"HOME","FX","SEL","ENV","LFO","EDIT","GLO","ARP"};
static const char *family[]={"Dramatic","Epic","Romantic","Suspense","Action","Classical & Dance","Playful","Reflective","Mystery","Momentum","Free Play"};
static const char *gridname[]={"Native","1/2","1/4","1/8","1/8.","1/8T","1/16","1/32"};
static const char *players[]={"All","Violin","Viola","Cello","Bass","Horn","Oboe"};
static const char *arts[]={"Bowed","Pizz","Accent","Pizz +","Legato","Spicc.","Stacc.","Marc.","Sforz.","Cresc.","Trem.","Decresc.","Tenuto"};
static char lines[16][50];
static int cols,ln;
static void line(int n){ln=n;cols=0;lines[n][0]=0;}
static void ch(int c){if(cols<48){lines[ln][cols++]=(char)c;lines[ln][cols]=0;}}
static void text(const char *s){
 while(*s){
 unsigned c=(u8)*s++;
 if(c==195||c==194){c=(c==195?64:0)+(u8)*s++;}
 else if(c==226){s+=2;c=39;}
 if(c>=32)ch(c);
 }}
static void num(int n){if(n<0){ch('-');n=-n;}if(n>=10)num(n/10);ch('0'+n%10);}
static void ident(int n){n=indexM(n)+1;if(n<100)ch('0');if(n<10)ch('0');num(n);}
static void display_value(int n){
 if(n==PZLEV){num(pizzLevel);ch('%');return;}if(n==MM){text(phrase==130?"Off":(const char*[]){"Off","Rise","Fall","Wave","Random"}[moMode]);return;}
 if(n==MS){text((const char*[]){"1/2 bar","1 bar","2 bars","4 bars","8 bars"}[moSpeed]);return;}
 if(n==MD||n==MF){num(n==MD?moDepth:moSmooth);return;}
 if(n>=MX15){int k=n-MX15;if(k==2)text(map15[k]?"FREE":"STYLE");else{num(map15[k]);ch('%');}return;}
 if(n==CHOR){text(C[n]?"ON":"OFF");return;}
 if(n==EQ||n==SYNC||n==READ){text(n==EQ?(C[EQ]?"On":"Off"):n==SYNC?(external?"MIDI":"Internal"):running?"Play":"Stop");return;}
 if(n==VTGT){text((const char*[]){"1/16","1/8","1/8 D","1/4","1/8 T"}[C[n]]);return;}
 if(n==LAYER){text(C[n]?players[C[n]]:"Vc + Bass");return;}
 if(n==PLACE){text((const char*[]){"Accents","Offbeats","On beats"}[C[n]]);return;}
 if(n==HALL){text(C[n]==0?"Chamber":C[n]==1?"Concert":"Cinema");return;}
 if(n==CHANNEL&&!C[n]){text("All");return;}
 
 if(n>=LO&&n<=HI){if(C[n]>0)ch('+');num(C[n]);text(" dB");return;}
 if(n<NC){num(C[n]);return;}
 u32 e=current_event();
 switch(n){
 case VARI:if(phrase==130){text("Held Chord");break;}text((const char*[]){"Original","Movement 1","Movement 2","Movement 3"}[moMode?moTarget:variation]);break;case PROF:text((const char*[]){"Chamber","Symphonic","Cinematic","Powerful","Dream"}[profile]);break;case JAM:num(intensity);break;case DENS126:text(phrase==130?"Fixed":(const char*[]){"Minimal","Light","Original","Dense","Intense"}[rhythmTarget+2]);break;case EXTRA:num(extras);break;case WET:num(wet);break;
 case BASE:num(base);break;case TEMPO:num(bpm);break;
 case GRID:text(gridname[PART.grid]);break;case QUANT:text(PART.quant?gridname[PART.quant]:"Direct");break;
 case PARTNO:text(players[part+1]);break;case ROLE:if(PART.role[part]>=2){text("Double ");text(players[PART.role[part]-1]);}else text(PART.role[part]?"Layers":"Written");break;
 case OCT:num(PART.oct[part]);break;case LEVELP:num(PART.level[part]);break;
 case STEP:num(cursor+1);break;case DEG:if(((e>>20)&15)==15)text("Rest");else num(((e>>20)&15)+1);break;
 case GATE:num((e>>10)&1023);break;case ART:text(arts[(e>>24)&15]);break;
 }
}
static int updateDisplay,mode,focus;
static unsigned short stripe[1920];
static int px[16],py[16],col[16],scale[16],limit[16];
static void place(int n,int x,int y,int c,int sz,int right){
 line(n);px[n]=x;py[n]=y;col[n]=c;scale[n]=sz<16?16:sz;limit[n]=right;
}
static int widthOf(int n){
 int w=0;for(int k=0;lines[n][k];k++)w+=advance[(u8)lines[n][k]-32];
 return w*scale[n]/16;
}
#define GOLD 0xfef5
#define PAPER 0xff9c
#define SAND 0xde34
static int onlyBeat15,shownBeat15=-1,beats15;
static int beat15(void){
 if(!nk||!running||phrase>=130||!bar||!position)return -1;
 int b=meter120[phrase-1],step=b==84?12:24;
 return ((position-1)%bar)*(b/step)/bar;
}
static void describe(void){
 for(int i=0;i<16;i++)lines[i][0]=0;
 mode=updateDisplay?3:!page&&!sub?0:page==EDIT&&!sub?2:1;
 if(mode==3){
  place(0,20,91,GOLD,21,230);text("USB Update");
  place(1,20,134,PAPER,16,230);text("Do not unplug");
  return;
 }
 if(chordHold){
   place(15,0,1,GOLD,16,235);text("CHORD HOLD");px[15]=235-widthOf(15);
 }
 if(!mode){
  int pos=indexM(phrase),start=pos;
  if(pos&&familie(orderM[pos-1])==familie(phrase))start--;
  if(start>0&&(start>=128||familie(orderM[start+2])!=familie(phrase))&&familie(orderM[start-1])==familie(phrase))start--;
  focus=pos-start;
  place(0,14,62,GOLD,20,228);text(family[phrase==130?10:familie(phrase)]);
  beats15=phrase==130?0:meter120[phrase-1]==84?7:meter120[phrase-1]/24;
  if(beats15){
   int x=226-beats15*13-34;
   place(6,x,61,SAND,16,x+33);text(beats15==7?"7/8":beats15==3?"3/4":"4/4");
   limit[0]=x-4;while(scale[0]>10&&widthOf(0)>limit[0]-14)scale[0]--;
  }
  for(int j=0;j<3&&start+j<130&&familie(orderM[start+j])==familie(phrase);j++){int numM=orderM[start+j];
   place(j+1,19,93+j*29,PAPER,16,223);ident(numM);text(" · ");text(names201[numM-1][0]?names201[numM-1]:titlesEN[numM-1]);
   while(scale[j+1]>9&&widthOf(j+1)>204)scale[j+1]--;
   py[j+1]+=(16-scale[j+1])/2;
  }
  place(4,15,192,SAND,13,229);if(phrase!=130&&rhythmTarget){text(rhythmTarget>0?"Rhythm +":"Rhythm -");text(rhythmTarget==2||rhythmTarget==-2?"100 %":"50 %");}else text("SELECT · 130 slots");
  place(5,15,210,SAND,13,229);text("ALGORITHM · Family");
 }else{
  const Menu *m=menus+menuIndex();
  place(0,14,62,GOLD,20,184);text(page==EDIT&&sub==3?"Notes & Art.":m->name);if(widthOf(0)>167)scale[0]=16;
  place(1,0,66,SAND,13,230);text(pvOn?"PREVIEW":sections[page]);if(countpages[page]>1){ch(' ');num(sub+1);ch('/');num(countpages[page]);}px[1]=226-widthOf(1);
  limit[0]=px[1]-3;if(widthOf(0)>limit[0]-14)scale[0]=16;
  if(mode==2){
   focus=strip;
   place(2,12,88,PAPER,14,228);text("K1 ");text(players[strip+1]);
   place(3,132,88,GOLD,14,230);text("K2 Vol ");num(PART.level[strip]);ch('%');
   const char *names[]={"Vn","Va","Vc","Db","Hn","Ob"};
   for(int j=0;j<6;j++){place(4+j,12+40*j,184,j==strip?GOLD:PAPER,14,239);text(names[j]);}
   place(10,12,210,PAPER,14,128);text("K3 Rev ");num(PART.send[strip]);ch('%');
   place(11,132,210,GOLD,14,233);text("K4 ");int p=PART.balance[strip]-100;if(!p)text("Center");else{ch(p<0?'G':'D');num(p<0?-p:p);}
  }else{
   for(int i=0;i<4;i++){int n=m->ctrl[i];if(n==EMPTY)continue;
    int a=2+i*2;
    place(a,15,94+i*27,PAPER,15,160);if(n!=READ){ch('K');num(i+1);text("  ");}text(m->label[i]);
    place(a+1,0,94+i*27,GOLD,15,228);display_value(n);px[a+1]=225-widthOf(a+1);
    if(page==MAP15&&!sub){scale[a]=15;limit[a]=93;}else limit[a]=px[a+1]-3;if(widthOf(a)>limit[a]-15)scale[a]=15;
   }
   if(page==GLO&&sub){
    place(4,15,122,PAPER,15,230);text(dualReady?"2 CPU · Peak ":"1 CPU · Peak ");num(peak_ticks/1393);ch('%');
    place(6,15,149,PAPER,15,230);text("Late ");num(late);
    place(8,15,176,PAPER,15,230);text("Stolen voices ");num(steals);
   }
   place(10,14,209,SAND,13,230);
   if(page==MAP15){text(phrase==130?"Held chord · Off":(!map15[3]||(map15[0]==50&&map15[1]==50))?"Original":map15[2]?"FREE · Open":"STYLE · Family");}
   else if(page==FX){ident(phrase);text(" · ");text(custom20?(const char*)custom20+3:titlesEN[phrase-1]);}else if(phrase==130&&((page==EDIT&&sub)||(page==FX&&(sub==2||sub==4))))text("Free play · No pattern");else if(page==EDIT&&sub>=2)text(players[part+1]);else if(!page){ident(phrase);text(" · ");text(custom20?(const char*)custom20+3:titlesEN[phrase-1]);}else if(page==LFO&&moMode&&phrase!=130){display_value(VARI);}else if(page!=SEL){text("SELECT · Next page");}
  }
 }
 if(!notice&&(fillDir||fillWait||octLabel)){
  lines[10][0]=lines[11][0]=0;if(!mode)lines[5][0]=0;
  place(14,12,210,GOLD,16,234);
  if(fillDir||fillWait){
   text((fillDir?fillDir:fillWait)>0?"FILL UP":"FILL DOWN");
   if(fillWait)text(" ...");
  }else{
   text("OCT ");if(octLevel)ch(octLevel<0?'-':'+');num(octLevel<0?-octLevel:octLevel);
  }
 }
 if(notice){
  lines[10][0]=lines[11][0]=0;if(!mode)lines[5][0]=0;
  place(14,12,210,GOLD,14,234);
  if(notice==6)text("Hold 2 s · Reset");
  else if(notice==7){text("Release · Reset ");ident(phrase);}
  else if(notice==8)text("Release all keys");
  else if(notice==9){text("Factory FX · ");ident(saveResultID);}
  else if(notice==10)text("Canceled · New phrase");
  else text(notice==1?"Settings saved":notice==2?"Release to save":notice==5?"Storage full":notice==3?"Storage unavailable":"Edit memory full");
 }
}
static void draw(int intro){
 int cover=!intro&&poster&&!updateDisplay&&!notice;
 if(!intro&&!cover){fm1_irq_off();if(!onlyBeat15)describe();shownBeat15=beat15();fm1_irq_on();}
 int mapPanel15=!intro&&!cover&&mode==1&&page==MAP15&&!sub;
 int gx15=98+map15[0]*52/100,gy15=186-map15[1]*88/100;
 for(int y=onlyBeat15?64:0;y<(onlyBeat15?80:240);y+=8){
 lcd_sync();
 for(int i=0;i<1920;i++){
   int x=i%240,row=y+i/240;
   unsigned color=palette[art[y*240+i]];
   if(cover){
     if(row<65)color=palette[art[((row*3+9)/4)*240+30+x*3/4]];
     int blue=(color&31),green=(color>>5)&63,red=color>>11;
     if(red<=green&&blue<22)color+=3;
    }else if(!intro&&row>=55){
    color=0x00e8+((color>>3)&0x08e3);
    if(!mode&&row>=90+focus*29&&row<117+focus*29&&x>=14&&x<226)color=0x0334;
    if(mode==1&&row>=117&&row<=198&&(row-117)%27==0&&x>14&&x<226)color=0x01ee;
    if(!mode&&beats15&&row>=66&&row<=76&&x>=226-beats15*13&&x<226){
      int a=x-226+beats15*13,b=a/13,r=a%13-6,q=row-71;
      if(r*r+q*q<=(b==0?25:16))color=shownBeat15==b?(b?0x67ff:GOLD):0x32b2;
    }
    if(mapPanel15&&x>=94&&x<=154&&row>=94&&row<=190){
      int a=x-gx15,b=row-gy15;
      color=a*a+b*b<=9?GOLD:(x==124||row==142)?0x4535:((x-98)%13==0&&(row-98)%22==0)?0x67ff:0x012a;
    }
    if(mode==2&&row>=110&&row<=205){
     int t=x/40,u=x%40,h=174-PART.level[t]*54/150;
     if(t==focus&&u>1&&u<38)color=0x0334;
     if(u>=19&&u<=21&&row>=119&&row<=174)color=row>=h?GOLD:0x3c18;
     if(u>=9&&u<=31&&row>=h-2&&row<=h+2)color=t==focus?GOLD:PAPER;
     int b=4+PART.balance[t]*32/200;
     if(row==114&&u>=4&&u<=36)color=0x3c18;
     if(row>=113&&row<=115&&u>=b-1&&u<=b+1)color=GOLD;
     if(row>=179&&row<=181&&u>=5&&u<5+PART.send[t]/5)color=0x5edb;
    }
   }
   if(!intro&&!cover&&lines[15][0]&&row<23&&x>=px[15]-5)color=0x01ac;
   stripe[i]=color;
 }
 if(!intro&&!cover)for(int n=0;n<16;n++){
  if(!lines[n][0]||py[n]>=y+8||py[n]+29<y)continue;
  int off=0,z=scale[n];
  for(int k=0;lines[n][k];k++){
   int id=(u8)lines[n][k]-32,x=px[n]+off*z/16;
   off+=advance[id];if(px[n]+off*z/16>limit[n])break;
   for(int j=0;j<8;j++){
    int dy=y+j-py[n];if(dy<0||dy*16>=22*z)continue;
    int base=glyphIndex[id*22+dy*16/z]*20;
    for(int q=0;q<advance[id]*z/16&&x+q<240;q++){
     int bit=base+q*16/z,a=(glyph[bit/4]>>(bit%4*2))&3;
     if(a&&x+q>=0)stripe[j*240+x+q]=a==3?col[n]:a==2?0xb534:0x630c;
    }
   }
  }
 }
 for(int i=0;i<1920;i++){unsigned v=stripe[i];stripe[i]=(v>>8)|(v<<8);}
 lcd_blit(0,y,240,8,stripe);
 }
 lcd_sync();
}

