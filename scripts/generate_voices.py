#!/usr/bin/env python3
"""
Batch-generate warm, natural, slow-paced Chinese voiceover MP3s using Microsoft Edge Neural TTS.
Uses zh-CN-XiaoyiNeural (warm, friendly, lively child-oriented Chinese female voice)
with -14% speech rate and natural pauses between characters, words, and sentences.
"""

import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "audio" / "voice"

VOICE = "zh-CN-XiaoyiNeural"
RATE = "-14%"
PITCH = "+2Hz"

VOICE_ITEMS: dict[str, str] = {
    # System prompts
    "map_welcome": "欢迎来到恐龙识字岛！点一点发亮的地图地标，开始探险吧！",
    "map_locked": "先把前面的小岛探险完成，这里就会解锁啦！",
    "find_wrong_1": "没关系呀，我们再听一次，仔细看看字形哦！",
    "find_wrong_2": "差点就对啦！再看一看、再听一次吧！",
    "write_intro": "伸出小手指，跟着亮亮的小圆点，按笔顺描一描吧！",
    "write_wrong_stroke": "顺着亮亮的提示线慢慢画，你一定可以的！",
    "write_complete": "写得太漂亮了！你学会这个字啦！",
    "chest_ready": "哇！五个字都学完啦！快点一点闪闪发光的宝箱吧！",
    "chest_locked": "把这里的五个字都学完，就能打开神秘宝箱啦！",
    "chest_all_collected": "哇塞！太了不起了！你已经集齐了恐龙岛的全部恐龙图鉴！",
    "review_intro": "欢迎来到独立认字挑战！听一听声音，选出正确的汉字吧！",
    "review_complete": "太棒了！你不用提示就全部认出来啦！快去打开神秘宝箱吧！",

    # Eye-care rest reminders
    "eye_care_rest": "小宝贝，你已经玩了一会儿啦！小恐龙也想眯着眼睛休息一下，我们一起看看窗外远处，让眼睛放松一会儿吧！",
    "eye_care_stretch": "跟着小恐龙一起眨眨眼睛，看看远处绿绿的大树吧！",
    "eye_care_resume": "眼睛休息好啦！小恐龙充满电，我们继续去恐龙岛探险吧！",

    # Regions
    "region_forest_intro": "欢迎来到青翠木桥谷！点一块木字牌，一起帮小恐龙修木桥吧！",
    "region_volcano_intro": "欢迎来到赤岩火山崖！这里有高山、石头和暖暖的篝火，选一个字开始探索吧！",
    "region_bay_intro": "欢迎来到月牙恐龙湾！听，海浪在唱歌，点一块字牌去认识海边的新朋友吧！",

    # Stroke names
    "stroke_横": "横",
    "stroke_竖": "竖",
    "stroke_撇": "撇",
    "stroke_捺": "捺",
    "stroke_点": "点",
    "stroke_提": "提",
    "stroke_竖钩": "竖钩",
    "stroke_横撇": "横撇",
    "stroke_横折": "横折",
    "stroke_横折钩": "横折钩",
    "stroke_竖折": "竖折",
    "stroke_竖弯钩": "竖弯钩",
    "stroke_竖折折钩": "竖折折钩",

    # Dinosaurs
    "dino_triceratops": "哇！你抽到了普通恐龙，三角龙！它头上有三只小角，最爱吃青翠的嫩叶。",
    "dino_parasaurolophus": "太棒了！你抽到了普通恐龙，副栉龙！它头顶的冠饰像小号，会唱歌哦。",
    "dino_stegosaurus": "好厉害！你抽到了稀有恐龙，剑龙！它背上有漂亮的骨板，最喜欢晒太阳。",
    "dino_pterosaur": "哇哦！你抽到了史诗恐龙，风神翼龙！它能展开宽宽的翅膀在蓝天翱翔。",
    "dino_trex": "太了不起了！你抽到了传说恐龙，霸王龙！它是恐龙岛上最威风的大明星！",
    "dino_mosasaurus": "不可思议！你抽到了隐藏款，黄金沧龙！它是月牙海湾闪闪发光的神秘守护者！",
}

CHAR_SCRIPTS = {
    "mu": (
        "木",
        "点一点树叶和树根，看看大树里藏着什么字！",
        "哇！树干、树枝和树根，合起来就是，木字！",
        "木。……木头，木桥。……大树有树枝和树根，木头可以修木桥。",
        "请找一找，木头的，木。",
        "太棒了！木板装上去了，小三角龙高兴地走过了木桥！",
    ),
    "shui": (
        "水",
        "点一点木闸门，放开清清的溪水吧！",
        "哗啦啦！溪水转动水车，小恐龙喝到水啦，这就是，水字！",
        "水。……溪水，喝水。……清清的溪水流进石塘，小恐龙来喝水啦。",
        "请找一找，溪水的，水。",
        "答对啦！清清的水流进池塘，小恐龙开心极了！",
    ),
    "lin": (
        "林",
        "点一点泥土，种下两棵并排的小树吧！",
        "两个木字排排站，变成了一片树林，这就是，林字！",
        "林。……树林，森林。……两棵大树手拉手，变成一片小树林。",
        "请找一找，树林的，林。",
        "真厉害！小树林长得更茂盛啦！",
    ),
    "cao": (
        "草",
        "点一点水壶给小土堆浇水，看看会长出什么！",
        "哇！嫩绿的小草冒出来啦，梁龙最爱吃嫩草！",
        "草。……小草，草地。……春风轻轻吹，绿油油的小草钻出土来。",
        "请找一找，小草的，草。",
        "找对啦！梁龙低头吃到了甜甜的青草！",
    ),
    "hua": (
        "花",
        "轻轻点一点花苞，帮它绽放吧！",
        "好美呀！花朵盛开了，蝴蝶都飞来玩啦！",
        "花。……花朵，开花。……小花苞慢慢张开，变成一朵香香的花。",
        "请找一找，花朵的，花。",
        "答对啦！五颜六色的花朵开满山谷！",
    ),
    "shan": (
        "山",
        "拨开飘浮的白云，看看云后面藏着什么！",
        "中间高，两边低，三座山峰连在一起就是，山字！",
        "山。……高山，山峰。……三座山峰连在一起，高高耸立在蓝天下。",
        "请找一找，高山的，山。",
        "太棒了！翼龙展翅飞过了高高的山峰！",
    ),
    "shi": (
        "石",
        "点一点山崖下的岩石，敲开看看里面有什么！",
        "山崖下面压着圆圆的石头，这就是，石字！",
        "石。……石头，岩石。……山崖下面有圆圆的大石头，可以铺石阶。",
        "请找一找，石头的，石。",
        "真棒！结实的石头铺成了漂亮的石阶！",
    ),
    "huo": (
        "火",
        "点一点木柴堆，点燃暖呼呼的篝火吧！",
        "噼里啪啦！跳动的火苗和火星，就像一个，火字！",
        "火。……火山，篝火。……红红的火苗往上跳，像一朵温暖的小花。",
        "请找一找，火山的，火。",
        "好暖和呀！山谷里的石灯被火光照亮了！",
    ),
    "ri": (
        "日",
        "点一点清晨的云雾，叫醒太阳公公吧！",
        "圆圆的太阳中间有一道光，古代人就写成，日字！",
        "日。……太阳，日出。……圆圆的太阳升起来，照得大地暖洋洋。",
        "请找一找，太阳的，日。",
        "太阳出来啦！红岩山谷闪闪发光！",
    ),
    "yue": (
        "月",
        "点一点夜空里的星星云，请出弯弯的月亮吧！",
        "弯弯的月牙挂在天空，这就是，月字！",
        "月。……月亮，弯月。……弯弯的月亮像小船，挂在闪闪的夜空中。",
        "请找一找，月亮的，月。",
        "答对啦！萤火虫伴着月光跳起舞来！",
    ),
    "yu": (
        "鱼",
        "拨开摇曳的海草，找一找藏在海湾里的朋友！",
        "尖尖的鱼头、田字鱼身和尾巴，这就是，鱼字！",
        "鱼。……小鱼，鱼儿。……小鱼摇着尾巴，在清澈的海湾里游来游去。",
        "请找一找，小鱼的，鱼。",
        "太棒了！小鱼跃出水面，沧龙也来打招呼啦！",
    ),
    "chong": (
        "虫",
        "点一点沙滩上的大树叶，看看下面藏着谁！",
        "圆圆的小脑袋和扭动的身子，这就是，虫字！",
        "虫。……小虫，甲虫。……可爱的小甲虫爬过沙滩，去找甜果子。",
        "请找一找，小虫的，虫。",
        "找对啦！小甲虫开心地爬上了椰子树！",
    ),
    "niao": (
        "鸟",
        "轻轻点一点树梢的鸟窝，叫醒小鸟吧！",
        "尖尖的鸟嘴、亮亮的眼睛和羽毛，这就是，鸟字！",
        "鸟。……小鸟，飞鸟。……小鸟拍拍小翅膀，飞到海湾上空唱起歌。",
        "请找一找，小鸟的，鸟。",
        "真厉害！小鸟扑棱棱飞过月牙海湾！",
    ),
    "da": (
        "大",
        "点一点甜甜的果子喂给小恐龙，看它变化吧！",
        "张开手臂和双腿，站得高高大大，这就是，大字！",
        "大。……高大，大大。……张开双臂迈开腿，大恐龙又高又大。",
        "请找一找，高大的，大。",
        "答对啦！大恐龙变得威风凛凛！",
    ),
    "xiao": (
        "小",
        "轻轻敲一敲恐龙蛋，看看谁要出来啦！",
        "哇！一只小小、软萌的小恐龙破壳啦，这就是，小字！",
        "小。……小小，小恐龙。……蛋壳轻轻裂开，钻出一只小小的新恐龙。",
        "请找一找，小小的，小。",
        "太棒了！小恐龙跟着大恐龙一起在海边玩耍！",
    ),
}

for cid, (ch, play_hint, play_done, look, find_q, find_ok) in CHAR_SCRIPTS.items():
    VOICE_ITEMS[f"char_{cid}_single"] = ch
    VOICE_ITEMS[f"char_{cid}_play_hint"] = play_hint
    VOICE_ITEMS[f"char_{cid}_play_done"] = play_done
    VOICE_ITEMS[f"char_{cid}_look"] = look
    VOICE_ITEMS[f"char_{cid}_find_q"] = find_q
    VOICE_ITEMS[f"char_{cid}_find_ok"] = find_ok


async def synthesize_one(sem: asyncio.Semaphore, key: str, text: str):
    out_path = OUT_DIR / f"{key}.mp3"
    if out_path.exists() and out_path.stat().st_size > 1000:
        return key, "cached"
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice=VOICE, rate=RATE, pitch=PITCH)
                await comm.save(str(out_path))
                return key, "ok"
            except Exception as e:
                if attempt == 2:
                    return key, f"err:{e}"
                await asyncio.sleep(1.0)


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(6)
    tasks = [synthesize_one(sem, k, t) for k, t in VOICE_ITEMS.items()]
    results = await asyncio.gather(*tasks)
    ok_count = sum(1 for _, s in results if s in ("ok", "cached"))
    errs = [(k, s) for k, s in results if s not in ("ok", "cached")]
    print(f"Voice generation complete: {ok_count}/{len(VOICE_ITEMS)} succeeded.")
    if errs:
        print("Errors:", errs)
    # Write manifest for debugging
    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(sorted(VOICE_ITEMS.keys()), ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    asyncio.run(main())
