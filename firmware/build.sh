set -eu
mkdir -p /tmp/lab
cd /tmp/lab
echo START_LAB
tar xJf /mnt/share/tc.tar.xz
TC=$(echo /tmp/lab/jieli-linux-*)
cp -r /mnt/share/{*.h,engine.c,live.c,main.c,crt0.S,hal,src,app.ld} .
cc(){ "$TC/pi32v2/bin/clang" -target pi32v2 "$@"; }
for f in crt0.S hal/fm1_vec.S hal/fm1_isr.S hal/fm1_cpu1.S; do cc -c "$f"; done
for n in 14; do
echo VARIANT$n
cc -DLAB_N=$n -Os -ffunction-sections -fno-builtin -Wall -Wno-unused-function -Ihal -c main.c -o main.o
"$TC/pi32v2/bin/ld" -T app.ld -e _start crt0.o fm1_vec.o fm1_isr.o fm1_cpu1.o main.o -o gesture.elf
"$TC/common/bin/objdump" -h gesture.elf
"$TC/common/bin/objdump" -t gesture.elf | grep -E 'gesture_|fm1_cstart|fm1_alnk0_irq|fm1_timer5_irq|_start$|delays|voices|sustain|peak_ticks|prefs|stripe|delays|commit|late$'
"$TC/common/bin/objdump" -d -j .ram_text gesture.elf | grep -E '[[:space:]]call[[:space:]]' || true
echo ELF_BEGIN
base64 gesture.elf
echo ELF_END
sha256sum gesture.elf
done
