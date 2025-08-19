import dotenv from 'dotenv'

dotenv.config()

export const config = {
  user: process.env.MSSQL_USER,
  password: process.env.MSSQL_PASSWORD,
  server: process.env.MSSQL_SERVER, // You can use 'localhost\\instance' to connect to named instance
  database: process.env.MSSQL_CATALOG,
  requestTimeout: 300000,
  options: { encrypt: false, enableArithAbort: true, useUTC: false },
}
