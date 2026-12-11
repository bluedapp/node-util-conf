import ConfIntl from '@blued-core/conf-intl'
import { Qconf } from '@blued-core/qconf'

export type RedisConfItem = {
  qconf: string
} | string

export interface RedisConfResult {
  host: string
  port: string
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
    const password = this.qconf.getQconfConf(`${qconfPath}_password`)

    if (password) {
      return {
        ...conf,
        password,
      }
    }

    return conf
  }
}