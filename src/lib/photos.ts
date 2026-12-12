/**
 * Licensed photographs for the editorial storefront (Wikimedia Commons: vetted frames from the
 * design skill's library plus two live-search picks, each looked at before use). They set a mood
 * for a category, never show a specific product: products use <ProductArt />. Alt text is new.
 * Credits render on /credits from this list. Generated from the fetch tool's credits.json.
 */
export interface Photo {
  id: string;
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  credit: { by: string; licence: string; licenceUrl: string; page: string };
}

const img = (file: string) => `/assets/img/${file}`;

export const photos = {
  hero: {
    id: 'd88',
    src: img('photo-d88-960.jpg'),
    srcSet: `${img('photo-d88-500.jpg')} 500w, ${img('photo-d88-960.jpg')} 960w`,
    width: 960,
    height: 1318,
    alt: 'A cream ceramic table lamp on a glossy side table, low sun casting long shadows on a white wall',
    credit: {
      by: 'LoMit',
      licence: 'CC BY-SA 4.0',
      licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      page: 'https://commons.wikimedia.org/wiki/File:Lamp_with_a_lampshade_illuminated_by_sunlight.jpg',
    },
  },
  kitchen: {
    id: 'f71215125',
    src: img('photo-f71215125.jpg'),
    srcSet: `${img('photo-f71215125-500.jpg')} 500w, ${img('photo-f71215125-960.jpg')} 960w, ${img('photo-f71215125.jpg')} 1280w`,
    width: 1280,
    height: 857,
    alt: 'Glazed ceramic bowls in white, lime, yellow and sky blue beside a dimpled green glass',
    credit: {
      by: 'Chunchun',
      licence: 'CC0',
      licenceUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
      page: 'https://commons.wikimedia.org/wiki/File:%E6%9D%AF%E5%AD%90%E3%80%81%E7%A2%97baruku.jpg',
    },
  },
  clothing: {
    id: 'm61777177',
    src: img('photo-m61777177-960.jpg'),
    srcSet: `${img('photo-m61777177-500.jpg')} 500w, ${img('photo-m61777177-960.jpg')} 960w`,
    width: 960,
    height: 624,
    alt: 'Folded knit blankets in grey, lime and pale wool stacked on a wooden table',
    credit: {
      by: 'Kelly Sikkema',
      licence: 'CC0',
      licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      page: 'https://commons.wikimedia.org/wiki/File:Kelly_Sikkema_2016-03-09_(Unsplash).jpg',
    },
  },
  books: {
    id: 'c877',
    src: img('photo-c877.jpg'),
    srcSet: `${img('photo-c877-500.jpg')} 500w, ${img('photo-c877-960.jpg')} 960w, ${img('photo-c877.jpg')} 1280w`,
    width: 1280,
    height: 854,
    alt: 'Stacks of paperbacks and hardbacks seen from the page edges',
    credit: {
      by: 'Nenad Stojkovic',
      licence: 'CC BY 2.0',
      licenceUrl: 'https://creativecommons.org/licenses/by/2.0/',
      page: 'https://commons.wikimedia.org/wiki/File:Close-up_of_stacked_books._(51539890528).jpg',
    },
  },
  electronics: {
    id: 'f154823033',
    src: img('photo-f154823033.jpg'),
    srcSet: `${img('photo-f154823033-500.jpg')} 500w, ${img('photo-f154823033-960.jpg')} 960w, ${img('photo-f154823033.jpg')} 1280w`,
    width: 1280,
    height: 960,
    alt: 'A vinyl record turning on a portable record player, tonearm lowered',
    credit: {
      by: "The People's Internet",
      licence: 'CC0',
      licenceUrl: 'http://creativecommons.org/publicdomain/zero/1.0/deed.en',
      page: 'https://commons.wikimedia.org/wiki/File:Record_Player_33RPM.jpg',
    },
  },
  office: {
    id: 'd183',
    src: img('photo-d183.jpg'),
    srcSet: `${img('photo-d183-500.jpg')} 500w, ${img('photo-d183-960.jpg')} 960w, ${img('photo-d183.jpg')} 1280w`,
    width: 1280,
    height: 853,
    alt: 'An open blank notebook with a ribbon marker and a pencil on a wooden table',
    credit: {
      by: 'Jan Kahánek',
      licence: 'CC0',
      licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      page: 'https://commons.wikimedia.org/wiki/File:Tabel_day_1_(Unsplash).jpg',
    },
  },
  texture: {
    id: 'c823',
    src: img('photo-c823-960.jpg'),
    srcSet: `${img('photo-c823-500.jpg')} 500w, ${img('photo-c823-960.jpg')} 960w`,
    width: 960,
    height: 1379,
    alt: 'Sheets of pale grey-green card scattered at angles, soft shadows along their edges',
    credit: {
      by: 'Brandi Redd',
      licence: 'CC0',
      licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      page: 'https://commons.wikimedia.org/wiki/File:Scattered_white_paper_(Unsplash).jpg',
    },
  },
} satisfies Record<string, Photo>;

export const allPhotos: Photo[] = Object.values(photos);
