import {test} from 'node:test';
import assert from 'node:assert/strict';
import {intakeDownloadName} from '../src/lib/intake-download-name.ts';
test('export names identify their contents and use Windows-safe Vietnam time across midnight',()=>{
 const at=new Date('2026-12-10T17:00:05Z');
 assert.equal(intakeDownloadName('summary',at),'Bảng tổng hợp 11_12_2026 00-00-05.xlsx');
 assert.equal(intakeDownloadName('full',at),'Hồ sơ đầy đủ 11_12_2026 00-00-05.zip');
 assert.equal(intakeDownloadName('review',at),'Tài liệu gửi Hội đồng 11_12_2026 00-00-05.zip');
 for(const kind of ['summary','full','review'])assert.doesNotMatch(intakeDownloadName(kind,at),/[<>:"/\\|?*]/);
});
