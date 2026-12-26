// SPDX-License-Identifier: GPL-3.0-only
#include "fm1_time.h"
#include "fm1_sys.h"
#include "fm1_time.h"
#include "fm1_irq.h"
#include "fm1_timer.h"
#include "fm1_input.h"
#include "fm1_adc.h"
#include "fm1_audio.h"
#include "src/bootguard.h"
#define RING_PUBLISH() __asm__ volatile("csync" ::: "memory")
#define FELUCCA_OTA 1
#define FELUCCA_ID "FM-1_947211"
#define FELUCCA_UAC 1
#define FELUCCA_UAC_48K 0
#define HALF_FRAMES 256u
#include "src/usb.c"
#include "src/midi_uart.c"
#include "fm1_cpu1.h"
#define GESTURE_DUAL 1
#include "live.c"
#include "fm1_lcd_hw.h"
#include "src/lcd.c"
#include "view.h"
extern u32 _rt_start[],_rt_load[],_rt_end[];
static bootguard_t boot __attribute__((section(".noinit")));
static void fm1_fault(const fm1_crash_t *c){(void)c;fm1_reboot();for(;;){}}

extern void isr_alnk0(void),isr_timer5(void);
static s32 dma[1024] __attribute__((aligned(16)));
static s16 scratch[512] __attribute__((aligned(64)));
static volatile u32 blocks_done,ms;
#define FL_RANGE_OK(o,n) (FL_IN(o,n,FL_OTA_LO,FL_OTA_HI)||FL_IN(o,n,0x8c000u,0x92000u)||FL_IN(o,n,0xde000u,0xe0000u))
#include "fm1_flash.h"
static int nvread(u32 a,u8 *b,u32 n){return FL_FAR(fl_read_ram)(a,b,n);}
static int nverase(u32 a){u32 us;return FL_FAR(fl_erase4k_ram)(a,&us);}
static int nvwrite(u32 a,const u8 *b,u32 n){u32 us;return FL_FAR(fl_prog_ram)(a,b,n,&us);}
#include "save.h"
static int storage_ok;
#include "src/ota.c"
#include "preview_usb.h"
#define fm1_ms ms
static int recovery_active,flash_ok;
#include "src/recovery.c"
static u32 ota_now_ms(void){return ms;}
static void ota_idle(void){fm1_wdt_feed();if(recovery_active)recovery_poll();}
static int ota_erase(u32 a){
 u32 us;if(!recovery_active||!flash_ok||!FL_IN(a,4096,FL_OTA_LO,FL_OTA_HI)||(a&4095))return -1;
 return FL_FAR(fl_erase4k_ram)(a,&us);
}
static int ota_prog(u32 a,const void *data,u32 n){
 if(!recovery_active||!flash_ok||!FL_IN(a,n,FL_OTA_LO,FL_OTA_HI))return -1;
 const u8 *p=data;
 while(n){u32 us,k=256-(a&255);if(k>n)k=n;
 if(FL_FAR(fl_prog_ram)(a,p,k,&us))return -1;
 p+=k;a+=k;n-=k;}return 0;
}
static int ota_fread(u32 a,void *b,u32 n){
 if(!FL_IN(a,n,FL_OTA_LO,FL_OTA_HI))return -1;return FL_FAR(fl_read_ram)(a,b,n);
}
static void ota_show(u32 step,int code){(void)step;(void)code;}
static void ota_commit(const u8 *parm){
 bootguard_clear(&boot);usb_detach();fm1_delay_ms(30);fm1_enter_update(parm);
}
static volatile int knob=0;
static volatile unsigned pw,pr;
static struct {int role,value;} events[64];
static void submit(int role,int value){
 if(!value||pw-pr>=64)return;
 events[pw&63].role=role;events[pw&63].value=value;RING_PUBLISH();pw++;
}
void fm1_timer5_irq(void){
 static unsigned sub;
 fm1_timer5_ack();fm1_input_tick();
 if(++sub%5==0){usb_poll();uart_midi_poll();}
 if(sub==10){sub=0;ms++;}
}
void fm1_alnk0_irq(void){
 unsigned pending=fm1_audio_pending();fm1_audio_ack_aux(pending);
 if(!(pending&FM1_AUDIO_HALF))return;
 unsigned t=fm1_ticks(),half=fm1_audio_free_half();
 if(midi_in_lost){mi_r=mi_w;midi_in_lost=0;all_off();}
 padTime=ms;unsigned until=mi_w;RING_PUBLISH();
 while(mi_r!=until){u32 packet=midi_in_q[mi_r%MQ];RING_PUBLISH();mi_r++;receive(packet,ms*1000u);}
 u32 notes=fm1_in.notes;
 static u32 prev;
 if(notes!=prev){prev=notes;setPhysical(notes);}
 while(pr!=pw){RING_PUBLISH();int role=events[pr&63].role,x=events[pr&63].value;pr++;
   if(role==7)buttons(x);else controls(role,x);}
 static int lastSave;
 int down=(fm1_in.buttons&512u)!=0;
 if(down!=lastSave){saveEdge(down,ms);lastSave=down;}
 saveProgress(ms);padsScan(fm1_in.buttons&3u,ms);
 uac_render_start();
 master=knob;block(scratch,256);
 for(int i=0;i<512;i++)dma[half*512+i]=(s32)scratch[i]*128;
 if(uac.feed)uac_tap(scratch,HALF_FRAMES);
 fm1_audio_ack_half();blocks_done++;
 unsigned elapsed=fm1_ticks()-t;if(elapsed>peak_ticks)peak_ticks=elapsed;
 if(half!=fm1_audio_free_half()||elapsed>139319u)late++;
}
extern u32 _bss_start[],_bss_end[],_pool_start[],_pool_end[],_data_load[],_data_start[],_data_end[];
void fm1_cstart(void){
 fm1_cpu1_halt();fm1_time_init();fm1_supplies_stock();fm1_reset_reason();
 u32 rst=fm1_boot.p3_rst;
 fm1_wdt_arm(0x0D);
 if((rst&1)&&!(rst&0x44))bootguard_clear(&boot);
 int mode=bootguard_begin(&boot);if(mode==BOOT_ROM)fm1_enter_uboot();
 fm1_irq_init();
 for(u32 *d=_bss_start;d<_bss_end;d++)*d=0;
 for(u32 *d=_pool_start;d<_pool_end;d++)*d=0;
 for(u32 *d=_data_start,*s=_data_load;d<_data_end;d++)*d=*s++;
 for(u32 *d=_rt_start,*s=_rt_load;d<_rt_end;d++)*d=*s++;
 __asm__ volatile("csync" ::: "memory");
 fm1_mailbox_clear();
 int manual=recovery_key();
 if(mode==BOOT_RECOVERY||manual)recovery_main();
 fl_plain_window_init();if(!boot20()||!gesture_init())recovery_main();
 storage_ok=FL_JEDEC_OK(FL_FAR(fl_jedec_ram)());if(storage_ok)restore();
 lcd_init();draw(1);fm1_wdt_feed();
 fm1_adc_init();fm1_wdt_feed();
 if(fm1_cpu1_start()==0)dualReady=1;fm1_wdt_feed();
 fm1_audio_init(dma,512,isr_alnk0,3);usb_start();uart_midi_init();
 fm1_timer5_start(isr_timer5,4);fm1_irq_enable_all();
 u32 last=0,seen=0,lastdraw=0,shown=0;int smooth=0,ready=0;
 for(;;){
   if(seen!=blocks_done){seen=blocks_done;fm1_wdt_feed();}
   if(!ready&&blocks_done>512){bootguard_clear(&boot);ready=1;}
   if(usb.uboot_req){fm1_irq_off();fm1_audio_stop();if(dualReady){fm1_cpu1_hold();dualReady=0;}fm1_enter_uboot();}
   usb_retry(ms);if(sx_ready&&!pvService())ota_service();
   if(usb.ota_req){
      usb.ota_req=0;
      // Preserve the enumerated USB link. Hand polling to the recovery loop
      // before touching the flash. No timer or DMA can interrupt RAM code.
      updateDisplay=1;draw(0);lcd_sync();
      fm1_irq_off();fm1_audio_stop();if(dualReady){fm1_cpu1_hold();dualReady=0;}
      recovery_active=1;recovery_fraction=0;
      recovery_last=recovery_usb_last=fm1_ticks();
      fm1_wdt_feed();
      flash_ok=FL_JEDEC_OK(FL_FAR(fl_jedec_ram)());
      if(flash_ok)ota_session();
      // Only a failed or rejected transfer returns. No new image committed.
      usb_detach();fm1_delay_ms(30);bootguard_clear(&boot);fm1_reboot();
      for(;;){}
   }
   if(ms-last<4)continue;last=ms;
   int a=fm1_adc_read(FM1_ADC_MASTER);
   if(a>=0){smooth+=(16*a-smooth)/8;int x=smooth/16;knob=(x*x)>>13;}
   submit(7,fm1_input_edges(0)&~515u);
   for(int i=0;i<7;i++)submit(i,fm1_enc_take(i));
   for(int i=0;i<7;i++)fm1_led_key(i?i+1:8,!poster&&page==i);for(int k=10;k<=13;k++)fm1_led_key(k,k==10?!poster&&page==MAP15:poster==k);
   fm1_led_key(0,octLevel<0);fm1_led_key(1,octLevel>0);fm1_led_key(9,request||saveHeld||notice==1||notice==9);
   if(pvOn&&request){request=0;notice=3;redraw++;}
   if(request&&!nk&&!fm1_in.notes){
    lcd_sync();fm1_irq_off();unsigned op=request;if(!op){fm1_irq_on();continue;}request=0;
    int busy=nk||fm1_in.notes||mi_r!=mi_w;
    for(int k=0;k<N;k++)if(voices[k].active)busy=1;
    if(busy){request=op;notice=op==2?8:2;}
    else if(!storage_ok)notice=3;
    else{
      for(unsigned j=0;j<1024;j++)dma[j]=0;
      fm1_wdt_feed();notice=op==2?resetSelected():commit();fm1_wdt_feed();
    }
    if(!busy)redraw++;fm1_irq_on();
   }
   if(ms>1100&&!page&&!sub&&!poster&&!updateDisplay&&shown==redraw&&shownBeat15!=beat15()&&ms-lastdraw>=32){
     lastdraw=ms;onlyBeat15=1;draw(0);onlyBeat15=0;
   }else if(ms>1100&&ms-lastdraw>=85&&(shown!=redraw||(page==GLO&&sub&&ms-lastdraw>=750))){
     shown=redraw;lastdraw=ms;draw(0);
   }
 }
}

void *memset(void *dst,int c,unsigned n){
 volatile unsigned char *p=dst;
 while(n--)*p++=(unsigned char)c;
 return dst;
}
