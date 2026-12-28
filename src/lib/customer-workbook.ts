import ExcelJS from "exceljs";
import {columns,sheetNames,instructions,requiredColumns,MAX_IMPORT_ROWS,MAX_IMPORT_BYTES,type ExcelKind,type ExcelRow} from "./customer-excel";

export async function makeWorkbook(kind:ExcelKind,rows:Record<string,unknown>[]){
 const book=new ExcelJS.Workbook();book.creator="CW Worldwide TMS";
 const sheet=book.addWorksheet(sheetNames[kind],{views:[{state:"frozen",ySplit:1}]});
 sheet.columns=columns[kind].map(([key,header])=>({key,header,width:Math.max(16,Math.min(42,header.length+5)),style:{numFmt:"@"}}));
 for(const row of rows)sheet.addRow(Object.fromEntries(columns[kind].map(([key])=>[key,typeof row[key]==="boolean"?(row[key]?"Yes":"No"):String(row[key]??"")])));
 sheet.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};
 sheet.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF0F6B31"}};
 sheet.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,sheet.rowCount),column:columns[kind].length}};
 const guide=book.addWorksheet("Instructions");guide.getColumn(1).width=115;guide.addRow(["CW Worldwide — Excel Import Guide"]);guide.getRow(1).font={bold:true,color:{argb:"FF0F6B31"}};
 for(const line of instructions(kind))guide.addRow([line]);
 return new Uint8Array(await book.xlsx.writeBuffer());
}
// Bound compressed and declared expanded size before ExcelJS parses the ZIP.
// Reject ZIP64, encrypted and multi-disk archives; the template uses standard XLSX.
export function checkWorkbookZip(data:Buffer){
 if(data.length>MAX_IMPORT_BYTES||data.length<22||data.readUInt32LE(0)!==0x04034b50)throw Error("Choose a valid .xlsx file of 2 MB or less.");
 let end=-1;
 for(let i=data.length-22;i>=Math.max(0,data.length-65557);i--)if(data.readUInt32LE(i)===0x06054b50&&i+22+data.readUInt16LE(i+20)===data.length){end=i;break;}
 if(end<0||data.readUInt16LE(end+4)!==0||data.readUInt16LE(end+6)!==0)throw Error("Unsupported Excel archive.");
 const count=data.readUInt16LE(end+10),offset=data.readUInt32LE(end+16),size=data.readUInt32LE(end+12);
 if(count>500||offset+size!==end)throw Error("Workbook is too complex.");
 let at=offset,total=0;
 for(let i=0;i<count;i++){
  if(at+46>end||data.readUInt32LE(at)!==0x02014b50||(data.readUInt16LE(at+8)&1))throw Error("Unsupported Excel archive.");
  total+=data.readUInt32LE(at+24);
  if(total>16*1024*1024)throw Error("Workbook expands beyond the allowed size.");
  at+=46+data.readUInt16LE(at+28)+data.readUInt16LE(at+30)+data.readUInt16LE(at+32);
 }
 if(at!==end)throw Error("Invalid Excel archive.");
}
function cellText(cell:ExcelJS.Cell){
 const value=cell.value;
 if(value==null)return "";
 if(typeof value==="string"||typeof value==="number"||typeof value==="boolean")return String(value).trim();
 if(value instanceof Date)throw Error("Use text for dates and local times (HH:MM).");
 if("richText" in value)return value.richText.map(t=>t.text).join("").trim();
 throw Error("Formulas, hyperlinks and other complex cells are not supported. Paste values as text.");
}
const normalizeHeader=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,"");
export async function readWorkbook(kind:ExcelKind,data:Buffer){
 checkWorkbookZip(data);
 const book=new ExcelJS.Workbook();
 await book.xlsx.load(data as unknown as Parameters<typeof book.xlsx.load>[0]);
 const sheet=book.getWorksheet(sheetNames[kind])??book.worksheets[0];
 if(!sheet)throw Error("Workbook has no data worksheet.");
 if(sheet.rowCount>MAX_IMPORT_ROWS+1||sheet.columnCount>64)throw Error("Maximum 250 data rows and 64 columns. Remove unused formatted rows/columns or split the file.");
 const allowed=new Map<string,string>();for(const [key,label] of columns[kind]){allowed.set(normalizeHeader(key),key);allowed.set(normalizeHeader(label),key);}
 const headers=new Map<number,string>(),seen=new Set<string>();
 sheet.getRow(1).eachCell((cell,index)=>{
  const label=cellText(cell),key=allowed.get(normalizeHeader(label));
  if(!label)return;
  if(!key)throw Error("Unknown column: "+label+". Use the Excel template.");
  if(seen.has(key))throw Error("Duplicate column: "+label);
  headers.set(index,key);seen.add(key);
 });
 for(const key of requiredColumns[kind])if(!seen.has(key))throw Error("Missing required column: "+key);
 const rows:{number:number;row:ExcelRow}[]=[];
 for(let n=2;n<=sheet.rowCount;n++){
  const row:ExcelRow={};let nonempty=false;
  try{
   sheet.getRow(n).eachCell((cell,index)=>{const text=cellText(cell);if(!text)return;nonempty=true;const key=headers.get(index);if(!key)throw Error("Data found in a column without a header.");row[key]=text;});
  }catch(error){throw Error("Row "+n+": "+(error instanceof Error?error.message:"Invalid cell."));}
  if(nonempty)rows.push({number:n,row});
 }
 return rows;
}
