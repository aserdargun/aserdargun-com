import { useState } from 'react'
import { start, type LabProps } from '@aserdargun/lab-ui'
import { lesson } from './lesson'
import { Maze } from './maze'
import { Archive, useTree } from './archive'
import { Selection } from './selection'
import type { Id } from './model'
import '../../jpa/src/style.css'
import '@aserdargun/lab-ui/lab.css'
import './style.css'

function Experiments({ page, t }: LabProps) {
  const [id, choose] = useState<Id>('C')
  const tree = useTree()
  if (page === 'maze') return <Maze t={t} id={id} choose={choose} />
  if (page === 'archive') return <Archive t={t} tree={tree} inspect={choose} />
  return <Selection t={t} />
}
start('dgm', lesson, Experiments)
