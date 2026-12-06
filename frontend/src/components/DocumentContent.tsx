import documentData from '../data/documents.json';

export function DocumentContent({id}:{id:string}) {
 const doc=documentData.find(item=>item.id===id);
 if(!doc)return null;
 return <article className="p-card document-reader">{doc.blocks.map((block,index)=>block.type==='table'?<div className="p-table-wrap" key={index}><table className="p-table"><tbody>{block.rows?.map((row,r)=><tr key={r}>{row.map((cell,c)=><td key={c} style={{whiteSpace:'pre-wrap'}}>{cell}</td>)}</tr>)}</tbody></table></div>:<p key={index}>{block.text}</p>)}</article>;
}
