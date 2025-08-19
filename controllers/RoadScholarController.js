import sql from 'mssql'
import queryString from 'query-string'
import { config } from '../config/config.js'
import axios from 'axios'
import asyncHandler from 'express-async-handler'

const parseBadge = asyncHandler(async (req, res) => {
    try {
        let pool = await sql.connect(config)
        let json = req.body
        //console.log(json)
        //let uid = json['Order Number']
        let domestic1 = 0
        let domestic2 = 0
        let international1 = 0
        let international2 = 0
        let date = new Date()
        let file = `DSG_Badge_Data-Email_only_${date.toISOString()}.json`
        let result = await pool
            .request({ arrayRowMode: false })
            .input("FileName", sql.VarChar, file)
            .query("Insert into RoadScholarFile (FileName) values (@FileName);  Select top 1 [ID] from RoadScholarFile where [Filename] = @FileName order by DocDate desc")
        console.log(result.recordset[0].ID)
        let fileID = result.recordset[0].ID
        for(let i = 0; i < json.Participants.length; i++){
            let user = json.Participants[i]
            let uid = user['Order Number']
            let address1 = user['Person']
            let city = user['HH Primary City']
            let state = user['HH Primary State CD']
            let zip = user['HH Primary Postal']
            let address2 = `${user['HH Primary Address 1']} ${user['HH Primary Address 2']}`
            let address3 = `${city}, ${state} ${zip}`
            let address4 = user['HH Primary Country CD']
            let programLine = user['Program Line']
            let holder = user['Number of Holders Requested']
            console.log(uid)
            let badge = []
            let badgelist = user['Badges']

            for(let i = 0; i < badgelist.length; i++){
                let progNum = `${badgelist[i]['Person Num Prog Attend']} Programs`
                let classyear = badgelist[i]['Person Class Year']
                if(badgelist[i]['Person Num Prog Attend'] == 1){
                    progNum = `${badgelist[i]['Person Num Prog Attend']} Program`
                }
                if(classyear == "-" || classyear == "" || classyear == "ignore"){
                    classyear = progNum
                    progNum = ""
                }
                let line = `name${i + 1}^${badgelist[i]['First Name']}|lastname${i + 1}^${badgelist[i]['Last Name']}|state${i + 1}^${badgelist[i]['State'] ? badgelist[i]['State'] : address4}|class${i + 1}^Road Scholar Class of ${classyear}|progNum${i + 1}^${progNum}`
                badge.push(line)
                //console.log(line)
            }
            let zone = getZone(zip)
            //console.log(badge.join("|"))
            await pool
                .request({ arrayRowMode: false })
                .input("FileName", sql.VarChar, file)
                .input("UID", sql.VarChar, uid)
                .input("Address1", sql.VarChar, address1)
                .input("Address2", sql.VarChar, address2)
                .input("Address3", sql.VarChar, address3)
                .input("Address4", sql.VarChar, address4)
                .input("City", sql.VarChar, city)
                .input("State", sql.VarChar, state)
                .input("ZIP", sql.VarChar, zip)
                .input("Badge", sql.VarChar, badge.join("|"))
                .input("Holder", sql.TinyInt, holder)
                .input("Tag", sql.TinyInt, badgelist.length)
                .input("FileID", sql.UniqueIdentifier, fileID)
                .input("Status", sql.TinyInt, 0)
                .input("ProgramLine", sql.VarChar, programLine)
                .input("Zone", sql.Int, zone)
                .query(`Insert into RoadScholarData ([UID], [Address1], [Address2], [Address3], [Address4], [City], [State], [ZIP], [Badge], [BookID], [CoverFile], [ContentFile], [ContentPageCount], [Holder], [Tag], [Program], [ProgramNo], [StartDate], [ProgramType], [FileID],[Status], [Program_Line], Zone) 
                    values (@UID, @Address1, @Address2, @Address3, @Address4, @City, @State, @ZIP, @Badge, 9, '', '', 2, @Holder, @Tag, 'Email', 'EMAIL', 0, '', @FileID, @Status, @ProgramLine, @Zone);  Select top 1 [ID] from RoadScholarFile where [Filename] = @FileName order by DocDate desc`)
        }
        let result2 = await pool
            .request({ arrayRowMode: false })
            .input("FileID", sql.UniqueIdentifier, fileID)
            .query("Update RoadScholarFile set Status = 1 where ID = @FileID")
        if(result2.rowsAffected[0] > 0){
            res.json({
                FileName: file,
                //'Order Number': uid,
            })
        }
    } catch (ex) {
        console.log(ex)
    }
})

const getZone = async(zip) => {
    let date = new Date()
    date = `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`
    console.log(date)
    let response = axios.get(`https://postcalc.usps.com/DomesticZoneChart/GetZone?origin=02021&destination=${zip}&shippingDate=${date}`, {})
}

export { parseBadge }
