import { Bank, Basketball, Cloud, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, Cpu, Leaf, MapPin, Moon, Palette, Sun, TrendUp, Warning, type Icon } from '@phosphor-icons/react';
import type { NewsCategory } from '../types/vibe';

export const categoryIcons: Record<NewsCategory, Icon> = {
  Calm: Leaf, Tense: Warning, Business: TrendUp, Tech: Cpu, Sports: Basketball, Culture: Palette, Civic: Bank, General: MapPin,
};

export function WeatherIcon({ code, day }: { code: number; day: boolean }) {
  const [I, color]: [Icon, string] =
    code === 1000 ? (day ? [Sun, '#ffd60a'] : [Moon, '#64d2ff'])
    : code === 1003 ? [day ? CloudSun : CloudMoon, '#ffd60a']
    : code === 1006 || code === 1009 ? [Cloud, '#d1d1d6']
    : [1030, 1135, 1147].includes(code) ? [CloudFog, '#d1d1d6']
    : code === 1087 || code >= 1273 ? [CloudLightning, '#ffd60a']
    : [1114, 1117].includes(code) || (code >= 1210 && code <= 1237) || (code >= 1255 && code <= 1264) ? [CloudSnow, '#fff']
    : [CloudRain, '#64d2ff'];
  return <I size={44} weight="fill" color={color} aria-hidden />;
}
