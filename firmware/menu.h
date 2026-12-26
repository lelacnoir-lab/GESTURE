// SPDX-License-Identifier: GPL-3.0-only
static const u8 countpages[]={2,8,1,2,1,4,2,3},firstpage[]={0,0,7,8,11,12,16,19};
enum {JAM=NC,EXTRA,WET,BASE,TEMPO,SYNC,GRID,QUANT,PARTNO,ROLE,OCT,LEVELP,STEP,DEG,GATE,ART,READ,EMPTY,STRIP,FADER,SEND,PANP,VARI,PROF,DENS126,MM,MS,MD,MF,PZLEV,MX15};
typedef struct {const char *name,*label[4];u8 ctrl[4];} Menu;
static const Menu menus[]={
 {"Live Jam",{"Intensity","Density","Reverb","Layers"},{JAM,DENS126,WET,BASE}},
 {"Dynamics",{"Intensity","Velocity","Accents","Attack ms"},{JAM,VEL,ACC,ATT}},
 {"Extra Notes",{"Amount","Level","Placement","Direction"},{EXTRA,EXLV,EXPOS,EXDIR}},
 {"Reverb",{"Amount","Decay","Pre-delay ms","Clarity"},{WET,TIME,PRE,TONE}},
 {"Layers",{"Level","Section","Placement","Doubling"},{BASE,LAYER,PLACE,LEVEL}},
 {"Orch. Ensemble",{"Ensemble","Depth","Width","Motion"},{CHOR,DEPTH,CWIDTH,RATE}},
 {"Orchestra",{"Hall","Dynamics","Spread","Bowing"},{HALL,ARC,SPREAD,BOWVAR}},
 {"Tempo & MIDI",{"Tempo BPM","Clock","MIDI Ch.","Transport"},{TEMPO,SYNC,CHANNEL,READ}},
 {"Bowed",{"Attack ms","Release ms","",""},{AA,AR,EMPTY,EMPTY}},
 {"Pizzicato",{"Attack ms","Release ms","Pizzicato Level",""},{PA,PR,PZLEV,EMPTY}},
 {"Ping-Pong",{"Mix %","Sync","Feedback %","Width %"},{VDEP,VTGT,VRATE,TDEP}},
 {"Motion",{"Mode","Speed","Depth","Smooth %"},{MM,MS,MD,MF}},
 {"Mixer",{"","","",""},{STRIP,FADER,SEND,PANP}},
 {"Quantize",{"Phrase","Chord","",""},{GRID,QUANT,EMPTY,EMPTY}},
 {"Sections",{"Section","Role","Octave","Level %"},{PARTNO,ROLE,OCT,LEVELP}},
 {"Notes & Art.",{"Step","Degree","Decay","Playing"},{STEP,DEG,GATE,ART}},
 {"3-Band EQ",{"State","Bass","Mid","Treble"},{EQ,LO,MID,HI}},
 {"Stereo",{"Width %","","",""},{WIDTH,EMPTY,EMPTY,EMPTY}},
 {"Orchestra",{"Variation","Profile","Density","Layers"},{VARI,PROF,DENS126,BASE}},
 {"GRIDS",{"X Axis","Y Axis","Mode","Morph"},{MX15,MX15+1,MX15+2,MX15+3}},
 {"Sections",{"Basses","Cellos","High Strings","Winds"},{MX15+4,MX15+5,MX15+6,MX15+7}},
 {"Playing",{"Swing","Syncopation","Triplets","Smoothing"},{MX15+8,MX15+9,MX15+10,MX15+11}}
};
static int menuIndex(void){return page==FX&&sub==7?10:!page&&sub?18:firstpage[page]+sub;}
static int control_number(int n){return menus[menuIndex()].ctrl[n];}
static void menu_press(u32 b){
 if(b&1024){sub=page==MAP15?(sub+1)%3:0;page=MAP15;tempo_page=poster=notice=0;redraw++;}
 for(int i=0;i<7;i++)if(b&(1u<<(i?i+1:8))){
   sub=(page==i)?(sub+1)%countpages[i]:0;page=i;tempo_page=i==SEL;notice=0;redraw++;
 }
 
}
static int bound(int n){
 switch(n){case HALL:case PLACE:case EXPOS:case EXDIR:case TWAVE:return 2;
 case LAYER:case VTGT:case TTGT:return 4;
 case PRE:return 90;case WIDTH:return 160;case CHANNEL:return 16;
 case EQ:return 1;case LO:case MID:case HI:return 12;
 case AA:case PA:case ATT:return 500;case AR:case PR:case VWAIT:return 1500;
 default:return 127;}
}
static void controls(int role,int d){
 if(!d)return;poster=0;redraw++;notice=0;
 if(role==0&&page){sub=((sub+d)%countpages[page]+countpages[page])%countpages[page];return;}
 if(role==0||role==6){gesture_select(orderM[((indexM(phrase)+d)%130+130)%130]);return;}
 if(role==1){family_move(d);return;}
 int n=control_number(role-2);if(phrase==130&&((page==EDIT&&sub)||(page==HOME&&sub&&n==VARI)))return;
 if(n==PZLEV){pizzLevel=clamp(pizzLevel+2*d,0,200);return;}if(n>=MM&&n<=MF){if(phrase!=130)motion(moMode+(n==MM?d:0),moSpeed+(n==MS?d:0),moDepth+(n==MD?d:0),moSmooth+(n==MF?d:0));return;}
 if(n>=MX15){int k=n-MX15;map15[k]=k==2?d>0:clamp(map15[k]+2*d,0,100);return;}
 if(n==CHOR){C[n]=d>0;return;}
 if(n<NC){
   if(n==VDEP||n==TDEP||n==VRATE){C[n]=clamp(C[n]+d,0,n==VRATE?80:100);return;}
   int min=n>=LO&&n<=HI?-12:0;
   int step=bound(n)>500?10:bound(n)>200?5:1;
   C[n]=clamp(C[n]+step*d,min,bound(n));return;
 }
 switch(n){
 case VARI:if(moMode){variation=moTarget;moMode=0;}variation=clamp(variation+d,0,3);break;case PROF:profile=((profile+d)%5+5)%5;break;case JAM:intensity=clamp(intensity+2*d,0,127);break;
 case DENS126:if(phrase!=130)rhythmTarget=clamp(rhythmTarget+d,-2,2);break;
 case EXTRA:extras=clamp(extras+2*d,0,127);break;
 case WET:wet=clamp(wet+2*d,0,127);break;
 case BASE:base=clamp(base+2*d,0,127);break;
 case TEMPO:bpm=clamp(bpm+d,40,220);break;
 case SYNC:set_sync(d>0);break;
 case STRIP:strip=clamp(strip+d,0,5);if(strip<4){part=strip;cursor=0;}break;
 case FADER:PART.level[strip]=clamp(PART.level[strip]+2*d,0,150);break;
 case SEND:PART.send[strip]=clamp(PART.send[strip]+2*d,0,150);break;
 case PANP:PART.balance[strip]=clamp(PART.balance[strip]+2*d,0,200);break;
 case GRID:PART.grid=clamp(PART.grid+d,0,7);rewind_tracks();break;
 case QUANT:PART.quant=clamp(PART.quant+d,0,7);if(!PART.quant&&queued_count)apply_keys();break;
 case PARTNO:part=clamp(part+d,0,3);cursor=0;break;
 case ROLE:{int v=clamp(PART.role[part]+d,0,5);if(v==part+2)v=clamp(v+(d>0?1:-1),0,5);if(v!=part+2)PART.role[part]=v;break;}
 case OCT:PART.oct[part]=clamp(PART.oct[part]+d,-1,1);break;
 case LEVELP:PART.level[part]=clamp(PART.level[part]+2*d,0,150);break;
 case STEP:cursor=clamp(cursor+d,0,(record(phrase)[2]+256*record(phrase)[3]-1)/record(phrase)[1]);break;
 case DEG:case GATE:case ART:change_event(role-2,d);
  for(int i=0;i<4;i++){track[i]=(const u8*)edited[i];remaining[i]=total[i];
    while(remaining[i]&&pattern_scale(rd(track[i])&1023)<position){track[i]+=4;remaining[i]--;}}
  break;
 }
}
