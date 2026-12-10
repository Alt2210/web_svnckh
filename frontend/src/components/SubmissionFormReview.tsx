import {Fragment,type ReactNode} from 'react';
import type {FormField} from '../services/event-content.service';
import {answerText,isSubmissionFile,memberLabels} from '../lib/submission-review';
import {PrivateAttachment} from './PrivateAttachment';

export function SubmissionFormReview({fields,answers,resolveUrl,showFiles=true}:{fields:FormField[];answers:Record<string,unknown>;resolveUrl:(path:string)=>Promise<string>;showFiles?:boolean}){
 const renderValue=(value:unknown,key:string):ReactNode=>{
  if(isSubmissionFile(value))return showFiles?<PrivateAttachment key={key} path={value.path} fileName={value.name||'Tệp đính kèm'} resolveUrl={resolveUrl} initialOpen/>:<p>{value.name}</p>;
  if(Array.isArray(value))return <div>{value.length?value.map((v,i)=><div key={i}>{renderValue(v,`${key}-${i}`)}</div>):<p className="submission-value">Chưa cung cấp</p>}</div>;
  if(value&&typeof value==='object')return <div className="form-grid">{Object.entries(value).map(([k,v])=><div key={k}><span className="submission-label">{memberLabels[k]||k}</span>{renderValue(v,`${key}-${k}`)}</div>)}</div>;
  return <p className="submission-value">{answerText(value)}</p>;
 };
 return <div className="forum-form submission-form-review" aria-label="Biểu mẫu đã nộp">{fields.map((field,index)=><Fragment key={field.id}>{field.section&&(!index||fields[index-1].section!==field.section)&&<h2 className="forum-section-heading">{field.section}</h2>}<section className="forum-field"><h3 className="submission-question"><span className="forum-field-number">{index+1}</span>{field.label}{field.required&&<b> *</b>}</h3>{field.type==='team_members'&&Array.isArray(answers[field.id])?<div className="team-members">{(answers[field.id] as unknown[]).map((member,i)=><fieldset className="team-member" key={i}><legend>Thành viên {i+1}</legend>{renderValue(member,`${field.id}-${i}`)}</fieldset>)}</div>:field.type==='consent'?<label className="forum-consent"><input type="checkbox" checked={answers[field.id]===true} disabled/><span>{answers[field.id]===true?'Đã xác nhận':'Chưa xác nhận'}</span></label>:renderValue(answers[field.id],field.id)}</section></Fragment>)}</div>;
}
