import asyncHandler from 'express-async-handler'
import { config } from '../config/config.js'
import sql from 'mssql'
import fs from 'fs'
import { getSession } from '../utils/session.js'

const protect = asyncHandler(async (req, res, next) => {
  let token
  if (
    req.headers.authorization &&
    (req.headers.authorization.startsWith('PPP ') ||
      req.headers.authorization.startsWith('USTORE '))
  ) {
    try {
      token = req.headers.authorization.split(' ')[1]

      req.session = await getSession(token, req)
      let storeid =
        req.session.userInfo && req.session.userInfo.storeid
          ? req.session.userInfo.storeid
          : 0
      let stmt = `select OperID, AdminRight, l.LoginName, s.StoreID, s.Account, s.ClientId 
        from OperLogin o join Login l on o.StoreID = 0 and o.operID = l.LoginID
        join WSStore s on l.Account = s.Account 
        where (l.InternalUser = 0 or (l.InternalUser = 1 and o.LoginType = 'A')) and l.Active = 1 and Token = @token and s.StoreID = @storeid
        and getdate() < lastAccess order by lastAccess desc`
      let store = 'ppp'

      if (token.length === 64) {
        //stmt = `select OperID, AdminRight, l.LoginName from OperLogin o join Login l on o.operID = l.LoginID where (l.InternalUser = 0 or (l.InternalUser = 1 and o.LoginType = 'A')) and l.Active = 1 and ID = '${token}' and getdate() < lastAccess`
        stmt = `select top 1 LoginID as OperID, token, t.StoreID, Fullname as LoginName, Email, isAdmin, s.Account, -1 as ClientId
        from uStoreLoginToken t join WSStore s on t.StoreID = s.StoreID
        where 1 = 1 and t.[token] = @token and GETDATE() < LastAccess and t.StoreID = @storeid;
        Update uStoreLoginToken set LastAccess = DATEADD(Minute, 10, GETDATE()) where [token] = @token and GETDATE() < LastAccess`
        store = 'ustore'
      }
      //console.log(token)
      let pool = await sql.connect(config)
      let result1 = await pool
        .request()
        .input(
          'token',
          token.length === 64 ? sql.VarChar(64) : sql.UniqueIdentifier,
          token
        )
        .input('storeid', sql.Int, storeid)
        .query(stmt)
      //console.log(token, token.length)
      if (result1.rowsAffected[0] === 1) {
        req.loginid = result1.recordsets[0][0].OperID
        req.isAdmin =
          result1.recordsets[0][0].isAdmin ||
          result1.recordsets[0][0].AdminRight
        req.loginname = result1.recordsets[0][0].LoginName
        req.storeid = result1.recordsets[0][0].StoreID
        req.account = result1.recordsets[0][0].Account
        req.token = token
        req.store = store
        req.clientid = result1.recordsets[0][0].ClientId
        next()
      } else {
        if (process.env.ILINK_DB) {
          let stmt = `select OperID, l.ClientID, coalesce(s.Account, l.ClientID) as Account, l.RepCode as LoginName,
          Coalesce(s.StoreID, -1) as StoreID, l.DivisionId, l.CostCenterId, l.ContactId
          from OperLogin o join ${process.env.ILINK_DB}.dbo.tblReps l 
          left Join WSStore s on l.ClientID = s.ClientID
          on o.StoreID = -1 and o.operID = l.RepId
          where l.inActive = 0 and Token = @token
          and getdate() < lastAccess order by lastAccess desc`

          let pool = await sql.connect(config)
          let result2 = await pool
            .request()
            .input('token', sql.UniqueIdentifier, token)
            .query(stmt)
          if (result2.rowsAffected[0] > 0) {
            req.account = result2.recordsets[0][0].Account
            req.clientid = result2.recordsets[0][0].ClientID
            req.loginid = result2.recordsets[0][0].OperID
            req.loginname = result2.recordsets[0][0].LoginName
            req.storeid = result2.recordsets[0][0].StoreID
            req.divisionid = result2.recordsets[0][0].DivisionId
            req.costcenterid = result2.recordsets[0][0].CostCenterId
            req.contactid = result2.recordsets[0][0].ContactId
            req.token = token
            req.store = 'ilink'
            next()
          } else {
            try {
              fs.unlinkSync(`sessions/${token}.session`)
            } catch { }
            res.status(404)
            throw new Error('Unauthorized')
          }
        } else {
          try {
            fs.unlinkSync(`sessions/${token}.session`)
          } catch { }
          res.status(404)
          throw new Error('Unauthorized')
        }
      }
    } catch (error) {
      console.log(error)
      res.status(401)
      throw new Error('Not authorized, token failed')
    }
  }
  if (!token) {
    res.status(401)
    throw new Error('Not authorized, no token')
  }
})

const admin = asyncHandler(async (req, res, next) => {
  let token
  if (
    req.headers.authorization &&
    (req.headers.authorization.startsWith('PPP ') ||
      req.headers.authorization.startsWith('USTORE '))
  ) {
    try {
      token = req.headers.authorization.split(' ')[1]

      req.session = await getSession(token, req)
    } catch {
      res.status(401)
      throw new Error('Not authorized, no token')
    }
  }
  if (req.isAdmin || req.session.userInfo.isAdmin) {
    next()
  } else {
    res.status(401)
    throw new Error('Not authorized, no token')
  }
})

export { protect, admin }
