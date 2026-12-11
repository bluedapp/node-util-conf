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

  it('parses username@password and preserves @ inside password', () => {
    mockHostMap['/blued/backend/umem/live'] = '127.0.0.1:6379'
    mockHostMap['/blued/backend/umem/special'] = '127.0.0.1:6380'
    mockHostMap['/blued/backend/umem/leading'] = '127.0.0.1:6381'
    mockHostMap['/blued/backend/umem/emptyPass'] = '127.0.0.1:6382'
    mockConfMap['/blued/backend/umem/live_password'] = 'live_user@secret123'
    mockConfMap['/blued/backend/umem/special_password'] = 'live_user@p@ss:123'
    mockConfMap['/blued/backend/umem/leading_password'] = '@only@pass'
    mockConfMap['/blued/backend/umem/emptyPass_password'] = 'live_user@'

    const redisConf = new RedisConf({
      live: '/blued/backend/umem/live',
      special: '/blued/backend/umem/special',
      leading: '/blued/backend/umem/leading',
      emptyPass: '/blued/backend/umem/emptyPass',
    })

    expect(redisConf.get('live')).to.deep.equal({
      host: '127.0.0.1',
      port: '6379',
      username: 'live_user',
      password: 'secret123',
    })
    expect(redisConf.get('special')).to.deep.equal({
      host: '127.0.0.1',
      port: '6380',
      username: 'live_user',
      password: 'p@ss:123',
    })
    expect(redisConf.get('leading')).to.deep.equal({
      host: '127.0.0.1',
      port: '6381',
      password: 'only@pass',
    })
    expect(redisConf.get('leading')).to.have.keys(['host', 'port', 'password'])
    expect(redisConf.get('emptyPass')).to.deep.equal({
      host: '127.0.0.1',
      port: '6382',
    })
    expect(redisConf.get('emptyPass')).to.have.keys(['host', 'port'])
  })
})
