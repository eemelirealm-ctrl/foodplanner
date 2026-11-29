import type { Recipe } from '../../domain/types'
import { ing } from './helpers'

const quick = (r: Omit<Recipe, 'type' | 'servings' | 'methods'> & { methods?: string[] }): Recipe => ({
  type: 'snack',
  servings: 1,
  methods: ['no-cook'],
  ...r,
})

export const snacks: Recipe[] = [
  quick({
    id: 's-quark-berries',
    name: { fi: 'Rahka ja marjat', en: 'Quark with berries' },
    minutes: 2,
    protein: 'dairy',
    ingredients: [ing('protein-quark', 125, 'g'), ing('frozen-berries', 75, 'g')],
    steps: { fi: ['Sekoita rahka ja marjat.'], en: ['Mix the quark and berries.'] },
  }),
  quick({
    id: 's-apple-peanut',
    name: { fi: 'Omena ja maapähkinävoi', en: 'Apple with peanut butter' },
    minutes: 2,
    protein: 'mixed',
    ingredients: [ing('apple', 1, 'pcs'), ing('peanut-butter', 1, 'tbsp')],
    steps: { fi: ['Lohko omena ja dippaa maapähkinävoihin.'], en: ['Slice the apple and dip in peanut butter.'] },
  }),
  quick({
    id: 's-cottage-crispbread',
    name: { fi: 'Näkkileipä ja raejuusto', en: 'Crispbread with cottage cheese' },
    minutes: 2,
    protein: 'dairy',
    ingredients: [ing('crispbread', 2, 'pcs'), ing('cottage-cheese', 100, 'g'), ing('cucumber', 0.2, 'pcs')],
    steps: { fi: ['Levitä raejuusto näkkileiville ja lisää kurkkuviipaleet.'], en: ['Top crispbread with cottage cheese and cucumber.'] },
  }),
  quick({
    id: 's-boiled-eggs',
    name: { fi: 'Keitetyt munat', en: 'Boiled eggs' },
    minutes: 10,
    protein: 'egg',
    methods: ['stovetop'],
    ingredients: [ing('egg', 2, 'pcs')],
    steps: { fi: ['Keitä munia 8 minuuttia, jäähdytä ja kuori.'], en: ['Boil for 8 minutes, cool and peel.'] },
  }),
  quick({
    id: 's-nuts-fruit',
    name: { fi: 'Pähkinät ja banaani', en: 'Nuts and a banana' },
    minutes: 1,
    protein: 'mixed',
    ingredients: [ing('almonds', 25, 'g'), ing('banana', 1, 'pcs')],
    steps: { fi: ['Nauti sellaisenaan.'], en: ['Enjoy as is.'] },
  }),
  quick({
    id: 's-skyr-drink',
    name: { fi: 'Skyr ja granola', en: 'Skyr with granola' },
    minutes: 1,
    protein: 'dairy',
    ingredients: [ing('skyr', 150, 'g'), ing('granola', 20, 'g')],
    steps: { fi: ['Ripottele granola skyrin päälle.'], en: ['Top the skyr with granola.'] },
  }),
  quick({
    id: 's-hummus-veg',
    name: { fi: 'Kotihummus ja kasvikset', en: 'Homemade hummus with veg sticks' },
    minutes: 10,
    protein: 'legume',
    methods: ['blender'],
    ingredients: [ing('chickpeas', 120, 'g'), ing('tahini', 1, 'tbsp'), ing('lemon', 0.25, 'pcs'), ing('garlic', 0.5, 'pcs'), ing('carrot', 100, 'g')],
    steps: {
      fi: ['Soseuta kikherneet, tahini, sitruuna, valkosipuli, suola ja 2–3 rkl vettä.', 'Tarjoa porkkanatikkujen kanssa.'],
      en: ['Blend chickpeas, tahini, lemon, garlic, salt and 2–3 tbsp water.', 'Serve with carrot sticks.'],
    },
  }),
  quick({
    id: 's-ham-cheese-rice-cake',
    name: { fi: 'Riisikakut kinkulla ja juustolla', en: 'Rice cakes with ham and cheese' },
    minutes: 2,
    protein: 'pork',
    ingredients: [ing('rice-cake', 2, 'pcs'), ing('ham', 40, 'g'), ing('cheese', 20, 'g')],
    steps: { fi: ['Kokoa riisikakuille kinkku ja juusto.'], en: ['Top the rice cakes with ham and cheese.'] },
  }),
  quick({
    id: 's-roasted-chickpeas',
    name: { fi: 'Paahdetut kikherneet (airfryer)', en: 'Air-fryer roasted chickpeas' },
    minutes: 20,
    protein: 'legume',
    methods: ['air-fryer'],
    ingredients: [ing('chickpeas', 240, 'g'), ing('smoked-paprika', 1, 'tsp')],
    steps: {
      fi: ['Kuivaa kikherneet hyvin ja mausta savupaprikalla ja suolalla.', 'Paista airfryerissä 200 °C 12–15 minuuttia ravistellen välillä.'],
      en: ['Pat the chickpeas dry and season with smoked paprika and salt.', 'Air-fry at 200 °C for 12–15 minutes, shaking halfway.'],
    },
  }),
]
