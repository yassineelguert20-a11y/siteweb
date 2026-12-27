import { ui } from './ui'
import { astrology } from './astrology'
import { daily } from './daily'
import { energy } from './energy'
import { articles } from './articles'
import { store } from './store'
import { tests } from './tests'
import { readings } from './readings'

export const ar = { ...ui, astrology, daily, dayEnergy: energy, articles, readings, tests, ...store }
