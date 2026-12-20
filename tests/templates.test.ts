import { fillTemplate, varsForLead } from '../src/domain/templates'
import { newLead } from '../src/domain/leads'
import { waLink } from '../src/integrations/whatsapp'

describe('templates', () => {
  it('fills known placeholders and leaves the rest visible', () => {
    const vars = varsForLead(newLead({ name: 'Bruno P.', targetRace: 'Granfondo Torres Vedras' }))
    expect(fillTemplate('Hey [name], good luck at [prova] — [tip]', vars)).toBe(
      'Hey Bruno, good luck at Granfondo Torres Vedras — [tip]',
    )
  })
  it('keeps the placeholder when the value is empty', () => {
    expect(fillTemplate('Good luck at [prova]', { prova: '' })).toBe('Good luck at [prova]')
  })
  it('builds wa.me links with the message encoded', () => {
    expect(waLink('Olá João!', '+351 912 345 678')).toBe('https://wa.me/351912345678?text=Ol%C3%A1%20Jo%C3%A3o!')
    expect(waLink('hi')).toBe('https://wa.me/?text=hi')
  })
})
