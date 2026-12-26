#!/usr/bin/env node
import { cac } from 'cac'
import { BoeService } from './service'
import path from 'path'

const cli = cac('boe')

cli
  .command('dev', 'Start development server')
  .option('--port <port>', 'Server port')
  .option('--force', 'Force optimize deps')
  .action(async (options) => {
    const cwd = process.cwd()
    const service = new BoeService({ cwd })
    await service.dev(options)
  })

cli
  .command('build', 'Build for production')
  .option('--mode <mode>', 'Set build mode')
  .action(async (options) => {
    const cwd = process.cwd()
    const mode = options.mode || 'production'
    process.env.NODE_ENV = 'production'
    const service = new BoeService({ cwd, env: mode })
    await service.build(options)
  })

cli.help()
cli.parse()
