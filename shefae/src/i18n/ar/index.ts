import { ui } from './ui'
import { astrology } from './astrology'
import { daily } from './daily'
import { energy } from './energy'
import { store } from './store'
import { review } from './review'
import { admin } from './admin'
import { policies } from './policies'
import { tests } from './tests'
import { marriage } from './marriage'
import { moods } from './moods'
import { fresh } from './fresh'

export const ar = { ...ui, astrology, daily, dayEnergy: energy, review, admin, policies, tests, marriage, moods, fresh, ...store }
