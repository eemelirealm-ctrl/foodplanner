import type { Recipe } from '../../domain/types'
import { ing } from './helpers'

// Stand-alone lunches, used when there are no dinner leftovers
// (e.g. the first Monday) or when a leftover lunch is swapped.
export const lunches: Recipe[] = [
  {
    id: 'l-tuna-bean-salad',
    type: 'lunch',
    name: { fi: 'Tonnikala-papusalaatti', en: 'Tuna and white bean salad' },
    minutes: 10,
    servings: 1,
    protein: 'fish',
    methods: ['no-cook'],
    ingredients: [
      ing('tuna-can', 150, 'g'),
      ing('white-beans', 120, 'g'),
      ing('cherry-tomato', 100, 'g'),
      ing('red-onion', 0.25, 'pcs'),
      ing('lettuce', 40, 'g'),
      ing('olive-oil', 1, 'tbsp'),
      ing('lemon', 0.25, 'pcs'),
    ],
    steps: {
      fi: ['Valuta tonnikala ja pavut.', 'Pilko tomaatit ja sipuli.', 'Sekoita kaikki salaatinlehtien kanssa, mausta öljyllä, sitruunalla, suolalla ja pippurilla.'],
      en: ['Drain the tuna and beans.', 'Chop tomatoes and onion.', 'Toss everything with the leaves and dress with oil, lemon, salt and pepper.'],
    },
  },
  {
    id: 'l-chicken-wrap',
    type: 'lunch',
    name: { fi: 'Kanatortilla', en: 'Chicken tortilla wrap' },
    minutes: 15,
    servings: 1,
    protein: 'chicken',
    methods: ['oven'],
    ingredients: [ing('chicken-strips', 125, 'g'), ing('tortilla', 1, 'pcs'), ing('lettuce', 25, 'g'), ing('bell-pepper', 0.5, 'pcs'), ing('sour-cream', 40, 'g'), ing('taco-spice', 1, 'tsp')],
    steps: {
      fi: ['Mausta kanasuikaleet tacomausteella ja kypsennä uunissa tai airfryerissä 200 °C noin 10 minuuttia.', 'Levitä smetana tortillalle.', 'Lisää salaatti, paprikasuikaleet ja kana, kääri rullaksi.'],
      en: ['Season the chicken with taco spice and cook in the oven or air fryer at 200 °C for about 10 minutes.', 'Spread sour cream on the tortilla.', 'Add leaves, pepper strips and chicken, then roll up.'],
    },
  },
  {
    id: 'l-cottage-egg-box',
    type: 'lunch',
    name: { fi: 'Proteiinilaatikko: muna, raejuusto ja kasvikset', en: 'Protein box: eggs, cottage cheese and veg' },
    minutes: 12,
    servings: 1,
    protein: 'egg',
    methods: ['stovetop'],
    ingredients: [ing('egg', 2, 'pcs'), ing('cottage-cheese', 150, 'g'), ing('cucumber', 0.33, 'pcs'), ing('carrot', 100, 'g'), ing('crispbread', 2, 'pcs')],
    steps: {
      fi: ['Keitä munat 8 minuuttia.', 'Pilko kurkku ja porkkana tikuiksi.', 'Pakkaa rasiaan raejuuston ja näkkileivän kanssa.'],
      en: ['Boil the eggs for 8 minutes.', 'Cut cucumber and carrot into sticks.', 'Pack with cottage cheese and crispbread.'],
    },
  },
  {
    id: 'l-lentil-soup-quick',
    link: { url: 'https://www.valio.fi/reseptit/linssikeitto/', label: 'Valio: Linssikeitto' },
    type: 'lunch',
    name: { fi: 'Nopea punalinssikeitto', en: 'Quick red lentil soup' },
    minutes: 25,
    servings: 1,
    protein: 'legume',
    methods: ['stovetop'],
    ingredients: [ing('red-lentils', 0.75, 'dl'), ing('carrot', 80, 'g'), ing('onion', 0.5, 'pcs'), ing('crushed-tomato', 100, 'g'), ing('stock-cube', 0.5, 'pcs'), ing('cumin', 0.5, 'tsp'), ing('greek-yogurt', 50, 'g')],
    steps: {
      fi: ['Pilko sipuli ja raasta porkkana kattilaan.', 'Lisää linssit, tomaattimurska, liemikuutio, kumina ja 4 dl vettä.', 'Keitä 15 minuuttia ja soseuta halutessasi.', 'Tarjoa jogurttinokareen kanssa.'],
      en: ['Chop onion and grate carrot into a pot.', 'Add lentils, tomatoes, stock cube, cumin and 4 dl water.', 'Simmer 15 minutes, blend if you like.', 'Serve with a dollop of yogurt.'],
    },
  },
]
