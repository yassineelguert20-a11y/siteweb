import { ui } from './ui'
import { astrology } from './astrology'
import { daily } from './daily'
import { articles } from './articles'
import { store } from './store'
import { readings } from './readings'

export const ar = { ...ui, astrology, daily, articles, readings, ...store }
