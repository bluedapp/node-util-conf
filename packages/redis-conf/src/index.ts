import ConfIntl from '@blued-core/conf-intl'
import { Qconf } from '@blued-core/qconf'

export type RedisConfItem = {
  qconf: string
} | string

export interface RedisConfResult {
  host: string
  port: string
  username?: string
  password?: string
}

export class RedisConf implements ConfIntl<RedisConfResult> {
  private qconf: Qconf

  constructor(public configs: Record<string, RedisConfItem>) {
    this.qconf = new Qconf(configs)
  }

  get(key: string): RedisConfResult {
    const conf = this.qconf.getRedisConf(key)
    const configItem = this.configs[key]
    const qconfPath = (typeof configItem === 'object' ? configItem.qconf : configItem).replace(/\/+$/, '')
    const rawPassword = this.qconf.getQconfConf(`${qconfPath}_password`)

    if (!rawPassword) {
      return conf
    }

    const sepIndex = rawPassword.indexOf('@')
    if (sepIndex === -1) {
      return {
        ...conf,
        password: rawPassword,
      }
    }

    const username = rawPassword.slice(0, sepIndex)
    const password = rawPassword.slice(sepIndex + 1)

    if (!password) {
      return conf
    }

    if (username) {
      return {
        ...conf,
        username,
        password,
      }
    }

    return {
      ...conf,
      password,
    }
  }
}