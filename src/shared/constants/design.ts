/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {CameraMode, LanguageCode, TimeOfDay, WeatherKind} from '../types/game';

export const LOADING_TIPS: Record<LanguageCode, string[]> = {
  uz: [
    'Kamera burchagini C tugmasi bilan almashtiring: Tashqi, Salon, Kapot yoki Erkin.',
    'Qo‘l tormozi (Space) yordamida keng burilishlarda drift qilish mumkin.',
    'E tugmasi dvigatelni yoqadi yoki o‘chiradi, L — faralarni yoqadi.',
    'Mexanik uzatmada Q va E o‘rniga Shift/Ctrl yoki [ / ] tugmalaridan foydalaning.',
    'Toshkent markazi tumanidagi yoqilg‘i shoxobchasi xaritada oltin belgi bilan ko‘rsatilgan.',
  ],
  ru: [
    'Переключайте камеру клавишей C: Внешняя, Салон, Капот или Свободная.',
    'Ручник (Space) помогает входить в контролируемый занос.',
    'E запускает и глушит двигатель, L включает фары.',
    'В ручном режиме используйте [ и ] для переключения передач.',
    'Заправка в центре Ташкента отмечена на карте золотым маркером.',
  ],
  en: [
    'Press C to switch camera views: Chase, Far, Hood, Interior, or Free Orbit.',
    'Pull the handbrake (Space) to initiate smooth drifts around wide avenues.',
    'Press E to toggle the engine ignition and L for headlights.',
    'In manual transmission mode, use [ and ] to shift gears down or up.',
    'The Tashkent central service station is marked with gold on the mini-map.',
  ],
};

export const CAMERA_LABELS: Record<LanguageCode, Record<CameraMode, string>> = {
  uz: {
    chase: 'Orqa',
    far: 'Uzoq',
    hood: 'Kapot',
    salon: 'Salon',
    free: 'Erkin',
  },
  ru: {
    chase: 'Сзади',
    far: 'Дальняя',
    hood: 'Капот',
    salon: 'Салон',
    free: 'Свободная',
  },
  en: {
    chase: 'Chase',
    far: 'Far',
    hood: 'Hood',
    salon: 'Interior',
    free: 'Free',
  },
};

export const TIME_LABELS: Record<LanguageCode, Record<TimeOfDay, string>> = {
  uz: {morning: 'Tong', day: 'Kunduzi', evening: 'Shom', night: 'Tun'},
  ru: {morning: 'Утро', day: 'День', evening: 'Закат', night: 'Ночь'},
  en: {morning: 'Morning', day: 'Day', evening: 'Evening', night: 'Night'},
};

export const WEATHER_LABELS: Record<LanguageCode, Record<WeatherKind, string>> = {
  uz: {clear: 'Quyoshli', cloudy: 'Bulutli', rain: 'Yomg‘ir', snow: 'Qor', fog: 'Tuman'},
  ru: {clear: 'Ясно', cloudy: 'Облачно', rain: 'Дождь', snow: 'Снег', fog: 'Туман'},
  en: {clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow', fog: 'Fog'},
};

export const UI_COPY: Record<
  LanguageCode,
  {
    continueDrive: string;
    startFreeDrive: string;
    groupPlay: string;
    groupProperty: string;
    groupProfile: string;
    freeDrive: string;
    taxiJobs: string;
    races: string;
    garage: string;
    carMarket: string;
    realEstate: string;
    business: string;
    profile: string;
    bank: string;
    settings: string;
    pauseMenu: string;
    controlsHint: string;
    currentTaskTitle: string;
    currentTaskDesc: string;
    loadingTitle: string;
    rotateTitle: string;
    rotateDesc: string;
    upcomingTitle: string;
    upcomingSubtitle: string;
    close: string;
    phaseLabel: string;
    resetCar: string;
    engineOn: string;
    engineOff: string;
    lightsOn: string;
    horn: string;
    camera: string;
    transmissionAuto: string;
    transmissionManual: string;
    fuel: string;
    nitro: string;
    damage: string;
    kmh: string;
    uzs: string;
    gas: string;
    brake: string;
    handbrake: string;
    soundOn: string;
    soundOff: string;
  }
> = {
  uz: {
    continueDrive: 'Davom ettirish',
    startFreeDrive: 'Haydashni boshlash',
    groupPlay: 'O‘ynash',
    groupProperty: 'Mulk',
    groupProfile: 'Profil',
    freeDrive: 'Erkin sayr',
    taxiJobs: 'Taksi buyurtmalari',
    races: 'Poygalar',
    garage: 'Garaj',
    carMarket: 'Avtobozor',
    realEstate: 'Uy va mulk',
    business: 'Biznes',
    profile: 'Profil',
    bank: 'Bank',
    settings: 'Sozlamalar',
    pauseMenu: 'Menyu',
    controlsHint: 'WASD — haydash · Space — qo‘l tormozi · N — nitro · C — kamera · L — fara · E — dvigatel · R — qayta qo‘yish',
    currentTaskTitle: 'Toshkent sinov sayri',
    currentTaskDesc: 'Amir Temur shoh ko‘chasi bo‘ylab aylaning va 5 ta kamerani sinab ko‘ring.',
    loadingTitle: 'Yuklanmoqda',
    rotateTitle: 'Qurilmani gorizontal holatga buring',
    rotateDesc: 'Qulay boshqaruv uchun O‘zbekiston Drive landscape rejimida ishlaydi.',
    upcomingTitle: 'Keyingi bosqichda ochiladi',
    upcomingSubtitle: 'Hozir 1- va 2-bosqich ishlamoqda: dizayn tizimi, Toshkent markazi, Zarafshon S4, fizika va kameralar.',
    close: 'Yopish',
    phaseLabel: 'Bosqich',
    resetCar: 'Tiklash',
    engineOn: 'Dvigatel yoqiq',
    engineOff: 'Dvigatel o‘chiq',
    lightsOn: 'Faralar',
    horn: 'Signal',
    camera: 'Kamera',
    transmissionAuto: 'AVT',
    transmissionManual: 'MEX',
    fuel: 'Yoqilg‘i',
    nitro: 'Nitro',
    damage: 'Holat',
    kmh: 'km/soat',
    uzs: 'so‘m',
    gas: 'Gaz',
    brake: 'Tormoz',
    handbrake: 'Qo‘l torm.',
    soundOn: 'Ovoz yoqiq',
    soundOff: 'Ovoz o‘chiq',
  },
  ru: {
    continueDrive: 'Продолжить',
    startFreeDrive: 'Начать поездку',
    groupPlay: 'Играть',
    groupProperty: 'Имущество',
    groupProfile: 'Профиль',
    freeDrive: 'Свободная езда',
    taxiJobs: 'Такси заказы',
    races: 'Гонки',
    garage: 'Гараж',
    carMarket: 'Авторынок',
    realEstate: 'Недвижимость',
    business: 'Бизнес',
    profile: 'Профиль',
    bank: 'Банк',
    settings: 'Настройки',
    pauseMenu: 'Меню',
    controlsHint: 'WASD — езда · Space — ручник · N — нитро · C — камера · L — фары · E — двигатель · R — сброс',
    currentTaskTitle: 'Прогулка по Ташкенту',
    currentTaskDesc: 'Проедьте по проспекту Амира Темура и проверьте 5 режимов камеры.',
    loadingTitle: 'Загрузка',
    rotateTitle: 'Поверните устройство горизонтально',
    rotateDesc: 'Для удобного управления игра работает в альбомном режиме.',
    upcomingTitle: 'Откроется на следующем этапе',
    upcomingSubtitle: 'Сейчас работают этапы 1 и 2: дизайн-система, центр Ташкента, Zarafshon S4, физика и камеры.',
    close: 'Закрыть',
    phaseLabel: 'Этап',
    resetCar: 'Сброс',
    engineOn: 'Двигатель вкл',
    engineOff: 'Двигатель выкл',
    lightsOn: 'Фары',
    horn: 'Сигнал',
    camera: 'Камера',
    transmissionAuto: 'АВТ',
    transmissionManual: 'МЕХ',
    fuel: 'Топливо',
    nitro: 'Нитро',
    damage: 'Состояние',
    kmh: 'км/ч',
    uzs: 'сум',
    gas: 'Газ',
    brake: 'Тормоз',
    handbrake: 'Ручник',
    soundOn: 'Звук вкл',
    soundOff: 'Звук выкл',
  },
  en: {
    continueDrive: 'Continue',
    startFreeDrive: 'Start Driving',
    groupPlay: 'Play',
    groupProperty: 'Assets',
    groupProfile: 'Profile',
    freeDrive: 'Free Drive',
    taxiJobs: 'Taxi Dispatch',
    races: 'Races',
    garage: 'Garage',
    carMarket: 'Car Market',
    realEstate: 'Real Estate',
    business: 'Business',
    profile: 'Profile',
    bank: 'Bank',
    settings: 'Settings',
    pauseMenu: 'Menu',
    controlsHint: 'WASD — drive · Space — handbrake · N — nitro · C — camera · L — lights · E — engine · R — reset',
    currentTaskTitle: 'Tashkent Test Drive',
    currentTaskDesc: 'Cruise along Amir Temur Avenue and try all 5 camera angles.',
    loadingTitle: 'Loading',
    rotateTitle: 'Rotate your device to landscape',
    rotateDesc: 'O‘zbekiston Drive controls are designed for horizontal play.',
    upcomingTitle: 'Available in a later phase',
    upcomingSubtitle: 'Phases 1 & 2 are live now: design system, Tashkent district, Zarafshon S4, physics, and cameras.',
    close: 'Close',
    phaseLabel: 'Phase',
    resetCar: 'Reset',
    engineOn: 'Engine On',
    engineOff: 'Engine Off',
    lightsOn: 'Lights',
    horn: 'Horn',
    camera: 'Camera',
    transmissionAuto: 'AUTO',
    transmissionManual: 'MAN',
    fuel: 'Fuel',
    nitro: 'Nitro',
    damage: 'Condition',
    kmh: 'km/h',
    uzs: 'UZS',
    gas: 'Gas',
    brake: 'Brake',
    handbrake: 'Park',
    soundOn: 'Audio On',
    soundOff: 'Audio Off',
  },
};
