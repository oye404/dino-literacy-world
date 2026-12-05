// Offline bundled standard KaiTi stroke data from hanzi-writer-data
import mu from 'hanzi-writer-data/木.json';
import shui from 'hanzi-writer-data/水.json';
import lin from 'hanzi-writer-data/林.json';
import cao from 'hanzi-writer-data/草.json';
import hua from 'hanzi-writer-data/花.json';
import shan from 'hanzi-writer-data/山.json';
import shi from 'hanzi-writer-data/石.json';
import huo from 'hanzi-writer-data/火.json';
import ri from 'hanzi-writer-data/日.json';
import yue from 'hanzi-writer-data/月.json';
import yu from 'hanzi-writer-data/鱼.json';
import chong from 'hanzi-writer-data/虫.json';
import niao from 'hanzi-writer-data/鸟.json';
import da from 'hanzi-writer-data/大.json';
import xiao from 'hanzi-writer-data/小.json';
import yun from 'hanzi-writer-data/云.json';
import yuRain from 'hanzi-writer-data/雨.json';
import feng from 'hanzi-writer-data/风.json';
import tian from 'hanzi-writer-data/天.json';
import tu from 'hanzi-writer-data/土.json';
import hong from 'hanzi-writer-data/红.json';
import huang from 'hanzi-writer-data/黄.json';
import lan from 'hanzi-writer-data/蓝.json';
import shang from 'hanzi-writer-data/上.json';
import xia from 'hanzi-writer-data/下.json';
import ren from 'hanzi-writer-data/人.json';
import kou from 'hanzi-writer-data/口.json';
import shou from 'hanzi-writer-data/手.json';
import zu from 'hanzi-writer-data/足.json';
import lai from 'hanzi-writer-data/来.json';
import niu from 'hanzi-writer-data/牛.json';
import yang from 'hanzi-writer-data/羊.json';
import ma from 'hanzi-writer-data/马.json';
import duo from 'hanzi-writer-data/多.json';
import shao from 'hanzi-writer-data/少.json';

export interface HanziCharData {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
}

export const OFFLINE_STROKE_DATA: Record<string, HanziCharData> = {
  木: mu as HanziCharData,
  水: shui as HanziCharData,
  林: lin as HanziCharData,
  草: cao as HanziCharData,
  花: hua as HanziCharData,
  山: shan as HanziCharData,
  石: shi as HanziCharData,
  火: huo as HanziCharData,
  日: ri as HanziCharData,
  月: yue as HanziCharData,
  鱼: yu as HanziCharData,
  虫: chong as HanziCharData,
  鸟: niao as HanziCharData,
  大: da as HanziCharData,
  小: xiao as HanziCharData,
  云: yun as HanziCharData,
  雨: yuRain as HanziCharData,
  风: feng as HanziCharData,
  天: tian as HanziCharData,
  土: tu as HanziCharData,
  红: hong as HanziCharData,
  黄: huang as HanziCharData,
  蓝: lan as HanziCharData,
  上: shang as HanziCharData,
  下: xia as HanziCharData,
  人: ren as HanziCharData,
  口: kou as HanziCharData,
  手: shou as HanziCharData,
  足: zu as HanziCharData,
  来: lai as HanziCharData,
  牛: niu as HanziCharData,
  羊: yang as HanziCharData,
  马: ma as HanziCharData,
  多: duo as HanziCharData,
  少: shao as HanziCharData,
};
