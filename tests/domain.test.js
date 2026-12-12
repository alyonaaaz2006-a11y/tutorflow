import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ended,lessonStatus,prepaid,summarize,saveLesson,saveStudent,removeLessons,normalizeTracker,validDate} from '../src/domain.js';

const students=[{id:'pupil',name:'Тестовый ученик',rate:1500,duration:60}];
const form={studentId:'pupil',date:'2027-05-24',time:'16:00',duration:60,price:1500,paid:false,repeat:false};
const lesson={...form,id:'one',seriesId:'series'};
const now=new Date('2027-05-24T17:00:00').getTime();
function uuid(){let i=0;return()=>`generated-${++i}`;}

test('payment changes debt into income only after lesson ends',()=>{
 const range={from:'2027-05-24',to:'2027-05-30',now};
 assert.deepEqual(summarize([lesson],range),{income:0,debt:1500});
 assert.deepEqual(summarize([{...lesson,paid:true}],range),{income:1500,debt:0});
 assert.equal(lessonStatus(lesson,now),'unpaid');
 assert.equal(lessonStatus({...lesson,paid:true},now),'paid');
});
test('exact end boundary and prepayment preserve planned state until the end',()=>{
 const paid={...lesson,paid:true};
 assert.equal(ended(paid,now-1),false);
 assert.equal(lessonStatus(paid,now-1),'planned');
 assert.equal(prepaid(paid,now-1),true);
 assert.equal(prepaid(paid,now),false);
 assert.deepEqual(summarize([paid],{from:paid.date,to:paid.date,now:now-1}),{income:0,debt:0});
});
test('accounting uses period and pupil filter and adds cents without float drift',()=>{
 const rows=[{...lesson,price:.1},{...lesson,id:'two',price:.2},{...lesson,id:'other',studentId:'another',price:100},{...lesson,id:'outside',date:'2027-05-23',price:200}];
 assert.deepEqual(summarize(rows,{from:lesson.date,to:lesson.date,studentId:'pupil',now}),{income:0,debt:.3});
});
test('weekly series has one seriesId, distinct lesson ids, weekday times and inclusive endpoint',()=>{
 const rows=saveLesson({...form,repeat:true,weekdays:[0,3],dayTimes:{0:'16:00',3:'18:00'}},students,[],uuid());
 assert.deepEqual(rows.map(l=>[l.date,l.time]),[['2027-05-24','16:00'],['2027-05-27','18:00'],['2027-05-31','16:00']]);
 assert.equal(new Set(rows.map(l=>l.seriesId)).size,1);
 assert.equal(new Set(rows.map(l=>l.id)).size,3);
});
test('invalid series: no days, start after end, impossible date and missing time',()=>{
 assert.throws(()=>saveLesson({...form,repeat:true,weekdays:[]},students,[]),/день недели/);
 assert.throws(()=>saveLesson({...form,date:'2027-06-01',repeat:true,weekdays:[0]},students,[]),/позже/);
 assert.equal(validDate('2027-02-29'),false);
 assert.equal(validDate('2028-02-29'),true);
 assert.throws(()=>saveLesson({...form,date:'2027-02-30'},students,[]),/поля/);
 assert.throws(()=>saveLesson({...form,repeat:true,weekdays:[0],dayTimes:{}},students,[]),/время/);
});
test('lesson cannot cross midnight, negative amount or invalid pupil is rejected',()=>{
 assert.throws(()=>saveLesson({...form,time:'23:30'},students,[]),/тот же день/);
 assert.throws(()=>saveLesson({...form,price:-1},students,[]));
 assert.throws(()=>saveLesson({...form,studentId:'absent'},students,[]));
 assert.equal(saveLesson({...form,time:'23:00'},students,[],uuid()).length,1);
});
test('editing one occurrence preserves series, changing pupil detaches it',()=>{
 const rows=saveLesson({...lesson,time:'15:00'},students,[lesson],uuid());
 assert.equal(rows[0].seriesId,'series');
 const changed=saveLesson({...lesson,studentId:'second'},[...students,{...students[0],id:'second'}],[lesson],uuid());
 assert.equal(changed[0].seriesId,undefined);
});
test('deleting following occurrences respects actual date/time, series and pupil',()=>{
 const rows=[{...lesson,id:'before',time:'15:00'},lesson,{...lesson,id:'after',date:'2027-05-25'},{...lesson,id:'different-series',seriesId:'other',date:'2027-05-25'},{...lesson,id:'different-pupil',studentId:'other',date:'2027-05-25'}];
 assert.deepEqual(removeLessons(rows,'one','following').map(l=>l.id),['before','different-series','different-pupil']);
 assert.equal(removeLessons(rows,'one').length,4);
 assert.equal(removeLessons(rows,'unknown'),rows);
});
test('changing pupil defaults does not mutate already saved lessons',()=>{
 const {student}=saveStudent({...students[0],rate:2000,duration:90},students);
 assert.equal(student.duration,90);
 assert.equal(lesson.duration,60);
 assert.equal(lesson.price,1500);
 assert.throws(()=>saveStudent({name:' ',rate:100,duration:60},students));
 assert.throws(()=>saveStudent({name:'Тест',rate:0,duration:0},students));
});
test('old records normalize without status flags and cancelled records disappear',()=>{
 const normalized=normalizeTracker({students:[{id:'pupil',name:'Тест',rate:1500}],lessons:[{...lesson,status:'held'},{...lesson,id:'cancelled',status:'cancelled'}],migrationError:true});
 assert.equal(normalized.students[0].duration,60);
 assert.equal(normalized.lessons.length,1);
 assert.equal(normalized.lessons[0].seriesId,'series');
 assert.equal(normalized.lessons[0].status,undefined);
 assert.equal(normalized.migrationError,undefined);
});
test('corrupt persisted records are rejected, including orphan pupil links and duplicate ids',()=>{
 assert.throws(()=>normalizeTracker({students,lessons:[{...lesson,studentId:'unknown'}]}));
 assert.throws(()=>normalizeTracker({students,lessons:[lesson,lesson]}));
 assert.throws(()=>normalizeTracker({students,lessons:[{...lesson,price:NaN}]}));
 assert.throws(()=>normalizeTracker({students:{},lessons:[]}));
});
