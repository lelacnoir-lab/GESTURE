// F0 7D 47 53 12 op session seqL seqH [payload] crcL crcM crcH F7.
// CRC-16/CCITT-FALSE per packet and over metadata + complete score.
static unsigned pvCRC(unsigned c,const u8 *p,int n){
 while(n--){c^=(unsigned)*p++<<8;for(int j=0;j<8;j++)c=((c<<1)^((c&32768)?0x1021:0))&65535;}
 return c;
}
static unsigned pvCheck(const u8 *p){return pv14(p)+16384u*p[2];}

