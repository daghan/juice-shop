/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */

import { describe, it, beforeEach, mock } from 'node:test'
import assert from 'node:assert/strict'
import { challenges } from '../../data/datacache'
import { type Challenge } from '@juice-shop/data/types'
import { b2bOrder } from '../../routes/b2bOrder'

void describe('b2bOrder', () => {
  let req: any
  let res: any
  let save: any

  beforeEach(() => {
    req = { body: { } }
    res = { json: mock.fn(), status: mock.fn(function (this: any) { return this }) }
    save = () => ({
      then () { }
    })
    challenges.rceChallenge = { solved: false, save } as unknown as Challenge
  })

  void it('infinite loop payload is rejected without being evaluated', () => {
    req.body.orderLinesData = '(function dos() { while(true); })()'

    b2bOrder()(req, res)

    assert.equal(res.status.mock.calls[0].arguments[0], 400)
    assert.equal(challenges.rceChallenge.solved, false)
  })

  void it('sandbox breakout payload is rejected without being evaluated', () => {
    req.body.orderLinesData = 'this.constructor.constructor("return process")().exit()'

    b2bOrder()(req, res)

    assert.equal(res.status.mock.calls[0].arguments[0], 400)
  })

  void it('non-string orderLinesData is rejected', () => {
    req.body.orderLinesData = { productId: 12 }

    b2bOrder()(req, res)

    assert.equal(res.status.mock.calls[0].arguments[0], 400)
  })

  void it('deserializing JSON as documented in Swagger creates an order', () => {
    req.body.orderLinesData = '{"productId": 12,"quantity": 10000,"customerReference": ["PO0000001.2", "SM20180105|042"],"couponCode": "pes[Bh.u*t"}'

    b2bOrder()(req, res)

    assert.equal(res.status.mock.callCount(), 0)
    assert.equal(res.json.mock.callCount(), 1)
    assert.equal(challenges.rceChallenge.solved, false)
  })

  void it('deserializing arbitrary JSON creates an order', () => {
    req.body.orderLinesData = '{"hello": "world", "foo": 42, "bar": [false, true]}'

    b2bOrder()(req, res)

    assert.equal(res.status.mock.callCount(), 0)
    assert.equal(res.json.mock.callCount(), 1)
  })

  void it('deserializing broken JSON is rejected', () => {
    req.body.orderLinesData = '{ "productId: 28'

    b2bOrder()(req, res)

    assert.equal(res.status.mock.calls[0].arguments[0], 400)
    assert.equal(challenges.rceChallenge.solved, false)
  })
})
