// Holiday preview & replay commands for the home abstract 400x300 whiteboard.
import { CommandError } from '../engine/errors.js'
import { holidayById } from '../study/holidays.js'

export function specs() {
  return [
    {
      id: 'holiday.preview',
      params: ['id'],
      run: (session, params) => {
        if (params.id == null) {
          session.holidayPreview = null
          session.holidayPlayCount += 1
          return { holidayPreview: null, holidayPlayCount: session.holidayPlayCount }
        }
        const holiday = holidayById(params.id)
        if (!holiday) {
          throw new CommandError('invalid-holiday', `Unknown holiday id: ${String(params.id)}`, {
            id: params.id,
          })
        }
        session.holidayPreview = holiday.id
        session.holidayPlayCount += 1
        return { holidayPreview: holiday.id, holidayPlayCount: session.holidayPlayCount }
      },
    },
    {
      id: 'holiday.replay',
      params: [],
      run: (session) => {
        session.holidayPlayCount += 1
        return { holidayPlayCount: session.holidayPlayCount }
      },
    },
  ]
}
