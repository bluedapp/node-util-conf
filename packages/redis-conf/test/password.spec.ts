/* eslint-disable import/no-extraneous-dependencies, global-require, @typescript-eslint/no-var-requires */
import { expect } from 'chai'

const mockHostMap: Record<string, string | null> = {}
const mockConfMap: Record<string, string | null> = {}
const queriedConfPaths: string[] = []

const nodeQconfPath = require.resolve('node-qconf')
require.cache[nodeQconfPath] = {
  id: nodeQconfPath,
  filename: nodeQconfPath,
  loaded: true,
  exports: {
    getHost: (path: string) => (path in mockHostMap ? mockHostMap[path] : null),
    getConf: (path: string) => {
      queriedConfPaths.push(path)
      return path in mockConfMap ? mockConfMap[path] : null
    },
    getAllHost: (): string[] => [],
    getBatchKeys: (): string[] => [],
  },
} as any

const { RedisConf } = require('../src/index')

describe('password support', () => {
  beforeEach(() => {
    Object.keys(mockHostMap).forEach(key => delete mockHostMap[key])
    Object.keys(mockConfMap).forEach(key => delete mockConfMap[key])
    queriedConfPaths.length = 0
  })

  it('omits password when password node does not exist or is empty', () => {
    mockHostMap['/blued/backend/umem/live'] = '127.0.0.1:6379'
    mockHostMap['/blued/backend/umem/empty'] = '127.0.0.1:6380'
    mockConfMap['/blued/backend/umem/empty_password'] = ''

    const redisConf = new RedisConf({
      live: '/blued/backend/umem/live',
      empty: '/blued/backend/umem/empty',
    })

    expect(redisConf.get('live')).to.deep.equal({ host: '127.0.0.1', port: '6379' })
    expect(redisConf.get('live')).to.have.keys(['host', 'port'])
    expect(redisConf.get('empty')).to.deep.equal({ host: '127.0.0.1', port: '6380' })
    expect(redisConf.get('empty')).to.have.keys(['host', 'port'])
  })

  it('returns password for both string and object config items', () => {
    mockHostMap['/blued/backend/umem/live'] = '127.0.0.1:6379'
    mockHostMap['/blued/backend/umem/user/'] = '127.0.0.1:6381'
    mockConfMap['/blued/backend/umem/live_password'] = 'pass-live'
    mockConfMap['/blued/backend/umem/user_password'] = 'pass-user'

    const redisConf = new RedisConf({
      live: '/blued/backend/umem/live',
      user: { qconf: '/blued/backend/umem/user/' },
    })

    expect(redisConf.get('live')).to.deep.equal({
      host: '127.0.0.1',
      port: '6379',
      password: 'pass-live',
    })
    expect(redisConf.get('user')).to.deep.equal({
      host: '127.0.0.1',
      port: '6381',
      password: 'pass-user',
    })
    expect(queriedConfPaths).to.deep.equal([
      '/blued/backend/umem/live_password',
      '/blued/backend/umem/user_password',
    ])
  })

  it('preserves password verbatim when it contains @ or special characters', () => {
    mockHostMap['/blued/backend/umem/users'] = '127.0.0.1:6379'
    mockConfMap['/blued/backend/umem/users_password'] = 'bluedx@8Po+Fm6)ps'

    const redisConf = new RedisConf({
      users: '/blued/backend/umem/users',
    })

    expect(redisConf.get('users')).to.deep.equal({
      host: '127.0.0.1',
      port: '6379',
      password: 'bluedx@8Po+Fm6)ps',
    })
    expect(redisConf.get('users')).to.have.keys(['host', 'port', 'password'])
  })
})
