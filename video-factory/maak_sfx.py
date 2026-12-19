"""Maakt de zachte geluidjes zelf met ffmpeg (eigen materiaal, dus rechtenvrij). Eenmalig: python3 maak_sfx.py"""
import pathlib
import subprocess

UIT = pathlib.Path(__file__).parent / 'remotion' / 'public' / 'sfx'
UIT.mkdir(parents=True, exist_ok=True)

GELUID = {
    # zacht 'zwoesj' bij een nieuwe scène: gefilterde ruis met een korte aanzwel en uitsterf
    'overgang.wav': ['-f', 'lavfi', '-i', 'anoisesrc=d=0.45:c=pink:r=44100:a=0.5',
                     '-af', "highpass=f=300,lowpass=f=2400,afade=t=in:d=0.18,afade=t=out:st=0.2:d=0.25,volume=0.6"],
    # zacht 'ding' bij het goede antwoord: twee sinustonen die uitsterven
    'goed.wav': ['-f', 'lavfi', '-i',
                 "aevalsrc='0.35*sin(2*PI*880*t)*exp(-5*t)+0.25*sin(2*PI*1320*t)*exp(-6*t)':d=0.8:s=44100",
                 '-af', 'afade=t=in:d=0.01'],
}

for naam, args in GELUID.items():
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args, '-ac', '1', str(UIT / naam)], check=True)
    print('gemaakt', UIT / naam)
