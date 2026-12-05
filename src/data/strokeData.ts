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
};
